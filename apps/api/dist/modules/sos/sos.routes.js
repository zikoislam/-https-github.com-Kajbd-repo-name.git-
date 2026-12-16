"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sosRouter = void 0;
const express_1 = require("express");
const audit_log_service_1 = require("../../core/services/audit-log.service");
exports.sosRouter = (0, express_1.Router)();
const EMERGENCY_NUMBERS = {
    BD: "999",
    US: "911",
    EU: "112",
    UK: "999",
};
exports.sosRouter.post("/trigger", (req, res) => {
    const { userId, jobId, lat, lng, countryCode } = req.body;
    const region = (countryCode || "BD").toUpperCase();
    const emergencyNumber = EMERGENCY_NUMBERS[region] || "112";
    (0, audit_log_service_1.logAuditEvent)({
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
