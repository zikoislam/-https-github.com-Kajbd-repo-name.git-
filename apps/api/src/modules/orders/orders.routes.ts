import { Router, Request, Response, NextFunction } from "express";
import sql from "mssql";
import { z } from "zod";
import { authenticateJwt, requireRole, tenantContextMiddleware } from "../../core/middlewares/auth.middleware";
import { withTenantContext } from "../../database/connection";
import { withDeadlockRetry } from "../../core/utils/deadlock-retry";
import { redis } from "../../core/config/redis";
import { ConcurrencyStockError, NotFoundError } from "../../core/errors/app.error";
import { evaluateCustomerRisk } from "../risk/risk-score.service";
import { assertValidTransition, OrderStatus } from "./order-state-machine";

export const ordersRouter = Router();

ordersRouter.use(authenticateJwt, tenantContextMiddleware);

const createOrderSchema = z.object({
  customerName: z.string().min(2).max(150),
  customerPhone: z.string().min(6).max(20),
  deliveryAddress: z.string().min(5).max(500),
  district: z.string().min(2).max(60),
  postalCode: z.string().max(10).optional(),
  paymentMethod: z.enum(["COD", "BKASH", "NAGAD", "CARD"]).default("COD"),
  items: z
    .array(
      z.object({
        variantId: z.string().uuid(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
});

const statusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "DISPATCHED", "DELIVERED", "CANCELLED", "RTO_INITIATED", "RTO_RETURNED"]),
});

const verifyCallSchema = z.object({
  outcome: z.enum(["CONFIRMED", "CANCELLED", "NO_ANSWER"]),
  notes: z.string().max(500).optional(),
});

ordersRouter.post(
  "/",
  requireRole("OPERATIONS", "ADMIN", "OWNER"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = createOrderSchema.parse(req.body);
      const tenantId = req.tenantId!;
      const actorId = req.user!.sub;

      const risk = await evaluateCustomerRisk(tenantId, body.customerPhone);
      const touchedProductIds = new Set<string>();

      const createdOrder = await withDeadlockRetry(() =>
        withTenantContext(tenantId, async (request) => {
          let subtotalBdt = 0;
          const resolvedItems: Array<{ variantId: string; quantity: number; unitPriceBdt: number }> = [];

          for (const item of body.items) {
            const itemReq = new sql.Request(request.transaction);
            itemReq.input("VariantId", sql.UniqueIdentifier, item.variantId);
            const varRes = await itemReq.query(`
              SELECT Id, ProductId, PriceBdt, StockQty
              FROM dbo.ProductVariants WITH (UPDLOCK, ROWLOCK)
              WHERE Id = @VariantId
            `);

            if (!varRes.recordset.length) {
              throw new NotFoundError(`Variant ${item.variantId} not found`);
            }

            const variant = varRes.recordset[0];
            if (variant.StockQty < item.quantity) {
              throw new ConcurrencyStockError(`Insufficient stock for variant ${item.variantId}`);
            }

            itemReq.input("DeductQty", sql.Int, item.quantity);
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
          const geoReq = new sql.Request(request.transaction);
          geoReq.input("District", sql.NVarChar(60), body.district);
          const geoRes = await geoReq.query(`
            SELECT TOP 1 DeliveryZone FROM dbo.BdPostalRegistry WHERE District = @District
          `);
          const zone = geoRes.recordset[0]?.DeliveryZone ?? "OUTSIDE_DHAKA";
          const deliveryFeeBdt = zone === "INSIDE_DHAKA" ? 70 : 130;
          const totalBdt = subtotalBdt + deliveryFeeBdt;

          const orderReq = new sql.Request(request.transaction);
          orderReq.input("TenantId", sql.UniqueIdentifier, tenantId);
          orderReq.input("CustomerName", sql.NVarChar(150), body.customerName);
          orderReq.input("CustomerPhone", sql.NVarChar(20), risk.phone);
          orderReq.input("DeliveryAddress", sql.NVarChar(500), body.deliveryAddress);
          orderReq.input("PostalCode", sql.NVarChar(10), body.postalCode ?? null);
          orderReq.input("TotalBdt", sql.Decimal(12, 2), totalBdt);
          orderReq.input("PaymentMethod", sql.NVarChar(30), body.paymentMethod);

          const orderRes = await orderReq.query(`
            INSERT INTO dbo.Orders (TenantId, CustomerName, CustomerPhone, DeliveryAddress, PostalCode, TotalBdt, PaymentMethod, Status)
            OUTPUT INSERTED.*
            VALUES (@TenantId, @CustomerName, @CustomerPhone, @DeliveryAddress, @PostalCode, @TotalBdt, @PaymentMethod, 'PENDING')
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

          const auditReq = new sql.Request(request.transaction);
          auditReq.input("TenantId", sql.UniqueIdentifier, tenantId);
          auditReq.input("ActorId", sql.UniqueIdentifier, actorId);
          auditReq.input("EntityId", sql.NVarChar(80), order.Id);
          auditReq.input("Meta", sql.NVarChar(sql.MAX), JSON.stringify({ riskTier: risk.riskTier, deliveryFeeBdt, totalBdt }));
          await auditReq.query(`
            INSERT INTO dbo.AuditLogs (TenantId, ActorId, Action, EntityName, EntityId, MetadataJson)
            VALUES (@TenantId, @ActorId, 'ORDER_CREATED', 'Orders', @EntityId, @Meta)
          `);

          return { order, deliveryFeeBdt, risk };
        })
      );

      for (const pid of touchedProductIds) {
        await redis.del(`cache:catalog:${tenantId}:${pid}`);
      }

      res.status(201).json({ success: true, data: createdOrder });
    } catch (err) {
      next(err);
    }
  }
);

ordersRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenantId = req.tenantId!;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;
    const status = typeof req.query.status === "string" ? req.query.status : null;

    const data = await withTenantContext(tenantId, async (request) => {
      request.input("Offset", sql.Int, offset);
      request.input("Limit", sql.Int, limit);
      request.input("Status", sql.NVarChar(30), status);
      const result = await request.query(`
        SELECT * FROM dbo.Orders
        WHERE (@Status IS NULL OR Status = @Status)
        ORDER BY CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);
      return result.recordset;
    });

    res.json({ success: true, page, limit, data });
  } catch (err) {
    next(err);
  }
});

ordersRouter.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenantId = req.tenantId!;
    const orderId = req.params.id;

    const data = await withTenantContext(tenantId, async (request) => {
      request.input("OrderId", sql.UniqueIdentifier, orderId);
      const orderRes = await request.query(`SELECT * FROM dbo.Orders WHERE Id = @OrderId`);
      if (!orderRes.recordset.length) throw new NotFoundError("Order not found");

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
  } catch (err) {
    next(err);
  }
});

