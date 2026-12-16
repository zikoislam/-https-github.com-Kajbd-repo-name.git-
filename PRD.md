# KaajBD — Product Requirements Document (PRD)
## Phase 1 — PRD Analysis (Senior Product Analyst + Business Analyst)

> **Version:** 2.0 (Global & Urban Company-Inspired Full App Edition)  
> **Source Context:** `Idea.md`, `Architecture_and_DB_Design.md`

---

## 1. Project Summary
**KaajBD** is a **Pure Aggregator / Open Local Service Marketplace** designed for Bangladesh as its launchpad and architected for **worldwide multi-region scaling**. Inspired by **Urban Company**, it delivers a full-scale end-to-end software application (not just a landing page) that connects **Customers** with verified, skilled local **Workers** and **Service Agencies**. The platform does not employ workers directly; instead, it manages discovery (both standardized service packages and open custom bidding), 3-tier safety verification, AI-assisted scoping, live GPS tracking, wallet/commission settlement, micro-insurance, and dispute resolution. It is **100% free** for standard customers, generating revenue through commissions on completed jobs, VIP/Plus subscriptions, and B2B corporate plans.

---

## 2. Goals
1. **All-in-One Global Open Platform:** Bring skilled workers and agencies from any trade (electricians, plumbers, carpenters, mechanics, cleaners, event helpers, tutors, etc.) onto a single, globally scalable platform.
2. **Urban Company-Style Full App Experience:** Combine standardized service catalogs, upfront pricing, add-ons, and time-slot bookings with KaajBD's open custom job bidding.
3. **Multilingual & Barrier-Free:** Workers can write skills and customers can search in Bangla, English, or any other language, supported by real-time in-app chat translation.
4. **Zero-Cost Customer Acquisition:** Ensure rapid market adoption by charging no booking fees to standard customers.
5. **High Trust & Safety:** Ensure safety for in-home services through configurable 3-tier identity verification, guarantor systems, quality checklists, and damage/injury micro-insurance.
6. **Fast Hyper-Local Matching:** Instant job alerts within a 3–5 km radius and bidding/matching within 15 minutes.

---

## 3. Actors
1. **Customer (Job Requester):** Individual or corporate client who wants to get a job done.
2. **Worker / Service Agency (Service Partner):** Individual skilled worker or multi-worker agency/team.
3. **Admin / Operations Team:** Manages verification, categories, commissions, disputes, and SOS response.
4. **Local Merchant Guarantor (Local Shopkeeper / Reference):** Verifies the worker's initial identity (for regions where applicable).
5. **System / Automated Services:** SMS/OTP gateway, Geo-Matching engine, AI estimation/diagnosis engine, payment gateways (Stripe, SSLCommerz, bKash/Nagad), and wallet ledger.

---

## 4. User Types
| User Type | Access Level | Key Capabilities |
|---|---|---|
| **Guest / Unauthenticated** | Public | Browse service catalog, view general info, check estimated prices |
| **Standard Customer** | Authenticated (OTP) | Book catalog packages or post open jobs, view bids, masked call/chat, live tracking, release OTP, tip, review, rebook |
| **VIP / Plus Customer (`KaajBD Plus`)** | Paid Subscription | Priority dispatch, discounted service rates, zero cancellation fees, corporate/GST/VAT invoicing |
| **B2B / Corporate Client** | Enterprise Portal | Bulk service bookings, monthly consolidated billing, multi-location management, tax/VAT invoicing |
| **Pending Worker / Agency** | Registered | Submit profile and 3-tier documents (cannot accept jobs until approved) |
| **Verified Worker / Agency** | Approved by Admin | Toggle availability, receive 3–5 km job alerts, place bids, manage schedule calendar, complete jobs, use wallet & payouts |
| **Super Admin / Reviewer** | Internal Portal | Approve/reject documents, manage dynamic categories & surge pricing, handle disputes, insurance claims & SOS |

---

## 5. Functional Requirements (FR)

