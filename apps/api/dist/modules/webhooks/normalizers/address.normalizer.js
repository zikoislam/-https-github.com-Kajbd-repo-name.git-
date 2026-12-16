"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadPostalRegistry = loadPostalRegistry;
exports.sanitizeAddress = sanitizeAddress;
const redis_1 = require("../../../core/config/redis");
const connection_1 = require("../../../database/connection");
let l1Cache = null;
const L1_TTL_MS = 24 * 60 * 60 * 1000;
async function loadPostalRegistry() {
    if (l1Cache && Date.now() < l1Cache.expiresAt) {
        return l1Cache.data;
    }
    const l2 = await redis_1.redis.get("geo:registry");
    if (l2) {
        const parsed = JSON.parse(l2);
        l1Cache = { data: parsed, expiresAt: Date.now() + L1_TTL_MS };
        return parsed;
    }
    const pool = await (0, connection_1.getPool)();
    const res = await pool.request().query(`SELECT Id, Division, District, Thana, PostCode, DeliveryZone FROM dbo.BdPostalRegistry`);
    const rows = res.recordset;
    await redis_1.redis.set("geo:registry", JSON.stringify(rows), "EX", 86400);
    l1Cache = { data: rows, expiresAt: Date.now() + L1_TTL_MS };
    return rows;
}
async function sanitizeAddress(rawAddress) {
    const registry = await loadPostalRegistry();
    const lower = rawAddress.toLowerCase();
    let matched = registry.find((r) => lower.includes(r.Thana.toLowerCase()));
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
