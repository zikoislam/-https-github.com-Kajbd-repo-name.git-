import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);
  if (auth.role !== "admin") return apiError("Forbidden: Admin role required", 403);

  const pending = await prisma.workerVerification.findMany({
    where: { reviewedBy: null },
    orderBy: { createdAt: "asc" },
    take: 50,
  });

  return apiSuccess({ pending });
}
