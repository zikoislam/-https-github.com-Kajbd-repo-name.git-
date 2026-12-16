"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.webhookWorker = void 0;
const bullmq_1 = require("bullmq");
const env_1 = require("../core/config/env");
const logger_1 = require("../core/utils/logger");
const phone_normalizer_1 = require("../modules/webhooks/normalizers/phone.normalizer");
const address_normalizer_1 = require("../modules/webhooks/normalizers/address.normalizer");
exports.webhookWorker = new bullmq_1.Worker("webhook-ingestion", async (job) => {
    const { mid, payload } = job.data;
    const normalizedPhone = payload?.phone ? (0, phone_normalizer_1.normalizeBdPhone)(payload.phone) : null;
    const sanitizedAddress = payload?.address ? await (0, address_normalizer_1.sanitizeAddress)(payload.address) : null;
    logger_1.logger.info("Webhook payload normalized", {
        mid,
        normalizedPhone,
        sanitizedAddress,
    });
    return { mid, normalizedPhone, sanitizedAddress };
}, { connection: { url: env_1.env.REDIS_URL } });
