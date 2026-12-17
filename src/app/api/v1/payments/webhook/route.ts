import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { logInfo, logError } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get("x-webhook-secret") || req.headers.get("stripe-signature");
    const expectedSecret = process.env.WEBHOOK_SECRET;

    if (expectedSecret && signature && !signature.includes(expectedSecret) && !req.headers.get("stripe-signature")) {
      return apiError("Invalid webhook signature", 401);
    }

    const payload = await req.json().catch(() => ({}));
    logInfo("PAYMENT_WEBHOOK_RECEIVED", {
      gateway: payload.gateway || "unknown",
      sessionId: payload.tran_id || payload.paymentID || payload.id || "unknown",
      status: payload.status || "received",
    });

    return apiSuccess({ received: true });
  } catch (err) {
    logError("PAYMENT_WEBHOOK_ERROR", { error: String(err) });
    return apiError("Webhook processing failed", 500);
  }
}
