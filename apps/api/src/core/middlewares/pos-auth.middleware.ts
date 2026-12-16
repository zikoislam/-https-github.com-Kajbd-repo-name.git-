import { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import sql from "mssql";
import { getPool } from "../../database/connection";
import { AuthenticationError } from "../errors/app.error";

function compareSemver(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export async function posAuthMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const clientVersion = req.headers["x-client-version"];
    const minVersion = process.env.MIN_POS_CLIENT_VERSION || "1.0.0";
    if (typeof clientVersion === "string" && compareSemver(clientVersion, minVersion) < 0) {
      return res.status(426).json({
        success: false,
        code: "UPGRADE_REQUIRED",
        message: `POS client version must be >= ${minVersion}`,
      });
    }

    const posKey = req.headers["x-tenant-pos-key"];
    if (typeof posKey !== "string" || !posKey.startsWith("pos_live_")) {
      throw new AuthenticationError("Missing or invalid x-tenant-pos-key");
    }

    const keyHash = crypto.createHash("sha256").update(posKey).digest("hex");
    const pool = await getPool();
    const result = await pool
      .request()
      .input("KeyHash", sql.NVarChar(255), keyHash)
      .query(`SELECT Id, TenantId FROM dbo.PosApiKeys WHERE KeyHash = @KeyHash AND IsActive = 1`);

    if (!result.recordset.length) {
      throw new AuthenticationError("Invalid or revoked POS API key");
    }

    req.tenantId = result.recordset[0].TenantId;
    next();
  } catch (err) {
    next(err);
  }
}
