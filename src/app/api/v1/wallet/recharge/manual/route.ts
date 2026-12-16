import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

const rechargeSchema = z.object({
  method: z.enum(["bkash", "nagad"]),
  amountBdt: z.number().int().min(50),
  trxId: z.string().min(5).max(50),
});

export async function POST(req: NextRequest) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);
  if (auth.role !== "worker") return apiError("Forbidden", 403);

  const body = await req.json().catch(() => null);
  const parsed = rechargeSchema.safeParse(body);
  if (!parsed.success) return apiError("Validation Error", 400, parsed.error.flatten());

  const existing = await prisma.walletTransaction.findUnique({
    where: { trxId: parsed.data.trxId },
  });
  if (existing) return apiError("Conflict: Duplicate TrxID", 409);

  await prisma.walletTransaction.create({
    data: {
      workerId: auth.userId,
      type: parsed.data.method === "bkash" ? "recharge_bkash" : "recharge_nagad",
      amountBdt: parsed.data.amountBdt,
      trxId: parsed.data.trxId,
      status: "pending",
    },
  });

  return apiSuccess({ status: "pending_admin_verification" }, 201);
}
