import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger, type OnApplicationBootstrap } from '@nestjs/common';
import type { Job } from 'bullmq';
import { DAILY_SCAN_JOB, REFRESH_QUEUE, RefreshQueue, type RefreshJobData } from './refresh.queue';
import { RefreshService } from './refresh.service';

@Processor(REFRESH_QUEUE, { concurrency: 2 })
export class RefreshProcessor extends WorkerHost implements OnApplicationBootstrap {
  private readonly logger = new Logger(RefreshProcessor.name);

  constructor(
    private readonly refreshService: RefreshService,
    private readonly queue: RefreshQueue,
  ) {
    super();
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.queue.scheduleDailyScan();
    await this.refreshService.refreshOverdue();
  }

  async process({ name, data }: Job<RefreshJobData>): Promise<void> {
    if (name === DAILY_SCAN_JOB) await this.refreshService.refreshAll();
    else if (data.repositoryId) await this.refreshService.refresh(data.repositoryId);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<RefreshJobData> | undefined, error: Error): void {
    this.logger.warn(`${job?.name} ${job?.id} failed: ${error.message}`);
  }
}
