import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

const acceptSchema = z.object({
  bidId: z.string().uuid(),
});

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);
  if (auth.role !== "customer") return apiError("Forbidden", 403);

  const { id: jobId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = acceptSchema.safeParse(body);
  if (!parsed.success) return apiError("Validation Error", 400, parsed.error.flatten());

  const bid = await prisma.jobBid.findUnique({ where: { id: parsed.data.bidId } });
  if (!bid || bid.jobId !== jobId) return apiError("Bid not found", 404);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.jobBid.update({
      where: { id: bid.id },
      data: { status: "accepted" },
    });

    return tx.job.update({
      where: { id: jobId, customerId: auth.userId },
      data: {
        assignedWorkerId: bid.workerId,
        agreedPriceBdt: bid.bidAmountBdt,
        status: "assigned",
      },
    });
  });

  return apiSuccess({ status: updated.status, agreedPriceBdt: updated.agreedPriceBdt });
}
