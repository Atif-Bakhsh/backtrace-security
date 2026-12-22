import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PackageExposureEntity } from '../history/entities/package-exposure.entity';
import { RepositoryEntity } from '../repositories/entities/repository.entity';
import { IncidentsController } from './incidents.controller';
import { IncidentsService } from './incidents.service';

@Module({
  imports: [TypeOrmModule.forFeature([PackageExposureEntity, RepositoryEntity])],
  controllers: [IncidentsController],
  providers: [IncidentsService],
})
export class IncidentsModule {}
