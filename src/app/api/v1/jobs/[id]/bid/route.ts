import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

const bidSchema = z.object({
  bidAmountBdt: z.number().int().min(100),
  note: z.string().max(300).optional(),
  estimatedTime: z.string().max(100).optional(),
});

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);
  if (auth.role !== "worker") return apiError("Forbidden: Worker role required", 403);

  const { id: jobId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = bidSchema.safeParse(body);
  if (!parsed.success) return apiError("Validation Error", 400, parsed.error.flatten());

  const profile = await prisma.workerProfile.findUnique({ where: { userId: auth.userId } });
  if (!profile || profile.verificationStatus !== "approved") {
    return apiError("Forbidden: Worker KYC is not approved yet", 403);
  }

  const wallet = await prisma.wallet.findUnique({ where: { workerId: auth.userId } });
  if (wallet && wallet.balanceBdt <= -500) {
    return apiError("Forbidden: Wallet balance below -500 BDT limit. Please recharge.", 403);
  }

  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) return apiError("Job not found", 404);

  const bid = await prisma.jobBid.create({
    data: {
      jobId,
      workerId: auth.userId,
      bidAmountBdt: parsed.data.bidAmountBdt,
      note: parsed.data.note,
      estimatedTime: parsed.data.estimatedTime,
      status: "pending",
    },
  });

  return apiSuccess({ bidId: bid.id, status: bid.status }, 201);
}
