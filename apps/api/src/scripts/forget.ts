import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { GitWorkspace } from '../modules/history/git/git-workspace';
import { RepositoryEntity } from '../modules/repositories/entities/repository.entity';
import { SeedModule } from './seed.module';

/**
 * Removes a repository with its history, findings and local git copy:
 *   pnpm --filter @backtrace/api forget <owner>/<name>
 *
 * A script and not an endpoint, because the API has no accounts and anyone could call it.
 */
async function forget([fullName]: string[]): Promise<void> {
  if (!fullName) throw new Error('Usage: pnpm --filter @backtrace/api forget <owner>/<name>');
  const app = await NestFactory.createApplicationContext(SeedModule, { logger: ['error'] });
  try {
    const repositories = app.get(DataSource).getRepository(RepositoryEntity);
    const repository = (await repositories.find()).find(
      (candidate) => candidate.fullName.toLowerCase() === fullName.toLowerCase(),
    );
    if (!repository) throw new Error(`${fullName} is not in Backtrace.`);
    if (repository.status === 'queued' || repository.status === 'indexing') {
      // A running job would write the git copy back after it was removed.
      throw new Error(`${repository.fullName} is still being read. Try again in a minute.`);
    }
    await repositories.delete(repository.id);
    await app.get(GitWorkspace, { strict: false }).remove(repository);
    console.log(`Removed ${repository.fullName}.`);
  } finally {
    await app.close();
  }
}

forget(process.argv.slice(2)).catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
