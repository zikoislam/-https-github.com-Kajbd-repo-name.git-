"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminAuthRouter = void 0;
const express_1 = require("express");
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const zod_1 = require("zod");
const security_middleware_1 = require("../../core/middlewares/security.middleware");
const audit_log_service_1 = require("../../core/services/audit-log.service");
const totp_util_1 = require("./totp.util");
exports.adminAuthRouter = (0, express_1.Router)();
const adminLoginLimiter = (0, security_middleware_1.createRateLimiter)({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Strict 5 attempts per 15 min
    keyPrefix: "admin_login",
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(8),
    totpCode: zod_1.z.string().length(6).optional(),
});
// Default admin seed for local/dev; in production load from DB + env
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@kaajbd.com";
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || bcrypt_1.default.hashSync(process.env.ADMIN_PASSWORD || "Admin@123456", 10);
const ADMIN_TOTP_SECRET = process.env.ADMIN_TOTP_SECRET || "";
const JWT_SECRET = process.env.JWT_SECRET || "kaajbd-dev-secret-change-in-prod";
exports.adminAuthRouter.post("/login", adminLoginLimiter, async (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const userAgent = req.headers["user-agent"] || "unknown";
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
        (0, audit_log_service_1.logAuditEvent)({
            actorId: "unknown",
            actorRole: "admin",
            action: "ADMIN_LOGIN_VALIDATION_FAILED",
            status: "FAILURE",
            ip,
            userAgent,
        });
        res.status(400).json({ error: "Invalid credentials format" });
        return;
    }
    const { email, password, totpCode } = parsed.data;
    const isEmailMatch = email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    const isPasswordMatch = isEmailMatch && (await bcrypt_1.default.compare(password, ADMIN_PASSWORD_HASH));
    if (!isEmailMatch || !isPasswordMatch) {
        (0, audit_log_service_1.logAuditEvent)({
            actorId: email,
            actorRole: "admin",
            action: "ADMIN_LOGIN_FAILED",
            status: "FAILURE",
            ip,
            userAgent,
        });
        res.status(401).json({ error: "Invalid email or password" });
        return;
    }
    // Enforce 2FA if TOTP secret is configured
    if (ADMIN_TOTP_SECRET) {
        if (!totpCode || !(0, totp_util_1.verifyTotpCode)(ADMIN_TOTP_SECRET, totpCode)) {
            (0, audit_log_service_1.logAuditEvent)({
                actorId: email,
                actorRole: "admin",
                action: "ADMIN_2FA_FAILED",
                status: "FAILURE",
                ip,
                userAgent,
            });
            res.status(401).json({ error: "Invalid or missing 2FA TOTP code", requires2FA: true });
            return;
        }
    }
    const accessToken = jsonwebtoken_1.default.sign({ sub: "admin-root", email, role: "admin" }, JWT_SECRET, {
        expiresIn: "15m",
    });
    const refreshToken = jsonwebtoken_1.default.sign({ sub: "admin-root", type: "refresh" }, JWT_SECRET, {
        expiresIn: "7d",
    });
    res.cookie("kaajbd_admin_refresh", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    (0, audit_log_service_1.logAuditEvent)({
        actorId: email,
        actorRole: "admin",
        action: "ADMIN_LOGIN_SUCCESS",
        status: "SUCCESS",
        ip,
        userAgent,
    });
    res.json({
        accessToken,
        expiresIn: 900,
        role: "admin",
        twoFactorEnabled: Boolean(ADMIN_TOTP_SECRET),
    });
});
exports.adminAuthRouter.post("/setup-2fa", (_req, res) => {
    const secret = (0, totp_util_1.generateTotpSecret)();
    const otpauthUrl = `otpauth://totp/KaajBD%20Admin:${encodeURIComponent(ADMIN_EMAIL)}?secret=${secret}&issuer=KaajBD`;
    res.json({ secret, otpauthUrl });
});
exports.adminAuthRouter.get("/audit-logs", (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
        res.status(401).json({ error: "Unauthorized" });
        return;
    }
    try {
        const payload = jsonwebtoken_1.default.verify(authHeader.slice(7), JWT_SECRET);
        if (payload.role !== "admin") {
            res.status(403).json({ error: "Forbidden: Admin role required" });
            return;
        }
        res.json({ logs: (0, audit_log_service_1.getRecentAuditLogs)(50) });
    }
    catch {
        res.status(401).json({ error: "Invalid or expired token" });
    }
});
