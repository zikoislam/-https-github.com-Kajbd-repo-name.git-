import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

const sosSchema = z.object({
  jobId: z.string().uuid(),
  lat: z.number(),
  lng: z.number(),
});

export async function POST(req: NextRequest) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);

  const body = await req.json().catch(() => null);
  const parsed = sosSchema.safeParse(body);
  if (!parsed.success) return apiError("Validation Error", 400, parsed.error.flatten());

  const alert = await prisma.sosAlert.create({
    data: {
      triggeredById: auth.userId,
      jobId: parsed.data.jobId,
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      status: "active",
    },
  });

  return apiSuccess({ alertId: alert.id, status: alert.status }, 201);
}
