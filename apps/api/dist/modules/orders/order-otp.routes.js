"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.orderOtpRouter = void 0;
const express_1 = require("express");
const crypto_1 = __importDefault(require("crypto"));
const mssql_1 = __importDefault(require("mssql"));
const zod_1 = require("zod");
const auth_middleware_1 = require("../../core/middlewares/auth.middleware");
const connection_1 = require("../../database/connection");
const redis_1 = require("../../core/config/redis");
const app_error_1 = require("../../core/errors/app.error");
exports.orderOtpRouter = (0, express_1.Router)();
exports.orderOtpRouter.use(auth_middleware_1.authenticateJwt, auth_middleware_1.tenantContextMiddleware);
const verifyOtpSchema = zod_1.z.object({
    otpCode: zod_1.z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
});
function sha256(value) {
    return crypto_1.default.createHash("sha256").update(value).digest("hex");
}
exports.orderOtpRouter.post("/:id/dispatch-otp", async (req, res, next) => {
    try {
        const tenantId = req.tenantId;
        const orderId = req.params.id;
        const otpCode = String(crypto_1.default.randomInt(100000, 1000000));
        const otpHash = sha256(otpCode);
        await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("OrderId", mssql_1.default.UniqueIdentifier, orderId);
            const orderRes = await request.query(`SELECT CustomerPhone FROM dbo.Orders WHERE Id = @OrderId`);
            if (!orderRes.recordset.length)
                throw new app_error_1.NotFoundError("Order not found");
            const phone = orderRes.recordset[0].CustomerPhone;
            request.input("TenantId", mssql_1.default.UniqueIdentifier, tenantId);
            request.input("Phone", mssql_1.default.NVarChar(20), phone);
            request.input("OtpHash", mssql_1.default.NVarChar(255), otpHash);
            await request.query(`
        INSERT INTO dbo.OtpVerifications (TenantId, Phone, OtpHash, Channel, ExpiresAt)
        VALUES (@TenantId, @Phone, @OtpHash, 'whatsapp', DATEADD(MINUTE, 5, SYSUTCDATETIME()))
      `);
        });
        await redis_1.redis.set(`otp:order:${orderId}`, JSON.stringify({ otpHash, attempts: 0 }), "EX", 300);
        res.json({ success: true, orderId, expiresInSec: 300, channel: "whatsapp" });
    }
    catch (err) {
        next(err);
    }
});
exports.orderOtpRouter.post("/:id/verify-otp", async (req, res, next) => {
    try {
        const { otpCode } = verifyOtpSchema.parse(req.body);
        const tenantId = req.tenantId;
        const orderId = req.params.id;
        const cacheKey = `otp:order:${orderId}`;
        const cachedRaw = await redis_1.redis.get(cacheKey);
        if (!cachedRaw)
            throw new app_error_1.AuthenticationError("OTP expired or not dispatched");
        const cached = JSON.parse(cachedRaw);
        if (cached.attempts >= 3) {
            throw new app_error_1.RateLimitError("Maximum OTP verification attempts (3) exceeded");
        }
        if (sha256(otpCode) !== cached.otpHash) {
            cached.attempts += 1;
            await redis_1.redis.set(cacheKey, JSON.stringify(cached), "EX", 300);
            if (cached.attempts >= 3) {
                throw new app_error_1.RateLimitError("Maximum OTP verification attempts (3) exceeded");
            }
            throw new app_error_1.AuthenticationError("Invalid OTP code");
        }
        await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("OrderId", mssql_1.default.UniqueIdentifier, orderId);
            await request.query(`UPDATE dbo.Orders SET Status = 'CONFIRMED' WHERE Id = @OrderId`);
        });
        await redis_1.redis.del(cacheKey);
        res.json({ success: true, orderId, status: "CONFIRMED" });
    }
    catch (err) {
        next(err);
    }
});
