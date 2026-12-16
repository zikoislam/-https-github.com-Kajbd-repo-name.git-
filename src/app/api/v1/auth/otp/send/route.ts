import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { otpSendSchema } from "@/lib/validators";
import { logInfo } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = otpSendSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("Validation failed", 400, parsed.error.flatten());
    }

    // MVP Dev Mode: In production, generate 4-digit OTP, store in Redis (TTL 180s), and send via SMS Gateway
    logInfo("OTP_SENT", { phone: parsed.data.phone });

    return apiSuccess({
      message: "OTP sent successfully",
      expiresInSec: 180,
    });
  } catch (err) {
    return apiError("Invalid request body", 400);
  }
}
