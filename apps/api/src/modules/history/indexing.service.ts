import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, type EntityManager } from 'typeorm';
import {
  RepositoryEntity,
  type IndexingFailureCode,
} from '../repositories/entities/repository.entity';
import { GitCommandError, GitTimeoutError } from './git/git-client';
import { GitWorkspace } from './git/git-workspace';
import { HistoryReader, type LockfileHistory } from './history.reader';

const EXPOSURES_PER_INSERT = 5_000;

@Injectable()
export class IndexingService {
  private readonly logger = new Logger(IndexingService.name);

  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(RepositoryEntity)
    private readonly repositories: Repository<RepositoryEntity>,
    private readonly workspace: GitWorkspace,
    private readonly reader: HistoryReader,
  ) {}

  /** Brings stored history up to date with the default branch. Does nothing if it has not moved. */
  async index(repository: RepositoryEntity): Promise<void> {
    try {
      const head = await this.workspace.readHead(repository);
      if (head.sha === repository.headSha) {
        await this.repositories.update(repository.id, {
          status: 'ready',
          failureCode: null,
          checkedAt: new Date(),
        });
        return;
      }

      await this.repositories.update(repository.id, { status: 'indexing', failureCode: null });
      await this.workspace.update(repository, head.sha);
      const gitDir = this.workspace.gitDirOf(repository);
      const history = await this.reader.read(gitDir, head.sha, {
        mainLine: head.branch ? { branch: head.branch, fullName: repository.fullName } : null,
        fetchBlobs:
          repository.source === 'github'
            ? (blobIds) => this.workspace.fetchBlobs(gitDir, blobIds)
            : undefined,
      });

      await this.dataSource.transaction(async (manager) => {
        // Two runs for one repository wait for each other instead of colliding.
        await manager.query('SELECT 1 FROM repositories WHERE id = $1 FOR UPDATE', [repository.id]);
        await this.replaceHistory(manager, repository.id, history);
        await manager.update(RepositoryEntity, repository.id, {
          status: 'ready',
          failureCode: null,
          defaultBranch: head.branch,
          headSha: head.sha,
          lockfileCount: history.presentLockfileCount,
          snapshotCount: history.snapshotCount,
          skippedSnapshotCount: history.skippedSnapshotCount,
          historyTruncated: history.isTruncated,
          latestSnapshotUnreadable: history.latestSnapshotUnreadable,
          indexedAt: new Date(),
          checkedAt: new Date(),
        });
      });
      this.logger.log(
        `Indexed ${repository.fullName}: ${history.snapshotCount} snapshots, ${history.exposures.length} exposures`,
      );
    } catch (error) {
      await this.repositories.update(repository.id, {
        status: 'failed',
        failureCode: failureCodeFor(error),
      });
      throw error;
    }
  }

  /** Readers keep seeing the previous history until the surrounding transaction commits. */
  private async replaceHistory(
    manager: EntityManager,
    repositoryId: string,
    history: LockfileHistory,
  ): Promise<void> {
    await manager.query('DELETE FROM commits WHERE repository_id = $1', [repositoryId]);

    // Lockfiles keep their identity across runs because findings refer to them.
    const lockfiles = await manager.query<{ id: string; path: string }[]>(
      `INSERT INTO lockfiles (repository_id, path)
       SELECT $1, unnest($2::text[])
       ON CONFLICT (repository_id, path) DO UPDATE SET path = excluded.path
       RETURNING id, path`,
      [repositoryId, history.lockfilePaths],
    );
    const lockfileIds = new Map(lockfiles.map(({ id, path }) => [path, id]));

    const commitIds = new Map(history.commits.map(({ sha }) => [sha, randomUUID()]));
    const commits = history.commits.map((commit, position) => ({
      id: commitIds.get(commit.sha),
      sha: commit.sha,
      position,
      committed_at: commit.committedAt,
      author_name: commit.authorName,
      subject: commit.subject,
      pull_request_number: commit.pullRequestNumber,
    }));
    await manager.query(
      `INSERT INTO commits (id, repository_id, sha, position, committed_at, author_name, subject, pull_request_number)
       SELECT id, $1, sha, position, committed_at, author_name, subject, pull_request_number
       FROM jsonb_to_recordset($2::jsonb) AS row(
         id uuid, sha text, position int, committed_at timestamptz,
         author_name text, subject text, pull_request_number int
       )`,
      [repositoryId, JSON.stringify(commits)],
    );

    for (let start = 0; start < history.exposures.length; start += EXPOSURES_PER_INSERT) {
      const rows = history.exposures.slice(start, start + EXPOSURES_PER_INSERT).map((exposure) => ({
        lockfile_id: lockfileIds.get(exposure.lockfilePath),
        package_name: exposure.packageName,
        version: exposure.version,
        is_direct: exposure.isDirect,
        is_dev_only: exposure.isDevOnly,
        dependency_path: exposure.dependencyPath,
        introduced_commit_id: commitIds.get(exposure.introducedBy),
        introduced_on_or_before: exposure.introducedOnOrBefore,
        removed_commit_id: exposure.removedBy && commitIds.get(exposure.removedBy),
        removed_on_or_before: exposure.removedOnOrBefore,
      }));
      await manager.query(
        `INSERT INTO package_exposures (
           lockfile_id, package_name, version, is_direct, is_dev_only, dependency_path,
           introduced_commit_id, introduced_on_or_before, removed_commit_id, removed_on_or_before
         )
         SELECT * FROM jsonb_to_recordset($1::jsonb) AS row(
           lockfile_id uuid, package_name text, version text, is_direct boolean, is_dev_only boolean,
           dependency_path text[], introduced_commit_id uuid, introduced_on_or_before boolean,
           removed_commit_id uuid, removed_on_or_before boolean
         )`,
        [JSON.stringify(rows)],
      );
    }
  }
}

function failureCodeFor(error: unknown): IndexingFailureCode {
  if (error instanceof GitTimeoutError) return 'GIT_TIMEOUT';
  if (error instanceof GitCommandError) return 'REPOSITORY_NOT_ACCESSIBLE';
  return 'INDEXING_FAILED';
}
