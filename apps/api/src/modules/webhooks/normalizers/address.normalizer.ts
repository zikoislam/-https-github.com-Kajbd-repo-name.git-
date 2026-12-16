import { redis } from "../../../core/config/redis";
import { getPool } from "../../../database/connection";

export interface PostalEntry {
  Id: number;
  Division: string;
  District: string;
  Thana: string;
  PostCode: string;
  DeliveryZone: "INSIDE_DHAKA" | "OUTSIDE_DHAKA";
}

export interface SanitizedAddress {
  district: string | null;
  thana: string | null;
  deliveryZone: "INSIDE_DHAKA" | "OUTSIDE_DHAKA";
  landmark: string;
}

let l1Cache: { data: PostalEntry[]; expiresAt: number } | null = null;
const L1_TTL_MS = 24 * 60 * 60 * 1000;

export async function loadPostalRegistry(): Promise<PostalEntry[]> {
  if (l1Cache && Date.now() < l1Cache.expiresAt) {
    return l1Cache.data;
  }

  const l2 = await redis.get("geo:registry");
  if (l2) {
    const parsed = JSON.parse(l2) as PostalEntry[];
    l1Cache = { data: parsed, expiresAt: Date.now() + L1_TTL_MS };
    return parsed;
  }

  const pool = await getPool();
  const res = await pool.request().query(`SELECT Id, Division, District, Thana, PostCode, DeliveryZone FROM dbo.BdPostalRegistry`);
  const rows = res.recordset as PostalEntry[];

  await redis.set("geo:registry", JSON.stringify(rows), "EX", 86400);
  l1Cache = { data: rows, expiresAt: Date.now() + L1_TTL_MS };
  return rows;
}

export async function sanitizeAddress(rawAddress: string): Promise<SanitizedAddress> {
  const registry = await loadPostalRegistry();
  const lower = rawAddress.toLowerCase();

  let matched: PostalEntry | undefined = registry.find((r) => lower.includes(r.Thana.toLowerCase()));
  if (!matched) {
    matched = registry.find((r) => lower.includes(r.District.toLowerCase()));
  }

  return {
    district: matched?.District ?? null,
    thana: matched?.Thana ?? null,
    deliveryZone: matched?.DeliveryZone ?? (lower.includes("dhaka") ? "INSIDE_DHAKA" : "OUTSIDE_DHAKA"),
    landmark: rawAddress.trim(),
  };
}
