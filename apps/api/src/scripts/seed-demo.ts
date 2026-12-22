import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import type { Environment } from '../config/environment';
import { ENVIRONMENT } from '../config/environment.module';
import { AdvisoryScanService } from '../modules/findings/advisory-scan.service';
import { IndexingService } from '../modules/history/indexing.service';
import { RepositoryEntity } from '../modules/repositories/entities/repository.entity';
import { DEMO_STORIES, type DemoStory } from './demo/demo-stories';
import { writeDemoRepository } from './demo/write-demo-repository';
import { SeedModule } from './seed.module';

/** Creates the sample repositories and indexes them. Safe to run again. */
async function seed(): Promise<void> {
  const logger = new Logger('Seed');
  const app = await NestFactory.createApplicationContext(SeedModule, {
    logger: ['log', 'warn', 'error'],
  });
  const { dataDir } = app.get<Environment>(ENVIRONMENT);
  const repositories = app.get(DataSource).getRepository(RepositoryEntity);
  const indexing = app.get(IndexingService, { strict: false });
  const advisoryScan = app.get(AdvisoryScanService, { strict: false });

  const seedStory = async (story: DemoStory) => {
    writeDemoRepository(dataDir, story);
    const target = { source: 'demo', owner: 'demo', name: story.name } as const;
    const repository =
      (await repositories.findOneBy(target)) ??
      (await repositories.save(repositories.create(target)));
    await indexing.index(repository);
    await advisoryScan.scan(repository.id).catch((error: Error) => {
      logger.warn(`Skipped the advisory check for ${repository.fullName}: ${error.message}`);
    });
  };

  try {
    await Promise.all(DEMO_STORIES.map((story) => seedStory(story)));
  } finally {
    await app.close();
  }
}

void seed();
