"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InternalServerError = exports.UpstreamCourierError = exports.RateLimitError = exports.ConcurrencyStockError = exports.ConflictError = exports.NotFoundError = exports.ForbiddenError = exports.AuthenticationError = exports.ValidationError = exports.AppError = void 0;
class AppError extends Error {
    httpStatusCode;
    code;
    details;
    constructor(httpStatusCode, code, message, details = []) {
        super(message);
        this.httpStatusCode = httpStatusCode;
        this.code = code;
        this.details = details;
        Object.setPrototypeOf(this, new.target.prototype);
    }
}
exports.AppError = AppError;
class ValidationError extends AppError {
    constructor(message = "Validation failed", details = []) {
        super(400, "VALIDATION_FAILED", message, details);
    }
}
exports.ValidationError = ValidationError;
class AuthenticationError extends AppError {
    constructor(message = "Unauthorized", code = "UNAUTHORIZED") {
        super(401, code, message);
    }
}
exports.AuthenticationError = AuthenticationError;
class ForbiddenError extends AppError {
    constructor(message = "Forbidden", code = "FORBIDDEN_ROLE") {
        super(403, code, message);
    }
}
exports.ForbiddenError = ForbiddenError;
class NotFoundError extends AppError {
    constructor(message = "Resource not found") {
        super(404, "NOT_FOUND", message);
    }
}
exports.NotFoundError = NotFoundError;
class ConflictError extends AppError {
    constructor(message = "Conflict") {
        super(409, "CONFLICT", message);
    }
}
exports.ConflictError = ConflictError;
class ConcurrencyStockError extends AppError {
    constructor(message = "Insufficient stock or concurrency conflict") {
        super(409, "CONCURRENCY_STOCK_ERROR", message);
    }
}
exports.ConcurrencyStockError = ConcurrencyStockError;
class RateLimitError extends AppError {
    constructor(message = "Too many requests") {
        super(429, "RATE_LIMIT_EXCEEDED", message);
    }
}
exports.RateLimitError = RateLimitError;
class UpstreamCourierError extends AppError {
    constructor(message = "Upstream courier service error") {
        super(502, "UPSTREAM_COURIER_ERROR", message);
    }
}
exports.UpstreamCourierError = UpstreamCourierError;
class InternalServerError extends AppError {
    constructor(message = "Internal server error") {
        super(500, "INTERNAL_SERVER_ERROR", message);
    }
}
exports.InternalServerError = InternalServerError;
