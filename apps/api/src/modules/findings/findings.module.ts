import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RepositoryEntity } from '../repositories/entities/repository.entity';
import { AdvisoryScanService } from './advisory-scan.service';
import { FindingEntity } from './entities/finding.entity';
import { FindingsController } from './findings.controller';
import { FindingsService } from './findings.service';
import { OsvClient } from './osv/osv.client';

@Module({
  imports: [TypeOrmModule.forFeature([FindingEntity, RepositoryEntity])],
  controllers: [FindingsController],
  providers: [FindingsService, AdvisoryScanService, OsvClient],
  exports: [AdvisoryScanService],
})
export class FindingsModule {}
