import { randomUUID } from 'node:crypto';
import { Queue, QueueEvents, Worker, type Job } from 'bullmq';
import { loadEnvironment } from '../src/config/environment';
import {
  DAILY_SCAN_JOB,
  RefreshQueue,
  type RefreshJobData,
} from '../src/modules/refresh/refresh.queue';

describe('RefreshQueue', () => {
  const options = {
    connection: { url: loadEnvironment().redisUrl },
    prefix: `test-${randomUUID()}`,
  };
  const queue = new Queue<RefreshJobData>('refresh', options);
  const refreshQueue = new RefreshQueue(queue);

  afterAll(async () => {
    await queue.obliterate({ force: true });
    await queue.close();
  });

  it('keeps one job per repository, and accepts it again once that job is done', async () => {
    await refreshQueue.add(['a', 'b']);
    await refreshQueue.add(['a']);
    expect(await queue.getWaitingCount()).toBe(2);

    const processed: (string | undefined)[] = [];
    const process = (job: Job<RefreshJobData>) => {
      processed.push(job.data.repositoryId);
      return Promise.resolve();
    };
    const events = new QueueEvents('refresh', options);
    await events.waitUntilReady();
    const drained = new Promise<void>((resolve) => events.once('drained', () => resolve()));
    const worker = new Worker('refresh', process, options);
    await drained;
    await worker.close();
    await events.close();
    expect(processed.sort()).toEqual(['a', 'b']);

    await refreshQueue.add(['a']);
    expect(await queue.getWaitingCount()).toBe(1);
  });

  it('schedules the daily scan once, however often the app starts', async () => {
    await refreshQueue.scheduleDailyScan();
    await refreshQueue.scheduleDailyScan();
    const schedulers = await queue.getJobSchedulers();
    expect(schedulers).toHaveLength(1);
    expect(schedulers[0]).toMatchObject({ key: DAILY_SCAN_JOB, pattern: '0 3 * * *', tz: 'UTC' });
  });
});
