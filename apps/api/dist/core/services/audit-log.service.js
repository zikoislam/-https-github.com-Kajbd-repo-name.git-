"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logAuditEvent = logAuditEvent;
exports.getRecentAuditLogs = getRecentAuditLogs;
const winston_1 = __importDefault(require("winston"));
const auditLogger = winston_1.default.createLogger({
    level: "info",
    format: winston_1.default.format.combine(winston_1.default.format.timestamp(), winston_1.default.format.json()),
    transports: [new winston_1.default.transports.Console()],
});
// In-memory ring buffer for quick admin inspection (persisted in DB in production)
const recentAuditLogs = [];
const MAX_LOGS = 500;
/**
 * Records an immutable security/admin audit event.
 */
function logAuditEvent(params) {
    const entry = {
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
function getRecentAuditLogs(limit = 50) {
    return recentAuditLogs.slice(0, limit);
}
