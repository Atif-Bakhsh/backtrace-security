import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FindingEntity } from '../findings/entities/finding.entity';
import { CommitEntity } from '../history/entities/commit.entity';
import { PackageExposureEntity } from '../history/entities/package-exposure.entity';
import { HistoryModule } from '../history/history.module';
import { RefreshModule } from '../refresh/refresh.module';
import { DependencyChangesService } from './dependency-changes.service';
import { RepositoryEntity } from './entities/repository.entity';
import { PresentPackagesService } from './present-packages.service';
import { RepositoriesController } from './repositories.controller';
import { RepositoriesService } from './repositories.service';
import { RepositoryValidator } from './repository.validator';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RepositoryEntity,
      CommitEntity,
      PackageExposureEntity,
      FindingEntity,
    ]),
    RefreshModule,
    HistoryModule,
  ],
  controllers: [RepositoriesController],
  providers: [
    RepositoriesService,
    DependencyChangesService,
    PresentPackagesService,
    RepositoryValidator,
  ],
})
export class RepositoriesModule {}
