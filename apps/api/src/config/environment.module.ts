import { Global, Module } from '@nestjs/common';
import { loadEnvironment } from './environment';

export const ENVIRONMENT = Symbol('ENVIRONMENT');

@Global()
@Module({
  providers: [{ provide: ENVIRONMENT, useFactory: loadEnvironment }],
  exports: [ENVIRONMENT],
})
export class EnvironmentModule {}
