import { Router, Request, Response, NextFunction } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import sql from "mssql";
import { z } from "zod";
import { env } from "../../core/config/env";
import { redis } from "../../core/config/redis";
import { getPool } from "../../database/connection";
import { AuthenticationError } from "../../core/errors/app.error";
import { authenticateJwt } from "../../core/middlewares/auth.middleware";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

function parseCookies(cookieHeader?: string): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k) cookies[k] = decodeURIComponent(v.join("="));
  }
  return cookies;
}

authRouter.post("/login", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const pool = await getPool();
    const result = await pool
      .request()
      .input("Email", sql.NVarChar(150), email)
      .query(`SELECT Id, TenantId, Email, PasswordHash, Role, IsActive FROM dbo.Users WHERE Email = @Email`);

    const user = result.recordset[0];
    if (!user || !user.IsActive || !(await bcrypt.compare(password, user.PasswordHash))) {
      throw new AuthenticationError("Invalid email or password");
    }

    const jti = crypto.randomUUID();
    const accessToken = jwt.sign(
      { sub: user.Id, tenantId: user.TenantId, role: user.Role.toUpperCase(), jti },
      env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    const refreshJti = crypto.randomUUID();
    const refreshToken = jwt.sign(
      { sub: user.Id, tenantId: user.TenantId, role: user.Role.toUpperCase(), jti: refreshJti },
      env.JWT_REFRESH_SECRET,
      { expiresIn: "7d" }
    );

    await redis.set(`auth:refresh:${refreshJti}`, user.Id, "EX", 7 * 24 * 60 * 60);

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ success: true, accessToken });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/refresh", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies.refreshToken;
    if (!token) throw new AuthenticationError("Missing refresh token");

    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET) as {
      sub: string;
      tenantId: string;
      role: string;
      jti: string;
    };

    const allowed = await redis.get(`auth:refresh:${decoded.jti}`);
    if (!allowed) throw new AuthenticationError("Refresh token revoked or expired");

    // Rotate: invalidate old refresh token
    await redis.del(`auth:refresh:${decoded.jti}`);

    const newJti = crypto.randomUUID();
    const accessToken = jwt.sign(
      { sub: decoded.sub, tenantId: decoded.tenantId, role: decoded.role, jti: newJti },
      env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    const newRefreshJti = crypto.randomUUID();
    const newRefreshToken = jwt.sign(
      { sub: decoded.sub, tenantId: decoded.tenantId, role: decoded.role, jti: newRefreshJti },
      env.JWT_REFRESH_SECRET,
      { expiresIn: "7d" }
    );

    await redis.set(`auth:refresh:${newRefreshJti}`, decoded.sub, "EX", 7 * 24 * 60 * 60);

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ success: true, accessToken });
  } catch (err) {
    next(err instanceof AuthenticationError ? err : new AuthenticationError("Invalid refresh token"));
  }
});

authRouter.post("/logout", authenticateJwt, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (req.user?.jti) {
      await redis.set(`auth:denylist:${req.user.jti}`, "1", "EX", 15 * 60);
    }
    res.clearCookie("refreshToken");
    res.json({ success: true, message: "Logged out" });
  } catch (err) {
    next(err);
  }
});

authRouter.get("/me", authenticateJwt, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input("UserId", sql.UniqueIdentifier, req.user!.sub)
      .query(`SELECT Id, TenantId, Email, Role, IsActive, CreatedAt FROM dbo.Users WHERE Id = @UserId`);

    if (!result.recordset.length) throw new AuthenticationError("User not found");
    res.json({ success: true, user: result.recordset[0] });
  } catch (err) {
    next(err);
  }
});
