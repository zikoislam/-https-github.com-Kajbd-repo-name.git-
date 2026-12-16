import { Worker, Job } from "bullmq";
import { env } from "../core/config/env";
import { logger } from "../core/utils/logger";
import { normalizeBdPhone } from "../modules/webhooks/normalizers/phone.normalizer";
import { sanitizeAddress } from "../modules/webhooks/normalizers/address.normalizer";

export const webhookWorker = new Worker(
  "webhook-ingestion",
  async (job: Job) => {
    const { mid, payload } = job.data as {
      mid: string;
      payload: { phone?: string; address?: string };
    };

    const normalizedPhone = payload?.phone ? normalizeBdPhone(payload.phone) : null;
    const sanitizedAddress = payload?.address ? await sanitizeAddress(payload.address) : null;

    logger.info("Webhook payload normalized", {
      mid,
      normalizedPhone,
      sanitizedAddress,
    });

    return { mid, normalizedPhone, sanitizedAddress };
  },
  { connection: { url: env.REDIS_URL } }
);
