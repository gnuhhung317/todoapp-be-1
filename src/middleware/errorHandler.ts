import { Request, Response, NextFunction } from 'express';

export interface ApiError extends Error {
  statusCode?: number;
  code?: string;
  details?: unknown;
}

export class CustomError extends Error implements ApiError {
  public statusCode: number;
  public code?: string;
  public details?: unknown;

  constructor(message: string, statusCode: number = 500, code?: string, details?: unknown) {
    super(message);
    this.name = 'CustomError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    
    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, CustomError);
    }
  }
}

export function errorHandler(
  error: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Log error for debugging
  console.error('Error:', {
    message: error.message,
    stack: error.stack,
    statusCode: error.statusCode,
    code: error.code,
    url: req.url,
    method: req.method,
    body: req.body,
    params: req.params,
    query: req.query
  });

  // Determine status code
  const statusCode = error.statusCode || 500;

  // Determine error code
  const errorCode = error.code || (statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'CLIENT_ERROR');

  // Determine if we should show error details
  const isProduction = process.env.NODE_ENV === 'production';
  const shouldShowDetails = !isProduction || statusCode < 500;

  // Prepare error response
  const errorResponse: {
    error: string;
    code: string;
    message: string;
    details?: unknown;
    stack?: string;
  } = {
    error: statusCode >= 500 ? 'Internal Server Error' : 'Bad Request',
    code: errorCode,
    message: shouldShowDetails ? error.message : 'An error occurred'
  };

  // Add details in development or for client errors
  if (shouldShowDetails && error.details) {
    errorResponse.details = error.details;
  }

  // Add stack trace in development
  if (!isProduction && error.stack) {
    errorResponse.stack = error.stack;
  }

  res.status(statusCode).json(errorResponse);
}

// Helper functions for creating common errors
export function createValidationError(message: string, details?: unknown): CustomError {
  return new CustomError(message, 400, 'VALIDATION_ERROR', details);
}

export function createNotFoundError(resource: string = 'Resource'): CustomError {
  return new CustomError(`${resource} not found`, 404, 'NOT_FOUND');
}

export function createConflictError(message: string, details?: unknown): CustomError {
  return new CustomError(message, 409, 'CONFLICT', details);
}

export function createUnauthorizedError(message: string = 'Unauthorized'): CustomError {
  return new CustomError(message, 401, 'UNAUTHORIZED');
}

export function createForbiddenError(message: string = 'Forbidden'): CustomError {
  return new CustomError(message, 403, 'FORBIDDEN');
}

export function createInternalError(message: string, details?: unknown): CustomError {
  return new CustomError(message, 500, 'INTERNAL_SERVER_ERROR', details);
}

export function createRateLimitError(): CustomError {
  return new CustomError('Rate limit exceeded', 429, 'RATE_LIMIT_EXCEEDED');
}