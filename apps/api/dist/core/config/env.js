"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const zod_1 = require("zod");
const envSchema = zod_1.z.object({
    NODE_ENV: zod_1.z.enum(["development", "production", "test"]).default("development"),
    PORT: zod_1.z.coerce.number().default(5000),
    DATABASE_URL: zod_1.z.string().min(1, "DATABASE_URL is required"),
    DATABASE_NAME: zod_1.z.string().min(1).default("kaajbd_saas"),
    DATABASE_SA_PASSWORD: zod_1.z.string().min(1, "DATABASE_SA_PASSWORD is required"),
    REDIS_URL: zod_1.z.string().min(1).default("redis://localhost:6379"),
    QDRANT_URL: zod_1.z.string().min(1).default("http://localhost:6333"),
    JWT_SECRET: zod_1.z.string().min(16, "JWT_SECRET must be at least 16 chars"),
    JWT_REFRESH_SECRET: zod_1.z.string().min(16, "JWT_REFRESH_SECRET must be at least 16 chars"),
    META_APP_SECRET: zod_1.z.string().min(1, "META_APP_SECRET is required"),
    META_VERIFY_TOKEN: zod_1.z.string().min(1, "META_VERIFY_TOKEN is required"),
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error("❌ Invalid environment variables:", parsed.error.flatten().fieldErrors);
    process.exit(1);
}
exports.env = parsed.data;
