import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { Module } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { loadEnvironment } from '../src/config/environment';
import { ENVIRONMENT } from '../src/config/environment.module';
import { OsvClient } from '../src/modules/findings/osv/osv.client';
import { demoGitDir } from '../src/modules/history/git/git-workspace';
import { RefreshQueue } from '../src/modules/refresh/refresh.queue';
import { WorkerModule } from '../src/modules/refresh/worker.module';
import { RepositoryEntity } from '../src/modules/repositories/entities/repository.entity';
import { GitFixture } from './git-fixture';

@Module({})
class NoWorkerModule {}

/** The real application on its own database, with only the network and the queue replaced. */
export async function createTestApp() {
  const base = loadEnvironment();
  const databaseUrl = await recreateDatabase(base.databaseUrl);
  const dataDir = mkdtempSync(join(tmpdir(), 'backtrace-app-'));
  const osv = { findMatches: jest.fn(), getAdvisories: jest.fn() };
  const queue = { add: jest.fn(), isBusy: jest.fn().mockResolvedValue(false) };

  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideModule(WorkerModule)
    .useModule(NoWorkerModule)
    .overrideProvider(ENVIRONMENT)
    .useValue({ ...base, databaseUrl, dataDir, maxRepositories: 5 })
    .overrideProvider(OsvClient)
    .useValue(osv)
    .overrideProvider(RefreshQueue)
    .useValue(queue)
    .compile();
  const app = module.createNestApplication<NestExpressApplication>({ logger: false });
  setupApp(app);
  const dataSource = app.get(DataSource);
  await dataSource.runMigrations();
  await app.init();

  return {
    app,
    dataSource,
    osv,
    queue,
    server: app.getHttpServer(),
    async createRepository(name: string) {
      const directory = dirname(demoGitDir(dataDir, name));
      rmSync(directory, { recursive: true, force: true });
      const git = new GitFixture(directory);
      const repositories = dataSource.getRepository(RepositoryEntity);
      const { id } = await repositories.save(
        repositories.create({ source: 'demo', owner: 'test', name }),
      );
      return { id, git, load: () => repositories.findOneByOrFail({ id }) };
    },
    async close() {
      await app.close();
      rmSync(dataDir, { recursive: true, force: true });
    },
  };
}

/** One database per Jest worker, so test files can run at the same time. */
async function recreateDatabase(baseUrl: string): Promise<string> {
  const url = new URL(baseUrl);
  const name = `backtrace_test_${process.env.JEST_WORKER_ID ?? '1'}`;
  url.pathname = '/postgres';
  const client = new Client({ connectionString: url.toString() });
  await client.connect();
  await client.query(`DROP DATABASE IF EXISTS ${name}`);
  await client.query(`CREATE DATABASE ${name}`);
  await client.end();
  url.pathname = `/${name}`;
  return url.toString();
}
