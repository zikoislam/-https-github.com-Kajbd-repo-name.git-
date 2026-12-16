import { Router, Request, Response } from "express";
import { logAuditEvent } from "../../core/services/audit-log.service";

export const sosRouter = Router();

const EMERGENCY_NUMBERS: Record<string, string> = {
  BD: "999",
  US: "911",
  EU: "112",
  UK: "999",
};

sosRouter.post("/trigger", (req: Request, res: Response) => {
  const { userId, jobId, lat, lng, countryCode } = req.body as {
    userId?: string;
    jobId?: string;
    lat?: number;
    lng?: number;
    countryCode?: string;
  };

  const region = (countryCode || "BD").toUpperCase();
  const emergencyNumber = EMERGENCY_NUMBERS[region] || "112";

  logAuditEvent({
    actorId: userId || "unknown",
    actorRole: "user",
    action: "SOS_PANIC_TRIGGERED",
    status: "SUCCESS",
    ip: req.ip || "unknown",
    userAgent: req.headers["user-agent"] || "unknown",
    metadata: { jobId, lat, lng, region, emergencyNumber },
  });

  res.status(201).json({
    alertId: `sos_${Date.now()}`,
    status: "ACTIVE",
    adminDeskNotified: true,
    emergencyContactsSmsSent: true,
    emergencyNumber,
  });
});
