import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { apiSuccess } from "@/lib/api-response";

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const lat = Number(searchParams.get("lat") || 23.8069);
  const lng = Number(searchParams.get("lng") || 90.3654);
  const radiusKm = Number(searchParams.get("radiusKm") || 5);

  try {
    const profiles = await prisma.workerProfile.findMany({
      where: {
        verificationStatus: "approved",
        isOnline: true,
        ...(q
          ? {
              bioText: {
                contains: q,
                mode: "insensitive",
              },
            }
          : {}),
      },
      include: {
        user: { select: { id: true, fullName: true } },
      },
      take: 50,
    });

    const workers = profiles
      .map((p) => ({
        id: p.user.id,
        fullName: p.user.fullName,
        bioText: p.bioText,
        ratingAvg: Number(p.ratingAvg),
        baseRateBdt: p.baseRateBdt,
        distanceKm: Number(haversineKm(lat, lng, p.lat, p.lng).toFixed(2)),
      }))
      .filter((w) => w.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return apiSuccess({ workers });
  } catch {
    // Fallback demo workers if PostgreSQL is not yet connected locally
    const demoWorkers = [
      {
        id: "demo-1",
        fullName: "করিম মিয়া (AC & Electric)",
        bioText: "AC repair, এসি গ্যাস রিফিল, ফ্যান ওয়্যারিং ও ইলেকট্রিক কাজ করি",
        ratingAvg: 4.9,
        baseRateBdt: 500,
        distanceKm: 1.2,
      },
      {
        id: "demo-2",
        fullName: "রহিম উদ্দিন (Plumber)",
        bioText: "প্লাম্বার, পাইপ লিকেজ, পানির পাম্প ও স্যানিটারি মেরামত",
        ratingAvg: 4.8,
        baseRateBdt: 450,
        distanceKm: 1.8,
      },
      {
        id: "demo-3",
        fullName: "সাজ্জাদ হোসেন (Cleaner)",
        bioText: "বাসা ও অফিস ডিপ ক্লিন, সোফা ওয়াশ ও শিফটিং লেবার",
        ratingAvg: 4.7,
        baseRateBdt: 600,
        distanceKm: 2.3,
      },
      {
        id: "demo-4",
        fullName: "তানভীর আহমেদ (Mobile Repair)",
        bioText: "মোবাইল রিপেয়ার, ডিসপ্লে চেঞ্জ, ব্যাটারি ও সফটওয়্যার ফিক্স (mobile repair)",
        ratingAvg: 4.9,
        baseRateBdt: 400,
        distanceKm: 0.9,
      },
      {
        id: "demo-5",
        fullName: "আসমা বেগম (দর্জি / কাপড় সেলাই)",
        bioText: "কাপড় সেলাই, ব্লাউজ, কামিজ, প্যান্ট অল্টারেশন ও টেইলারিং (tailor)",
        ratingAvg: 4.9,
        baseRateBdt: 350,
        distanceKm: 1.5,
      },
      {
        id: "demo-6",
        fullName: "রাসেল মিয়া (Hair Cut & Grooming)",
        bioText: "বাসায় গিয়ে হেয়ার কাট, দাড়ি সেভ ও সেলুন সার্ভিস (hair cut)",
        ratingAvg: 4.8,
        baseRateBdt: 300,
        distanceKm: 1.1,
      },
    ];
    const matched = demoWorkers.filter((w) => {
      if (!q) return true;
      const words = q.split(/\s+/).filter(Boolean);
      const hay = `${w.fullName} ${w.bioText}`.toLowerCase();
      return words.some((word) => hay.includes(word));
    });

    // Always return nearby workers if exact keyword had 0 matches
    return apiSuccess({ workers: matched.length > 0 ? matched : demoWorkers });
  }
}
