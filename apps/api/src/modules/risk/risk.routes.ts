import { Router, Request, Response, NextFunction } from "express";
import sql from "mssql";
import { z } from "zod";
import { authenticateJwt, requireRole, tenantContextMiddleware } from "../../core/middlewares/auth.middleware";
import { withTenantContext } from "../../database/connection";
import { evaluateCustomerRisk } from "./risk-score.service";
import { normalizeBdPhone } from "../webhooks/normalizers/phone.normalizer";

export const riskRouter = Router();

riskRouter.use(authenticateJwt, tenantContextMiddleware);

const blacklistSchema = z.object({
  phone: z.string().min(6),
  reason: z.string().min(3).max(500),
});

riskRouter.get("/risk/:phone", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await evaluateCustomerRisk(req.tenantId!, String(req.params.phone));
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

riskRouter.post("/blacklist", requireRole("ADMIN", "OWNER"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone: rawPhone, reason } = blacklistSchema.parse(req.body);
    const phone = normalizeBdPhone(rawPhone);
    const tenantId = req.tenantId!;

    await withTenantContext(tenantId, async (request) => {
      request.input("TenantId", sql.UniqueIdentifier, tenantId);
      request.input("Phone", sql.NVarChar(20), phone);
      request.input("Notes", sql.NVarChar(500), reason);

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
  } catch (err) {
    next(err);
  }
});
