import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';

export const REFRESH_QUEUE = 'repository-refresh';
export const DAILY_SCAN_JOB = 'daily-scan';
export const REFRESH_JOB = 'refresh-repository';
export type RefreshJobData = { repositoryId?: string };

@Injectable()
export class RefreshQueue {
  constructor(@InjectQueue(REFRESH_QUEUE) private readonly queue: Queue<RefreshJobData>) {}

  /** A repository has at most one job waiting or running, because the job id is its own id. */
  async add(repositoryIds: string[]): Promise<void> {
    await this.queue.addBulk(
      repositoryIds.map((repositoryId) => ({
        name: REFRESH_JOB,
        data: { repositoryId },
        opts: {
          jobId: repositoryId,
          attempts: 3,
          backoff: { type: 'exponential', delay: 5_000 },
          removeOnComplete: true,
          removeOnFail: true,
        },
      })),
    );
  }

  async isBusy(): Promise<boolean> {
    return (await this.queue.getJobCountByTypes('active', 'waiting')) > 0;
  }

  async scheduleDailyScan(): Promise<void> {
    await this.queue.upsertJobScheduler(
      DAILY_SCAN_JOB,
      { pattern: '0 3 * * *', tz: 'UTC' },
      { name: DAILY_SCAN_JOB, opts: { removeOnComplete: true, removeOnFail: 10 } },
    );
  }
}
