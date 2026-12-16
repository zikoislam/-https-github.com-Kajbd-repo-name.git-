import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

const kycDecisionSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  reason: z.string().optional(),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);
  if (auth.role !== "admin") return apiError("Forbidden", 403);

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = kycDecisionSchema.safeParse(body);
  if (!parsed.success) return apiError("Validation Error", 400, parsed.error.flatten());

  const verification = await prisma.workerVerification.findUnique({ where: { id } });
  if (!verification) return apiError("Verification record not found", 404);

  await prisma.$transaction(async (tx) => {
    await tx.workerVerification.update({
      where: { id },
      data: {
        reviewedBy: auth.userId,
        rejectionReason: parsed.data.status === "rejected" ? parsed.data.reason || "Rejected by admin" : null,
      },
    });

    await tx.workerProfile.update({
      where: { userId: verification.workerId },
      data: { verificationStatus: parsed.data.status },
    });
  });

  return apiSuccess({ status: parsed.data.status });
}
