"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logisticsRouter = void 0;
const express_1 = require("express");
const pdfkit_1 = __importDefault(require("pdfkit"));
const mssql_1 = __importDefault(require("mssql"));
const zod_1 = require("zod");
const auth_middleware_1 = require("../../core/middlewares/auth.middleware");
const connection_1 = require("../../database/connection");
const queues_1 = require("../../core/config/queues");
const app_error_1 = require("../../core/errors/app.error");
const steadfast_adapter_1 = require("./couriers/steadfast.adapter");
const pathao_adapter_1 = require("./couriers/pathao.adapter");
const redx_adapter_1 = require("./couriers/redx.adapter");
exports.logisticsRouter = (0, express_1.Router)();
exports.logisticsRouter.use(auth_middleware_1.authenticateJwt, auth_middleware_1.tenantContextMiddleware);
const adapters = {
    steadfast: new steadfast_adapter_1.SteadfastAdapter(),
    pathao: new pathao_adapter_1.PathaoAdapter(),
    redx: new redx_adapter_1.RedxAdapter(),
};
const dispatchSchema = zod_1.z.object({
    orderId: zod_1.z.string().uuid(),
    provider: zod_1.z.enum(["steadfast", "pathao", "redx"]),
});
const bulkLabelsSchema = zod_1.z.object({
    consignmentIds: zod_1.z.array(zod_1.z.string().uuid()).min(1),
});
exports.logisticsRouter.post("/dispatch", (0, auth_middleware_1.requireRole)("OPERATIONS", "ADMIN", "OWNER"), async (req, res, next) => {
    try {
        const { orderId, provider } = dispatchSchema.parse(req.body);
        const tenantId = req.tenantId;
        const order = await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("OrderId", mssql_1.default.UniqueIdentifier, orderId);
            const r = await request.query(`SELECT Id, CustomerName, CustomerPhone, DeliveryAddress, TotalBdt, PaymentMethod FROM dbo.Orders WHERE Id = @OrderId`);
            if (!r.recordset.length)
                throw new app_error_1.NotFoundError("Order not found");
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
            await (0, connection_1.withTenantContext)(tenantId, async (request) => {
                request.input("TenantId", mssql_1.default.UniqueIdentifier, tenantId);
                request.input("OrderId", mssql_1.default.UniqueIdentifier, orderId);
                request.input("CourierName", mssql_1.default.NVarChar(50), provider);
                request.input("TrackingCode", mssql_1.default.NVarChar(100), booking.trackingCode);
                request.input("CodAmountBdt", mssql_1.default.Decimal(12, 2), payload.codAmountBdt);
                await request.query(`
            INSERT INTO dbo.CourierConsignments (TenantId, OrderId, CourierName, TrackingCode, CodAmountBdt, Status)
            VALUES (@TenantId, @OrderId, @CourierName, @TrackingCode, @CodAmountBdt, 'booked');
            UPDATE dbo.Orders SET Status = 'DISPATCHED' WHERE Id = @OrderId;
          `);
            });
            return res.status(200).json({ success: true, data: booking });
        }
        catch (err) {
            if (err instanceof app_error_1.UpstreamCourierError) {
                await queues_1.courierRetryQueue.add("retry-dispatch", { tenantId, provider, order: payload }, { attempts: 5, backoff: { type: "exponential", delay: 60000 } });
                throw err;
            }
            throw err;
        }
    }
    catch (err) {
        next(err);
    }
});
// 4-inch x 6-inch (288pt x 432pt) Thermal Label PDF Stream
exports.logisticsRouter.post("/labels/bulk", async (req, res, next) => {
    try {
        const { consignmentIds } = bulkLabelsSchema.parse(req.body);
        const tenantId = req.tenantId;
        const consignments = await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            const idsList = consignmentIds.map((id) => `'${id}'`).join(",");
            const r = await request.query(`
        SELECT c.Id, c.TrackingCode, c.CourierName, c.CodAmountBdt, o.CustomerName, o.CustomerPhone, o.DeliveryAddress
        FROM dbo.CourierConsignments c
        INNER JOIN dbo.Orders o ON o.Id = c.OrderId
        WHERE c.Id IN (${idsList})
      `);
            return r.recordset;
        });
        if (!consignments.length)
            throw new app_error_1.NotFoundError("No consignments found");
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", 'inline; filename="thermal-labels.pdf"');
        const doc = new pdfkit_1.default({ size: [288, 432], margin: 16 });
        doc.pipe(res);
        consignments.forEach((c, idx) => {
            if (idx > 0)
                doc.addPage({ size: [288, 432], margin: 16 });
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
    }
    catch (err) {
        next(err);
    }
});
exports.logisticsRouter.get("/manifest", async (req, res, next) => {
    try {
        const date = typeof req.query.date === "string" ? req.query.date : "";
        if (!date)
            throw new app_error_1.ValidationError("date query parameter is required (YYYY-MM-DD)");
        const courier = typeof req.query.courier === "string" ? req.query.courier : null;
        const format = typeof req.query.format === "string" ? req.query.format.toUpperCase() : "JSON";
        const tenantId = req.tenantId;
        const rows = await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("Date", mssql_1.default.Date, date);
            request.input("Courier", mssql_1.default.NVarChar(50), courier);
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
            const doc = new pdfkit_1.default({ size: "A4", margin: 36 });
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
    }
    catch (err) {
        next(err);
    }
});
