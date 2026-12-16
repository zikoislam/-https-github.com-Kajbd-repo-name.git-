import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);
  if (auth.role !== "worker") return apiError("Forbidden", 403);

  const wallet = await prisma.wallet.upsert({
    where: { workerId: auth.userId },
    update: {},
    create: { workerId: auth.userId, balanceBdt: 0 },
  });

  return apiSuccess({
    balanceBdt: wallet.balanceBdt,
    limitBdt: -500,
    canAcceptJobs: wallet.balanceBdt > -500,
  });
}
