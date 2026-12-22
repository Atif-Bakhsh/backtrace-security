import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { AppError, type ErrorCode } from './app-error';

const FRAMEWORK_CODES: Partial<Record<number, ErrorCode>> = {
  [HttpStatus.BAD_REQUEST]: 'VALIDATION_FAILED',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'VALIDATION_FAILED',
  [HttpStatus.NOT_FOUND]: 'ROUTE_NOT_FOUND',
  [HttpStatus.TOO_MANY_REQUESTS]: 'RATE_LIMITED',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'SERVICE_UNAVAILABLE',
};

@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const { statusCode, code, message } = this.describe(error);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(statusCode)
      .json({ statusCode, code, message });
  }

  private describe(error: unknown): { statusCode: number; code: ErrorCode; message: string } {
    if (error instanceof AppError) {
      return { statusCode: error.getStatus(), code: error.code, message: error.message };
    }
    if (error instanceof HttpException || isBodyParserError(error)) {
      const statusCode = error instanceof HttpException ? error.getStatus() : error.status;
      const code = FRAMEWORK_CODES[statusCode];
      if (code === 'RATE_LIMITED') {
        return { statusCode, code, message: 'Too many requests. Wait a minute and try again.' };
      }
      if (code) return { statusCode, code, message: error.message };
    }
    this.logger.error(error instanceof Error ? error.stack : error);
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on our side.',
    };
  }
}

/** Express reports malformed and oversized bodies with its own error type. */
function isBodyParserError(error: unknown): error is Error & { status: number } {
  return error instanceof Error && 'type' in error && 'status' in error && 'expose' in error;
}
