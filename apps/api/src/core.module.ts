import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { Environment } from './config/environment';
import { ENVIRONMENT, EnvironmentModule } from './config/environment.module';
import { databaseOptions } from './database/database.options';

/** Configuration, database and queue connections, shared by the API and the scripts. */
@Module({
  imports: [
    EnvironmentModule,
    TypeOrmModule.forRootAsync({
      inject: [ENVIRONMENT],
      useFactory: ({ databaseUrl }: Environment) => databaseOptions(databaseUrl),
    }),
    BullModule.forRootAsync({
      inject: [ENVIRONMENT],
      useFactory: ({ redisUrl }: Environment) => ({
        connection: { url: redisUrl },
        prefix: 'backtrace',
      }),
    }),
  ],
})
export class CoreModule {}
