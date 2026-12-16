import { Router, Request, Response, NextFunction } from "express";
import crypto from "crypto";
import sql from "mssql";
import { env } from "../../core/config/env";
import { redis } from "../../core/config/redis";
import { webhookIngestionQueue, mfsReconciliationQueue } from "../../core/config/queues";
import { getPool } from "../../database/connection";
import { AuthenticationError, ValidationError } from "../../core/errors/app.error";

export const webhooksRouter = Router();

function verifyHmacSha256(rawBody: Buffer | undefined, signatureHeader: string | undefined, secret: string): boolean {
  if (!rawBody || !signatureHeader) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const sigBuf = Buffer.from(signatureHeader);
  const expBuf = Buffer.from(expected);
  return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
}

// 1. Meta Webhook Handshake
webhooksRouter.get("/meta", (req: Request, res: Response, next: NextFunction) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === env.META_VERIFY_TOKEN && typeof challenge === "string") {
    return res.status(200).send(challenge);
  }
  return next(new AuthenticationError("Meta webhook verification failed"));
});

// 2. Meta Webhook Ingestion (< 50ms target)
webhooksRouter.post("/meta", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const signature = req.headers["x-hub-signature-256"] as string | undefined;
    if (!verifyHmacSha256(req.rawBody, signature, env.META_APP_SECRET)) {
      throw new AuthenticationError("Invalid Meta HMAC signature");
    }

    const mid = req.body?.entry?.[0]?.messaging?.[0]?.message?.mid || req.body?.entry?.[0]?.id || crypto.randomUUID();
    const dedupKey = `meta:event:${mid}`;
    const isNew = await redis.set(dedupKey, "1", "EX", 86400, "NX");

    if (isNew) {
      await webhookIngestionQueue.add("meta-event", { mid, payload: req.body });
    }

    return res.status(200).json({ status: "EVENT_RECEIVED", queued: Boolean(isNew) });
  } catch (err) {
    next(err);
  }
});

// 3. MFS SMS Android Listener Webhook
webhooksRouter.post("/mfs/sms", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const signature = req.headers["x-mfs-signature"] as string | undefined;
    const deviceId = req.headers["x-device-id"] as string | undefined;

    if (!verifyHmacSha256(req.rawBody, signature, process.env.MFS_WEBHOOK_SECRET || env.META_APP_SECRET)) {
      throw new AuthenticationError("Invalid MFS HMAC signature");
    }

    if (!deviceId || !/^dev_[a-zA-Z0-9_-]+$/.test(deviceId)) {
      throw new ValidationError("Invalid x-device-id format (expected dev_{device_name})");
    }

    await mfsReconciliationQueue.add("mfs-sms", { deviceId, payload: req.body });
    return res.status(200).json({ status: "EVENT_RECEIVED", queued: true });
  } catch (err) {
    next(err);
  }
});

// 4. Courier Status Update Webhook
webhooksRouter.post("/courier/:provider", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const provider = String(req.params.provider).toLowerCase();

    if (provider === "steadfast") {
      if (req.headers["x-courier-token"] !== (process.env.STEADFAST_TOKEN || "steadfast-dev-token")) {
        throw new AuthenticationError("Invalid Steadfast token");
      }
    } else if (provider === "pathao") {
      const sig = req.headers["x-pathao-signature"] as string | undefined;
      if (!verifyHmacSha256(req.rawBody, sig, process.env.PATHAO_SECRET || env.META_APP_SECRET)) {
        throw new AuthenticationError("Invalid Pathao signature");
      }
    } else if (provider === "redx") {
      if (req.headers["x-redx-token"] !== (process.env.REDX_TOKEN || "redx-dev-token")) {
        throw new AuthenticationError("Invalid RedX token");
      }
    } else {
      throw new ValidationError("Unsupported courier provider");
    }

    const { trackingCode, status } = req.body as { trackingCode?: string; status?: string };
    if (!trackingCode || !status) {
      throw new ValidationError("trackingCode and status are required");
    }

    const pool = await getPool();
    await pool
      .request()
      .input("TrackingCode", sql.NVarChar(100), trackingCode)
      .input("Status", sql.NVarChar(40), status)
      .query(`
        UPDATE dbo.CourierConsignments SET Status = @Status WHERE TrackingCode = @TrackingCode;
        UPDATE o SET o.Status = @Status
        FROM dbo.Orders o
        INNER JOIN dbo.CourierConsignments c ON c.OrderId = o.Id
        WHERE c.TrackingCode = @TrackingCode;
      `);

    return res.status(200).json({ status: "UPDATED", provider, trackingCode });
  } catch (err) {
    next(err);
  }
});
