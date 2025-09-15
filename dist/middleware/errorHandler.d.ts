import { Request, Response, NextFunction } from 'express';
export interface ApiError extends Error {
    statusCode?: number;
    code?: string;
    details?: unknown;
}
export declare class CustomError extends Error implements ApiError {
    statusCode: number;
    code?: string;
    details?: unknown;
    constructor(message: string, statusCode?: number, code?: string, details?: unknown);
}
export declare function errorHandler(error: ApiError, req: Request, res: Response, next: NextFunction): void;
export declare function createValidationError(message: string, details?: unknown): CustomError;
export declare function createNotFoundError(resource?: string): CustomError;
export declare function createConflictError(message: string, details?: unknown): CustomError;
export declare function createUnauthorizedError(message?: string): CustomError;
export declare function createForbiddenError(message?: string): CustomError;
export declare function createInternalError(message: string, details?: unknown): CustomError;
export declare function createRateLimitError(): CustomError;
//# sourceMappingURL=errorHandler.d.ts.map