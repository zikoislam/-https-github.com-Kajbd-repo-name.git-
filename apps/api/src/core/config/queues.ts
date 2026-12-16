import { Queue } from "bullmq";
import { env } from "./env";

const connection = { url: env.REDIS_URL };

export const qdrantSyncQueue = new Queue("qdrant-sync", { connection });
export const webhookIngestionQueue = new Queue("webhook-ingestion", { connection });
export const mfsReconciliationQueue = new Queue("mfs-reconciliation", { connection });
export const courierRetryQueue = new Queue("courier-retry", { connection });
