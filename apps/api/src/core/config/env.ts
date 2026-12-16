import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(5000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  DATABASE_NAME: z.string().min(1).default("kaajbd_saas"),
  DATABASE_SA_PASSWORD: z.string().min(1, "DATABASE_SA_PASSWORD is required"),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
  QDRANT_URL: z.string().min(1).default("http://localhost:6333"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 chars"),
  JWT_REFRESH_SECRET: z.string().min(16, "JWT_REFRESH_SECRET must be at least 16 chars"),
  META_APP_SECRET: z.string().min(1, "META_APP_SECRET is required"),
  META_VERIFY_TOKEN: z.string().min(1, "META_VERIFY_TOKEN is required"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
