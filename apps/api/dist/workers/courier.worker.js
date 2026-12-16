"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.courierWorker = void 0;
const bullmq_1 = require("bullmq");
const mssql_1 = __importDefault(require("mssql"));
const env_1 = require("../core/config/env");
const logger_1 = require("../core/utils/logger");
const connection_1 = require("../database/connection");
const steadfast_adapter_1 = require("../modules/logistics/couriers/steadfast.adapter");
const pathao_adapter_1 = require("../modules/logistics/couriers/pathao.adapter");
const redx_adapter_1 = require("../modules/logistics/couriers/redx.adapter");
const adapters = {
    steadfast: new steadfast_adapter_1.SteadfastAdapter(),
    pathao: new pathao_adapter_1.PathaoAdapter(),
    redx: new redx_adapter_1.RedxAdapter(),
};
exports.courierWorker = new bullmq_1.Worker("courier-retry", async (job) => {
    const { tenantId, provider, order } = job.data;
    const adapter = adapters[provider];
    const booking = await adapter.bookConsignment(order);
    await (0, connection_1.withTenantContext)(tenantId, async (request) => {
        request.input("TenantId", mssql_1.default.UniqueIdentifier, tenantId);
        request.input("OrderId", mssql_1.default.UniqueIdentifier, order.orderId);
        request.input("CourierName", mssql_1.default.NVarChar(50), provider);
        request.input("TrackingCode", mssql_1.default.NVarChar(100), booking.trackingCode);
        request.input("CodAmountBdt", mssql_1.default.Decimal(12, 2), order.codAmountBdt);
        await request.query(`
        INSERT INTO dbo.CourierConsignments (TenantId, OrderId, CourierName, TrackingCode, CodAmountBdt, Status)
        VALUES (@TenantId, @OrderId, @CourierName, @TrackingCode, @CodAmountBdt, 'booked');
        UPDATE dbo.Orders SET Status = 'DISPATCHED' WHERE Id = @OrderId;
      `);
    });
    logger_1.logger.info("Courier retry succeeded", { orderId: order.orderId, provider, trackingCode: booking.trackingCode });
    return booking;
}, { connection: { url: env_1.env.REDIS_URL } });
