"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.riskRouter = void 0;
const express_1 = require("express");
const mssql_1 = __importDefault(require("mssql"));
const zod_1 = require("zod");
const auth_middleware_1 = require("../../core/middlewares/auth.middleware");
const connection_1 = require("../../database/connection");
const risk_score_service_1 = require("./risk-score.service");
const phone_normalizer_1 = require("../webhooks/normalizers/phone.normalizer");
exports.riskRouter = (0, express_1.Router)();
exports.riskRouter.use(auth_middleware_1.authenticateJwt, auth_middleware_1.tenantContextMiddleware);
const blacklistSchema = zod_1.z.object({
    phone: zod_1.z.string().min(6),
    reason: zod_1.z.string().min(3).max(500),
});
exports.riskRouter.get("/risk/:phone", async (req, res, next) => {
    try {
        const result = await (0, risk_score_service_1.evaluateCustomerRisk)(req.tenantId, String(req.params.phone));
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
});
exports.riskRouter.post("/blacklist", (0, auth_middleware_1.requireRole)("ADMIN", "OWNER"), async (req, res, next) => {
    try {
        const { phone: rawPhone, reason } = blacklistSchema.parse(req.body);
        const phone = (0, phone_normalizer_1.normalizeBdPhone)(rawPhone);
        const tenantId = req.tenantId;
        await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("TenantId", mssql_1.default.UniqueIdentifier, tenantId);
            request.input("Phone", mssql_1.default.NVarChar(20), phone);
            request.input("Notes", mssql_1.default.NVarChar(500), reason);
            await request.query(`
        MERGE dbo.CustomerRiskProfiles AS target
        USING (SELECT @TenantId AS TenantId, @Phone AS Phone) AS src
        ON (target.TenantId = src.TenantId AND target.Phone = src.Phone)
        WHEN MATCHED THEN
          UPDATE SET IsBlacklisted = 1, RiskScore = 100, Notes = @Notes, UpdatedAt = SYSUTCDATETIME()
        WHEN NOT MATCHED THEN
          INSERT (TenantId, Phone, RiskScore, IsBlacklisted, Notes)
          VALUES (@TenantId, @Phone, 100, 1, @Notes);
      `);
        });
        res.json({ success: true, phone, isBlacklisted: true });
    }
    catch (err) {
        next(err);
    }
});
