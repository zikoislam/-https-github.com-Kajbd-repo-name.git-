import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

const photosSchema = z.object({
  type: z.enum(["before", "after"]),
  urls: z.array(z.string().url()).min(1),
});

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);
  if (auth.role !== "worker") return apiError("Forbidden", 403);

  const { id: jobId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = photosSchema.safeParse(body);
  if (!parsed.success) return apiError("Validation Error", 400, parsed.error.flatten());

  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job || job.assignedWorkerId !== auth.userId) {
    return apiError("Job not found or not assigned to you", 404);
  }

  const updated = await prisma.job.update({
    where: { id: jobId },
    data:
      parsed.data.type === "before"
        ? { beforePhotos: parsed.data.urls, status: "in_progress" }
        : { afterPhotos: parsed.data.urls },
  });

  return apiSuccess({ status: updated.status });
}
