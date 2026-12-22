import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ErrorFilter } from './common/errors/error.filter';
import { CoreModule } from './core.module';
import { FindingsModule } from './modules/findings/findings.module';
import { HealthController } from './modules/health/health.controller';
import { IncidentsModule } from './modules/incidents/incidents.module';
import { WorkerModule } from './modules/refresh/worker.module';
import { RepositoriesModule } from './modules/repositories/repositories.module';

@Module({
  imports: [
    CoreModule,
    ThrottlerModule.forRoot([{ limit: 300, ttl: 60_000 }]),
    RepositoriesModule,
    IncidentsModule,
    FindingsModule,
    WorkerModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: ErrorFilter },
  ],
})
export class AppModule {}
