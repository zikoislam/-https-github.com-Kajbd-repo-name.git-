import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import sql from "mssql";
import { env } from "../config/env";
import { redis } from "../config/redis";
import { getPool } from "../../database/connection";
import { AuthenticationError, ForbiddenError } from "../errors/app.error";

export type Role = "OWNER" | "ADMIN" | "OPERATIONS" | "STAFF";

export interface AuthUserPayload {
  sub: string;
  tenantId: string;
  role: Role;
  jti: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
      tenantId?: string;
    }
  }
}

export async function authenticateJwt(req: Request, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      throw new AuthenticationError("Missing or invalid Authorization header");
    }

    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthUserPayload;

    const isDenied = await redis.get(`auth:denylist:${decoded.jti}`);
    if (isDenied) {
      throw new AuthenticationError("Token has been revoked");
    }

    req.user = decoded;
    req.tenantId = decoded.tenantId;
    next();
  } catch (err) {
    if (err instanceof AuthenticationError) return next(err);
    return next(new AuthenticationError("Invalid or expired token"));
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ForbiddenError("Insufficient role permissions", "FORBIDDEN_ROLE"));
    }
    next();
  };
}

export async function tenantContextMiddleware(req: Request, _res: Response, next: NextFunction) {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) {
      throw new AuthenticationError("Missing tenant context");
    }

    const pool = await getPool();
    const result = await pool
      .request()
      .input("TenantId", sql.UniqueIdentifier, tenantId)
      .query(`SELECT IsActive FROM dbo.Tenants WHERE Id = @TenantId`);

    if (!result.recordset.length || !result.recordset[0].IsActive) {
      throw new ForbiddenError("Tenant account is suspended", "TENANT_SUSPENDED");
    }

    req.tenantId = tenantId;
    next();
  } catch (err) {
    next(err);
  }
}
