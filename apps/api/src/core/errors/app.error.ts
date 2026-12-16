export abstract class AppError extends Error {
  public readonly httpStatusCode: number;
  public readonly code: string;
  public readonly details: unknown[];

  constructor(httpStatusCode: number, code: string, message: string, details: unknown[] = []) {
    super(message);
    this.httpStatusCode = httpStatusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  constructor(message = "Validation failed", details: unknown[] = []) {
    super(400, "VALIDATION_FAILED", message, details);
  }
}

export class AuthenticationError extends AppError {
  constructor(message = "Unauthorized", code = "UNAUTHORIZED") {
    super(401, code, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Forbidden", code = "FORBIDDEN_ROLE") {
    super(403, code, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(404, "NOT_FOUND", message);
  }
}

export class ConflictError extends AppError {
  constructor(message = "Conflict") {
    super(409, "CONFLICT", message);
  }
}

export class ConcurrencyStockError extends AppError {
  constructor(message = "Insufficient stock or concurrency conflict") {
    super(409, "CONCURRENCY_STOCK_ERROR", message);
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Too many requests") {
    super(429, "RATE_LIMIT_EXCEEDED", message);
  }
}

export class UpstreamCourierError extends AppError {
  constructor(message = "Upstream courier service error") {
    super(502, "UPSTREAM_COURIER_ERROR", message);
  }
}

export class InternalServerError extends AppError {
  constructor(message = "Internal server error") {
    super(500, "INTERNAL_SERVER_ERROR", message);
  }
}
