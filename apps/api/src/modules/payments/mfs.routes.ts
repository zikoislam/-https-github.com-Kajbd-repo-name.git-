import { Router, Request, Response, NextFunction } from "express";
import sql from "mssql";
import { z } from "zod";
import { authenticateJwt, requireRole, tenantContextMiddleware } from "../../core/middlewares/auth.middleware";
import { withTenantContext } from "../../database/connection";
import { NotFoundError } from "../../core/errors/app.error";

export const mfsRouter = Router();
mfsRouter.use(authenticateJwt, tenantContextMiddleware);

const manualMatchSchema = z.object({
  mfsTransactionId: z.string().uuid(),
  orderId: z.string().uuid(),
});

mfsRouter.get("/transactions", async (req: Request, res: Response, next: NextFunction) => {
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
      const r = await request.query(`
        SELECT * FROM dbo.MfsTransactions
        WHERE (@Status IS NULL OR Status = @Status)
        ORDER BY CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);
      return r.recordset;
    });

    res.json({ success: true, page, limit, data });
  } catch (err) {
    next(err);
  }
});

mfsRouter.post(
  "/match",
  requireRole("OPERATIONS", "ADMIN", "OWNER"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { mfsTransactionId, orderId } = manualMatchSchema.parse(req.body);
      const tenantId = req.tenantId!;

      await withTenantContext(tenantId, async (request) => {
        request.input("MfsId", sql.UniqueIdentifier, mfsTransactionId);
        request.input("OrderId", sql.UniqueIdentifier, orderId);
        const r = await request.query(`
          UPDATE dbo.MfsTransactions SET OrderId = @OrderId, Status = 'CONFIRMED'
          OUTPUT INSERTED.Id WHERE Id = @MfsId;
          UPDATE dbo.Orders SET Status = 'CONFIRMED' WHERE Id = @OrderId;
        `);
        if (!r.recordset.length) throw new NotFoundError("MFS transaction not found");
      });

      res.json({ success: true, mfsTransactionId, orderId, status: "CONFIRMED" });
    } catch (err) {
      next(err);
    }
  }
);
