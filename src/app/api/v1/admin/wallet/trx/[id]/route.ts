import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

const trxDecisionSchema = z.object({
  status: z.enum(["completed", "rejected"]),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);
  if (auth.role !== "admin") return apiError("Forbidden", 403);

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = trxDecisionSchema.safeParse(body);
  if (!parsed.success) return apiError("Validation Error", 400, parsed.error.flatten());

  const trx = await prisma.walletTransaction.findUnique({ where: { id } });
  if (!trx) return apiError("Transaction not found", 404);
  if (trx.status !== "pending") return apiError("Transaction already processed", 409);

  await prisma.$transaction(async (tx) => {
    await tx.walletTransaction.update({
      where: { id },
      data: { status: parsed.data.status },
    });

    if (parsed.data.status === "completed") {
      await tx.wallet.upsert({
        where: { workerId: trx.workerId },
        update: { balanceBdt: { increment: trx.amountBdt } },
        create: { workerId: trx.workerId, balanceBdt: trx.amountBdt },
      });
    }
  });

  return apiSuccess({ status: parsed.data.status });
}
