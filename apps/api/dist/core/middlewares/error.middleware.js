"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.globalErrorHandler = globalErrorHandler;
const zod_1 = require("zod");
const app_error_1 = require("../errors/app.error");
const logger_1 = require("../utils/logger");
function globalErrorHandler(err, req, res, _next) {
    const correlationId = req.correlationId ?? null;
    // 1. ZodError -> 400 VALIDATION_FAILED
    if (err instanceof zod_1.ZodError) {
        return res.status(400).json({
            success: false,
            code: "VALIDATION_FAILED",
            message: "Request validation failed",
            details: err.errors,
            correlationId,
        });
    }
    // 2. AppError subclasses (includes ConcurrencyStockError BEFORE raw MSSQL check)
    if (err instanceof app_error_1.AppError) {
        return res.status(err.httpStatusCode).json({
            success: false,
            code: err.code,
            message: err.message,
            details: err.details,
            correlationId,
        });
    }
    // 3. Raw MSSQL deadlock err.number === 1205 -> 409 CONCURRENCY_CONFLICT_RETRY
    const sqlErr = err;
    if (sqlErr?.number === 1205) {
        return res.status(409).json({
            success: false,
            code: "CONCURRENCY_CONFLICT_RETRY",
            message: "Database deadlock detected, please retry",
            correlationId,
        });
    }
    // 4. Fallback -> 500 INTERNAL_SERVER_ERROR
    logger_1.logger.error("Unhandled error", {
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
