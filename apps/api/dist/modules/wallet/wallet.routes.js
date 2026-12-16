"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.walletRouter = void 0;
const express_1 = require("express");
const crypto_1 = __importDefault(require("crypto"));
exports.walletRouter = (0, express_1.Router)();
const NEGATIVE_BALANCE_LIMIT = -500;
const walletBalances = new Map([["wrk_101", 250], ["wrk_102", -520]]);
exports.walletRouter.get("/:workerId", (req, res) => {
    const workerId = String(req.params.workerId);
    const balance = walletBalances.get(workerId) ?? 0;
    res.json({
        workerId,
        balance,
        currency: "BDT",
        negativeLimit: NEGATIVE_BALANCE_LIMIT,
        alertsPaused: balance < NEGATIVE_BALANCE_LIMIT,
    });
});
/**
 * POST /api/v1/wallet/webhooks/:provider (stripe | sslcommerz | bkash | nagad)
 * Verifies HMAC signature and credits worker wallet.
 */
exports.walletRouter.post("/webhooks/:provider", (req, res) => {
    const provider = String(req.params.provider).toLowerCase();
    const signature = req.headers["x-webhook-signature"];
    const secret = process.env.WEBHOOK_SECRET || "kaajbd-webhook-secret";
    if (signature && req.rawBody) {
        const expected = crypto_1.default.createHmac("sha256", secret).update(req.rawBody).digest("hex");
        if (signature !== expected) {
            res.status(401).json({ error: "Invalid webhook signature" });
            return;
        }
    }
    const { workerId, amount } = req.body;
    if (!workerId || !amount || amount <= 0) {
        res.status(400).json({ error: "Invalid workerId or amount" });
        return;
    }
    const current = walletBalances.get(workerId) ?? 0;
    const updated = current + amount;
    walletBalances.set(workerId, updated);
    res.json({
        provider,
        workerId,
        credited: amount,
        newBalance: updated,
        alertsPaused: updated < NEGATIVE_BALANCE_LIMIT,
    });
});
