import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { setupApp } from './app.setup';
import type { Environment } from './config/environment';
import { ENVIRONMENT } from './config/environment.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  setupApp(app);
  await app.listen(app.get<Environment>(ENVIRONMENT).port);
}

void bootstrap();
