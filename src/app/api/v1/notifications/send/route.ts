import { NextRequest } from "next/server";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { apiError, apiSuccess } from "@/lib/api-response";
import { sendEmail, sendSms } from "@/lib/notifications";

const notifySchema = z.object({
  channel: z.enum(["email", "sms"]),
  to: z.string().min(3),
  subject: z.string().optional(),
  message: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const auth = await getAuthUser(req);
  if (!auth) return apiError("Unauthorized", 401);

  const body = await req.json().catch(() => null);
  const parsed = notifySchema.safeParse(body);
  if (!parsed.success) {
    return apiError("Validation Error", 400, parsed.error.flatten());
  }

  if (parsed.data.channel === "email") {
    const result = await sendEmail({
      to: parsed.data.to,
      subject: parsed.data.subject || "Fixora Notification",
      html: `<p>${parsed.data.message}</p>`,
    });
    return apiSuccess(result);
  }

  const result = await sendSms({
    phone: parsed.data.to,
    message: parsed.data.message,
  });
  return apiSuccess(result);
}
