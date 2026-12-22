import { HttpStatus, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppError } from './common/errors/app-error';
import type { Environment } from './config/environment';
import { ENVIRONMENT } from './config/environment.module';

/** Shared by main.ts and the HTTP tests, so tests exercise the real configuration. */
export function setupApp(app: NestExpressApplication): void {
  const { trustedProxies } = app.get<Environment>(ENVIRONMENT);
  app.set('trust proxy', trustedProxies);
  app.use(helmet());
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      stopAtFirstError: true,
      exceptionFactory: ([error]) =>
        new AppError(
          'VALIDATION_FAILED',
          Object.values(error?.constraints ?? {})[0] ?? 'The request is not valid.',
          HttpStatus.BAD_REQUEST,
        ),
    }),
  );
  app.enableShutdownHooks();

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Backtrace API')
      .setDescription('Find out whether a compromised npm package ever reached your code.')
      .setVersion('1.0')
      .build(),
  );
  SwaggerModule.setup('api/docs', app, document);
}
