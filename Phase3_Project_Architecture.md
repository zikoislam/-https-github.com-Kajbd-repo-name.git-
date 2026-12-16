# KaajBD — Phase 3: Project Architecture
> Based on `PRD.md` (v1.0) & `Phase2_Requirement_Validation.md`

---

## 1. High Level Architecture
KaajBD একটি **Modular Monolith (Next.js App Router + REST API + WebSocket)** আর্কিটেকচারে তৈরি হবে, যা পরবর্তীতে সহজেই মাইক্রোসার্ভিসে স্প্লিট করা যাবে:
- **Client Layer (Web/PWA):** Next.js (React + Tailwind CSS) — মোবাইল ও ডেস্কটপ উভয় থেকেই Customer, Worker এবং Admin প্যানেল চলবে।
- **API & Real-Time Layer:** Next.js Route Handlers / NestJS REST API + Socket.io (৩–৫ কি.মি. লাইভ জব অ্যালার্ট ও চ্যাটের জন্য)।
- **Data Layer:** PostgreSQL + PostGIS (জিও-ম্যাচিং ও অ্যাটমিক ওয়ালেট লেজার), Redis (OTP, সেশন ও ক্যাশিং), Cloudflare R2 / AWS S3 (NID, লাইভ সেলফি, Before/After ছবি)।
- **External Integrations:** SMS Gateway (OTP), SSLCommerz/Stripe (Card Payment), bKash/Nagad (Manual TrxID / API), Masked Calling।

---

## 2. Low Level Architecture (Request & Data Flow)
1. **Job Post & Geo-Match:**
   - Customer কাজ পোস্ট করলে `POST /api/jobs` কল হয় → PostgreSQL-এ `jobs` টেবিলে সেভ হয়।
   - PostGIS কুয়েরি (`ST_DWithin(location, job_point, 5000)`) দিয়ে ৫ কি.মি.-এর মধ্যে থাকা `approved` ও `balance > -500` ওয়ার্কারদের খুঁজে বের করা হয়।
   - Socket.io ও Push নোটিফিকেশনের মাধ্যমে তাদের কাছে রিয়েল-টাইম অ্যালার্ট পাঠানো হয়।
2. **Release OTP & Atomic Commission:**
   - Customer `POST /api/jobs/:id/complete` এ `release_otp` পাঠায় → `SELECT ... FOR UPDATE` দিয়ে `jobs` ও `wallets` লক হয় → ১০% (বা আর্জেন্টে ১২–১৫%) কমিশন কেটে `wallet_transactions`-এ এন্ট্রি হয়।

---

## 3. Module Breakdown
1. **Auth Module:** মোবাইল OTP লগইন, JWT সেশন, Role-Based Access (`customer`, `worker`, `admin`).
2. **Worker Verification Module:** NID, জন্ম নিবন্ধন, লাইভ সেলফি আপলোড (Signed URL), অ্যাডমিন অ্যাপ্রুভাল/রিজেকশন।
3. **Open Dynamic Skill Engine:** বহুভাষিক (All Languages UTF-8) স্কিল ইনপুট, ডাইনামিক ট্যাগিং, ফুল-টেক্সট + জিও সার্চ।
4. **Job & Bidding Module:** কাজ পোস্ট, বিডিং, অ্যাসাইনমেন্ট, `Before/After` ছবি, `Release OTP`, Cancellation।
5. **Wallet & Payment Module:** ওয়ালেট ব্যালেন্স (`-৫০০` টাকা লিমিট), কমিশন লেজার, Cash, Manual bKash/Nagad `TrxID`, এবং Card Payment (SSLCommerz/Stripe)।
6. **Safety & Dispute Module:** SOS প্যানিক অ্যালার্ট (অ্যাডমিন + ইমার্জেন্সি কন্টাক্ট + ৯৯৯), মাস্কড কলিং, ডিসপিউট রেজোলিউশন।
7. **Admin Module:** ডকুমেন্ট রিভিউ, ক্যাটাগরি ম্যানেজমেন্ট, `TrxID` ভেরিফিকেশন, অ্যানালিটিক্স।

---

## 4. Folder Structure (Next.js App Router MVP)
```text
kaajbd-mvp/
├── prisma/
│   └── schema.prisma              # PostgreSQL + PostGIS models
├── public/
│   └── manifest.json              # PWA configuration
├── src/
│   ├── app/
│   │   ├── (public)/              # Landing, Search Workers
│   │   ├── (customer)/            # Post Job, My Jobs, Bids, VIP
│   │   ├── (worker)/              # Job Alerts, Verification, Wallet
│   │   ├── (admin)/               # Admin Dashboard, KYC, Disputes, SOS
│   │   └── api/
│   │       ├── auth/              # OTP send/verify
│   │       ├── workers/           # Profile, KYC, Skills search
│   │       ├── jobs/              # CRUD, Bid, Before/After, Complete OTP
│   │       ├── wallet/            # Balance, Manual TrxID, Card Payment
│   │       └── sos/               # Emergency alert endpoint
│   ├── components/                # Shared UI, SOS Button, Map/Location
│   ├── lib/
│   │   ├── db.ts                  # Prisma client
│   │   ├── redis.ts               # Redis client
│   │   ├── storage.ts             # S3/R2 Signed URL helper
│   │   └── logger.ts              # Structured logger
│   └── middleware.ts              # RBAC & Rate limiting
└── package.json
```

