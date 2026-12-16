"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ordersRouter = void 0;
const express_1 = require("express");
const mssql_1 = __importDefault(require("mssql"));
const zod_1 = require("zod");
const auth_middleware_1 = require("../../core/middlewares/auth.middleware");
const connection_1 = require("../../database/connection");
const deadlock_retry_1 = require("../../core/utils/deadlock-retry");
const redis_1 = require("../../core/config/redis");
const app_error_1 = require("../../core/errors/app.error");
const risk_score_service_1 = require("../risk/risk-score.service");
const order_state_machine_1 = require("./order-state-machine");
exports.ordersRouter = (0, express_1.Router)();
exports.ordersRouter.use(auth_middleware_1.authenticateJwt, auth_middleware_1.tenantContextMiddleware);
const createOrderSchema = zod_1.z.object({
    customerName: zod_1.z.string().min(2).max(150),
    customerPhone: zod_1.z.string().min(6).max(20),
    deliveryAddress: zod_1.z.string().min(5).max(500),
    district: zod_1.z.string().min(2).max(60),
    postalCode: zod_1.z.string().max(10).optional(),
    paymentMethod: zod_1.z.enum(["COD", "BKASH", "NAGAD", "CARD"]).default("COD"),
    items: zod_1.z
        .array(zod_1.z.object({
        variantId: zod_1.z.string().uuid(),
        quantity: zod_1.z.number().int().positive(),
    }))
        .min(1),
});
const statusSchema = zod_1.z.object({
    status: zod_1.z.enum(["PENDING", "CONFIRMED", "DISPATCHED", "DELIVERED", "CANCELLED", "RTO_INITIATED", "RTO_RETURNED"]),
});
const verifyCallSchema = zod_1.z.object({
    outcome: zod_1.z.enum(["CONFIRMED", "CANCELLED", "NO_ANSWER"]),
    notes: zod_1.z.string().max(500).optional(),
});
exports.ordersRouter.post("/", (0, auth_middleware_1.requireRole)("OPERATIONS", "ADMIN", "OWNER"), async (req, res, next) => {
    try {
        const body = createOrderSchema.parse(req.body);
        const tenantId = req.tenantId;
        const actorId = req.user.sub;
        const risk = await (0, risk_score_service_1.evaluateCustomerRisk)(tenantId, body.customerPhone);
        const touchedProductIds = new Set();
        const createdOrder = await (0, deadlock_retry_1.withDeadlockRetry)(() => (0, connection_1.withTenantContext)(tenantId, async (request) => {
            let subtotalBdt = 0;
            const resolvedItems = [];
            for (const item of body.items) {
                const itemReq = new mssql_1.default.Request(request.transaction);
                itemReq.input("VariantId", mssql_1.default.UniqueIdentifier, item.variantId);
                const varRes = await itemReq.query(`
              SELECT Id, ProductId, PriceBdt, StockQty
              FROM dbo.ProductVariants WITH (UPDLOCK, ROWLOCK)
              WHERE Id = @VariantId
            `);
                if (!varRes.recordset.length) {
                    throw new app_error_1.NotFoundError(`Variant ${item.variantId} not found`);
                }
                const variant = varRes.recordset[0];
                if (variant.StockQty < item.quantity) {
                    throw new app_error_1.ConcurrencyStockError(`Insufficient stock for variant ${item.variantId}`);
                }
                itemReq.input("DeductQty", mssql_1.default.Int, item.quantity);
                await itemReq.query(`
              UPDATE dbo.ProductVariants
              SET StockQty = StockQty - @DeductQty
              WHERE Id = @VariantId
            `);
                touchedProductIds.add(variant.ProductId);
                subtotalBdt += Number(variant.PriceBdt) * item.quantity;
                resolvedItems.push({
                    variantId: item.variantId,
                    quantity: item.quantity,
                    unitPriceBdt: Number(variant.PriceBdt),
                });
            }
            // Delivery fee from BdPostalRegistry
            const geoReq = new mssql_1.default.Request(request.transaction);
            geoReq.input("District", mssql_1.default.NVarChar(60), body.district);
            const geoRes = await geoReq.query(`
            SELECT TOP 1 DeliveryZone FROM dbo.BdPostalRegistry WHERE District = @District
          `);
            const zone = geoRes.recordset[0]?.DeliveryZone ?? "OUTSIDE_DHAKA";
            const deliveryFeeBdt = zone === "INSIDE_DHAKA" ? 70 : 130;
            const totalBdt = subtotalBdt + deliveryFeeBdt;
            const orderReq = new mssql_1.default.Request(request.transaction);
            orderReq.input("TenantId", mssql_1.default.UniqueIdentifier, tenantId);
            orderReq.input("CustomerName", mssql_1.default.NVarChar(150), body.customerName);
            orderReq.input("CustomerPhone", mssql_1.default.NVarChar(20), risk.phone);
            orderReq.input("DeliveryAddress", mssql_1.default.NVarChar(500), body.deliveryAddress);
            orderReq.input("PostalCode", mssql_1.default.NVarChar(10), body.postalCode ?? null);
            orderReq.input("TotalBdt", mssql_1.default.Decimal(12, 2), totalBdt);
            orderReq.input("PaymentMethod", mssql_1.default.NVarChar(30), body.paymentMethod);
            const orderRes = await orderReq.query(`
            INSERT INTO dbo.Orders (TenantId, CustomerName, CustomerPhone, DeliveryAddress, PostalCode, TotalBdt, PaymentMethod, Status)
            OUTPUT INSERTED.*
            VALUES (@TenantId, @CustomerName, @CustomerPhone, @DeliveryAddress, @PostalCode, @TotalBdt, @PaymentMethod, 'PENDING')
          `);
            const order = orderRes.recordset[0];
            for (const ri of resolvedItems) {
                const oiReq = new mssql_1.default.Request(request.transaction);
                oiReq.input("TenantId", mssql_1.default.UniqueIdentifier, tenantId);
                oiReq.input("OrderId", mssql_1.default.UniqueIdentifier, order.Id);
                oiReq.input("VariantId", mssql_1.default.UniqueIdentifier, ri.variantId);
                oiReq.input("Quantity", mssql_1.default.Int, ri.quantity);
                oiReq.input("UnitPriceBdt", mssql_1.default.Decimal(12, 2), ri.unitPriceBdt);
                await oiReq.query(`
              INSERT INTO dbo.OrderItems (TenantId, OrderId, VariantId, Quantity, UnitPriceBdt)
              VALUES (@TenantId, @OrderId, @VariantId, @Quantity, @UnitPriceBdt)
            `);
            }
            const auditReq = new mssql_1.default.Request(request.transaction);
            auditReq.input("TenantId", mssql_1.default.UniqueIdentifier, tenantId);
            auditReq.input("ActorId", mssql_1.default.UniqueIdentifier, actorId);
            auditReq.input("EntityId", mssql_1.default.NVarChar(80), order.Id);
            auditReq.input("Meta", mssql_1.default.NVarChar(mssql_1.default.MAX), JSON.stringify({ riskTier: risk.riskTier, deliveryFeeBdt, totalBdt }));
            await auditReq.query(`
            INSERT INTO dbo.AuditLogs (TenantId, ActorId, Action, EntityName, EntityId, MetadataJson)
            VALUES (@TenantId, @ActorId, 'ORDER_CREATED', 'Orders', @EntityId, @Meta)
          `);
            return { order, deliveryFeeBdt, risk };
        }));
        for (const pid of touchedProductIds) {
            await redis_1.redis.del(`cache:catalog:${tenantId}:${pid}`);
        }
        res.status(201).json({ success: true, data: createdOrder });
    }
    catch (err) {
        next(err);
    }
});
exports.ordersRouter.get("/", async (req, res, next) => {
    try {
        const tenantId = req.tenantId;
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
        const offset = (page - 1) * limit;
        const status = typeof req.query.status === "string" ? req.query.status : null;
        const data = await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("Offset", mssql_1.default.Int, offset);
            request.input("Limit", mssql_1.default.Int, limit);
            request.input("Status", mssql_1.default.NVarChar(30), status);
            const result = await request.query(`
        SELECT * FROM dbo.Orders
        WHERE (@Status IS NULL OR Status = @Status)
        ORDER BY CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);
            return result.recordset;
        });
        res.json({ success: true, page, limit, data });
    }
    catch (err) {
        next(err);
    }
});
exports.ordersRouter.get("/:id", async (req, res, next) => {
    try {
        const tenantId = req.tenantId;
        const orderId = req.params.id;
        const data = await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("OrderId", mssql_1.default.UniqueIdentifier, orderId);
            const orderRes = await request.query(`SELECT * FROM dbo.Orders WHERE Id = @OrderId`);
            if (!orderRes.recordset.length)
                throw new app_error_1.NotFoundError("Order not found");
            const itemsRes = await request.query(`SELECT * FROM dbo.OrderItems WHERE OrderId = @OrderId`);
            const courierRes = await request.query(`SELECT * FROM dbo.CourierConsignments WHERE OrderId = @OrderId`);
            const mfsRes = await request.query(`SELECT * FROM dbo.MfsTransactions WHERE OrderId = @OrderId`);
            return {
                ...orderRes.recordset[0],
                items: itemsRes.recordset,
                consignments: courierRes.recordset,
                mfsTransactions: mfsRes.recordset,
            };
        });
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
});
exports.ordersRouter.patch("/:id/status", (0, auth_middleware_1.requireRole)("OPERATIONS", "ADMIN", "OWNER"), async (req, res, next) => {
    try {
        const { status: nextStatus } = statusSchema.parse(req.body);
        const tenantId = req.tenantId;
        const orderId = req.params.id;
        const updated = await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("OrderId", mssql_1.default.UniqueIdentifier, orderId);
            const existing = await request.query(`SELECT Status FROM dbo.Orders WHERE Id = @OrderId`);
            if (!existing.recordset.length)
                throw new app_error_1.NotFoundError("Order not found");
            (0, order_state_machine_1.assertValidTransition)(existing.recordset[0].Status, nextStatus);
            request.input("NextStatus", mssql_1.default.NVarChar(30), nextStatus);
            const resUpdate = await request.query(`
          UPDATE dbo.Orders SET Status = @NextStatus OUTPUT INSERTED.* WHERE Id = @OrderId
        `);
            const auditReq = new mssql_1.default.Request(request.transaction);
            auditReq.input("TenantId", mssql_1.default.UniqueIdentifier, tenantId);
            auditReq.input("ActorId", mssql_1.default.UniqueIdentifier, req.user.sub);
            auditReq.input("EntityId", mssql_1.default.NVarChar(80), orderId);
            auditReq.input("Meta", mssql_1.default.NVarChar(mssql_1.default.MAX), JSON.stringify({ from: existing.recordset[0].Status, to: nextStatus }));
            await auditReq.query(`
          INSERT INTO dbo.AuditLogs (TenantId, ActorId, Action, EntityName, EntityId, MetadataJson)
          VALUES (@TenantId, @ActorId, 'ORDER_STATUS_CHANGED', 'Orders', @EntityId, @Meta)
        `);
            return resUpdate.recordset[0];
        });
        res.json({ success: true, data: updated });
    }
    catch (err) {
        next(err);
    }
});
exports.ordersRouter.post("/:id/verify-call", (0, auth_middleware_1.requireRole)("OPERATIONS", "ADMIN"), async (req, res, next) => {
    try {
        const { outcome, notes } = verifyCallSchema.parse(req.body);
        const tenantId = req.tenantId;
        const orderId = req.params.id;
        const actorId = req.user.sub;
        await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("TenantId", mssql_1.default.UniqueIdentifier, tenantId);
            request.input("ActorId", mssql_1.default.UniqueIdentifier, actorId);
            request.input("EntityId", mssql_1.default.NVarChar(80), orderId);
            request.input("Meta", mssql_1.default.NVarChar(mssql_1.default.MAX), JSON.stringify({ outcome, notes }));
            await request.query(`
          INSERT INTO dbo.AuditLogs (TenantId, ActorId, Action, EntityName, EntityId, MetadataJson)
          VALUES (@TenantId, @ActorId, 'CSR_MANUAL_CALL_VERIFY', 'Orders', @EntityId, @Meta)
        `);
        });
        res.json({ success: true, orderId, outcome });
    }
    catch (err) {
        next(err);
    }
});
