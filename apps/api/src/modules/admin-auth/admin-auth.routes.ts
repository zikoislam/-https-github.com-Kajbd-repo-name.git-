import { Router, Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { createRateLimiter } from "../../core/middlewares/security.middleware";
import { getRecentAuditLogs, logAuditEvent } from "../../core/services/audit-log.service";
import { generateTotpSecret, verifyTotpCode } from "./totp.util";

export const adminAuthRouter = Router();

const adminLoginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Strict 5 attempts per 15 min
  keyPrefix: "admin_login",
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  totpCode: z.string().length(6).optional(),
});

// Default admin seed for local/dev; in production load from DB + env
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@kaajbd.com";
const ADMIN_PASSWORD_HASH =
  process.env.ADMIN_PASSWORD_HASH || bcrypt.hashSync(process.env.ADMIN_PASSWORD || "Admin@123456", 10);
const ADMIN_TOTP_SECRET = process.env.ADMIN_TOTP_SECRET || "";
const JWT_SECRET = process.env.JWT_SECRET || "kaajbd-dev-secret-change-in-prod";

adminAuthRouter.post("/login", adminLoginLimiter, async (req: Request, res: Response) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const userAgent = req.headers["user-agent"] || "unknown";

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    logAuditEvent({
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
  const isPasswordMatch = isEmailMatch && (await bcrypt.compare(password, ADMIN_PASSWORD_HASH));

  if (!isEmailMatch || !isPasswordMatch) {
    logAuditEvent({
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
    if (!totpCode || !verifyTotpCode(ADMIN_TOTP_SECRET, totpCode)) {
      logAuditEvent({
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

  const accessToken = jwt.sign({ sub: "admin-root", email, role: "admin" }, JWT_SECRET, {
    expiresIn: "15m",
  });
  const refreshToken = jwt.sign({ sub: "admin-root", type: "refresh" }, JWT_SECRET, {
    expiresIn: "7d",
  });

  res.cookie("kaajbd_admin_refresh", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  logAuditEvent({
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

adminAuthRouter.post("/setup-2fa", (_req: Request, res: Response) => {
  const secret = generateTotpSecret();
  const otpauthUrl = `otpauth://totp/KaajBD%20Admin:${encodeURIComponent(ADMIN_EMAIL)}?secret=${secret}&issuer=KaajBD`;
  res.json({ secret, otpauthUrl });
});

adminAuthRouter.get("/audit-logs", (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const payload = jwt.verify(authHeader.slice(7), JWT_SECRET) as { role?: string };
    if (payload.role !== "admin") {
      res.status(403).json({ error: "Forbidden: Admin role required" });
      return;
    }
    res.json({ logs: getRecentAuditLogs(50) });
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
});
