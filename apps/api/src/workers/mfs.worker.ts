import { Worker, Job } from "bullmq";
import sql from "mssql";
import { env } from "../core/config/env";
import { logger } from "../core/utils/logger";
import { withTenantContext } from "../database/connection";
import { parseBkashSms } from "../modules/payments/parsers/bkash.parser";
import { parseNagadSms } from "../modules/payments/parsers/nagad.parser";

export const mfsWorker = new Worker(
  "mfs-reconciliation",
  async (job: Job) => {
    const { payload } = job.data as {
      deviceId: string;
      payload: { tenantId: string; sender?: string; message?: string };
    };

    const smsText = payload?.message || "";
    const parsed = smsText.toLowerCase().includes("nagad")
      ? parseNagadSms(smsText)
      : parseBkashSms(smsText);

    if (!parsed || !payload?.tenantId) {
      logger.warn("Unparseable MFS SMS or missing tenantId", { smsText });
      return { status: "IGNORED" };
    }

    await withTenantContext(payload.tenantId, async (request) => {
      request.input("TenantId", sql.UniqueIdentifier, payload.tenantId);
      request.input("Provider", sql.NVarChar(20), parsed.provider);
      request.input("TrxId", sql.NVarChar(100), parsed.trxId);
      request.input("AmountBdt", sql.Decimal(12, 2), parsed.amount);

      await request.query(`
        INSERT INTO dbo.MfsTransactions (TenantId, Provider, TrxId, AmountBdt, Status)
        VALUES (@TenantId, @Provider, @TrxId, @AmountBdt, 'UNMATCHED')
      `);

      request.input("Phone", sql.NVarChar(20), parsed.senderPhone);
      const matchRes = await request.query(`
        SELECT Id FROM dbo.Orders
        WHERE CustomerPhone = @Phone AND TotalBdt = @AmountBdt AND Status = 'PENDING'
      `);

      if (matchRes.recordset.length === 1) {
        const orderId = matchRes.recordset[0].Id;
        request.input("OrderId", sql.UniqueIdentifier, orderId);
        await request.query(`
          UPDATE dbo.MfsTransactions SET OrderId = @OrderId, Status = 'CONFIRMED' WHERE TrxId = @TrxId;
          UPDATE dbo.Orders SET Status = 'CONFIRMED' WHERE Id = @OrderId;
        `);
        logger.info("MFS TrxID auto-matched", { trxId: parsed.trxId, orderId });
      }
    });

    return { trxId: parsed.trxId, amount: parsed.amount };
  },
  { connection: { url: env.REDIS_URL } }
);
