"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateJwt = authenticateJwt;
exports.requireRole = requireRole;
exports.tenantContextMiddleware = tenantContextMiddleware;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const mssql_1 = __importDefault(require("mssql"));
const env_1 = require("../config/env");
const redis_1 = require("../config/redis");
const connection_1 = require("../../database/connection");
const app_error_1 = require("../errors/app.error");
async function authenticateJwt(req, _res, next) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader?.startsWith("Bearer ")) {
            throw new app_error_1.AuthenticationError("Missing or invalid Authorization header");
        }
        const token = authHeader.slice(7);
        const decoded = jsonwebtoken_1.default.verify(token, env_1.env.JWT_SECRET);
        const isDenied = await redis_1.redis.get(`auth:denylist:${decoded.jti}`);
        if (isDenied) {
            throw new app_error_1.AuthenticationError("Token has been revoked");
        }
        req.user = decoded;
        req.tenantId = decoded.tenantId;
        next();
    }
    catch (err) {
        if (err instanceof app_error_1.AuthenticationError)
            return next(err);
        return next(new app_error_1.AuthenticationError("Invalid or expired token"));
    }
}
function requireRole(...roles) {
    return (req, _res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return next(new app_error_1.ForbiddenError("Insufficient role permissions", "FORBIDDEN_ROLE"));
        }
        next();
    };
}
async function tenantContextMiddleware(req, _res, next) {
    try {
        const tenantId = req.user?.tenantId;
        if (!tenantId) {
            throw new app_error_1.AuthenticationError("Missing tenant context");
        }
        const pool = await (0, connection_1.getPool)();
        const result = await pool
            .request()
            .input("TenantId", mssql_1.default.UniqueIdentifier, tenantId)
            .query(`SELECT IsActive FROM dbo.Tenants WHERE Id = @TenantId`);
        if (!result.recordset.length || !result.recordset[0].IsActive) {
            throw new app_error_1.ForbiddenError("Tenant account is suspended", "TENANT_SUSPENDED");
        }
        req.tenantId = tenantId;
        next();
    }
    catch (err) {
        next(err);
    }
}
