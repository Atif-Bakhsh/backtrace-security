import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdvisoryScanService } from '../findings/advisory-scan.service';
import { IndexingService } from '../history/indexing.service';
import { RepositoryEntity } from '../repositories/entities/repository.entity';
import { RefreshQueue } from './refresh.queue';

@Injectable()
export class RefreshService {
  constructor(
    @InjectRepository(RepositoryEntity)
    private readonly repositories: Repository<RepositoryEntity>,
    private readonly indexing: IndexingService,
    private readonly advisoryScan: AdvisoryScanService,
    private readonly queue: RefreshQueue,
  ) {}

  /** Safe to repeat: indexing skips an unchanged branch and the scan converges. */
  async refresh(repositoryId: string): Promise<void> {
    const repository = await this.repositories.findOneBy({ id: repositoryId });
    if (!repository) return;
    await this.indexing.index(repository);
    await this.advisoryScan.scan(repository.id);
  }

  async refreshAll(): Promise<void> {
    const repositories = await this.repositories.find({ select: { id: true } });
    await this.queue.add(repositories.map(({ id }) => id));
  }

  async requestScan(): Promise<'queued' | 'already_running'> {
    if (await this.queue.isBusy()) return 'already_running';
    await this.refreshAll();
    return 'queued';
  }
}
