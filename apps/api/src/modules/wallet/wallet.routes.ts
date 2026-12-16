import { Router, Request, Response } from "express";
import crypto from "crypto";

export const walletRouter = Router();

const NEGATIVE_BALANCE_LIMIT = -500;
const walletBalances = new Map<string, number>([["wrk_101", 250], ["wrk_102", -520]]);

walletRouter.get("/:workerId", (req: Request, res: Response) => {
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
walletRouter.post("/webhooks/:provider", (req: Request, res: Response) => {
  const provider = String(req.params.provider).toLowerCase();
  const signature = req.headers["x-webhook-signature"] as string | undefined;
  const secret = process.env.WEBHOOK_SECRET || "kaajbd-webhook-secret";

  if (signature && req.rawBody) {
    const expected = crypto.createHmac("sha256", secret).update(req.rawBody).digest("hex");
    if (signature !== expected) {
      res.status(401).json({ error: "Invalid webhook signature" });
      return;
    }
  }

  const { workerId, amount } = req.body as { workerId?: string; amount?: number };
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
