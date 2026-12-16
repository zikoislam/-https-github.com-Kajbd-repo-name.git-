import { NextRequest } from "next/server";
import { z } from "zod";
import { randomUUID } from "crypto";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

const cardInitSchema = z.object({
  purpose: z.enum(["job_payment", "wallet_recharge"]),
  jobId: z.string().uuid().optional(),
  amountBdt: z.number().int().min(50),
});

export async function POST(req: NextRequest) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);

  const body = await req.json().catch(() => null);
  const parsed = cardInitSchema.safeParse(body);
  if (!parsed.success) return apiError("Validation Error", 400, parsed.error.flatten());

  const sessionId = `ses_${randomUUID().slice(0, 8)}`;
  const gatewayUrl = `https://sandbox.sslcommerz.com/gwprocess/v4/gw.php?session=${sessionId}&amount=${parsed.data.amountBdt}`;

  return apiSuccess({ gatewayUrl, sessionId });
}
