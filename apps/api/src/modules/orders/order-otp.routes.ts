import { Router, Request, Response, NextFunction } from "express";
import crypto from "crypto";
import sql from "mssql";
import { z } from "zod";
import { authenticateJwt, tenantContextMiddleware } from "../../core/middlewares/auth.middleware";
import { withTenantContext } from "../../database/connection";
import { redis } from "../../core/config/redis";
import { AuthenticationError, NotFoundError, RateLimitError } from "../../core/errors/app.error";

export const orderOtpRouter = Router();

orderOtpRouter.use(authenticateJwt, tenantContextMiddleware);

const verifyOtpSchema = z.object({
  otpCode: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
});

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

orderOtpRouter.post("/:id/dispatch-otp", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenantId = req.tenantId!;
    const orderId = req.params.id;
    const otpCode = String(crypto.randomInt(100000, 1000000));
    const otpHash = sha256(otpCode);

    await withTenantContext(tenantId, async (request) => {
      request.input("OrderId", sql.UniqueIdentifier, orderId);
      const orderRes = await request.query(`SELECT CustomerPhone FROM dbo.Orders WHERE Id = @OrderId`);
      if (!orderRes.recordset.length) throw new NotFoundError("Order not found");

      const phone = orderRes.recordset[0].CustomerPhone;
      request.input("TenantId", sql.UniqueIdentifier, tenantId);
      request.input("Phone", sql.NVarChar(20), phone);
      request.input("OtpHash", sql.NVarChar(255), otpHash);
      await request.query(`
        INSERT INTO dbo.OtpVerifications (TenantId, Phone, OtpHash, Channel, ExpiresAt)
        VALUES (@TenantId, @Phone, @OtpHash, 'whatsapp', DATEADD(MINUTE, 5, SYSUTCDATETIME()))
      `);
    });

    await redis.set(
      `otp:order:${orderId}`,
      JSON.stringify({ otpHash, attempts: 0 }),
      "EX",
      300
    );

    res.json({ success: true, orderId, expiresInSec: 300, channel: "whatsapp" });
  } catch (err) {
    next(err);
  }
});

orderOtpRouter.post("/:id/verify-otp", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { otpCode } = verifyOtpSchema.parse(req.body);
    const tenantId = req.tenantId!;
    const orderId = req.params.id;
    const cacheKey = `otp:order:${orderId}`;

    const cachedRaw = await redis.get(cacheKey);
    if (!cachedRaw) throw new AuthenticationError("OTP expired or not dispatched");

    const cached = JSON.parse(cachedRaw) as { otpHash: string; attempts: number };
    if (cached.attempts >= 3) {
      throw new RateLimitError("Maximum OTP verification attempts (3) exceeded");
    }

    if (sha256(otpCode) !== cached.otpHash) {
      cached.attempts += 1;
      await redis.set(cacheKey, JSON.stringify(cached), "EX", 300);
      if (cached.attempts >= 3) {
        throw new RateLimitError("Maximum OTP verification attempts (3) exceeded");
      }
      throw new AuthenticationError("Invalid OTP code");
    }

    await withTenantContext(tenantId, async (request) => {
      request.input("OrderId", sql.UniqueIdentifier, orderId);
      await request.query(`UPDATE dbo.Orders SET Status = 'CONFIRMED' WHERE Id = @OrderId`);
    });

    await redis.del(cacheKey);
    res.json({ success: true, orderId, status: "CONFIRMED" });
  } catch (err) {
    next(err);
  }
});
