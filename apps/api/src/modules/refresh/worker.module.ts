import { Module } from '@nestjs/common';
import { RefreshModule } from './refresh.module';
import { RefreshProcessor } from './refresh.processor';

/** Kept apart so scripts, or a second API process, can run without consuming jobs. */
@Module({ imports: [RefreshModule], providers: [RefreshProcessor] })
export class WorkerModule {}
