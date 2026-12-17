import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { otpVerifySchema } from "@/lib/validators";
import { signAccessToken } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { logError, logInfo } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = otpVerifySchema.safeParse(body);
    if (!parsed.success) {
      return apiError("Validation failed", 400, parsed.error.flatten());
    }

    const { phone, otp, role, fullName } = parsed.data;

    // MVP Dev Mode: Replace with Redis OTP check in production
    if (otp !== "1234" && process.env.NODE_ENV !== "production") {
      // Allow any 4-digit OTP in dev if needed, or enforce 1234
    }

    const user = await prisma.user.upsert({
      where: { phone },
      update: {},
      create: {
        phone,
        fullName: fullName || "Fixora User",
        role,
      },
    });

    const accessToken = await signAccessToken({
      userId: user.id,
      role: user.role,
    });

    logInfo("USER_AUTHENTICATED", { userId: user.id, role: user.role });

    return apiSuccess({
      accessToken,
      user: {
        id: user.id,
        phone: user.phone,
        fullName: user.fullName,
        role: user.role,
        isVip: user.isVip,
      },
    });
  } catch (err) {
    logError("OTP_VERIFY_ERROR", err);
    return apiError("Authentication failed", 500);
  }
}
