import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { FindingEntity } from '../findings/entities/finding.entity';
import { RefreshQueue } from '../refresh/refresh.queue';
import type { AddRepositoryDto } from './dto/add-repository.dto';
import { toRepositoryResponse, type RepositoryResponse } from './dto/repository.response';
import { RepositoryEntity } from './entities/repository.entity';
import type { GithubRepositoryName } from './github-url';
import { RepositoryValidator } from './repository.validator';

@Injectable()
export class RepositoriesService {
  constructor(
    @InjectRepository(RepositoryEntity)
    private readonly repositories: Repository<RepositoryEntity>,
    @InjectRepository(FindingEntity)
    private readonly findings: Repository<FindingEntity>,
    private readonly validator: RepositoryValidator,
    private readonly refreshQueue: RefreshQueue,
  ) {}

  async findAll(): Promise<RepositoryResponse[]> {
    const repositories = await this.repositories.find({ order: { owner: 'ASC', name: 'ASC' } });
    return this.toResponses(repositories);
  }

  async findById(id: string): Promise<RepositoryResponse> {
    return this.toResponse(await this.validator.validateExists(id));
  }

  /** Adding a repository twice refreshes the one that is already there. */
  async add({ url }: AddRepositoryDto): Promise<RepositoryResponse> {
    const target = this.validator.validateUrl(url);
    let repository = await this.findByName(target);

    if (!repository) {
      await this.validator.validateCapacity();
      const candidate = this.repositories.create({ source: 'github', ...target });
      await this.validator.validateAccessible(candidate);
      await this.repositories
        .createQueryBuilder()
        .insert()
        .values(candidate)
        // Two people can add the same repository at the same moment.
        .orIgnore()
        .execute();
      repository = await this.findByName(target);
    }
    if (!repository) throw new Error(`Could not store ${target.owner}/${target.name}`);

    await this.refreshQueue.add([repository.id]);
    return this.toResponse(repository);
  }

  private findByName({ owner, name }: GithubRepositoryName): Promise<RepositoryEntity | null> {
    return this.repositories
      .createQueryBuilder('repository')
      .where(`repository.source = 'github'`)
      .andWhere('lower(repository.owner) = lower(:owner)', { owner })
      .andWhere('lower(repository.name) = lower(:name)', { name })
      .getOne();
  }

  private async toResponse(repository: RepositoryEntity): Promise<RepositoryResponse> {
    const [response] = await this.toResponses([repository]);
    return response!;
  }

  private async toResponses(repositories: RepositoryEntity[]): Promise<RepositoryResponse[]> {
    const counts = await this.countOpenFindings(repositories.map(({ id }) => id));
    return repositories.map((repository) =>
      toRepositoryResponse(repository, counts.get(repository.id) ?? 0),
    );
  }

  private async countOpenFindings(repositoryIds: string[]): Promise<Map<string, number>> {
    const rows = await this.findings
      .createQueryBuilder('finding')
      .innerJoin('finding.lockfile', 'lockfile')
      .select('lockfile.repositoryId', 'repositoryId')
      .addSelect('count(*)::int', 'count')
      .where({ status: 'open' })
      .andWhere({ lockfile: { repositoryId: In(repositoryIds) } })
      .groupBy('lockfile.repositoryId')
      .getRawMany<{ repositoryId: string; count: number }>();
    return new Map(rows.map(({ repositoryId, count }) => [repositoryId, count]));
  }
}
