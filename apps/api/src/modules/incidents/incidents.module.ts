import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PackageExposureEntity } from '../history/entities/package-exposure.entity';
import { RepositoryEntity } from '../repositories/entities/repository.entity';
import { IncidentsController } from './incidents.controller';
import { IncidentsService } from './incidents.service';
import { KnownAttacksService } from './known-attacks.service';
import { PackagesController } from './packages.controller';

@Module({
  imports: [TypeOrmModule.forFeature([PackageExposureEntity, RepositoryEntity])],
  controllers: [IncidentsController, PackagesController],
  providers: [IncidentsService, KnownAttacksService],
})
export class IncidentsModule {}
