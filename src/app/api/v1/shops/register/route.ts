import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

const shopRegisterSchema = z.object({
  shopName: z.string().min(2).max(160),
  serviceCategory: z.string().min(2).max(100),
  tradeLicense: z.string().min(3).max(100),
  nidNumber: z.string().min(10).max(30),
  address: z.string().min(4).max(300),
  openTime: z.string().optional().default("09:00"),
  closeTime: z.string().optional().default("21:00"),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return apiError("Login required to register a shop", 401);
    }

    const body = await req.json();
    const parsed = shopRegisterSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.issues[0]?.message || "Invalid input", 400);
    }

    const shop = await prisma.shopProfile.upsert({
      where: { ownerId: authUser.userId },
      update: {
        shopName: parsed.data.shopName,
        serviceCategory: parsed.data.serviceCategory,
        tradeLicense: parsed.data.tradeLicense,
        nidNumber: parsed.data.nidNumber,
        address: parsed.data.address,
        openTime: parsed.data.openTime,
        closeTime: parsed.data.closeTime,
        lat: parsed.data.lat,
        lng: parsed.data.lng,
      },
      create: {
        ownerId: authUser.userId,
        shopName: parsed.data.shopName,
        serviceCategory: parsed.data.serviceCategory,
        tradeLicense: parsed.data.tradeLicense,
        nidNumber: parsed.data.nidNumber,
        address: parsed.data.address,
        openTime: parsed.data.openTime,
        closeTime: parsed.data.closeTime,
        lat: parsed.data.lat,
        lng: parsed.data.lng,
        isVerified: false,
      },
    });

    return apiSuccess({ shop }, 201);
  } catch (err) {
    console.error("Shop register error:", err);
    return apiError("Failed to register shop", 500);
  }
}