---

## 5. API Boundary
- **Public:** `GET /api/workers/search` (Geo + Multilingual), `POST /api/auth/otp/send`, `POST /api/auth/otp/verify`
- **Customer:** `POST /api/jobs`, `GET /api/jobs/:id/bids`, `POST /api/jobs/:id/accept-bid`, `POST /api/jobs/:id/complete` (with `release_otp`), `POST /api/payments/card/init`
- **Worker:** `POST /api/workers/kyc`, `GET /api/jobs/nearby`, `POST /api/jobs/:id/bid`, `POST /api/jobs/:id/photos` (`before`/`after`), `POST /api/wallet/recharge` (`TrxID` / Card)
- **Admin:** `GET /api/admin/kyc/pending`, `PATCH /api/admin/kyc/:id`, `PATCH /api/admin/wallet/trx/:id`, `GET /api/admin/sos`
- **Shared:** `POST /api/sos`, `POST /api/jobs/:id/cancel`

---

## 6. Authentication Flow (Passwordless OTP + JWT)
1. ইউজার মোবাইল নম্বর (`+8801...`) দেয় → `POST /api/auth/otp/send`।
2. সার্ভার ৪-ডিজিট OTP জেনারেট করে **Redis**-এ ৩ মিনিটের TTL দিয়ে সেভ করে (রেট-লিমিট: ১ মিনিটে ১ বার) এবং SMS পাঠায়।
3. ইউজার OTP দিলে `POST /api/auth/otp/verify` চেক করে।
4. সঠিক হলে সার্ভার **Access Token (JWT, 15m)** ও **Refresh Token (HttpOnly Cookie, 7d)** ইস্যু করে।

---

## 7. Deployment Architecture
- **Frontend & API (MVP):** Vercel বা Dockerized Node.js (VPS / DigitalOcean Singapore বা AWS Mumbai — বাংলাদেশের কাছাকাছি লো-লেটেন্সি)।
- **Database:** Managed PostgreSQL + PostGIS (Neon / Supabase / RDS)।
- **Cache & Pub/Sub:** Managed Redis (Upstash / Redis Cloud)।
- **Storage & CDN:** Cloudflare R2 (জিরো ইগ্রেস ফি, ছবি ও ডকুমেন্টের জন্য সাশ্রয়ী)।

---

## 8. Scalability Plan
1. **Phase 1 (0–10K Users - Dhaka):** Single Modular Monolith + Managed PostgreSQL + Redis।
2. **Phase 2 (10K–100K Users):** Read Replicas যুক্ত করা (Geo-Search-এর জন্য), Socket.io-কে Redis Adapter দিয়ে হরিজন্টাল স্কেলিং।
3. **Phase 3 (Nationwide 100K+):** Geo-Matching ও Notification সার্ভিসকে আলাদা মাইক্রোসার্ভিসে রূপান্তর এবং Elasticsearch/Typesense যুক্ত করা বহুভাষিক সার্চের জন্য।

---

## 9. Caching Strategy (Redis)
- **OTP & Rate Limits:** TTL ৩ মিনিট (OTP), ১ মিনিট (Rate limit)।
- **Active Categories & Tags:** TTL ১ ঘণ্টা (অ্যাডমিন নতুন ক্যাটাগরি যোগ করলে ইনভ্যালিডেট হবে)।
- **Worker Online Status & Last Location:** TTL ২ মিনিট (দ্রুত জিও-ম্যাচিংয়ের জন্য)।
- **Wallet Balance:** ক্যাশ না করে সরাসরি DB থেকে পড়া হবে (আর্থিক নিরাপত্তার জন্য)।

---

## 10. Logging Strategy
- **Structured JSON Logging (Pino / Winston):** প্রতিটি রিকোয়েস্টে `requestId`, `userId`, `role`, `latency_ms` লগ হবে।
- **Audit Logs (DB):** `KYC_APPROVED`, `TRX_VERIFIED`, `SOS_TRIGGERED`, `DISPUTE_OVERRIDE` — এই অ্যাকশনগুলো স্থায়ীভাবে ডাটাবেজে সংরক্ষিত থাকবে।
- **Error Tracking:** Sentry ইন্টিগ্রেশন (প্রোডাকশন এরর রিয়েল-টাইমে ধরার জন্য)।
