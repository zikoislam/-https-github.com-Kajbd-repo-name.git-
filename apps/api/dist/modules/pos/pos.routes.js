"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.posRouter = void 0;
const express_1 = require("express");
const crypto_1 = __importDefault(require("crypto"));
const mssql_1 = __importDefault(require("mssql"));
const zod_1 = require("zod");
const auth_middleware_1 = require("../../core/middlewares/auth.middleware");
const pos_auth_middleware_1 = require("../../core/middlewares/pos-auth.middleware");
const connection_1 = require("../../database/connection");
const deadlock_retry_1 = require("../../core/utils/deadlock-retry");
const redis_1 = require("../../core/config/redis");
const app_error_1 = require("../../core/errors/app.error");
exports.posRouter = (0, express_1.Router)();
const createKeySchema = zod_1.z.object({
    keyName: zod_1.z.string().min(2).max(100),
});
const posSyncSchema = zod_1.z.object({
    customerName: zod_1.z.string().default("Walk-in Customer"),
    customerPhone: zod_1.z.string().default("+8801700000000"),
    items: zod_1.z
        .array(zod_1.z.object({
        variantId: zod_1.z.string().uuid(),
        quantity: zod_1.z.number().int().positive(),
    }))
        .min(1),
});
exports.posRouter.get("/keys", auth_middleware_1.authenticateJwt, auth_middleware_1.tenantContextMiddleware, (0, auth_middleware_1.requireRole)("OWNER"), async (req, res, next) => {
    try {
        const keys = await (0, connection_1.withTenantContext)(req.tenantId, async (request) => {
            const r = await request.query(`
          SELECT Id, KeyName, RIGHT(KeyHash, 8) AS MaskedSuffix, IsActive, CreatedAt
          FROM dbo.PosApiKeys
          WHERE IsActive = 1
          ORDER BY CreatedAt DESC
        `);
            return r.recordset.map((k) => ({ ...k, maskedKey: `pos_live_...${k.MaskedSuffix}` }));
        });
        res.json({ success: true, data: keys });
    }
    catch (err) {
        next(err);
    }
});
exports.posRouter.post("/keys", auth_middleware_1.authenticateJwt, auth_middleware_1.tenantContextMiddleware, (0, auth_middleware_1.requireRole)("OWNER"), async (req, res, next) => {
    try {
        const { keyName } = createKeySchema.parse(req.body);
        const plaintextKey = `pos_live_${crypto_1.default.randomBytes(16).toString("hex")}`;
        const keyHash = crypto_1.default.createHash("sha256").update(plaintextKey).digest("hex");
        const created = await (0, connection_1.withTenantContext)(req.tenantId, async (request) => {
            request.input("TenantId", mssql_1.default.UniqueIdentifier, req.tenantId);
            request.input("KeyName", mssql_1.default.NVarChar(100), keyName);
            request.input("KeyHash", mssql_1.default.NVarChar(255), keyHash);
            const r = await request.query(`
          INSERT INTO dbo.PosApiKeys (TenantId, KeyName, KeyHash)
          OUTPUT INSERTED.Id, INSERTED.KeyName, INSERTED.CreatedAt
          VALUES (@TenantId, @KeyName, @KeyHash)
        `);
            return r.recordset[0];
        });
        res.status(201).json({ success: true, data: { ...created, plaintextKey } });
    }
    catch (err) {
        next(err);
    }
});
exports.posRouter.delete("/keys/:id", auth_middleware_1.authenticateJwt, auth_middleware_1.tenantContextMiddleware, (0, auth_middleware_1.requireRole)("OWNER"), async (req, res, next) => {
    try {
        await (0, connection_1.withTenantContext)(req.tenantId, async (request) => {
            request.input("Id", mssql_1.default.UniqueIdentifier, req.params.id);
            await request.query(`UPDATE dbo.PosApiKeys SET IsActive = 0 WHERE Id = @Id`);
        });
        res.json({ success: true, revoked: true });
    }
    catch (err) {
        next(err);
    }
});
exports.posRouter.post("/sync", pos_auth_middleware_1.posAuthMiddleware, async (req, res, next) => {
    try {
        const idempotencyKey = req.headers["x-idempotency-key"];
        if (typeof idempotencyKey !== "string" || !idempotencyKey.trim()) {
            throw new app_error_1.ValidationError("x-idempotency-key header is required");
        }
        const tenantId = req.tenantId;
        const cacheKey = `pos:idempotency:${tenantId}:${idempotencyKey.trim()}`;
        const cached = await redis_1.redis.get(cacheKey);
        if (cached) {
            return res.status(200).json(JSON.parse(cached));
        }
        const body = posSyncSchema.parse(req.body);
        const touchedProductIds = new Set();
        const result = await (0, deadlock_retry_1.withDeadlockRetry)(() => (0, connection_1.withTenantContext)(tenantId, async (request) => {
            let totalBdt = 0;
            const resolvedItems = [];
            for (const item of body.items) {
                const itemReq = new mssql_1.default.Request(request.transaction);
                itemReq.input("VariantId", mssql_1.default.UniqueIdentifier, item.variantId);
                const varRes = await itemReq.query(`
            SELECT Id, ProductId, PriceBdt, StockQty
            FROM dbo.ProductVariants WITH (UPDLOCK, ROWLOCK)
            WHERE Id = @VariantId
          `);
                if (!varRes.recordset.length)
                    throw new app_error_1.NotFoundError(`Variant ${item.variantId} not found`);
                const v = varRes.recordset[0];
                if (v.StockQty < item.quantity)
                    throw new app_error_1.ConcurrencyStockError(`Insufficient stock for ${item.variantId}`);
                itemReq.input("DeductQty", mssql_1.default.Int, item.quantity);
                await itemReq.query(`UPDATE dbo.ProductVariants SET StockQty = StockQty - @DeductQty WHERE Id = @VariantId`);
                touchedProductIds.add(v.ProductId);
                totalBdt += Number(v.PriceBdt) * item.quantity;
                resolvedItems.push({ variantId: item.variantId, quantity: item.quantity, unitPriceBdt: Number(v.PriceBdt) });
            }
            const orderReq = new mssql_1.default.Request(request.transaction);
            orderReq.input("TenantId", mssql_1.default.UniqueIdentifier, tenantId);
            orderReq.input("CustomerName", mssql_1.default.NVarChar(150), body.customerName);
            orderReq.input("CustomerPhone", mssql_1.default.NVarChar(20), body.customerPhone);
            orderReq.input("TotalBdt", mssql_1.default.Decimal(12, 2), totalBdt);
            const orderRes = await orderReq.query(`
          INSERT INTO dbo.Orders (TenantId, CustomerName, CustomerPhone, DeliveryAddress, TotalBdt, PaymentMethod, Status)
          OUTPUT INSERTED.*
          VALUES (@TenantId, @CustomerName, @CustomerPhone, 'POS_COUNTER', @TotalBdt, 'CASH', 'DELIVERED')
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
            return order;
        }));
        for (const pid of touchedProductIds) {
            await redis_1.redis.del(`cache:catalog:${tenantId}:${pid}`);
        }
        const responsePayload = { success: true, channel: "POS", data: result };
        await redis_1.redis.set(cacheKey, JSON.stringify(responsePayload), "EX", 600);
        res.status(201).json(responsePayload);
    }
    catch (err) {
        next(err);
    }
});
