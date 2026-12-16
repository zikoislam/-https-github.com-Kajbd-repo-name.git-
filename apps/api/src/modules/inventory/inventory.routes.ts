import { Router, Request, Response, NextFunction } from "express";
import sql from "mssql";
import { z } from "zod";
import { withTenantContext } from "../../database/connection";
import { withDeadlockRetry } from "../../core/utils/deadlock-retry";
import { redis } from "../../core/config/redis";
import { authenticateJwt, requireRole, tenantContextMiddleware } from "../../core/middlewares/auth.middleware";
import { ConcurrencyStockError, NotFoundError } from "../../core/errors/app.error";

export const inventoryRouter = Router();

inventoryRouter.use(authenticateJwt, tenantContextMiddleware);

const stockAdjustSchema = z.object({
  adjustmentType: z.enum(["RESTOCK", "OVERRIDE", "DAMAGE_WRITEOFF"]),
  quantity: z.number().int(),
  reason: z.string().max(300).optional(),
});

inventoryRouter.patch(
  "/:id/stock",
  requireRole("ADMIN", "OWNER", "STAFF"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { adjustmentType, quantity, reason } = stockAdjustSchema.parse(req.body);
      const tenantId = req.tenantId!;
      const variantId = req.params.id;
      const actorId = req.user!.sub;

      const updated = await withDeadlockRetry(() =>
        withTenantContext(tenantId, async (request) => {
          request.input("VariantId", sql.UniqueIdentifier, variantId);
          const lockRes = await request.query(`
            SELECT Id, ProductId, StockQty
            FROM dbo.ProductVariants WITH (UPDLOCK, ROWLOCK)
            WHERE Id = @VariantId
          `);

          if (!lockRes.recordset.length) {
            throw new NotFoundError("Variant not found");
          }

          const current = lockRes.recordset[0];
          let newStock = current.StockQty;

          if (adjustmentType === "RESTOCK") {
            newStock += quantity;
          } else if (adjustmentType === "OVERRIDE") {
            newStock = quantity;
          } else if (adjustmentType === "DAMAGE_WRITEOFF") {
            newStock -= Math.abs(quantity);
          }

          if (newStock < 0) {
            throw new ConcurrencyStockError("CONCURRENCY_STOCK_DEPLETED: Insufficient stock");
          }

          request.input("NewStock", sql.Int, newStock);
          const updateRes = await request.query(`
            UPDATE dbo.ProductVariants
            SET StockQty = @NewStock
            OUTPUT INSERTED.*
            WHERE Id = @VariantId
          `);

          request.input("TenantId", sql.UniqueIdentifier, tenantId);
          request.input("ActorId", sql.UniqueIdentifier, actorId);
          request.input("EntityId", sql.NVarChar(80), variantId);
          request.input(
            "Meta",
            sql.NVarChar(sql.MAX),
            JSON.stringify({ adjustmentType, quantity, oldStock: current.StockQty, newStock, reason })
          );
          await request.query(`
            INSERT INTO dbo.AuditLogs (TenantId, ActorId, Action, EntityName, EntityId, MetadataJson)
            VALUES (@TenantId, @ActorId, 'STOCK_ADJUSTMENT', 'ProductVariants', @EntityId, @Meta)
          `);

          return { variant: updateRes.recordset[0], productId: current.ProductId };
        })
      );

      await redis.del(`cache:catalog:${tenantId}:${updated.productId}`);
      res.json({ success: true, data: updated.variant });
    } catch (err) {
      next(err);
    }
  }
);
