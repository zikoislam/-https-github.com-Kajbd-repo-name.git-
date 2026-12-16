"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPool = getPool;
exports.withTenantContext = withTenantContext;
const mssql_1 = __importDefault(require("mssql"));
const env_1 = require("../core/config/env");
const poolConfig = {
    user: "sa",
    password: env_1.env.DATABASE_SA_PASSWORD,
    server: process.env.DATABASE_HOST || "localhost",
    database: env_1.env.DATABASE_NAME,
    port: 1433,
    options: {
        encrypt: env_1.env.NODE_ENV === "production",
        trustServerCertificate: true,
    },
    pool: {
        max: 20,
        min: 2,
        idleTimeoutMillis: 30000,
    },
};
let poolPromise = null;
function getPool() {
    if (!poolPromise) {
        poolPromise = new mssql_1.default.ConnectionPool(poolConfig).connect();
    }
    return poolPromise;
}
async function withTenantContext(tenantId, callback) {
    const pool = await getPool();
    const transaction = new mssql_1.default.Transaction(pool);
    await transaction.begin();
    try {
        const request = new mssql_1.default.Request(transaction);
        request.input("CurrentTenantId", mssql_1.default.UniqueIdentifier, tenantId);
        await request.query(`EXEC sp_set_session_context @key = N'TenantId', @value = @CurrentTenantId, @read_only = 1;`);
        const result = await callback(new mssql_1.default.Request(transaction));
        await transaction.commit();
        return result;
    }
    catch (err) {
        await transaction.rollback();
        throw err;
    }
}
