import { HttpException, HttpStatus } from '@nestjs/common';

export type ErrorCode =
  | 'VALIDATION_FAILED'
  | 'INVALID_REPOSITORY_URL'
  | 'INVALID_VERSION_RANGE'
  | 'REPOSITORY_NOT_FOUND'
  | 'REPOSITORY_NOT_ACCESSIBLE'
  | 'REPOSITORY_LIMIT_REACHED'
  | 'ROUTE_NOT_FOUND'
  | 'RATE_LIMITED'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

/** An expected failure with a stable code and a message that is safe to show. */
export class AppError extends HttpException {
  constructor(
    readonly code: ErrorCode,
    message: string,
    status: HttpStatus,
  ) {
    super(message, status);
  }
}
