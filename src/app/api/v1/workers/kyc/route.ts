import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

const kycSchema = z.object({
  nidNumber: z.string().min(10).max(30),
  nidFrontUrl: z.string().url(),
  nidBackUrl: z.string().url(),
  birthCertUrl: z.string().url(),
  liveSelfieUrl: z.string().url(),
  guarantorInfo: z.object({
    name: z.string().min(2),
    phone: z.string().min(10),
  }),
  bioText: z.string().min(5),
  baseRateBdt: z.number().int().min(100),
  lat: z.number(),
  lng: z.number(),
});

export async function POST(req: NextRequest) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);
  if (auth.role !== "worker") return apiError("Forbidden: Worker role required", 403);

  const body = await req.json().catch(() => null);
  const parsed = kycSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("Validation Error", 400, parsed.error.flatten());
  }

  const data = parsed.data;

  // Enforce 1-NID-1-Account
  const existingNid = await prisma.workerVerification.findFirst({
    where: { nidNumber: data.nidNumber, workerId: { not: auth.userId } },
  });
  if (existingNid) {
    return apiError("Conflict: This NID is already registered to another account", 409);
  }

  await prisma.$transaction(async (tx) => {
    await tx.workerProfile.upsert({
      where: { userId: auth.userId },
      update: {
        bioText: data.bioText,
        baseRateBdt: data.baseRateBdt,
        lat: data.lat,
        lng: data.lng,
        verificationStatus: "pending",
      },
      create: {
        userId: auth.userId,
        bioText: data.bioText,
        baseRateBdt: data.baseRateBdt,
        lat: data.lat,
        lng: data.lng,
        verificationStatus: "pending",
      },
    });

    await tx.workerVerification.create({
      data: {
        workerId: auth.userId,
        nidNumber: data.nidNumber,
        nidFrontUrl: data.nidFrontUrl,
        nidBackUrl: data.nidBackUrl,
        birthCertUrl: data.birthCertUrl,
        liveSelfieUrl: data.liveSelfieUrl,
        guarantorInfo: data.guarantorInfo,
      },
    });

    await tx.wallet.upsert({
      where: { workerId: auth.userId },
      update: {},
      create: { workerId: auth.userId, balanceBdt: 0 },
    });
  });

  return apiSuccess({ verificationStatus: "pending" }, 201);
}
