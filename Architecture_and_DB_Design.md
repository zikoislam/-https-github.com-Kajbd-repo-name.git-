# KaajBD — Technical Architecture & Database Design
> **Version:** 2.0 (Global & Urban Company-Inspired Full App Edition)  
> **Aligned With:** `PRD.md` (v2.0)

---

## 1. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Clients
        CApp["Customer App (Next.js Web/PWA MVP -> Flutter)"]
        WApp["Worker / Agency App (Next.js Web/PWA MVP -> Flutter)"]
        B2B["B2B / Corporate Portal"]
        Admin["Admin Portal (Next.js)"]
    end

    subgraph Edge["API, Real-Time & AI Layer"]
        API["REST API Server (NestJS / FastAPI)"]
        WS["WebSocket / Socket.io (Live Job Alerts & GPS)"]
        AI["AI Engine (Price Estimation, Image Diagnosis, Chat Translation)"]
    end

    subgraph Data["Data & Storage (Multi-Region Ready)"]
        PG[("PostgreSQL + PostGIS\n(Users, Catalog, Jobs, Geo-Matching, Ledger)")]
        Redis[("Redis\n(OTP, Geo-Cache, Job Queues, Surge State)")]
        S3[("Object Storage (S3 / Cloudflare R2 + CDN)\n(IDs, Live Selfie, Before/After Photos, Invoices)")]
    end

    subgraph External["Global & Local Third-Party Services"]
        SMS["SMS & Push (SSL Wireless / Twilio / FCM)"]
        Pay["Payments (bKash, Nagad, SSLCommerz, Stripe)"]
        Call["Masked Calling / VoIP (Twilio / Agora)"]
        Ins["Micro-Insurance API"]
    end

    CApp & WApp & B2B & Admin --> API
    CApp & WApp <--> WS
    API --> PG & Redis & S3 & AI
    WS --> Redis
    API --> SMS & Pay & Call & Ins
