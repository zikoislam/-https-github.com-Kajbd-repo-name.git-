import { NextRequest } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";
import { initiatePayment } from "@/lib/payments";

const paymentInitSchema = z.object({
  gateway: z.enum(["sslcommerz", "bkash", "nagad", "stripe"]),
  purpose: z.enum(["job_payment", "wallet_recharge"]),
  jobId: z.string().uuid().optional(),
  amountBdt: z.number().int().min(50),
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
  customerEmail: z.string().email().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);

  const body = await req.json().catch(() => null);
  const parsed = paymentInitSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("Validation Error", 400, parsed.error.flatten());
  }

  const result = await initiatePayment({
    ...parsed.data,
    userId: auth.userId,
  });

  return apiSuccess(result);
}
