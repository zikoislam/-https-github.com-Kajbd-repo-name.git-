import { logInfo, logError } from "@/lib/logger";

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  from?: string;
}

export interface SmsPayload {
  phone: string;
  message: string;
}

export async function sendEmail(payload: EmailPayload): Promise<{ sent: boolean; provider: string }> {
  const from = payload.from || process.env.EMAIL_FROM || "Fixora <noreply@fixora.com>";

  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [payload.to],
          subject: payload.subject,
          html: payload.html,
        }),
      });
      if (res.ok) {
        logInfo("EMAIL_SENT_RESEND", { to: payload.to, subject: payload.subject });
        return { sent: true, provider: "resend" };
      }
    } catch (err) {
      logError("EMAIL_RESEND_ERROR", { error: String(err) });
    }
  }

  if (process.env.SENDGRID_API_KEY) {
    try {
      const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: payload.to }] }],
          from: { email: from },
          subject: payload.subject,
          content: [{ type: "text/html", value: payload.html }],
        }),
      });
      if (res.ok) {
        logInfo("EMAIL_SENT_SENDGRID", { to: payload.to, subject: payload.subject });
        return { sent: true, provider: "sendgrid" };
      }
    } catch (err) {
      logError("EMAIL_SENDGRID_ERROR", { error: String(err) });
    }
  }

  logInfo("EMAIL_DEV_LOG", { to: payload.to, subject: payload.subject });
  return { sent: false, provider: "dev-log" };
}

export async function sendSms(payload: SmsPayload): Promise<{ sent: boolean; provider: string }> {
  const apiKey = process.env.SMS_API_KEY;
  const senderId = process.env.SMS_SENDER_ID || "Fixora";
  const providerUrl = process.env.SMS_PROVIDER_URL;

  if (apiKey && providerUrl) {
    try {
      const res = await fetch(providerUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: apiKey,
          senderid: senderId,
          number: payload.phone,
          message: payload.message,
        }),
      });
      if (res.ok) {
        logInfo("SMS_SENT", { phone: payload.phone });
        return { sent: true, provider: "sms-gateway" };
      }
    } catch (err) {
      logError("SMS_SEND_ERROR", { error: String(err) });
    }
  }

  logInfo("SMS_DEV_LOG", { phone: payload.phone, message: payload.message });
  return { sent: false, provider: "dev-log" };
}

export async function sendOtpSms(phone: string, otpCode: string) {
  return sendSms({
    phone,
    message: `Your Fixora verification code is ${otpCode}. Valid for 3 minutes.`,
  });
}

export async function sendJobUpdateNotification(opts: {
  phone?: string;
  email?: string;
  jobTitle: string;
  status: string;
}) {
  const tasks: Promise<unknown>[] = [];
  if (opts.phone) {
    tasks.push(
      sendSms({
        phone: opts.phone,
        message: `Fixora Update: Your job "${opts.jobTitle}" is now ${opts.status}.`,
      })
    );
  }
  if (opts.email) {
    tasks.push(
      sendEmail({
        to: opts.email,
        subject: `Fixora Job Update: ${opts.jobTitle}`,
        html: `<p>Your job <strong>${opts.jobTitle}</strong> status has been updated to <strong>${opts.status}</strong>.</p>`,
      })
    );
  }
  await Promise.allSettled(tasks);
}
