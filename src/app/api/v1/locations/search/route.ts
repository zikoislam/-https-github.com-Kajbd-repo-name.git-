import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q")?.trim() || "";
  const country = searchParams.get("country")?.trim().toLowerCase() || "";

  if (query.length < 2) {
    return apiError("Query must be at least 2 characters", 400);
  }

  try {
    const params = new URLSearchParams({
      q: query,
      format: "json",
      addressdetails: "1",
      limit: "6",
    });
    if (country) {
      params.set("countrycodes", country);
    }

    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: {
        "User-Agent": "Fixora-Service-Marketplace/1.0",
        Accept: "application/json",
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return apiSuccess({ results: [] });
    }

    const data = (await res.json()) as Array<{
      display_name: string;
      lat: string;
      lon: string;
    }>;

    const results = data.map((item) => ({
      label: item.display_name,
      lat: Number(Number(item.lat).toFixed(4)),
      lng: Number(Number(item.lon).toFixed(4)),
    }));

    return apiSuccess({ results });
  } catch {
    return apiSuccess({ results: [] });
  }
}
