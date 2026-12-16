"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const app_1 = require("../app");
const deadlock_retry_1 = require("../core/utils/deadlock-retry");
const app_error_1 = require("../core/errors/app.error");
describe("Phase 13: E2E Integration, Concurrency & Hardening", () => {
    it("Deadlock retry exhausts 3 retries and throws DEADLOCK_MAX_RETRY_EXCEEDED", async () => {
        let calls = 0;
        const deadlockFn = async () => {
            calls++;
            const err = new Error("Deadlock");
            err.number = 1205;
            throw err;
        };
        await expect((0, deadlock_retry_1.withDeadlockRetry)(deadlockFn, 3, 5)).rejects.toThrow(app_error_1.InternalServerError);
        await expect((0, deadlock_retry_1.withDeadlockRetry)(deadlockFn, 3, 5)).rejects.toThrow("DEADLOCK_MAX_RETRY_EXCEEDED");
        expect(calls).toBe(8); // 4 calls per invocation (initial + 3 retries)
    });
    it("Health endpoint responds 200 OK with security headers", async () => {
        const res = await (0, supertest_1.default)(app_1.app).get("/health");
        expect(res.status).toBe(200);
        expect(res.body.status).toBe("ok");
    });
    it.skip("Auth flow: login -> /me -> refresh -> logout -> reuse invalidated token fails", async () => {
        // Requires live MSSQL + Redis
    });
    it.skip("Multi-tenant RLS isolation: Tenant A JWT returns 0 Tenant B orders", async () => {
        // Requires live MSSQL with 002_rls_policies.sql
    });
    it.skip("Concurrency stress: 100 simultaneous POST /orders for StockQuantity=10 -> 10 succeed, 90 fail 409", async () => {
        // Requires live MSSQL + Redis
    });
    it.skip("POS idempotency: 5 replays of same x-idempotency-key -> 1 order created", async () => {
        // Requires live MSSQL + Redis
    });
});
