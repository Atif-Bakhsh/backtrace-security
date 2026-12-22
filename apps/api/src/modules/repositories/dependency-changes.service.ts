import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { pageOf, type Page } from '../../common/dto/page.dto';
import type { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { toCommitRef, type CommitRef } from '../history/commit-ref';
import { CommitEntity } from '../history/entities/commit.entity';
import { RepositoryValidator } from './repository.validator';

type ChangedPackage = { packageName: string; version: string };
type ChangeRow = ChangedPackage & { commitId: string; kind: 'added' | 'removed'; total: number };

export type DependencyChange = {
  commit: CommitRef;
  addedCount: number;
  removedCount: number;
  added: ChangedPackage[];
  removed: ChangedPackage[];
};

const PACKAGES_LISTED = 20;

@Injectable()
export class DependencyChangesService {
  constructor(
    @InjectRepository(CommitEntity)
    private readonly commits: Repository<CommitEntity>,
    private readonly validator: RepositoryValidator,
  ) {}

  async findAll(
    repositoryId: string,
    pagination: PaginationQueryDto,
  ): Promise<Page<DependencyChange>> {
    const repository = await this.validator.validateExists(repositoryId);
    const [commits, total] = await this.commits
      .createQueryBuilder('commit')
      .where('commit.repositoryId = :repositoryId', { repositoryId })
      // Lockfiles also change without any package changing, for example when only a hash does.
      .andWhere(
        `(EXISTS (SELECT 1 FROM package_exposures e
                  WHERE e.introduced_commit_id = commit.id AND NOT e.introduced_on_or_before)
          OR EXISTS (SELECT 1 FROM package_exposures e WHERE e.removed_commit_id = commit.id))`,
      )
      .orderBy('commit.position', 'DESC')
      .skip(pagination.offset)
      .take(pagination.limit)
      .getManyAndCount();

    const rows = await this.findChangedPackages(commits.map(({ id }) => id));
    const items = commits.map((commit) => {
      const added = rows.filter((row) => row.commitId === commit.id && row.kind === 'added');
      const removed = rows.filter((row) => row.commitId === commit.id && row.kind === 'removed');
      return {
        commit: toCommitRef(repository, commit),
        addedCount: added[0]?.total ?? 0,
        removedCount: removed[0]?.total ?? 0,
        added: added.map(toChangedPackage),
        removed: removed.map(toChangedPackage),
      };
    });
    return pageOf(items, total, pagination);
  }

  private findChangedPackages(commitIds: string[]): Promise<ChangeRow[]> {
    return this.commits.query(
      `WITH changes AS (
         -- UNION also removes repeats across the lockfiles of one repository.
         SELECT introduced_commit_id AS commit_id, 'added' AS kind, package_name, version
         FROM package_exposures
         WHERE introduced_commit_id = ANY($1::uuid[]) AND NOT introduced_on_or_before
         UNION
         SELECT removed_commit_id, 'removed', package_name, version
         FROM package_exposures
         WHERE removed_commit_id = ANY($1::uuid[])
       ), ranked AS (
         SELECT *,
           count(*) OVER (PARTITION BY commit_id, kind)::int AS total,
           row_number() OVER (PARTITION BY commit_id, kind ORDER BY package_name, version) AS rank
         FROM changes
       )
       SELECT commit_id AS "commitId", kind, package_name AS "packageName", version, total
       FROM ranked WHERE rank <= $2
       ORDER BY rank`,
      [commitIds, PACKAGES_LISTED],
    );
  }
}

function toChangedPackage({ packageName, version }: ChangeRow): ChangedPackage {
  return { packageName, version };
}
