# KaajBD v2.0 — Backend Development Prompt

Use this prompt to generate or build the **KaajBD Backend** aligned with `PRD.md` (v2.0) and `Architecture_and_DB_Design.md` (v2.0).

---

## Prompt

You are a Senior Backend Architect. Build the production-ready backend for **KaajBD (v2.0)** — a global, Urban Company-inspired, hyper-local open service marketplace (launchpad: Bangladesh, scalable worldwide).

### 1. Tech Stack
- **Framework:** Node.js with **NestJS** (TypeScript) — or Python **FastAPI**
- **Database:** **PostgreSQL + PostGIS** (with Prisma / TypeORM / SQLAlchemy)
- **Cache & Queues:** **Redis** (OTP, geo-cache, job queues, dynamic surge state)
- **Real-Time:** **Socket.io / WebSockets** (live job alerts within 3–5 km in <5s, live worker GPS tracking, real-time chat)
- **Storage:** **Cloudflare R2 / AWS S3** (encrypted IDs, live selfies, before/after photos, PDF invoices)
- **AI Integration:** OpenAI / Gemini API (price estimation, image diagnosis, real-time chat translation)
- **Payments:** **bKash, Nagad, SSLCommerz** (Bangladesh) + **Stripe** (Global)

### 2. Core Modules to Implement
1. **Auth & Localization Module:**
   - Mobile + SMS OTP login/registration for Customers & Workers (plus email/social login for global regions).
   - **Separate Admin Auth:** Dedicated `/api/admin/auth/login` endpoint (Email + Password + 2FA/TOTP) isolated from public customer/worker OTP login, with strict `admin` role & IP/audit logging.
   - JWT access/refresh tokens + Role-Based Access Control (`customer`, `worker`, `agency_admin`, `b2b_client`, `admin`).
   - Multi-currency (`BDT`, `USD`, `EUR`), multi-timezone, and region-specific emergency numbers (`999`, `911`, `112`).

2. **Pluggable 3-Tier Worker & Agency Verification:**
   - Upload `doc_front`, `doc_back` (`nid`, `passport`, or `drivers_license`), `secondary_doc` (birth cert/address proof), and **live camera selfie** (block gallery uploads).
   - Admin endpoints to `Approve` or `Reject` (with SMS/push reason) within 24–48h.
   - Support for `agencies` (multi-worker teams) and `training_status` / `quality_score`.

3. **Open Dynamic Skill Engine, Catalog & Cost Guide:**
   - `categories`, `worker_skills` (UTF-8/Unicode multilingual keywords), `service_packages` + `package_addons` (fixed-price packages, `checklist` JSONB, time-slots), and `Eco-Friendly / Pro` worker badges.
   - **Cost Guide API:** Area- and category-based `min_avg_price` / `max_avg_price` calculation.
   - AI endpoints: `/ai/estimate-price` and `/ai/diagnose-image`.

4. **Hybrid Job Lifecycle, Express & Geo-Matching:**
   - `booking_type`: `catalog` (fixed-price + time-slot), `direct_book` (hourly rate comparison), `open_bid` (custom job + bids), `recurring` (weekly/monthly).
   - **Same-Day Express Filter:** Query `is_online = true` workers with open calendar slots for <2h availability.
   - PostGIS `ST_DWithin` query to alert verified workers within 3–5 km in <5 seconds.
   - **Smart Lead Matching (Auto-Quote) & Worker Replacement Guarantee (Phase 1.5/2):** Auto-send quotes from worker Rate Cards; auto-replace no-show/cancelled workers with the next top-rated worker at the same rate.
   - Mandatory `before_photos`, **Digital Checklist** completion, `after_photos`, 4-digit `release_otp` verification, and automated digital invoice generation.
   - **Video Quote / Live Video Inspection (Phase 2):** WebRTC/Agora/Twilio signaling for pre-job video inspection.

5. **Wallet, Commission, Surge, Tipping & Safety:**
   - Auto-deduct **10%** commission (Normal) or **12–15%** (Urgent) upon `release_otp` completion.
   - Track negative balance up to `-500 BDT` (or regional equivalent); auto-pause job alerts if exceeded.
   - Dynamic `surge_multiplier`, post-job `tip_amount`, `KaajBD Plus` subscriptions, and `micro-insurance` policy hooks.
   - **SOS Panic Endpoint:** `/sos/trigger` — sends live GPS to Admin, SMS to `emergency_contacts`, and returns regional emergency number.
   - **Masked Calling & Translated Chat:** `/chat/send` with auto-translation (`original_text`, `translated_text`).

### 3. Security & Anti-Hacking Hardening (Mandatory)
- **Authentication & Session Security:** Short-lived JWT access tokens + `HttpOnly`, `Secure`, `SameSite=Strict` refresh tokens with rotation/revocation; **Argon2/bcrypt** password hashing; mandatory **2FA (TOTP)** for Admin.
- **Brute-Force & Rate Limiting:** Redis-backed strict rate limiting on `/auth/otp`, `/admin/auth/login`, and all public APIs; account lockout after repeated failed attempts.
- **Injection & Input Validation:** Strict DTO/schema validation (Zod / class-validator), parameterized queries via ORM (prevent SQLi), and input sanitization (prevent XSS).
- **Network & API Hardening:** Security headers (`Helmet`), strict CORS origin allowlist, CSRF protection, request payload size limits, and **HMAC/signature verification** for all payment webhooks (Stripe, SSLCommerz, bKash/Nagad).
- **Data & File Protection:** AES-256 encryption at rest for sensitive KYC docs (`NID`, `Passport`, `Selfies`), private S3/R2 buckets with short-lived **pre-signed URLs**, and strict MIME-type/magic-byte file upload validation.
- **Audit Logging:** Immutable audit logs for all Admin actions, wallet/commission ledger changes, and suspicious/failed login attempts.

### 4. Deliverables
- Clean modular folder structure, database migrations/schema, REST API endpoints with Swagger/OpenAPI docs, WebSocket gateway, environment `.env.example`, and unit/integration tests for OTP settlement & wallet ledger.
