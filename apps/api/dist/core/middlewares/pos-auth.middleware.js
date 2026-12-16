"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.posAuthMiddleware = posAuthMiddleware;
const crypto_1 = __importDefault(require("crypto"));
const mssql_1 = __importDefault(require("mssql"));
const connection_1 = require("../../database/connection");
const app_error_1 = require("../errors/app.error");
function compareSemver(a, b) {
    const pa = a.split(".").map(Number);
    const pb = b.split(".").map(Number);
    for (let i = 0; i < 3; i++) {
        const diff = (pa[i] || 0) - (pb[i] || 0);
        if (diff !== 0)
            return diff;
    }
    return 0;
}
async function posAuthMiddleware(req, res, next) {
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
            throw new app_error_1.AuthenticationError("Missing or invalid x-tenant-pos-key");
        }
        const keyHash = crypto_1.default.createHash("sha256").update(posKey).digest("hex");
        const pool = await (0, connection_1.getPool)();
        const result = await pool
            .request()
            .input("KeyHash", mssql_1.default.NVarChar(255), keyHash)
            .query(`SELECT Id, TenantId FROM dbo.PosApiKeys WHERE KeyHash = @KeyHash AND IsActive = 1`);
        if (!result.recordset.length) {
            throw new app_error_1.AuthenticationError("Invalid or revoked POS API key");
        }
        req.tenantId = result.recordset[0].TenantId;
        next();
    }
    catch (err) {
        next(err);
    }
}