```

---

## 2. Open Dynamic Skill Engine & AI Automation

1. **Multilingual Worker Input (UTF-8/Unicode):** Workers can write skills in any language (Bangla, English, Hindi, Arabic, etc.).
2. **Dynamic Tagging & Zero-Code Categories:** Admins/system map skill text to `categories` and `worker_skills` without code changes.
3. **Hyper-Local Geo-Matching:** PostGIS (`ST_DWithin`) matches verified workers/agencies within a 3–5 km radius in under 5 seconds.
4. **AI Price Estimation & Image Diagnosis:** When a customer uploads photos/descriptions of an issue, the AI service classifies the problem, maps it to a category/package, and suggests a fair price range.
5. **Real-Time Chat Translation:** In-app chat automatically translates messages between customers and workers speaking different languages.

---

## 3. Database Schema (PostgreSQL + PostGIS)

### 3.1 `users` (Customers, Workers, Agencies, B2B & Admins)
| Column | Type | Notes |
|---|---|---|
| `id` | `UUID` (PK) | Unique user ID |
| `phone` | `VARCHAR(20)` (UNIQUE) | Mobile number for OTP login |
| `email` | `VARCHAR(150)` (UNIQUE, NULLABLE) | For global/B2B login & invoices |
| `full_name` | `VARCHAR(120)` | User's name |
| `role` | `ENUM('customer', 'worker', 'agency_admin', 'b2b_client', 'admin')` | Primary role |
| `country_code` | `VARCHAR(5)` | Default `'BD'` (e.g., `'US'`, `'AE'`) |
| `currency` | `VARCHAR(5)` | Default `'BDT'` (e.g., `'USD'`, `'EUR'`) |
| `language` | `VARCHAR(10)` | Preferred UI/chat language |
| `subscription_tier` | `ENUM('free', 'plus', 'b2b')` | `KaajBD Plus` / VIP / Corporate |
| `emergency_contacts` | `JSONB` | 1–2 saved SOS contacts |
| `is_active` | `BOOLEAN` | Account status |
| `created_at` | `TIMESTAMP` | Registration time |

### 3.2 `worker_profiles` & `agencies`
- **`agencies`**: `id (UUID, PK)`, `name`, `owner_id (FK -> users.id)`, `tax_id`, `is_verified`
- **`worker_profiles`**:
  - `user_id (UUID, PK, FK -> users.id)`
  - `agency_id (UUID, FK -> agencies.id, NULLABLE)`
  - `bio_text (TEXT)`
  - `base_rate (INTEGER)` & `currency (VARCHAR(5))`
  - `service_radius_km (INTEGER)` (Default 3–5 km)
  - `location (GEOGRAPHY(Point, 4326))`
  - `verification_status (ENUM('pending', 'approved', 'rejected'))`
  - `training_status (ENUM('not_started', 'in_progress', 'certified'))`
  - `quality_score (DECIMAL(3,2))`
  - `rating_avg (DECIMAL(3,2))`
  - `total_jobs_done (INTEGER)`
  - `is_online (BOOLEAN)`

### 3.3 `worker_verifications` (Pluggable 3-Tier Global Verification)
| Column | Type | Notes |
|---|---|---|
| `id` | `UUID` (PK) | Verification record ID |
| `worker_id` | `UUID` (FK -> `users.id`) | Worker reference |
| `doc_type` | `ENUM('nid', 'passport', 'drivers_license')` | Configurable per country |
| `doc_number` | `VARCHAR(50)` | Encrypted ID number |
| `doc_front_url` | `TEXT` | S3/R2 encrypted URL |
| `doc_back_url` | `TEXT` | S3/R2 encrypted URL |
| `secondary_doc_url` | `TEXT` | Birth certificate (BD) or utility/address proof (Global) |
| `live_selfie_url` | `TEXT` | Real-time camera capture only |
| `guarantor_info` | `JSONB` | Local merchant reference (where applicable) |
| `reviewed_by` | `UUID` (FK -> `users.id`) | Admin who reviewed |
| `rejection_reason` | `TEXT` | Sent via SMS/push if rejected |

### 3.4 `categories`, `worker_skills`, `service_packages` & `package_addons`
- **`categories`**: `id (UUID)`, `name_en`, `name_bn`, `slug`, `is_active`
- **`worker_skills`**: `worker_id (FK)`, `category_id (FK)`, `custom_keywords (TEXT[])`
- **`service_packages`** *(Urban Company-style Catalog)*: `id (UUID)`, `category_id (FK)`, `title`, `description`, `fixed_price`, `currency`, `estimated_duration_mins`, `checklist (JSONB)`, `is_active`
- **`package_addons`**: `id (UUID)`, `package_id (FK)`, `title`, `price`

### 3.5 `jobs` (Hybrid: Catalog + Open Bidding + Recurring)
| Column | Type | Notes |
|---|---|---|
| `id` | `UUID` (PK) | Job ID |
| `customer_id` | `UUID` (FK -> `users.id`) | Who posted/booked the job |
| `assigned_worker_id` | `UUID` (FK -> `users.id`, NULLABLE) | Accepted worker/agency |
| `booking_type` | `ENUM('catalog', 'open_bid', 'recurring')` | Hybrid booking mode |
| `package_id` | `UUID` (FK -> `service_packages.id`, NULLABLE) | If booked from catalog |
| `title` | `VARCHAR(200)` | Short job title |
| `description` | `TEXT` | Problem details |
| `urgency` | `ENUM('normal', 'urgent')` | 10% vs 12–15% commission |
| `scheduled_at` | `TIMESTAMP` (NULLABLE) | Time-slot for scheduled/recurring jobs |
| `location` | `GEOGRAPHY(Point, 4326)` | Job GPS location |
| `currency` | `VARCHAR(5)` | Job currency |
| `agreed_price` | `INTEGER` | Final agreed/package price |
| `surge_multiplier` | `DECIMAL(3,2)` | Default `1.00` (dynamic surge) |
| `tip_amount` | `INTEGER` | Optional post-job tip |
| `status` | `ENUM('open', 'bidding', 'assigned', 'en_route', 'in_progress', 'completed', 'disputed', 'cancelled')` | Current state |
| `before_photos` | `TEXT[]` | Uploaded before work |
| `after_photos` | `TEXT[]` | Uploaded after work |
| `release_otp` | `VARCHAR(6)` | 4-digit OTP from customer to complete |
| `insurance_policy_id` | `VARCHAR(100)` (NULLABLE) | Micro-insurance reference |
| `invoice_url` | `TEXT` (NULLABLE) | Generated PDF/digital invoice |
| `created_at` | `TIMESTAMP` | Post/booking time |

### 3.6 `job_bids` & `chat_messages`
- **`job_bids`**: `id (UUID)`, `job_id (FK)`, `worker_id (FK)`, `bid_amount`, `estimated_time`, `note`, `status ('pending', 'accepted', 'rejected')`
- **`chat_messages`**: `id (UUID)`, `job_id (FK)`, `sender_id (FK)`, `original_text`, `translated_text`, `source_lang`, `target_lang`, `created_at`

### 3.7 `wallets`, `wallet_transactions` & `subscriptions`
- **`wallets`**: `worker_id (PK, FK)`, `balance (INTEGER)` (negative balance allowed up to `-500 BDT` or regional equivalent), `currency (VARCHAR(5))`
- **`wallet_transactions`**: `id`, `worker_id`, `job_id`, `type ('job_earning', 'commission_deduction', 'tip', 'withdrawal', 'recharge', 'insurance_fee')`, `amount`, `currency`, `payment_method ('bkash', 'nagad', 'cash', 'stripe', 'sslcommerz')`, `created_at`
- **`subscriptions`**: `id (UUID)`, `user_id (FK)`, `plan ('plus_monthly', 'plus_yearly', 'b2b')`, `status`, `expires_at`

### 3.8 `reviews`, `disputes` & `sos_alerts`
- **`reviews`**: `id`, `job_id`, `customer_id`, `worker_id`, `rating (1-5)`, `comment`, `is_favorite_worker (BOOLEAN)`
- **`disputes`**: `id`, `job_id`, `raised_by`, `reason`, `status ('open', 'rework_assigned', 'resolved')`, `admin_notes`
- **`sos_alerts`**: `id`, `user_id`, `job_id`, `location`, `emergency_number_called`, `status ('active', 'resolved')`, `created_at`

---

## 4. Core Job Lifecycle & Commission Flow
1. **Book or Post Job:** Customer either books a fixed-price catalog package (with time-slot & add-ons) or posts an open job (with AI price estimation).
2. **Geo-Match & Alert:** PostGIS alerts verified workers/agencies within 3–5 km in under 5 seconds via WebSocket/Push.
3. **Bid/Assign & Track:** Worker is assigned; customer tracks live GPS en route and communicates via masked call/translated chat.
4. **Work & Proof:** Worker uploads `before_photos`, completes the quality checklist, and uploads `after_photos`.
5. **OTP Settlement & Invoice:** Customer provides the 4-digit `release_otp`; job becomes `completed`, commission (10% normal / 12–15% urgent) is settled in the ledger, optional tip is processed, and a digital invoice is generated.

---

## 5. Recommended Tech Stack
- **Frontend (Web/PWA MVP & Admin/B2B Portals):** Next.js (React) + Tailwind CSS
- **Mobile Apps (Phase 2):** Flutter (single codebase for Android & iOS)
- **Backend:** Node.js (NestJS) or Python (FastAPI) + PostgreSQL (PostGIS) + Redis
- **AI Services:** OpenAI / Gemini API (Image Diagnosis, Price Estimation, Chat Translation)
- **Storage & CDN:** Cloudflare R2 or AWS S3 + Multi-Region CDN
- **Payments:** bKash, Nagad, SSLCommerz (Bangladesh) + Stripe (Global)
