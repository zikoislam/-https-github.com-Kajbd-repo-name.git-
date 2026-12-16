"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportsRouter = void 0;
const express_1 = require("express");
const mssql_1 = __importDefault(require("mssql"));
const zod_1 = require("zod");
const auth_middleware_1 = require("../../core/middlewares/auth.middleware");
const connection_1 = require("../../database/connection");
exports.reportsRouter = (0, express_1.Router)();
exports.reportsRouter.use(auth_middleware_1.authenticateJwt, auth_middleware_1.tenantContextMiddleware, (0, auth_middleware_1.requireRole)("ADMIN", "OWNER"));
const kpiQuerySchema = zod_1.z.object({
    dateFrom: zod_1.z.string().datetime(),
    dateTo: zod_1.z.string().datetime(),
});
exports.reportsRouter.get("/executive-kpi", async (req, res, next) => {
    try {
        const { dateFrom, dateTo } = kpiQuerySchema.parse(req.query);
        const tenantId = req.tenantId;
        const kpi = await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("DateFrom", mssql_1.default.DateTime2, new Date(dateFrom));
            request.input("DateTo", mssql_1.default.DateTime2, new Date(dateTo));
            const r = await request.query(`
        SELECT
          COUNT(*) AS totalOrders,
          ISNULL(SUM(TotalBdt), 0) AS grossRevenue,
          ISNULL(SUM(CASE WHEN PaymentMethod <> 'COD' THEN TotalBdt ELSE 0 END), 0) AS totalAdvanceCollected,
          SUM(CASE WHEN Status = 'DELIVERED' THEN 1 ELSE 0 END) AS deliveredOrders,
          SUM(CASE WHEN Status = 'RTO_RETURNED' THEN 1 ELSE 0 END) AS rtoReturnedOrders,
          SUM(CASE WHEN Status = 'CANCELLED' THEN 1 ELSE 0 END) AS cancelledOrders
        FROM dbo.Orders
        WHERE CreatedAt >= @DateFrom AND CreatedAt <= @DateTo
      `);
            return r.recordset[0];
        });
        const total = Number(kpi.totalOrders || 0);
        const delivered = Number(kpi.deliveredOrders || 0);
        const rto = Number(kpi.rtoReturnedOrders || 0);
        res.json({
            success: true,
            data: {
                totalOrders: total,
                grossRevenue: Number(kpi.grossRevenue || 0),
                totalAdvanceCollected: Number(kpi.totalAdvanceCollected || 0),
                deliveredOrders: delivered,
                rtoReturnedOrders: rto,
                cancelledOrders: Number(kpi.cancelledOrders || 0),
                rtoRatePercent: total > 0 ? Number(((rto / total) * 100).toFixed(2)) : 0,
                deliverySuccessRatePercent: total > 0 ? Number(((delivered / total) * 100).toFixed(2)) : 0,
            },
        });
    }
    catch (err) {
        next(err);
    }
});
exports.reportsRouter.get("/remittance-audit", async (req, res, next) => {
    try {
        const tenantId = req.tenantId;
        const discrepancies = await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            const r = await request.query(`
        SELECT
          c.Id AS consignmentId,
          c.OrderId AS orderId,
          c.CourierName AS courierName,
          c.TrackingCode AS trackingCode,
          c.CodAmountBdt AS codToCollect,
          ISNULL(m.AmountBdt, 0) AS remittedAmount,
          (c.CodAmountBdt - ISNULL(m.AmountBdt, 0)) AS discrepancyAmount
        FROM dbo.CourierConsignments c
        INNER JOIN dbo.Orders o ON o.Id = c.OrderId
        LEFT JOIN dbo.MfsTransactions m ON m.OrderId = o.Id AND m.Status = 'CONFIRMED'
        WHERE o.Status = 'DELIVERED'
          AND c.CodAmountBdt > 0
          AND ISNULL(m.AmountBdt, 0) <> c.CodAmountBdt
      `);
            return r.recordset;
        });
        const totalDiscrepancyAmount = discrepancies.reduce((sum, row) => sum + Number(row.discrepancyAmount || 0), 0);
        res.json({
            success: true,
            data: {
                unreconciledCount: discrepancies.length,
                totalDiscrepancyAmount,
                discrepancies,
            },
        });
    }
    catch (err) {
        next(err);
    }
});
