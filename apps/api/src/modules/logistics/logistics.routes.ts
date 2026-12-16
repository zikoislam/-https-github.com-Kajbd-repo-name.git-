import { Router, Request, Response, NextFunction } from "express";
import PDFDocument from "pdfkit";
import sql from "mssql";
import { z } from "zod";
import { authenticateJwt, requireRole, tenantContextMiddleware } from "../../core/middlewares/auth.middleware";
import { withTenantContext } from "../../database/connection";
import { courierRetryQueue } from "../../core/config/queues";
import { NotFoundError, UpstreamCourierError, ValidationError } from "../../core/errors/app.error";
import { SteadfastAdapter } from "./couriers/steadfast.adapter";
import { PathaoAdapter } from "./couriers/pathao.adapter";
import { RedxAdapter } from "./couriers/redx.adapter";

export const logisticsRouter = Router();
logisticsRouter.use(authenticateJwt, tenantContextMiddleware);

const adapters = {
  steadfast: new SteadfastAdapter(),
  pathao: new PathaoAdapter(),
  redx: new RedxAdapter(),
};

const dispatchSchema = z.object({
  orderId: z.string().uuid(),
  provider: z.enum(["steadfast", "pathao", "redx"]),
});

const bulkLabelsSchema = z.object({
  consignmentIds: z.array(z.string().uuid()).min(1),
});

logisticsRouter.post(
  "/dispatch",
  requireRole("OPERATIONS", "ADMIN", "OWNER"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { orderId, provider } = dispatchSchema.parse(req.body);
      const tenantId = req.tenantId!;

      const order = await withTenantContext(tenantId, async (request) => {
        request.input("OrderId", sql.UniqueIdentifier, orderId);
        const r = await request.query(`SELECT Id, CustomerName, CustomerPhone, DeliveryAddress, TotalBdt, PaymentMethod FROM dbo.Orders WHERE Id = @OrderId`);
        if (!r.recordset.length) throw new NotFoundError("Order not found");
        return r.recordset[0];
      });

      const payload = {
        orderId: order.Id,
        customerName: order.CustomerName,
        customerPhone: order.CustomerPhone,
        deliveryAddress: order.DeliveryAddress,
        codAmountBdt: order.PaymentMethod === "COD" ? Number(order.TotalBdt) : 0,
      };

      try {
        const booking = await adapters[provider].bookConsignment(payload);

        await withTenantContext(tenantId, async (request) => {
          request.input("TenantId", sql.UniqueIdentifier, tenantId);
          request.input("OrderId", sql.UniqueIdentifier, orderId);
          request.input("CourierName", sql.NVarChar(50), provider);
          request.input("TrackingCode", sql.NVarChar(100), booking.trackingCode);
          request.input("CodAmountBdt", sql.Decimal(12, 2), payload.codAmountBdt);
          await request.query(`
            INSERT INTO dbo.CourierConsignments (TenantId, OrderId, CourierName, TrackingCode, CodAmountBdt, Status)
            VALUES (@TenantId, @OrderId, @CourierName, @TrackingCode, @CodAmountBdt, 'booked');
            UPDATE dbo.Orders SET Status = 'DISPATCHED' WHERE Id = @OrderId;
          `);
        });

        return res.status(200).json({ success: true, data: booking });
      } catch (err) {
        if (err instanceof UpstreamCourierError) {
          await courierRetryQueue.add(
            "retry-dispatch",
            { tenantId, provider, order: payload },
            { attempts: 5, backoff: { type: "exponential", delay: 60000 } }
          );
          throw err;
        }
        throw err;
      }
    } catch (err) {
      next(err);
    }
  }
);

// 4-inch x 6-inch (288pt x 432pt) Thermal Label PDF Stream
logisticsRouter.post("/labels/bulk", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { consignmentIds } = bulkLabelsSchema.parse(req.body);
    const tenantId = req.tenantId!;

    const consignments = await withTenantContext(tenantId, async (request) => {
      const idsList = consignmentIds.map((id) => `'${id}'`).join(",");
      const r = await request.query(`
        SELECT c.Id, c.TrackingCode, c.CourierName, c.CodAmountBdt, o.CustomerName, o.CustomerPhone, o.DeliveryAddress
        FROM dbo.CourierConsignments c
        INNER JOIN dbo.Orders o ON o.Id = c.OrderId
        WHERE c.Id IN (${idsList})
      `);
      return r.recordset;
    });

    if (!consignments.length) throw new NotFoundError("No consignments found");

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'inline; filename="thermal-labels.pdf"');

    const doc = new PDFDocument({ size: [288, 432], margin: 16 });
    doc.pipe(res);

    consignments.forEach((c, idx) => {
      if (idx > 0) doc.addPage({ size: [288, 432], margin: 16 });
      doc.fontSize(14).text(`COURIER: ${String(c.CourierName).toUpperCase()}`, { align: "center" });
      doc.moveDown(0.5);
      doc.fontSize(11).text(`Tracking: ${c.TrackingCode}`);
      doc.fontSize(9).text(`Consignment ID: ${c.Id}`);
      doc.moveDown(0.5);
      doc.fontSize(10).text(`To: ${c.CustomerName}`);
      doc.text(`Phone: ${c.CustomerPhone}`);
      doc.text(`Address: ${c.DeliveryAddress}`);
      doc.moveDown(0.5);
      doc.fontSize(13).text(`COD: BDT ${c.CodAmountBdt}`, { align: "right" });
    });

    doc.end();
  } catch (err) {
    next(err);
  }
});

logisticsRouter.get("/manifest", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const date = typeof req.query.date === "string" ? req.query.date : "";
    if (!date) throw new ValidationError("date query parameter is required (YYYY-MM-DD)");
    const courier = typeof req.query.courier === "string" ? req.query.courier : null;
    const format = typeof req.query.format === "string" ? req.query.format.toUpperCase() : "JSON";
    const tenantId = req.tenantId!;

    const rows = await withTenantContext(tenantId, async (request) => {
      request.input("Date", sql.Date, date);
      request.input("Courier", sql.NVarChar(50), courier);
      const r = await request.query(`
        SELECT CourierName, TrackingCode, CodAmountBdt, Status, CreatedAt
        FROM dbo.CourierConsignments
        WHERE CAST(CreatedAt AS DATE) = @Date
          AND (@Courier IS NULL OR CourierName = @Courier)
        ORDER BY CourierName, CreatedAt
      `);
      return r.recordset;
    });

    if (format === "PDF") {
      res.setHeader("Content-Type", "application/pdf");
      const doc = new PDFDocument({ size: "A4", margin: 36 });
      doc.pipe(res);
      doc.fontSize(16).text(`Daily Dispatch Manifest — ${date}`);
      doc.moveDown();
      rows.forEach((r) => {
        doc.fontSize(10).text(`${r.CourierName.toUpperCase()} | ${r.TrackingCode} | COD: ${r.CodAmountBdt} BDT | ${r.Status}`);
      });
      doc.end();
      return;
    }

    res.json({ success: true, date, count: rows.length, data: rows });
  } catch (err) {
    next(err);
  }
});
