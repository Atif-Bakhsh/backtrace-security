import { Module } from '@nestjs/common';
import { CoreModule } from '../core.module';
import { FindingsModule } from '../modules/findings/findings.module';
import { HistoryModule } from '../modules/history/history.module';

@Module({ imports: [CoreModule, HistoryModule, FindingsModule] })
export class SeedModule {}
