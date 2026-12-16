"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.catalogRouter = void 0;
const express_1 = require("express");
const mssql_1 = __importDefault(require("mssql"));
const zod_1 = require("zod");
const connection_1 = require("../../database/connection");
const redis_1 = require("../../core/config/redis");
const queues_1 = require("../../core/config/queues");
const auth_middleware_1 = require("../../core/middlewares/auth.middleware");
const app_error_1 = require("../../core/errors/app.error");
exports.catalogRouter = (0, express_1.Router)();
exports.catalogRouter.use(auth_middleware_1.authenticateJwt, auth_middleware_1.tenantContextMiddleware);
const createProductSchema = zod_1.z.object({
    name: zod_1.z.string().min(2).max(200),
    description: zod_1.z.string().optional(),
    category: zod_1.z.string().max(100).optional(),
});
const createVariantSchema = zod_1.z.object({
    sku: zod_1.z.string().min(2).max(80),
    priceBdt: zod_1.z.number().positive(),
    stockQty: zod_1.z.number().int().min(0).default(0),
});
exports.catalogRouter.get("/", async (req, res, next) => {
    try {
        const tenantId = req.tenantId;
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
        const offset = (page - 1) * limit;
        const data = await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("Offset", mssql_1.default.Int, offset);
            request.input("Limit", mssql_1.default.Int, limit);
            const productsRes = await request.query(`
        SELECT Id, Name, Description, Category, IsActive, CreatedAt
        FROM dbo.Products
        ORDER BY CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);
            return productsRes.recordset;
        });
        res.json({ success: true, page, limit, data });
    }
    catch (err) {
        next(err);
    }
});
exports.catalogRouter.post("/", (0, auth_middleware_1.requireRole)("ADMIN", "OWNER"), async (req, res, next) => {
    try {
        const body = createProductSchema.parse(req.body);
        const tenantId = req.tenantId;
        const product = await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("TenantId", mssql_1.default.UniqueIdentifier, tenantId);
            request.input("Name", mssql_1.default.NVarChar(200), body.name);
            request.input("Description", mssql_1.default.NVarChar(mssql_1.default.MAX), body.description ?? null);
            request.input("Category", mssql_1.default.NVarChar(100), body.category ?? null);
            const result = await request.query(`
        INSERT INTO dbo.Products (TenantId, Name, Description, Category)
        OUTPUT INSERTED.*
        VALUES (@TenantId, @Name, @Description, @Category)
      `);
            return result.recordset[0];
        });
        await queues_1.qdrantSyncQueue.add("sync-product", { tenantId, productId: product.Id, action: "upsert" });
        res.status(201).json({ success: true, data: product });
    }
    catch (err) {
        next(err);
    }
});
exports.catalogRouter.get("/:id", async (req, res, next) => {
    try {
        const tenantId = req.tenantId;
        const productId = req.params.id;
        const cacheKey = `cache:catalog:${tenantId}:${productId}`;
        const cached = await redis_1.redis.get(cacheKey);
        if (cached) {
            return res.json({ success: true, cached: true, data: JSON.parse(cached) });
        }
        const data = await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("Id", mssql_1.default.UniqueIdentifier, productId);
            const prod = await request.query(`SELECT * FROM dbo.Products WHERE Id = @Id`);
            if (!prod.recordset.length)
                throw new app_error_1.NotFoundError("Product not found");
            const vars = await request.query(`SELECT * FROM dbo.ProductVariants WHERE ProductId = @Id`);
            return { ...prod.recordset[0], variants: vars.recordset };
        });
        await redis_1.redis.set(cacheKey, JSON.stringify(data), "EX", 300);
        res.json({ success: true, cached: false, data });
    }
    catch (err) {
        next(err);
    }
});
exports.catalogRouter.put("/:id", (0, auth_middleware_1.requireRole)("ADMIN", "OWNER"), async (req, res, next) => {
    try {
        const body = createProductSchema.partial().parse(req.body);
        const tenantId = req.tenantId;
        const productId = req.params.id;
        const updated = await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("Id", mssql_1.default.UniqueIdentifier, productId);
            request.input("Name", mssql_1.default.NVarChar(200), body.name ?? null);
            request.input("Description", mssql_1.default.NVarChar(mssql_1.default.MAX), body.description ?? null);
            request.input("Category", mssql_1.default.NVarChar(100), body.category ?? null);
            const result = await request.query(`
        UPDATE dbo.Products
        SET Name = COALESCE(@Name, Name),
            Description = COALESCE(@Description, Description),
            Category = COALESCE(@Category, Category)
        OUTPUT INSERTED.*
        WHERE Id = @Id
      `);
            if (!result.recordset.length)
                throw new app_error_1.NotFoundError("Product not found");
            return result.recordset[0];
        });
        await redis_1.redis.del(`cache:catalog:${tenantId}:${productId}`);
        await queues_1.qdrantSyncQueue.add("sync-product", { tenantId, productId, action: "upsert" });
        res.json({ success: true, data: updated });
    }
    catch (err) {
        next(err);
    }
});
exports.catalogRouter.post("/:id/variants", (0, auth_middleware_1.requireRole)("ADMIN", "OWNER"), async (req, res, next) => {
    try {
        const body = createVariantSchema.parse(req.body);
        const tenantId = req.tenantId;
        const productId = req.params.id;
        const variant = await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("TenantId", mssql_1.default.UniqueIdentifier, tenantId);
            request.input("ProductId", mssql_1.default.UniqueIdentifier, productId);
            request.input("Sku", mssql_1.default.NVarChar(80), body.sku);
            request.input("PriceBdt", mssql_1.default.Decimal(12, 2), body.priceBdt);
            request.input("StockQty", mssql_1.default.Int, body.stockQty);
            const result = await request.query(`
        INSERT INTO dbo.ProductVariants (TenantId, ProductId, Sku, PriceBdt, StockQty)
        OUTPUT INSERTED.*
        VALUES (@TenantId, @ProductId, @Sku, @PriceBdt, @StockQty)
      `);
            return result.recordset[0];
        });
        await redis_1.redis.del(`cache:catalog:${tenantId}:${productId}`);
        res.status(201).json({ success: true, data: variant });
    }
    catch (err) {
        next(err);
    }
});
