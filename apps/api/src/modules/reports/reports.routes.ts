import { Router, Request, Response, NextFunction } from "express";
import sql from "mssql";
import { z } from "zod";
import { authenticateJwt, requireRole, tenantContextMiddleware } from "../../core/middlewares/auth.middleware";
import { withTenantContext } from "../../database/connection";

export const reportsRouter = Router();
reportsRouter.use(authenticateJwt, tenantContextMiddleware, requireRole("ADMIN", "OWNER"));

const kpiQuerySchema = z.object({
  dateFrom: z.string().datetime(),
  dateTo: z.string().datetime(),
});

reportsRouter.get("/executive-kpi", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { dateFrom, dateTo } = kpiQuerySchema.parse(req.query);
    const tenantId = req.tenantId!;

    const kpi = await withTenantContext(tenantId, async (request) => {
      request.input("DateFrom", sql.DateTime2, new Date(dateFrom));
      request.input("DateTo", sql.DateTime2, new Date(dateTo));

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
  } catch (err) {
    next(err);
  }
});

reportsRouter.get("/remittance-audit", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenantId = req.tenantId!;

    const discrepancies = await withTenantContext(tenantId, async (request) => {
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

    const totalDiscrepancyAmount = discrepancies.reduce(
      (sum, row) => sum + Number(row.discrepancyAmount || 0),
      0
    );

    res.json({
      success: true,
      data: {
        unreconciledCount: discrepancies.length,
        totalDiscrepancyAmount,
        discrepancies,
      },
    });
  } catch (err) {
    next(err);
  }
});
