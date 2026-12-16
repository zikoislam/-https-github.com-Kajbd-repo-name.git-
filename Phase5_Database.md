# KaajBD — Phase 5: Database Design & SQL Implementation
> PostgreSQL 16 + PostGIS (Relational + Geospatial + Atomic Ledger)

---

## 1. Table / Collection List
1. `users` — কাস্টমার, ওয়ার্কার ও অ্যাডমিন অ্যাকাউন্ট
2. `worker_profiles` — ওয়ার্কারের বহুভাষিক স্কিল, রেটিং ও GPS লোকেশন
3. `worker_verifications` — ৩-স্তরের KYC (NID, জন্ম নিবন্ধন, লাইভ সেলফি, গ্যারান্টার)
4. `categories` — অ্যাডমিন-ম্যানেজড ডাইনামিক ক্যাটাগরি
5. `worker_skills` — ওয়ার্কার ও ক্যাটাগরি/কীওয়ার্ড ম্যাপিং
6. `jobs` — কাজের পোস্ট, `Before/After` ছবি, `Release OTP`
7. `job_bids` — ওয়ার্কারদের বিড
8. `wallets` — ওয়ার্কারের ওয়ালেট (`-৫০০` টাকা লিমিট)
9. `wallet_transactions` — কমিশন, ক্যাশ/bKash/Nagad/Card পেমেন্ট লেজার
10. `reviews`, `disputes`, `sos_alerts` — রেটিং, অভিযোগ ও জরুরি অ্যালার্ট

---

## 2. ERD (Entity Relationship Diagram)
```mermaid
erDiagram
    users ||--o| worker_profiles : "has"
    users ||--o| wallets : "owns"
    users ||--o{ jobs : "posts (customer)"
    users ||--o{ job_bids : "submits (worker)"
    worker_profiles ||--o{ worker_verifications : "verifies"
    worker_profiles ||--o{ worker_skills : "has"
    categories ||--o{ worker_skills : "tags"
    jobs ||--o{ job_bids : "receives"
    jobs ||--o{ wallet_transactions : "generates"
    jobs ||--o| reviews : "gets"
    jobs ||--o{ disputes : "may have"
    jobs ||--o{ sos_alerts : "may trigger"
    wallets ||--o{ wallet_transactions : "records"
```

---

