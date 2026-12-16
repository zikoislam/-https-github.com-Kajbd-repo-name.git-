import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

const cancelSchema = z.object({
  reason: z.string().min(2).max(300),
});

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);

  const { id: jobId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = cancelSchema.safeParse(body);
  if (!parsed.success) return apiError("Validation Error", 400, parsed.error.flatten());

  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) return apiError("Job not found", 404);

  const warningApplied = job.status === "in_progress";

  await prisma.$transaction(async (tx) => {
    await tx.job.update({
      where: { id: jobId },
      data: { status: "cancelled" },
    });

    if (warningApplied) {
      await tx.user.update({
        where: { id: auth.userId },
        data: { warningCount: { increment: 1 } },
      });
    }
  });

  return apiSuccess({ status: "cancelled", warningApplied });
}
