"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const mssql_1 = __importDefault(require("mssql"));
const zod_1 = require("zod");
const env_1 = require("../../core/config/env");
const redis_1 = require("../../core/config/redis");
const connection_1 = require("../../database/connection");
const app_error_1 = require("../../core/errors/app.error");
const auth_middleware_1 = require("../../core/middlewares/auth.middleware");
exports.authRouter = (0, express_1.Router)();
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
});
function parseCookies(cookieHeader) {
    const cookies = {};
    if (!cookieHeader)
        return cookies;
    for (const part of cookieHeader.split(";")) {
        const [k, ...v] = part.trim().split("=");
        if (k)
            cookies[k] = decodeURIComponent(v.join("="));
    }
    return cookies;
}
exports.authRouter.post("/login", async (req, res, next) => {
    try {
        const { email, password } = loginSchema.parse(req.body);
        const pool = await (0, connection_1.getPool)();
        const result = await pool
            .request()
            .input("Email", mssql_1.default.NVarChar(150), email)
            .query(`SELECT Id, TenantId, Email, PasswordHash, Role, IsActive FROM dbo.Users WHERE Email = @Email`);
        const user = result.recordset[0];
        if (!user || !user.IsActive || !(await bcrypt_1.default.compare(password, user.PasswordHash))) {
            throw new app_error_1.AuthenticationError("Invalid email or password");
        }
        const jti = crypto_1.default.randomUUID();
        const accessToken = jsonwebtoken_1.default.sign({ sub: user.Id, tenantId: user.TenantId, role: user.Role.toUpperCase(), jti }, env_1.env.JWT_SECRET, { expiresIn: "15m" });
        const refreshJti = crypto_1.default.randomUUID();
        const refreshToken = jsonwebtoken_1.default.sign({ sub: user.Id, tenantId: user.TenantId, role: user.Role.toUpperCase(), jti: refreshJti }, env_1.env.JWT_REFRESH_SECRET, { expiresIn: "7d" });
        await redis_1.redis.set(`auth:refresh:${refreshJti}`, user.Id, "EX", 7 * 24 * 60 * 60);
        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: env_1.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });
        res.json({ success: true, accessToken });
    }
    catch (err) {
        next(err);
    }
});
exports.authRouter.post("/refresh", async (req, res, next) => {
    try {
        const cookies = parseCookies(req.headers.cookie);
        const token = cookies.refreshToken;
        if (!token)
            throw new app_error_1.AuthenticationError("Missing refresh token");
        const decoded = jsonwebtoken_1.default.verify(token, env_1.env.JWT_REFRESH_SECRET);
        const allowed = await redis_1.redis.get(`auth:refresh:${decoded.jti}`);
        if (!allowed)
            throw new app_error_1.AuthenticationError("Refresh token revoked or expired");
        // Rotate: invalidate old refresh token
        await redis_1.redis.del(`auth:refresh:${decoded.jti}`);
        const newJti = crypto_1.default.randomUUID();
        const accessToken = jsonwebtoken_1.default.sign({ sub: decoded.sub, tenantId: decoded.tenantId, role: decoded.role, jti: newJti }, env_1.env.JWT_SECRET, { expiresIn: "15m" });
        const newRefreshJti = crypto_1.default.randomUUID();
        const newRefreshToken = jsonwebtoken_1.default.sign({ sub: decoded.sub, tenantId: decoded.tenantId, role: decoded.role, jti: newRefreshJti }, env_1.env.JWT_REFRESH_SECRET, { expiresIn: "7d" });
        await redis_1.redis.set(`auth:refresh:${newRefreshJti}`, decoded.sub, "EX", 7 * 24 * 60 * 60);
        res.cookie("refreshToken", newRefreshToken, {
            httpOnly: true,
            secure: env_1.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });
        res.json({ success: true, accessToken });
    }
    catch (err) {
        next(err instanceof app_error_1.AuthenticationError ? err : new app_error_1.AuthenticationError("Invalid refresh token"));
    }
});
exports.authRouter.post("/logout", auth_middleware_1.authenticateJwt, async (req, res, next) => {
    try {
        if (req.user?.jti) {
            await redis_1.redis.set(`auth:denylist:${req.user.jti}`, "1", "EX", 15 * 60);
        }
        res.clearCookie("refreshToken");
        res.json({ success: true, message: "Logged out" });
    }
    catch (err) {
        next(err);
    }
});
exports.authRouter.get("/me", auth_middleware_1.authenticateJwt, async (req, res, next) => {
    try {
        const pool = await (0, connection_1.getPool)();
        const result = await pool
            .request()
            .input("UserId", mssql_1.default.UniqueIdentifier, req.user.sub)
            .query(`SELECT Id, TenantId, Email, Role, IsActive, CreatedAt FROM dbo.Users WHERE Id = @UserId`);
        if (!result.recordset.length)
            throw new app_error_1.AuthenticationError("User not found");
        res.json({ success: true, user: result.recordset[0] });
    }
    catch (err) {
        next(err);
    }
});