ordersRouter.patch(
  "/:id/status",
  requireRole("OPERATIONS", "ADMIN", "OWNER"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { status: nextStatus } = statusSchema.parse(req.body);
      const tenantId = req.tenantId!;
      const orderId = req.params.id;

      const updated = await withTenantContext(tenantId, async (request) => {
        request.input("OrderId", sql.UniqueIdentifier, orderId);
        const existing = await request.query(`SELECT Status FROM dbo.Orders WHERE Id = @OrderId`);
        if (!existing.recordset.length) throw new NotFoundError("Order not found");

        assertValidTransition(existing.recordset[0].Status, nextStatus as OrderStatus);

        request.input("NextStatus", sql.NVarChar(30), nextStatus);
        const resUpdate = await request.query(`
          UPDATE dbo.Orders SET Status = @NextStatus OUTPUT INSERTED.* WHERE Id = @OrderId
        `);

        const auditReq = new sql.Request(request.transaction);
        auditReq.input("TenantId", sql.UniqueIdentifier, tenantId);
        auditReq.input("ActorId", sql.UniqueIdentifier, req.user!.sub);
        auditReq.input("EntityId", sql.NVarChar(80), orderId);
        auditReq.input("Meta", sql.NVarChar(sql.MAX), JSON.stringify({ from: existing.recordset[0].Status, to: nextStatus }));
        await auditReq.query(`
          INSERT INTO dbo.AuditLogs (TenantId, ActorId, Action, EntityName, EntityId, MetadataJson)
          VALUES (@TenantId, @ActorId, 'ORDER_STATUS_CHANGED', 'Orders', @EntityId, @Meta)
        `);

        return resUpdate.recordset[0];
      });

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

ordersRouter.post(
  "/:id/verify-call",
  requireRole("OPERATIONS", "ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { outcome, notes } = verifyCallSchema.parse(req.body);
      const tenantId = req.tenantId!;
      const orderId = req.params.id;
      const actorId = req.user!.sub;

      await withTenantContext(tenantId, async (request) => {
        request.input("TenantId", sql.UniqueIdentifier, tenantId);
        request.input("ActorId", sql.UniqueIdentifier, actorId);
        request.input("EntityId", sql.NVarChar(80), orderId);
        request.input("Meta", sql.NVarChar(sql.MAX), JSON.stringify({ outcome, notes }));
        await request.query(`
          INSERT INTO dbo.AuditLogs (TenantId, ActorId, Action, EntityName, EntityId, MetadataJson)
          VALUES (@TenantId, @ActorId, 'CSR_MANUAL_CALL_VERIFY', 'Orders', @EntityId, @Meta)
        `);
      });

      res.json({ success: true, orderId, outcome });
    } catch (err) {
      next(err);
    }
  }
);
