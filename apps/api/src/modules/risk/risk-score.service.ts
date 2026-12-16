import sql from "mssql";
import { withTenantContext } from "../../database/connection";
import { normalizeBdPhone } from "../webhooks/normalizers/phone.normalizer";

export type RiskTier = "LOW_RISK" | "MEDIUM_RISK" | "HIGH_RISK";
export type RiskAction = "ALLOW_AUTO_DISPATCH" | "REQUIRE_OTP_VERIFICATION" | "REQUIRE_MANUAL_CALL" | "BLOCK_ORDER";

export interface RiskEvaluation {
  phone: string;
  riskScore: number;
  riskTier: RiskTier;
  recommendedAction: RiskAction;
  isBlacklisted: boolean;
  notes: string | null;
}

export async function evaluateCustomerRisk(tenantId: string, rawPhone: string): Promise<RiskEvaluation> {
  const phone = normalizeBdPhone(rawPhone);

  return withTenantContext(tenantId, async (request) => {
    request.input("Phone", sql.NVarChar(20), phone);

    const profileRes = await request.query(`
      SELECT RiskScore, IsBlacklisted, Notes
      FROM dbo.CustomerRiskProfiles
      WHERE Phone = @Phone
    `);

    const statsRes = await request.query(`
      SELECT
        SUM(CASE WHEN Status = 'rto' THEN 1 ELSE 0 END) AS rtoCount,
        SUM(CASE WHEN Status = 'cancelled' THEN 1 ELSE 0 END) AS cancelledOrders,
        SUM(CASE WHEN Status = 'delivered' THEN 1 ELSE 0 END) AS successfulDeliveries
      FROM dbo.Orders
      WHERE CustomerPhone = @Phone
    `);

    const profile = profileRes.recordset[0];
    const stats = statsRes.recordset[0] || { rtoCount: 0, cancelledOrders: 0, successfulDeliveries: 0 };

    const rtoCount = Number(stats.rtoCount || 0);
    const cancelledOrders = Number(stats.cancelledOrders || 0);
    const successfulDeliveries = Number(stats.successfulDeliveries || 0);

    const rtoWeight = Number(process.env.RISK_RTO_WEIGHT ?? 30);
    const cancelWeight = Number(process.env.RISK_CANCEL_WEIGHT ?? 15);
    const deliveryCredit = Number(process.env.RISK_DELIVERY_CREDIT ?? 5);

    const riskScore = Math.min(
      100,
      Math.max(0, rtoCount * rtoWeight + cancelledOrders * cancelWeight - successfulDeliveries * deliveryCredit)
    );
    const isBlacklisted = Boolean(profile?.IsBlacklisted);

    let riskTier: RiskTier = "LOW_RISK";
    let recommendedAction: RiskAction = "ALLOW_AUTO_DISPATCH";

    if (isBlacklisted) {
      riskTier = "HIGH_RISK";
      recommendedAction = "BLOCK_ORDER";
    } else if (riskScore >= 61) {
      riskTier = "HIGH_RISK";
      recommendedAction = "REQUIRE_MANUAL_CALL";
    } else if (riskScore >= 31) {
      riskTier = "MEDIUM_RISK";
      recommendedAction = "REQUIRE_OTP_VERIFICATION";
    }

    return {
      phone,
      riskScore,
      riskTier,
      recommendedAction,
      isBlacklisted,
      notes: profile?.Notes ?? null,
    };
  });
}
