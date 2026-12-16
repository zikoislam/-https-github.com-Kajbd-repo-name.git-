import { Router, Request, Response, NextFunction } from "express";
import crypto from "crypto";
import sql from "mssql";
import { z } from "zod";
import { authenticateJwt, requireRole, tenantContextMiddleware } from "../../core/middlewares/auth.middleware";
import { posAuthMiddleware } from "../../core/middlewares/pos-auth.middleware";
import { withTenantContext } from "../../database/connection";
import { withDeadlockRetry } from "../../core/utils/deadlock-retry";
import { redis } from "../../core/config/redis";
import { ConcurrencyStockError, NotFoundError, ValidationError } from "../../core/errors/app.error";

export const posRouter = Router();

const createKeySchema = z.object({
  keyName: z.string().min(2).max(100),
});

const posSyncSchema = z.object({
  customerName: z.string().default("Walk-in Customer"),
  customerPhone: z.string().default("+8801700000000"),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
});

posRouter.get(
  "/keys",
  authenticateJwt,
  tenantContextMiddleware,
  requireRole("OWNER"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const keys = await withTenantContext(req.tenantId!, async (request) => {
        const r = await request.query(`
          SELECT Id, KeyName, RIGHT(KeyHash, 8) AS MaskedSuffix, IsActive, CreatedAt
          FROM dbo.PosApiKeys
          WHERE IsActive = 1
          ORDER BY CreatedAt DESC
        `);
        return r.recordset.map((k) => ({ ...k, maskedKey: `pos_live_...${k.MaskedSuffix}` }));
      });
      res.json({ success: true, data: keys });
    } catch (err) {
      next(err);
    }
  }
);

posRouter.post(
  "/keys",
  authenticateJwt,
  tenantContextMiddleware,
  requireRole("OWNER"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { keyName } = createKeySchema.parse(req.body);
      const plaintextKey = `pos_live_${crypto.randomBytes(16).toString("hex")}`;
      const keyHash = crypto.createHash("sha256").update(plaintextKey).digest("hex");

      const created = await withTenantContext(req.tenantId!, async (request) => {
        request.input("TenantId", sql.UniqueIdentifier, req.tenantId!);
        request.input("KeyName", sql.NVarChar(100), keyName);
        request.input("KeyHash", sql.NVarChar(255), keyHash);
        const r = await request.query(`
          INSERT INTO dbo.PosApiKeys (TenantId, KeyName, KeyHash)
          OUTPUT INSERTED.Id, INSERTED.KeyName, INSERTED.CreatedAt
          VALUES (@TenantId, @KeyName, @KeyHash)
        `);
        return r.recordset[0];
      });

      res.status(201).json({ success: true, data: { ...created, plaintextKey } });
    } catch (err) {
      next(err);
    }
  }
);

posRouter.delete(
  "/keys/:id",
  authenticateJwt,
  tenantContextMiddleware,
  requireRole("OWNER"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await withTenantContext(req.tenantId!, async (request) => {
        request.input("Id", sql.UniqueIdentifier, req.params.id);
        await request.query(`UPDATE dbo.PosApiKeys SET IsActive = 0 WHERE Id = @Id`);
      });
      res.json({ success: true, revoked: true });
    } catch (err) {
      next(err);
    }
  }
);

posRouter.post("/sync", posAuthMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const idempotencyKey = req.headers["x-idempotency-key"];
    if (typeof idempotencyKey !== "string" || !idempotencyKey.trim()) {
      throw new ValidationError("x-idempotency-key header is required");
    }

    const tenantId = req.tenantId!;
    const cacheKey = `pos:idempotency:${tenantId}:${idempotencyKey.trim()}`;
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.status(200).json(JSON.parse(cached));
    }

    const body = posSyncSchema.parse(req.body);
    const touchedProductIds = new Set<string>();

    const result = await withDeadlockRetry(() =>
      withTenantContext(tenantId, async (request) => {
        let totalBdt = 0;
        const resolvedItems: Array<{ variantId: string; quantity: number; unitPriceBdt: number }> = [];

        for (const item of body.items) {
          const itemReq = new sql.Request(request.transaction);
          itemReq.input("VariantId", sql.UniqueIdentifier, item.variantId);
          const varRes = await itemReq.query(`
            SELECT Id, ProductId, PriceBdt, StockQty
            FROM dbo.ProductVariants WITH (UPDLOCK, ROWLOCK)
            WHERE Id = @VariantId
          `);
          if (!varRes.recordset.length) throw new NotFoundError(`Variant ${item.variantId} not found`);

          const v = varRes.recordset[0];
          if (v.StockQty < item.quantity) throw new ConcurrencyStockError(`Insufficient stock for ${item.variantId}`);

          itemReq.input("DeductQty", sql.Int, item.quantity);
          await itemReq.query(`UPDATE dbo.ProductVariants SET StockQty = StockQty - @DeductQty WHERE Id = @VariantId`);

          touchedProductIds.add(v.ProductId);
          totalBdt += Number(v.PriceBdt) * item.quantity;
          resolvedItems.push({ variantId: item.variantId, quantity: item.quantity, unitPriceBdt: Number(v.PriceBdt) });
        }

        const orderReq = new sql.Request(request.transaction);
        orderReq.input("TenantId", sql.UniqueIdentifier, tenantId);
        orderReq.input("CustomerName", sql.NVarChar(150), body.customerName);
        orderReq.input("CustomerPhone", sql.NVarChar(20), body.customerPhone);
        orderReq.input("TotalBdt", sql.Decimal(12, 2), totalBdt);
        const orderRes = await orderReq.query(`
          INSERT INTO dbo.Orders (TenantId, CustomerName, CustomerPhone, DeliveryAddress, TotalBdt, PaymentMethod, Status)
          OUTPUT INSERTED.*
          VALUES (@TenantId, @CustomerName, @CustomerPhone, 'POS_COUNTER', @TotalBdt, 'CASH', 'DELIVERED')
        `);
        const order = orderRes.recordset[0];

        for (const ri of resolvedItems) {
          const oiReq = new sql.Request(request.transaction);
          oiReq.input("TenantId", sql.UniqueIdentifier, tenantId);
          oiReq.input("OrderId", sql.UniqueIdentifier, order.Id);
          oiReq.input("VariantId", sql.UniqueIdentifier, ri.variantId);
          oiReq.input("Quantity", sql.Int, ri.quantity);
          oiReq.input("UnitPriceBdt", sql.Decimal(12, 2), ri.unitPriceBdt);
          await oiReq.query(`
            INSERT INTO dbo.OrderItems (TenantId, OrderId, VariantId, Quantity, UnitPriceBdt)
            VALUES (@TenantId, @OrderId, @VariantId, @Quantity, @UnitPriceBdt)
          `);
        }

        return order;
      })
    );

    for (const pid of touchedProductIds) {
      await redis.del(`cache:catalog:${tenantId}:${pid}`);
    }

    const responsePayload = { success: true, channel: "POS", data: result };
    await redis.set(cacheKey, JSON.stringify(responsePayload), "EX", 600);

    res.status(201).json(responsePayload);
  } catch (err) {
    next(err);
  }
});
