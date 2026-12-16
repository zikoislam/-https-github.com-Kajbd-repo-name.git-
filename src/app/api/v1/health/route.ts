import { apiSuccess } from "@/lib/api-response";

export async function GET() {
  return apiSuccess({
    service: "KaajBD API",
    status: "ok",
    version: "v1",
  });
}
