"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.webhooksRouter = void 0;
const express_1 = require("express");
const crypto_1 = __importDefault(require("crypto"));
const mssql_1 = __importDefault(require("mssql"));
const env_1 = require("../../core/config/env");
const redis_1 = require("../../core/config/redis");
const queues_1 = require("../../core/config/queues");
const connection_1 = require("../../database/connection");
const app_error_1 = require("../../core/errors/app.error");
exports.webhooksRouter = (0, express_1.Router)();
function verifyHmacSha256(rawBody, signatureHeader, secret) {
    if (!rawBody || !signatureHeader)
        return false;
    const expected = "sha256=" + crypto_1.default.createHmac("sha256", secret).update(rawBody).digest("hex");
    const sigBuf = Buffer.from(signatureHeader);
    const expBuf = Buffer.from(expected);
    return sigBuf.length === expBuf.length && crypto_1.default.timingSafeEqual(sigBuf, expBuf);
}
// 1. Meta Webhook Handshake
exports.webhooksRouter.get("/meta", (req, res, next) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    if (mode === "subscribe" && token === env_1.env.META_VERIFY_TOKEN && typeof challenge === "string") {
        return res.status(200).send(challenge);
    }
    return next(new app_error_1.AuthenticationError("Meta webhook verification failed"));
});
// 2. Meta Webhook Ingestion (< 50ms target)
exports.webhooksRouter.post("/meta", async (req, res, next) => {
    try {
        const signature = req.headers["x-hub-signature-256"];
        if (!verifyHmacSha256(req.rawBody, signature, env_1.env.META_APP_SECRET)) {
            throw new app_error_1.AuthenticationError("Invalid Meta HMAC signature");
        }
        const mid = req.body?.entry?.[0]?.messaging?.[0]?.message?.mid || req.body?.entry?.[0]?.id || crypto_1.default.randomUUID();
        const dedupKey = `meta:event:${mid}`;
        const isNew = await redis_1.redis.set(dedupKey, "1", "EX", 86400, "NX");
        if (isNew) {
            await queues_1.webhookIngestionQueue.add("meta-event", { mid, payload: req.body });
        }
        return res.status(200).json({ status: "EVENT_RECEIVED", queued: Boolean(isNew) });
    }
    catch (err) {
        next(err);
    }
});
// 3. MFS SMS Android Listener Webhook
exports.webhooksRouter.post("/mfs/sms", async (req, res, next) => {
    try {
        const signature = req.headers["x-mfs-signature"];
        const deviceId = req.headers["x-device-id"];
        if (!verifyHmacSha256(req.rawBody, signature, process.env.MFS_WEBHOOK_SECRET || env_1.env.META_APP_SECRET)) {
            throw new app_error_1.AuthenticationError("Invalid MFS HMAC signature");
        }
        if (!deviceId || !/^dev_[a-zA-Z0-9_-]+$/.test(deviceId)) {
            throw new app_error_1.ValidationError("Invalid x-device-id format (expected dev_{device_name})");
        }
        await queues_1.mfsReconciliationQueue.add("mfs-sms", { deviceId, payload: req.body });
        return res.status(200).json({ status: "EVENT_RECEIVED", queued: true });
    }
    catch (err) {
        next(err);
    }
});
// 4. Courier Status Update Webhook
exports.webhooksRouter.post("/courier/:provider", async (req, res, next) => {
    try {
        const provider = String(req.params.provider).toLowerCase();
        if (provider === "steadfast") {
            if (req.headers["x-courier-token"] !== (process.env.STEADFAST_TOKEN || "steadfast-dev-token")) {
                throw new app_error_1.AuthenticationError("Invalid Steadfast token");
            }
        }
        else if (provider === "pathao") {
            const sig = req.headers["x-pathao-signature"];
            if (!verifyHmacSha256(req.rawBody, sig, process.env.PATHAO_SECRET || env_1.env.META_APP_SECRET)) {
                throw new app_error_1.AuthenticationError("Invalid Pathao signature");
            }
        }
        else if (provider === "redx") {
            if (req.headers["x-redx-token"] !== (process.env.REDX_TOKEN || "redx-dev-token")) {
                throw new app_error_1.AuthenticationError("Invalid RedX token");
            }
        }
        else {
            throw new app_error_1.ValidationError("Unsupported courier provider");
        }
        const { trackingCode, status } = req.body;
        if (!trackingCode || !status) {
            throw new app_error_1.ValidationError("trackingCode and status are required");
        }
        const pool = await (0, connection_1.getPool)();
        await pool
            .request()
            .input("TrackingCode", mssql_1.default.NVarChar(100), trackingCode)
            .input("Status", mssql_1.default.NVarChar(40), status)
            .query(`
        UPDATE dbo.CourierConsignments SET Status = @Status WHERE TrackingCode = @TrackingCode;
        UPDATE o SET o.Status = @Status
        FROM dbo.Orders o
        INNER JOIN dbo.CourierConsignments c ON c.OrderId = o.Id
        WHERE c.TrackingCode = @TrackingCode;
      `);
        return res.status(200).json({ status: "UPDATED", provider, trackingCode });
    }
    catch (err) {
        next(err);
    }
});
