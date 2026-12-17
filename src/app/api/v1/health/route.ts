import { apiSuccess } from "@/lib/api-response";

export async function GET() {
  return apiSuccess({
    service: "Fixora API",
    status: "ok",
    version: "v1",
  });
}
