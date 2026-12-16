"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withDeadlockRetry = withDeadlockRetry;
const app_error_1 = require("../errors/app.error");
async function withDeadlockRetry(fn, maxRetries = 3, baseDelayMs = 50) {
    let attempt = 0;
    while (true) {
        try {
            return await fn();
        }
        catch (err) {
            const sqlErr = err;
            const isDeadlock = sqlErr?.number === 1205 || sqlErr?.code === "EREQUEST";
            if (!isDeadlock) {
                throw err;
            }
            if (attempt >= maxRetries) {
                throw new app_error_1.InternalServerError("DEADLOCK_MAX_RETRY_EXCEEDED");
            }
            attempt++;
            const jitter = Math.floor(Math.random() * 50);
            const delay = baseDelayMs * Math.pow(2, attempt - 1) + jitter;
            await new Promise((resolve) => setTimeout(resolve, delay));
        }
    }
}
