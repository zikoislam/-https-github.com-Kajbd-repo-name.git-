import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";

const createJobSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(5),
  urgency: z.enum(["normal", "urgent"]).default("normal"),
  lat: z.number(),
  lng: z.number(),
});

export async function POST(req: NextRequest) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);
  if (auth.role !== "customer") return apiError("Forbidden: Customer role required", 403);

  const body = await req.json().catch(() => null);
  const parsed = createJobSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("Validation Error", 400, parsed.error.flatten());
  }

  const releaseOtp = String(Math.floor(1000 + Math.random() * 9000));

  const job = await prisma.job.create({
    data: {
      customerId: auth.userId,
      title: parsed.data.title,
      description: parsed.data.description,
      urgency: parsed.data.urgency,
      lat: parsed.data.lat,
      lng: parsed.data.lng,
      releaseOtp,
      status: "open",
    },
  });

  return apiSuccess({ jobId: job.id, releaseOtp: job.releaseOtp, status: job.status }, 201);
}
