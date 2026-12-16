# Master Feature Verification & Quality Checklist

> **Note:** `[x]` indicates the code/configuration deliverable has been implemented in the repository. `[ ]` indicates runtime execution against a live MSSQL/Redis/Docker environment is still pending.

```text
+----+-------------------------------------------------------------------+-----------+
| #  | Deliverable / Feature Checkpoint                                  | Status    |
+----+-------------------------------------------------------------------+-----------+
| 01 | Phase 0: Docker compose (MSSQL 2022, Redis 7, Qdrant) configured  | [x] Built |
| 02 | Phase 0: Zod env validation, Winston logger, CORS + rawBody setup | [x] Built |
| 03 | Phase 1: 14 MSSQL tables (exact names per Database schema.md)     | [x] Built |
|    |   Tenants, Users, TenantPageMappings, Products, ProductVariants,  |           |
|    |   Orders, OrderItems, CourierConsignments, MfsTransactions,       |           |
|    |   CustomerRiskProfiles, PosApiKeys, OtpVerifications,             |           |
|    |   BdPostalRegistry, AuditLogs                                     |           |
| 04 | Phase 1: RLS FILTER + BLOCK predicates on 11 tenant tables        | [x] Built |
| 05 | Phase 1: BdPostalRegistry seeded (495 Thanas, 64 Districts)       | [ ] Pend. |
| 06 | Phase 1: withTenantContext() + withDeadlockRetry() implemented    | [x] Built |
| 07 | Phase 2: AppError taxonomy (9 subclasses) + globalErrorHandler    | [x] Built |
| 08 | Phase 2: Auth login/refresh/logout/me + RBAC guards + TenantCheck | [x] Built |
| 09 | Phase 3: Catalog CRUD + atomic stock PATCH with UPDLOCK           | [x] Built |
| 10 | Phase 3: Redis cache-aside invalidation on stock changes          | [x] Built |
| 11 | Phase 4: Meta webhook <50ms ACK + BullMQ queuing + deduplication  | [x] Built |
| 12 | Phase 4: MFS SMS webhook HMAC + courier webhook per-provider auth | [x] Built |
| 13 | Phase 5: Bangla/E.164 phone normalizer + BdPostalRegistry parser  | [x] Built |
| 14 | Phase 5: GET /geo/lookup with L1 + L2 Redis caching               | [x] Built |
| 15 | Phase 6: Customer fraud risk scoring (0-100) + blacklist lookup   | [x] Built |
| 16 | Phase 6: OTP generate -> SHA-256 hash -> OtpVerifications table   | [x] Built |
| 17 | Phase 7: Atomic order checkout (UPDLOCK) + delivery fee from geo  | [x] Built |
| 18 | Phase 7: Order state machine transitions + CSR call log->AuditLogs| [x] Built |
| 19 | Phase 8: Courier adapters (Steadfast/Pathao/RedX) + DLQ 5-retry   | [x] Built |
| 20 | Phase 8: 4x6 thermal label PDF generator + dispatch manifest      | [x] Built |
| 21 | Phase 9: bKash/Nagad SMS parsers + auto TrxID order matcher       | [x] Built |
| 22 | Phase 10: POS sync x-idempotency-key + stock deduction            | [x] Built |
| 23 | Phase 10: POS API key SHA-256 hash store + revocation             | [x] Built |
| 24 | Phase 11: Executive KPI T-SQL aggregation + remittance audit      | [x] Built |
| 25 | Phase 12: Next.js 15 dashboard (orders/inventory/couriers/mfs/kpi)| [x] Built |
| 26 | Phase 12: Axios interceptor silent JWT refresh + correlationId    | [x] Built |
| 27 | Phase 13: RLS isolation test — zero cross-tenant leaks            | [ ] Pend. |
| 28 | Phase 13: Concurrency test — 100 checkouts, 10 unit SKU           | [ ] Pend. |
| 29 | Phase 13: Production docker-compose.prod.yml with health + limits | [x] Built |
+----+-------------------------------------------------------------------+-----------+
```
