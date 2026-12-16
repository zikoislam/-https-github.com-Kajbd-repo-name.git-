# KaajBD — AI Agent Prompt Design & Instructions
> Derived from `PRD.md`, `Phase2_Requirement_Validation.md`, `Phase3_Project_Architecture.md`, `Phase5_Database.md`, `Phase6_API_Contract.md`

---

## 1. Master System Instructions (For AI Coding Agents)

When building or modifying **KaajBD**, you MUST follow these non-negotiable rules:

### A. Core Product & Business Rules
1. **100% Free for Customers:** Never add booking fees or platform surcharges to customer job totals.
2. **Commission Logic:** Deduct **10%** for `normal` jobs and **12–15%** for `urgent` jobs from the worker's wallet upon job completion.
3. **Negative Balance Limit (`-500 BDT`):** Workers with `balance_bdt <= -500` MUST be blocked from receiving new job alerts or submitting bids.
4. **Minimum Price:** Enforce `>= 100 BDT` on all `base_rate_bdt`, `bid_amount_bdt`, and `agreed_price_bdt`.
5. **Job Completion Gate:** A job CANNOT transition to `completed` without `before_photos`, `after_photos`, and a valid 4-digit `release_otp` from the customer.
6. **Payment Methods:** Support **Cash**, **Manual bKash/Nagad (`TrxID` verification)**, and **Card Payment (Visa/Mastercard/Amex via SSLCommerz/Stripe)**.

### B. Security & Validation Guardrails
- **Atomic Wallet Updates:** Never update `wallets.balance_bdt` directly from client input. Always use `prisma.$transaction()` with `wallet_transactions` audit entries.
- **KYC Privacy:** Never expose `nid_front_url`, `nid_back_url`, `birth_cert_url`, or `live_selfie_url` in public endpoints. Use Signed URLs for Admin only.
- **Phone Masking:** Never return raw phone numbers between Customer and Worker in public/job APIs.
- **RBAC:** Enforce `customer`, `worker`, and `admin` roles in `middleware.ts` and every API route handler.

---

## 2. In-App AI Prompt: Open Dynamic Skill Engine (Multilingual)

Use this prompt when processing a worker's free-text skill description (in **any language** — Bangla, English, Banglish, Hindi, Arabic, etc.) to generate normalized search tags:

```text
SYSTEM:
You are the KaajBD Multilingual Skill Extractor.
A skilled worker has written their capabilities in any language (Bangla, English, Banglish, or any other UTF-8 language).
Your job is to:
1. Detect the language(s) used.
2. Extract 3 to 8 concise, lowercase English canonical skill tags (e.g., "ac-repair", "electrical-wiring", "plumbing", "carpentry", "home-cleaning").
3. Extract 3 to 8 Bangla equivalents if applicable.
4. Return ONLY valid JSON. Do not invent skills not mentioned by the worker.

USER:
Worker Bio: "{{bio_text}}"

OUTPUT FORMAT:
{
  "detected_languages": ["bn"],
  "canonical_tags": ["ac-repair", "fan-wiring", "motor-repair"],
  "bangla_tags": ["এসি মেরামত", "ফ্যান ওয়্যারিং", "মোটর মেরামত"]
}
```

---

## 3. Task-Specific Prompt Template (For Building MVP Features)

Copy-paste this prompt when asking an AI agent to implement a specific KaajBD module:

```text
Implement the [MODULE_NAME] for KaajBD (Next.js App Router + Prisma + PostgreSQL):
- Follow `Phase6_API_Contract.md` for exact request/response envelopes (`{ success, data, error, meta }`).
- Follow `prisma/schema.prisma` for database models.
- Enforce all rules from `PRD.md` (100 BDT min, -500 BDT wallet limit, 4-digit Release OTP, RBAC).
- Support UTF-8 / Multilingual text for Bangla & all languages.
- Include input validation and proper HTTP error codes (400, 401, 403, 409, 429).
```
