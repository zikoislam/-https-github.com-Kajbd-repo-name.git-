import winston from "winston";

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorRole: string;
  action: string;
  status: "SUCCESS" | "FAILURE" | "BLOCKED";
  ip: string;
  userAgent: string;
  metadata?: Record<string, unknown>;
}

const auditLogger = winston.createLogger({
  level: "info",
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console()],
});

// In-memory ring buffer for quick admin inspection (persisted in DB in production)
const recentAuditLogs: AuditLogEntry[] = [];
const MAX_LOGS = 500;

/**
 * Records an immutable security/admin audit event.
 */
export function logAuditEvent(params: Omit<AuditLogEntry, "id" | "timestamp">): AuditLogEntry {
  const entry: AuditLogEntry = {
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    ...params,
  };

  recentAuditLogs.unshift(entry);
  if (recentAuditLogs.length > MAX_LOGS) {
    recentAuditLogs.pop();
  }

  auditLogger.info("AUDIT_EVENT", entry);
  return entry;
}

export function getRecentAuditLogs(limit = 50): AuditLogEntry[] {
  return recentAuditLogs.slice(0, limit);
}
