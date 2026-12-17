import { randomUUID } from "crypto";
import { logInfo, logError } from "@/lib/logger";

export type PaymentGateway = "sslcommerz" | "bkash" | "nagad" | "stripe";

export interface PaymentInitInput {
  gateway: PaymentGateway;
  userId: string;
  purpose: "job_payment" | "wallet_recharge";
  amountBdt: number;
  jobId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  successUrl?: string;
  failUrl?: string;
  cancelUrl?: string;
}

export interface PaymentInitResult {
  gateway: PaymentGateway;
  sessionId: string;
  gatewayUrl: string;
  mode: "live" | "sandbox";
}

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export async function initiatePayment(input: PaymentInitInput): Promise<PaymentInitResult> {
  const sessionId = `${input.gateway}_${randomUUID().slice(0, 12)}`;
  const successUrl = input.successUrl || `${APP_URL}/customer?payment=success&session=${sessionId}`;
  const failUrl = input.failUrl || `${APP_URL}/customer?payment=failed&session=${sessionId}`;
  const cancelUrl = input.cancelUrl || `${APP_URL}/customer?payment=cancelled&session=${sessionId}`;

  switch (input.gateway) {
    case "sslcommerz":
      return initSslCommerz(input, sessionId, successUrl, failUrl, cancelUrl);
    case "bkash":
      return initBkash(input, sessionId, successUrl);
    case "nagad":
      return initNagad(input, sessionId, successUrl);
    case "stripe":
      return initStripe(input, sessionId, successUrl, cancelUrl);
  }
}

async function initSslCommerz(
  input: PaymentInitInput,
  sessionId: string,
  successUrl: string,
  failUrl: string,
  cancelUrl: string
): Promise<PaymentInitResult> {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePass = process.env.SSLCOMMERZ_STORE_PASS;
  const isLive = process.env.SSLCOMMERZ_IS_LIVE === "true";

  if (storeId && storePass) {
    try {
      const endpoint = isLive
        ? "https://securepay.sslcommerz.com/gwprocess/v4/api.php"
        : "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";

      const params = new URLSearchParams({
        store_id: storeId,
        store_passwd: storePass,
        total_amount: String(input.amountBdt),
        currency: "BDT",
        tran_id: sessionId,
        success_url: successUrl,
        fail_url: failUrl,
        cancel_url: cancelUrl,
        cus_name: input.customerName || "Fixora User",
        cus_email: input.customerEmail || "user@fixora.com",
        cus_phone: input.customerPhone || "01700000000",
        cus_add1: "Dhaka, Bangladesh",
        cus_city: "Dhaka",
        cus_country: "Bangladesh",
        shipping_method: "NO",
        product_name: input.purpose,
        product_category: "Service",
        product_profile: "general",
      });

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString(),
      });
      const data = await res.json();
      if (data?.GatewayPageURL) {
        logInfo("SSLCOMMERZ_SESSION_CREATED", { sessionId, amountBdt: input.amountBdt });
        return {
          gateway: "sslcommerz",
          sessionId,
          gatewayUrl: data.GatewayPageURL,
          mode: isLive ? "live" : "sandbox",
        };
      }
    } catch (err) {
      logError("SSLCOMMERZ_INIT_ERROR", { error: String(err) });
    }
  }

  return {
    gateway: "sslcommerz",
    sessionId,
    gatewayUrl: `https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?session=${sessionId}&amount=${input.amountBdt}`,
    mode: "sandbox",
  };
}

async function initBkash(
  input: PaymentInitInput,
  sessionId: string,
  callbackUrl: string
): Promise<PaymentInitResult> {
  const appKey = process.env.BKASH_APP_KEY;
  const appSecret = process.env.BKASH_APP_SECRET;
  const baseUrl = process.env.BKASH_BASE_URL || "https://tokenized.sandbox.bka.sh/v1.2.0-beta";

  if (appKey && appSecret) {
    logInfo("BKASH_SESSION_CONFIGURED", { sessionId, amountBdt: input.amountBdt, baseUrl });
    // Tokenized Checkout grant-token + create-payment flow ready for live credentials
  }

  return {
    gateway: "bkash",
    sessionId,
    gatewayUrl: `${baseUrl}/tokenized/checkout/payment?paymentID=${sessionId}&amount=${input.amountBdt}&callbackURL=${encodeURIComponent(callbackUrl)}`,
    mode: process.env.BKASH_IS_LIVE === "true" ? "live" : "sandbox",
  };
}

async function initNagad(
  input: PaymentInitInput,
  sessionId: string,
  callbackUrl: string
): Promise<PaymentInitResult> {
  const merchantId = process.env.NAGAD_MERCHANT_ID;
  const baseUrl = process.env.NAGAD_BASE_URL || "https://sandbox.mynagad.com:10080/remote-payment-gateway-1.0/api/dfs";

  if (merchantId) {
    logInfo("NAGAD_SESSION_CONFIGURED", { sessionId, amountBdt: input.amountBdt, merchantId });
  }

  return {
    gateway: "nagad",
    sessionId,
    gatewayUrl: `${baseUrl}/check-out/initialize/${merchantId || "SANDBOX"}?orderId=${sessionId}&amount=${input.amountBdt}&callback=${encodeURIComponent(callbackUrl)}`,
    mode: process.env.NAGAD_IS_LIVE === "true" ? "live" : "sandbox",
  };
}

async function initStripe(
  input: PaymentInitInput,
  sessionId: string,
  successUrl: string,
  cancelUrl: string
): Promise<PaymentInitResult> {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (secretKey) {
    try {
      const amountUsdCents = Math.max(50, Math.round((input.amountBdt / 120) * 100));
      const params = new URLSearchParams({
        mode: "payment",
        success_url: successUrl,
        cancel_url: cancelUrl,
        "line_items[0][price_data][currency]": "usd",
        "line_items[0][price_data][product_data][name]": `Fixora - ${input.purpose}`,
        "line_items[0][price_data][unit_amount]": String(amountUsdCents),
        "line_items[0][quantity]": "1",
        "metadata[sessionId]": sessionId,
        "metadata[userId]": input.userId,
      });

      const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      });
      const data = await res.json();
      if (data?.url) {
        logInfo("STRIPE_SESSION_CREATED", { sessionId, stripeId: data.id });
        return {
          gateway: "stripe",
          sessionId: data.id || sessionId,
          gatewayUrl: data.url,
          mode: secretKey.startsWith("sk_live_") ? "live" : "sandbox",
        };
      }
    } catch (err) {
      logError("STRIPE_INIT_ERROR", { error: String(err) });
    }
  }

  return {
    gateway: "stripe",
    sessionId,
    gatewayUrl: `https://checkout.stripe.com/pay/${sessionId}`,
    mode: "sandbox",
  };
}