### A. Authentication, Onboarding & Localization
- **FR-01:** Instant login/registration via mobile number + SMS OTP (or email/social login for global regions).
- **FR-02:** Pluggable 3-tier worker verification: configurable per country (e.g., NID front/back + Birth Registration Certificate in BD; Passport/Driver's License/National ID globally) + mandatory **live camera selfie** (gallery upload blocked).
- **FR-03:** Admin panel support to verify documents within 24–48 hours and mark them as `Approved` or `Rejected` (with reason sent via SMS/push).
- **FR-04:** Multi-currency, multi-timezone, and region-specific emergency number support (e.g., `999` in BD, `911`/`112` globally).

### B. Open Dynamic Skill Engine & AI Automation
- **FR-05:** Workers can write their work description and skills in any language (UTF-8/Unicode).
- **FR-06:** The system/admin can map dynamic tags and categories from skill text (without code changes).
- **FR-07:** When a customer searches in any language, the system displays matching workers/packages within a 3–5 km radius.
- **FR-08 (AI Price Estimation & Image Diagnosis):** When a customer uploads photos/descriptions of an issue (e.g., broken AC, leaking pipe), AI suggests the appropriate category, probable issue, and a fair estimated price range.

### C. Hybrid Booking & Job Lifecycle (Catalog + Open Bidding)
- **FR-09 (Standardized Catalog & Packages):** Customers can browse Urban Company-style fixed-price service packages, select add-ons, add to cart, and book scheduled time slots.
- **FR-09A (Instant Hourly Rate Comparison & Direct Book — MVP):** Customers can compare workers side-by-side by `base_rate` (hourly/base), ratings, and `total_jobs_done`, and book directly without waiting for bids.
- **FR-09B (Same-Day Express Booking — MVP):** Filter for **"Express (Within 2 Hours)"** showing only online workers (`is_online = true`) with open calendar slots.
- **FR-09C (Cost Guide & Price Transparency — MVP):** Display area-based average cost ranges (`min_avg_price` – `max_avg_price`) per category when posting a job.
- **FR-10 (Open Custom Job Posting & Auto-Quote):** Customers can post custom jobs with photos, description, location, and Urgency (`Normal` / `Urgent`). In Phase 1.5/2, **Smart Lead Matching (Auto-Quote)** automatically sends quotes from matching workers' pre-set Rate Cards.
- **FR-11 (Recurring Bookings & Favorites):** Customers can schedule recurring jobs (weekly/monthly cleaning, tutoring, etc.), save favorite workers, and rebook in one click.
- **FR-12:** Real-time job alerts are sent to verified workers/agencies within a 3–5 km radius.
- **FR-12A (Worker Replacement Guarantee — Phase 1.5/2):** If an assigned worker cancels or no-shows, the Geo-Matching Engine automatically alerts and replaces them with the next top-rated available worker within 3–5 km at the same rate.
- **FR-13:** Workers/agencies can submit bids (price and estimated time) for open jobs; the customer selects one after reviewing profiles, training/Eco-Friendly badges, and ratings.
- **FR-14:** In-app masked calling, private chat with **real-time auto-translation** for cross-language communication, and **Video Quote / Live Video Inspection (Phase 2)** via WebRTC/Agora/Twilio for complex jobs.
- **FR-15:** Live GPS tracking of the assigned worker on the map en route to the job location.
- **FR-16:** Mandatory upload of `Before` photo at the start of the job, completion of the **Digital Checklist** (`Eco-Friendly / Pro` badge support), and `After` photo upon completion.
- **FR-17:** Once the customer inspects the work and provides the 4-digit **Release OTP**, the job is marked as `Completed` and a digital invoice/receipt is generated.

### D. Wallet, Commission, Tipping & Safety
- **FR-18:** Upon job completion, a 10% commission (12–15% for Urgent jobs) is automatically deducted from the worker's wallet.
- **FR-19:** For cash payments, a negative balance (up to the limit) is tracked in the worker's wallet; recharge/payouts are supported via bKash/Nagad (BD) and Stripe/local gateways (global).
- **FR-20 (Tipping & Gift Cards):** Customers can send optional tips to workers post-completion and use gift cards/wallet credits.
- **FR-21 (Dynamic Surge Pricing):** Automated rate adjustments during peak hours, bad weather, or major holidays/festivals.
- **FR-22 (Damage & Injury Micro-Insurance):** Optional/built-in micro-insurance coverage for accidental property damage or worker injury during active jobs.
- **FR-23:** Emergency **SOS Panic Button** for both customers and workers.

---

## 6. Non-Functional Requirements (NFR)
1. **Performance:** After a job is posted, alerts must reach workers within a 3–5 km radius within 5 seconds.
2. **Global Scalability:** Launched in Dhaka (Mirpur/Uttara), architected with Multi-Region CDN and cloud infrastructure to scale nationwide and internationally.
3. **Security & Privacy:** Identity documents and selfies must be stored encrypted; real phone numbers remain hidden; full **GDPR / Data Privacy compliance** and automated tax/VAT calculation.
4. **Availability:** 99.9% uptime, especially for Urgent jobs.
5. **Usability:** Simple, voice-guided/icon-based UI for workers who are less educated or not tech-savvy, alongside a rich, modern app experience for customers.

---

## 7. Business Rules
- **BR-01:** The platform is 100% free for standard customers; no booking or hidden charges.
- **BR-02:** **10%** commission on Normal jobs and **12–15%** on Urgent jobs.
- **BR-03:** Workers/agencies cannot receive job alerts or place bids until they are verified (`Approved`).
- **BR-04:** A job is not considered `Completed` without `Before` and `After` photos and the customer's `Release OTP`.
- **BR-05 (Negative Balance Limit):** If a worker's negative balance exceeds **-500 BDT** (or regional equivalent), new job alerts are automatically paused until the balance is settled via bKash/Nagad or card.
- **BR-06 (Cancellation Policy):** No charge if the customer cancels before the worker departs; cancelling after the worker reaches the location adds a warning to the customer's profile (3 warnings result in a temporary block; waived for `KaajBD Plus` members). If a worker cancels after confirming, their rating and priority score decrease.
- **BR-07 (Dispute & Refund):** If the customer is not satisfied with the work, they will not share the `Release OTP`. When a dispute is opened, the admin reviews the `Before/After` photos and first arranges a **free re-work**, or adjusts/refunds the payment.
- **BR-08 (SOS Response):** Pressing the SOS button sends a live GPS alert to the admin desk, sends an SMS to 1–2 saved emergency contacts, and displays a direct regional emergency call button (e.g., **999** in BD, **911/112** globally).
- **BR-09 (Minimum Job Price):** Minimum job price is **100 BDT** (or regional equivalent / as per the worker's bid).

---

## 8. Assumptions
1. Both customers and workers have smartphones and internet connectivity.
2. Most workers in Bangladesh are accustomed to using bKash/Nagad, while global users have access to cards/digital wallets.
3. The admin team can complete manual verification within 24–48 hours.
4. Customers will agree to share the 4-digit OTP upon job completion.

---

## 9. Missing Requirements (To Be Clarified for Global Rollout)
1. **Insurance Partner & Claim SLA:** Which insurance provider will underwrite property damage/worker injury coverage, and what is the claim settlement SLA?
2. **Regional Tax/VAT Rules:** Exact GST/VAT rules per target country for B2B and B2C invoicing.
3. **Agency Commission Split:** Whether multi-worker agencies have a different commission tier than individual workers.

---

## 10. Finalized MVP Decisions
The following decisions have been finalized for MVP development:
1. **MVP Platform — Web/PWA (Next.js):** Development will start with Next.js (Web/PWA), which runs like an app in mobile browsers and allows customers, workers, agencies, and admins to use the platform from desktop as well. A Flutter mobile app will be built in Phase 2.
2. **Negative Balance Limit (`-500 BDT` / Regional Equivalent):** For cash-on-delivery jobs, a maximum negative balance of `-500 BDT` (or regional equivalent) will be allowed in the worker's wallet.
3. **Payment — Cash + Manual bKash/Nagad + Card Payment:** The MVP will include Cash, Manual bKash/Nagad (Transaction ID verification), and **Card Payment (Visa/Mastercard/Amex — via SSLCommerz/Stripe)** options.
4. **Cancellation & SOS:**
   - **Cancellation:** Customers can cancel for free before the worker heads to the location; cancelling afterward counts as a warning (blocked after 3 warnings). If a worker cancels, their rating decreases.
   - **SOS:** A red SOS button will be on the screen; pressing it sends an alert with live location to the admin dashboard, sends an SMS to saved emergency numbers, and provides a direct option to call the regional emergency number (**999** / **911** / **112**).
