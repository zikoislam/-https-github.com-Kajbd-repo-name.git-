"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.mfsWorker = void 0;
const bullmq_1 = require("bullmq");
const mssql_1 = __importDefault(require("mssql"));
const env_1 = require("../core/config/env");
const logger_1 = require("../core/utils/logger");
const connection_1 = require("../database/connection");
const bkash_parser_1 = require("../modules/payments/parsers/bkash.parser");
const nagad_parser_1 = require("../modules/payments/parsers/nagad.parser");
exports.mfsWorker = new bullmq_1.Worker("mfs-reconciliation", async (job) => {
    const { payload } = job.data;
    const smsText = payload?.message || "";
    const parsed = smsText.toLowerCase().includes("nagad")
        ? (0, nagad_parser_1.parseNagadSms)(smsText)
        : (0, bkash_parser_1.parseBkashSms)(smsText);
    if (!parsed || !payload?.tenantId) {
        logger_1.logger.warn("Unparseable MFS SMS or missing tenantId", { smsText });
        return { status: "IGNORED" };
    }
    await (0, connection_1.withTenantContext)(payload.tenantId, async (request) => {
        request.input("TenantId", mssql_1.default.UniqueIdentifier, payload.tenantId);
        request.input("Provider", mssql_1.default.NVarChar(20), parsed.provider);
        request.input("TrxId", mssql_1.default.NVarChar(100), parsed.trxId);
        request.input("AmountBdt", mssql_1.default.Decimal(12, 2), parsed.amount);
        await request.query(`
        INSERT INTO dbo.MfsTransactions (TenantId, Provider, TrxId, AmountBdt, Status)
        VALUES (@TenantId, @Provider, @TrxId, @AmountBdt, 'UNMATCHED')
      `);
        request.input("Phone", mssql_1.default.NVarChar(20), parsed.senderPhone);
        const matchRes = await request.query(`
        SELECT Id FROM dbo.Orders
        WHERE CustomerPhone = @Phone AND TotalBdt = @AmountBdt AND Status = 'PENDING'
      `);
        if (matchRes.recordset.length === 1) {
            const orderId = matchRes.recordset[0].Id;
            request.input("OrderId", mssql_1.default.UniqueIdentifier, orderId);
            await request.query(`
          UPDATE dbo.MfsTransactions SET OrderId = @OrderId, Status = 'CONFIRMED' WHERE TrxId = @TrxId;
          UPDATE dbo.Orders SET Status = 'CONFIRMED' WHERE Id = @OrderId;
        `);
            logger_1.logger.info("MFS TrxID auto-matched", { trxId: parsed.trxId, orderId });
        }
    });
    return { trxId: parsed.trxId, amount: parsed.amount };
}, { connection: { url: env_1.env.REDIS_URL } });
