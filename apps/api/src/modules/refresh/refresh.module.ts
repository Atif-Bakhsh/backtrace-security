import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FindingsModule } from '../findings/findings.module';
import { HistoryModule } from '../history/history.module';
import { RepositoryEntity } from '../repositories/entities/repository.entity';
import { REFRESH_QUEUE, RefreshQueue } from './refresh.queue';
import { RefreshService } from './refresh.service';
import { ScansController } from './scans.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([RepositoryEntity]),
    BullModule.registerQueue({ name: REFRESH_QUEUE }),
    HistoryModule,
    FindingsModule,
  ],
  controllers: [ScansController],
  providers: [RefreshQueue, RefreshService],
  exports: [RefreshQueue, RefreshService],
})
export class RefreshModule {}
