import { Router, Request, Response, NextFunction } from "express";
import sql from "mssql";
import { z } from "zod";
import { withTenantContext } from "../../database/connection";
import { redis } from "../../core/config/redis";
import { qdrantSyncQueue } from "../../core/config/queues";
import { authenticateJwt, requireRole, tenantContextMiddleware } from "../../core/middlewares/auth.middleware";
import { NotFoundError } from "../../core/errors/app.error";

export const catalogRouter = Router();

catalogRouter.use(authenticateJwt, tenantContextMiddleware);

const createProductSchema = z.object({
  name: z.string().min(2).max(200),
  description: z.string().optional(),
  category: z.string().max(100).optional(),
});

const createVariantSchema = z.object({
  sku: z.string().min(2).max(80),
  priceBdt: z.number().positive(),
  stockQty: z.number().int().min(0).default(0),
});

catalogRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenantId = req.tenantId!;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const data = await withTenantContext(tenantId, async (request) => {
      request.input("Offset", sql.Int, offset);
      request.input("Limit", sql.Int, limit);
      const productsRes = await request.query(`
        SELECT Id, Name, Description, Category, IsActive, CreatedAt
        FROM dbo.Products
        ORDER BY CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);
      return productsRes.recordset;
    });

    res.json({ success: true, page, limit, data });
  } catch (err) {
    next(err);
  }
});

catalogRouter.post("/", requireRole("ADMIN", "OWNER"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = createProductSchema.parse(req.body);
    const tenantId = req.tenantId!;

    const product = await withTenantContext(tenantId, async (request) => {
      request.input("TenantId", sql.UniqueIdentifier, tenantId);
      request.input("Name", sql.NVarChar(200), body.name);
      request.input("Description", sql.NVarChar(sql.MAX), body.description ?? null);
      request.input("Category", sql.NVarChar(100), body.category ?? null);
      const result = await request.query(`
        INSERT INTO dbo.Products (TenantId, Name, Description, Category)
        OUTPUT INSERTED.*
        VALUES (@TenantId, @Name, @Description, @Category)
      `);
      return result.recordset[0];
    });

    await qdrantSyncQueue.add("sync-product", { tenantId, productId: product.Id, action: "upsert" });
    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
});

catalogRouter.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenantId = req.tenantId!;
    const productId = req.params.id;
    const cacheKey = `cache:catalog:${tenantId}:${productId}`;

    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json({ success: true, cached: true, data: JSON.parse(cached) });
    }

    const data = await withTenantContext(tenantId, async (request) => {
      request.input("Id", sql.UniqueIdentifier, productId);
      const prod = await request.query(`SELECT * FROM dbo.Products WHERE Id = @Id`);
      if (!prod.recordset.length) throw new NotFoundError("Product not found");

      const vars = await request.query(`SELECT * FROM dbo.ProductVariants WHERE ProductId = @Id`);
      return { ...prod.recordset[0], variants: vars.recordset };
    });

    await redis.set(cacheKey, JSON.stringify(data), "EX", 300);
    res.json({ success: true, cached: false, data });
  } catch (err) {
    next(err);
  }
});

catalogRouter.put("/:id", requireRole("ADMIN", "OWNER"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = createProductSchema.partial().parse(req.body);
    const tenantId = req.tenantId!;
    const productId = req.params.id;

    const updated = await withTenantContext(tenantId, async (request) => {
      request.input("Id", sql.UniqueIdentifier, productId);
      request.input("Name", sql.NVarChar(200), body.name ?? null);
      request.input("Description", sql.NVarChar(sql.MAX), body.description ?? null);
      request.input("Category", sql.NVarChar(100), body.category ?? null);
      const result = await request.query(`
        UPDATE dbo.Products
        SET Name = COALESCE(@Name, Name),
            Description = COALESCE(@Description, Description),
            Category = COALESCE(@Category, Category)
        OUTPUT INSERTED.*
        WHERE Id = @Id
      `);
      if (!result.recordset.length) throw new NotFoundError("Product not found");
      return result.recordset[0];
    });

    await redis.del(`cache:catalog:${tenantId}:${productId}`);
    await qdrantSyncQueue.add("sync-product", { tenantId, productId, action: "upsert" });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

catalogRouter.post("/:id/variants", requireRole("ADMIN", "OWNER"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = createVariantSchema.parse(req.body);
    const tenantId = req.tenantId!;
    const productId = req.params.id;

    const variant = await withTenantContext(tenantId, async (request) => {
      request.input("TenantId", sql.UniqueIdentifier, tenantId);
      request.input("ProductId", sql.UniqueIdentifier, productId);
      request.input("Sku", sql.NVarChar(80), body.sku);
      request.input("PriceBdt", sql.Decimal(12, 2), body.priceBdt);
      request.input("StockQty", sql.Int, body.stockQty);
      const result = await request.query(`
        INSERT INTO dbo.ProductVariants (TenantId, ProductId, Sku, PriceBdt, StockQty)
        OUTPUT INSERTED.*
        VALUES (@TenantId, @ProductId, @Sku, @PriceBdt, @StockQty)
      `);
      return result.recordset[0];
    });

    await redis.del(`cache:catalog:${tenantId}:${productId}`);
    res.status(201).json({ success: true, data: variant });
  } catch (err) {
    next(err);
  }
});
