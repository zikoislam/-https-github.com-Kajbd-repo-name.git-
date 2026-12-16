"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.mfsRouter = void 0;
const express_1 = require("express");
const mssql_1 = __importDefault(require("mssql"));
const zod_1 = require("zod");
const auth_middleware_1 = require("../../core/middlewares/auth.middleware");
const connection_1 = require("../../database/connection");
const app_error_1 = require("../../core/errors/app.error");
exports.mfsRouter = (0, express_1.Router)();
exports.mfsRouter.use(auth_middleware_1.authenticateJwt, auth_middleware_1.tenantContextMiddleware);
const manualMatchSchema = zod_1.z.object({
    mfsTransactionId: zod_1.z.string().uuid(),
    orderId: zod_1.z.string().uuid(),
});
exports.mfsRouter.get("/transactions", async (req, res, next) => {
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
            const r = await request.query(`
        SELECT * FROM dbo.MfsTransactions
        WHERE (@Status IS NULL OR Status = @Status)
        ORDER BY CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);
            return r.recordset;
        });
        res.json({ success: true, page, limit, data });
    }
    catch (err) {
        next(err);
    }
});
exports.mfsRouter.post("/match", (0, auth_middleware_1.requireRole)("OPERATIONS", "ADMIN", "OWNER"), async (req, res, next) => {
    try {
        const { mfsTransactionId, orderId } = manualMatchSchema.parse(req.body);
        const tenantId = req.tenantId;
        await (0, connection_1.withTenantContext)(tenantId, async (request) => {
            request.input("MfsId", mssql_1.default.UniqueIdentifier, mfsTransactionId);
            request.input("OrderId", mssql_1.default.UniqueIdentifier, orderId);
            const r = await request.query(`
          UPDATE dbo.MfsTransactions SET OrderId = @OrderId, Status = 'CONFIRMED'
          OUTPUT INSERTED.Id WHERE Id = @MfsId;
          UPDATE dbo.Orders SET Status = 'CONFIRMED' WHERE Id = @OrderId;
        `);
            if (!r.recordset.length)
                throw new app_error_1.NotFoundError("MFS transaction not found");
        });
        res.json({ success: true, mfsTransactionId, orderId, status: "CONFIRMED" });
    }
    catch (err) {
        next(err);
    }
});