## 3. SQL Schema (PostgreSQL + PostGIS)
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TYPE user_role AS ENUM ('customer', 'worker', 'admin');
CREATE TYPE verify_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE job_urgency AS ENUM ('normal', 'urgent');
CREATE TYPE job_status AS ENUM ('open', 'bidding', 'assigned', 'in_progress', 'completed', 'disputed', 'cancelled');
CREATE TYPE trx_type AS ENUM ('job_earning', 'commission_deduction', 'recharge_bkash', 'recharge_nagad', 'card_payment', 'withdrawal');

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone VARCHAR(20) UNIQUE NOT NULL CHECK (phone ~ '^(\+8801|01)[3-9]\d{8}$'),
    full_name VARCHAR(120) NOT NULL,
    role user_role NOT NULL DEFAULT 'customer',
    is_vip BOOLEAN NOT NULL DEFAULT FALSE,
    warning_count INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE worker_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    bio_text TEXT NOT NULL CHECK (char_length(bio_text) >= 10),
    base_rate_bdt INT NOT NULL CHECK (base_rate_bdt >= 100),
    service_radius_km INT NOT NULL DEFAULT 5 CHECK (service_radius_km BETWEEN 1 AND 50),
    location GEOGRAPHY(Point, 4326) NOT NULL,
    verification_status verify_status NOT NULL DEFAULT 'pending',
    rating_avg NUMERIC(3,2) NOT NULL DEFAULT 5.00,
    total_jobs_done INT NOT NULL DEFAULT 0,
    is_online BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE worker_verifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    worker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    nid_number VARCHAR(30) NOT NULL,
    nid_front_url TEXT NOT NULL,
    nid_back_url TEXT NOT NULL,
    birth_cert_url TEXT NOT NULL,
    live_selfie_url TEXT NOT NULL,
    guarantor_info JSONB NOT NULL,
    reviewed_by UUID REFERENCES users(id),
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name_en VARCHAR(100) NOT NULL,
    name_bn VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE worker_skills (
    worker_id UUID REFERENCES users(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
    custom_keywords TEXT[] DEFAULT '{}',
    PRIMARY KEY (worker_id, category_id)
);

CREATE TABLE jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES users(id),
    assigned_worker_id UUID REFERENCES users(id),
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    urgency job_urgency NOT NULL DEFAULT 'normal',
    location GEOGRAPHY(Point, 4326) NOT NULL,
    agreed_price_bdt INT CHECK (agreed_price_bdt >= 100),
    status job_status NOT NULL DEFAULT 'open',
    before_photos TEXT[] DEFAULT '{}',
    after_photos TEXT[] DEFAULT '{}',
    release_otp VARCHAR(4) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE job_bids (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    worker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    bid_amount_bdt INT NOT NULL CHECK (bid_amount_bdt >= 100),
    note TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (job_id, worker_id)
);

CREATE TABLE wallets (
    worker_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    balance_bdt INT NOT NULL DEFAULT 0 CHECK (balance_bdt >= -500),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE wallet_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    worker_id UUID NOT NULL REFERENCES users(id),
    job_id UUID REFERENCES jobs(id),
    type trx_type NOT NULL,
    amount_bdt INT NOT NULL,
    external_trx_id VARCHAR(100) UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'completed',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sos_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    job_id UUID REFERENCES jobs(id),
    location GEOGRAPHY(Point, 4326) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 4. Indexes (Performance Optimization)
```sql
CREATE INDEX idx_worker_location ON worker_profiles USING GIST (location);
CREATE INDEX idx_job_location ON jobs USING GIST (location);
CREATE INDEX idx_worker_bio_fts ON worker_profiles USING GIN (to_tsvector('simple', bio_text));
CREATE INDEX idx_jobs_status_created ON jobs (status, created_at DESC);
CREATE INDEX idx_wallet_trx_worker ON wallet_transactions (worker_id, created_at DESC);
```

---

## 5. Validation & Constraints Summary
- **Phone:** Regex `^(\+8801|01)[3-9]\d{8}$`
- **Minimum Price/Rate:** `>= 100 BDT`
- **Negative Balance Limit:** `balance_bdt >= -500` (DB-level `CHECK` constraint)
- **Duplicate `TrxID` Prevention:** `external_trx_id UNIQUE`

---

## 6. Aggregation Queries (Geo-Match & Revenue)
```sql
-- 1) ৩-৫ কি.মি.-এর মধ্যে ভেরিফায়েড ও অ্যাক্টিভ ওয়ার্কার খোঁজা
SELECT u.id, u.full_name, wp.bio_text, wp.rating_avg
FROM worker_profiles wp
JOIN users u ON u.id = wp.user_id
JOIN wallets w ON w.worker_id = wp.user_id
WHERE wp.verification_status = 'approved'
  AND wp.is_online = TRUE
  AND w.balance_bdt > -500
  AND ST_DWithin(wp.location, ST_MakePoint(90.3654, 23.8069)::geography, 5000);

-- 2) দৈনিক কমিশন আয় রিপোর্ট
SELECT DATE(created_at) AS day, SUM(ABS(amount_bdt)) AS total_commission_bdt
FROM wallet_transactions
WHERE type = 'commission_deduction'
GROUP BY DATE(created_at)
ORDER BY day DESC;
```

---

## 7. Atomic Transaction (Job Complete + Commission)
```sql
BEGIN;

UPDATE jobs
SET status = 'completed'
WHERE id = 'JOB_UUID' AND release_otp = '4821' AND status = 'in_progress';

-- ১০% কমিশন (৫০০ টাকায় ৫০ টাকা) কেটে নেওয়া
INSERT INTO wallet_transactions (worker_id, job_id, type, amount_bdt)
VALUES ('WORKER_UUID', 'JOB_UUID', 'commission_deduction', -50);

UPDATE wallets
SET balance_bdt = balance_bdt - 50, updated_at = NOW()
WHERE worker_id = 'WORKER_UUID';

COMMIT;
```

---

## 8. Sample Data (Seed)
```sql
INSERT INTO users (id, phone, full_name, role) VALUES
('11111111-1111-1111-1111-111111111111', '+8801711000001', 'রহিম উদ্দিন', 'customer'),
('22222222-2222-2222-2222-222222222222', '+8801811000002', 'করিম মিয়া', 'worker');

INSERT INTO worker_profiles (user_id, bio_text, base_rate_bdt, location, verification_status)
VALUES ('22222222-2222-2222-2222-222222222222', 'আমি এসি গ্যাস রিফিল, ফ্যান ওয়্যারিং এবং যেকোনো ইলেকট্রিক কাজ করি', 500, ST_MakePoint(90.3654, 23.8069)::geography, 'approved');

INSERT INTO wallets (worker_id, balance_bdt) VALUES ('22222222-2222-2222-2222-222222222222', 0);
```
