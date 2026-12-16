import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors/app.error";
import { logger } from "../utils/logger";

export function globalErrorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  const correlationId = req.correlationId ?? null;

  // 1. ZodError -> 400 VALIDATION_FAILED
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      code: "VALIDATION_FAILED",
      message: "Request validation failed",
      details: err.errors,
      correlationId,
    });
  }

  // 2. AppError subclasses (includes ConcurrencyStockError BEFORE raw MSSQL check)
  if (err instanceof AppError) {
    return res.status(err.httpStatusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      details: err.details,
      correlationId,
    });
  }

  // 3. Raw MSSQL deadlock err.number === 1205 -> 409 CONCURRENCY_CONFLICT_RETRY
  const sqlErr = err as { number?: number; message?: string; stack?: string };
  if (sqlErr?.number === 1205) {
    return res.status(409).json({
      success: false,
      code: "CONCURRENCY_CONFLICT_RETRY",
      message: "Database deadlock detected, please retry",
      correlationId,
    });
  }

  // 4. Fallback -> 500 INTERNAL_SERVER_ERROR
  logger.error("Unhandled error", {
    correlationId,
    message: sqlErr?.message ?? String(err),
    stack: process.env.NODE_ENV === "production" ? undefined : sqlErr?.stack,
  });

  return res.status(500).json({
    success: false,
    code: "INTERNAL_SERVER_ERROR",
    message: process.env.NODE_ENV === "production" ? "Internal server error" : (sqlErr?.message ?? "Unknown error"),
    correlationId,
  });
}
