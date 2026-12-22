import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { Environment } from '../../config/environment';
import { ENVIRONMENT } from '../../config/environment.module';
import { RepositoryEntity } from '../repositories/entities/repository.entity';
import { GitClient } from './git/git-client';
import { GitWorkspace } from './git/git-workspace';
import { HistoryReader } from './history.reader';
import { IndexingService } from './indexing.service';

@Module({
  imports: [TypeOrmModule.forFeature([RepositoryEntity])],
  providers: [
    IndexingService,
    {
      provide: GitClient,
      inject: [ENVIRONMENT],
      useFactory: ({ gitTimeoutMs }: Environment) => new GitClient(gitTimeoutMs),
    },
    {
      provide: GitWorkspace,
      inject: [GitClient, ENVIRONMENT],
      useFactory: (git: GitClient, { dataDir }: Environment) => new GitWorkspace(git, dataDir),
    },
    {
      provide: HistoryReader,
      inject: [GitClient, ENVIRONMENT],
      useFactory: (git: GitClient, environment: Environment) =>
        new HistoryReader(git, {
          maxCommits: environment.maxCommitsPerRepository,
          maxLockfileBytes: environment.maxLockfileBytes,
        }),
    },
  ],
  exports: [IndexingService, GitWorkspace],
})
export class HistoryModule {}
