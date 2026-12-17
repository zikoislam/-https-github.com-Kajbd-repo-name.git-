import { NextRequest } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";
import { prisma as db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const auth = await getAuthUser(req);
  if (!auth || auth.role !== "admin") {
    return apiError("Forbidden: Admin access required", 403);
  }

  try {
    const [totalUsers, pendingKyc, activeSos, recentTransactions, recentUsers] =
      await Promise.all([
        db.user.count(),
        db.workerVerification.count({ where: { status: "pending" } }),
        db.sosAlert.count({ where: { isResolved: false } }),
        db.walletTransaction.findMany({
          take: 20,
          orderBy: { createdAt: "desc" },
          include: { user: { select: { fullName: true, phone: true } } },
        }),
        db.user.findMany({
          take: 20,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            fullName: true,
            phone: true,
            role: true,
            isVip: true,
            isActive: true,
            createdAt: true,
          },
        }),
      ]);

    return apiSuccess({
      stats: { totalUsers, pendingKyc, activeSos },
      recentTransactions,
      recentUsers,
    });
  } catch {
    return apiSuccess({
      stats: { totalUsers: 0, pendingKyc: 0, activeSos: 0 },
      recentTransactions: [],
      recentUsers: [],
    });
  }
}
