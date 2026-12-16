import sql from "mssql";
import { env } from "../core/config/env";

const poolConfig: sql.config = {
  user: "sa",
  password: env.DATABASE_SA_PASSWORD,
  server: process.env.DATABASE_HOST || "localhost",
  database: env.DATABASE_NAME,
  port: 1433,
  options: {
    encrypt: env.NODE_ENV === "production",
    trustServerCertificate: true,
  },
  pool: {
    max: 20,
    min: 2,
    idleTimeoutMillis: 30000,
  },
};

let poolPromise: Promise<sql.ConnectionPool> | null = null;

export function getPool(): Promise<sql.ConnectionPool> {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(poolConfig).connect();
  }
  return poolPromise;
}

export async function withTenantContext<T>(
  tenantId: string,
  callback: (request: sql.Request) => Promise<T>
): Promise<T> {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const request = new sql.Request(transaction);
    request.input("CurrentTenantId", sql.UniqueIdentifier, tenantId);
    await request.query(
      `EXEC sp_set_session_context @key = N'TenantId', @value = @CurrentTenantId, @read_only = 1;`
    );

    const result = await callback(new sql.Request(transaction));
    await transaction.commit();
    return result;
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}
