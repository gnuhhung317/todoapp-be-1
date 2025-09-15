"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomError = void 0;
exports.errorHandler = errorHandler;
exports.createValidationError = createValidationError;
exports.createNotFoundError = createNotFoundError;
exports.createConflictError = createConflictError;
exports.createUnauthorizedError = createUnauthorizedError;
exports.createForbiddenError = createForbiddenError;
exports.createInternalError = createInternalError;
exports.createRateLimitError = createRateLimitError;
class CustomError extends Error {
    statusCode;
    code;
    details;
    constructor(message, statusCode = 500, code, details) {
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
exports.CustomError = CustomError;
function errorHandler(error, req, res, next) {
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
    const errorResponse = {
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
function createValidationError(message, details) {
    return new CustomError(message, 400, 'VALIDATION_ERROR', details);
}
function createNotFoundError(resource = 'Resource') {
    return new CustomError(`${resource} not found`, 404, 'NOT_FOUND');
}
function createConflictError(message, details) {
    return new CustomError(message, 409, 'CONFLICT', details);
}
function createUnauthorizedError(message = 'Unauthorized') {
    return new CustomError(message, 401, 'UNAUTHORIZED');
}
function createForbiddenError(message = 'Forbidden') {
    return new CustomError(message, 403, 'FORBIDDEN');
}
function createInternalError(message, details) {
    return new CustomError(message, 500, 'INTERNAL_SERVER_ERROR', details);
}
function createRateLimitError() {
    return new CustomError('Rate limit exceeded', 429, 'RATE_LIMIT_EXCEEDED');
}
//# sourceMappingURL=errorHandler.js.map