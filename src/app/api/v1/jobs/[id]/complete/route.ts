import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

const completeSchema = z.object({
  releaseOtp: z.string().min(4).max(6),
});

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);
  if (auth.role !== "customer") return apiError("Forbidden", 403);

  const { id: jobId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = completeSchema.safeParse(body);
  if (!parsed.success) return apiError("Validation Error", 400, parsed.error.flatten());

  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job || job.customerId !== auth.userId) return apiError("Job not found", 404);
  if (job.releaseOtp !== parsed.data.releaseOtp) return apiError("Invalid Release OTP", 400);
  if (!job.assignedWorkerId) return apiError("No worker assigned", 400);

  const agreedPrice = job.agreedPriceBdt || 500;
  const commissionRate = job.urgency === "urgent" ? 0.15 : 0.1;
  const commissionBdt = Math.round(agreedPrice * commissionRate);
  const workerNetBdt = agreedPrice - commissionBdt;

  await prisma.$transaction(async (tx) => {
    await tx.job.update({
      where: { id: jobId },
      data: { status: "completed" },
    });

    await tx.wallet.upsert({
      where: { workerId: job.assignedWorkerId! },
      update: { balanceBdt: { decrement: commissionBdt } },
      create: { workerId: job.assignedWorkerId!, balanceBdt: -commissionBdt },
    });

    await tx.walletTransaction.create({
      data: {
        workerId: job.assignedWorkerId!,
        jobId,
        type: "commission_deduction",
        amountBdt: -commissionBdt,
        status: "completed",
      },
    });
  });

  return apiSuccess({ status: "completed", commissionBdt, workerNetBdt });
}
