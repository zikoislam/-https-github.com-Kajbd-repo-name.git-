import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { apiError, apiSuccess } from "@/lib/api-response";

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const lat = Number(searchParams.get("lat") || "23.8069");
    const lng = Number(searchParams.get("lng") || "90.3654");
    const radiusKm = Number(searchParams.get("radiusKm") || "5");

    const shops = await prisma.shopProfile.findMany({
      where: { isVerified: true },
      include: { owner: { select: { fullName: true, phone: true } } },
      take: 50,
    });

    const filtered = shops
      .map((s) => ({
        id: s.id,
        shopName: s.shopName,
        serviceCategory: s.serviceCategory,
        address: s.address,
        openTime: s.openTime,
        closeTime: s.closeTime,
        ratingAvg: Number(s.ratingAvg),
        isVerified: s.isVerified,
        ownerName: s.owner.fullName,
        distanceKm: Number(haversineKm(lat, lng, s.lat, s.lng).toFixed(2)),
      }))
      .filter((s) => {
        const matchesQuery =
          !q ||
          s.shopName.toLowerCase().includes(q) ||
          s.serviceCategory.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q);
        return matchesQuery && s.distanceKm <= radiusKm;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return apiSuccess({ shops: filtered });
  } catch (err) {
    console.error("Shop search error:", err);
    return apiError("Failed to search shops", 500);
  }
}
