"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.inventoryRouter = void 0;
const express_1 = require("express");
const mssql_1 = __importDefault(require("mssql"));
const zod_1 = require("zod");
const connection_1 = require("../../database/connection");
const deadlock_retry_1 = require("../../core/utils/deadlock-retry");
const redis_1 = require("../../core/config/redis");
const auth_middleware_1 = require("../../core/middlewares/auth.middleware");
const app_error_1 = require("../../core/errors/app.error");
exports.inventoryRouter = (0, express_1.Router)();
exports.inventoryRouter.use(auth_middleware_1.authenticateJwt, auth_middleware_1.tenantContextMiddleware);
const stockAdjustSchema = zod_1.z.object({
    adjustmentType: zod_1.z.enum(["RESTOCK", "OVERRIDE", "DAMAGE_WRITEOFF"]),
    quantity: zod_1.z.number().int(),
    reason: zod_1.z.string().max(300).optional(),
});
exports.inventoryRouter.patch("/:id/stock", (0, auth_middleware_1.requireRole)("ADMIN", "OWNER", "STAFF"), async (req, res, next) => {
    try {
        const { adjustmentType, quantity, reason } = stockAdjustSchema.parse(req.body);
        const tenantId = req.tenantId;
        const variantId = req.params.id;
        const actorId = req.user.sub;
        const updated = await (0, deadlock_retry_1.withDeadlockRetry)(() => (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("VariantId", mssql_1.default.UniqueIdentifier, variantId);
            const lockRes = await request.query(`
            SELECT Id, ProductId, StockQty
            FROM dbo.ProductVariants WITH (UPDLOCK, ROWLOCK)
            WHERE Id = @VariantId
          `);
            if (!lockRes.recordset.length) {
                throw new app_error_1.NotFoundError("Variant not found");
            }
            const current = lockRes.recordset[0];
            let newStock = current.StockQty;
            if (adjustmentType === "RESTOCK") {
                newStock += quantity;
            }
            else if (adjustmentType === "OVERRIDE") {
                newStock = quantity;
            }
            else if (adjustmentType === "DAMAGE_WRITEOFF") {
                newStock -= Math.abs(quantity);
            }
            if (newStock < 0) {
                throw new app_error_1.ConcurrencyStockError("CONCURRENCY_STOCK_DEPLETED: Insufficient stock");
            }
            request.input("NewStock", mssql_1.default.Int, newStock);
            const updateRes = await request.query(`
            UPDATE dbo.ProductVariants
            SET StockQty = @NewStock
            OUTPUT INSERTED.*
            WHERE Id = @VariantId
          `);
            request.input("TenantId", mssql_1.default.UniqueIdentifier, tenantId);
            request.input("ActorId", mssql_1.default.UniqueIdentifier, actorId);
            request.input("EntityId", mssql_1.default.NVarChar(80), variantId);
            request.input("Meta", mssql_1.default.NVarChar(mssql_1.default.MAX), JSON.stringify({ adjustmentType, quantity, oldStock: current.StockQty, newStock, reason }));
            await request.query(`
            INSERT INTO dbo.AuditLogs (TenantId, ActorId, Action, EntityName, EntityId, MetadataJson)
            VALUES (@TenantId, @ActorId, 'STOCK_ADJUSTMENT', 'ProductVariants', @EntityId, @Meta)
          `);
            return { variant: updateRes.recordset[0], productId: current.ProductId };
        }));
        await redis_1.redis.del(`cache:catalog:${tenantId}:${updated.productId}`);
        res.json({ success: true, data: updated.variant });
    }
    catch (err) {
        next(err);
    }
});
