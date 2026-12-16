import winston from "winston";

export const logger = winston.createLogger({
  level: process.env.NODE_ENV === "production" ? "info" : "debug",
  defaultMeta: {
    service: "apps-api",
  },
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [new winston.transports.Console()],
});

export function createRequestLogger(correlationId: string, tenantId?: string) {
  return logger.child({ correlationId, tenantId: tenantId ?? null });
}
