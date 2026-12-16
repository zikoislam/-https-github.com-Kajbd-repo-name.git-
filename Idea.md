# KaajBD — Full Project Blueprint
### Local Service Marketplace for Bangladesh
> Last Updated: November 2026

---

## 1. Project Overview

**Type:** Pure Aggregator / Middle-Man Marketplace  
**Core Idea:** Connect people who need work done (Customers) with verified local skilled individuals (Workers) — without owning any workers or inventory directly.

> Similar to how Uber connects riders with drivers and TaskRabbit connects homeowners with taskers,
> KaajBD acts as the trusted bridge, handling discovery, security, and dispute resolution,
> taking a platform fee strictly from completed jobs.

**Primary Market:** Bangladesh (starting with single urban zones like Mirpur/Uttara, scaling nationwide)

---

## 2. The Problem Being Solved

- **Fragmented Discovery:** Finding reliable, vetted local technicians (electricians, plumbers, cleaners, helpers) is chaotic and relies on unreliable word-of-mouth.
- **Underemployed Skilled Labor:** Millions of skilled workers lack steady customer flow, relying on physical street corners or hardware store waiting.
- **Trust & Safety Deficit:** Homeowners fear letting unverified strangers into their homes without background checks or accountability.
- **Rigid Existing Solutions:** Platforms like Sheba.xyz operate on high-overhead fixed menus, corporate pricing, and are heavily centralized in prime Dhaka areas.

---

## 3. Business Model & Pricing Philosophy

**Core Principle (Inspired by Thumbtack & Uber):**
> **100% FREE FOR CUSTOMERS.**  
> Customers never pay any registration fee, search fee, or platform usage surcharge. They only pay the agreed job price.  
> The platform monetizes exclusively on the **Supply Side (Workers)** upon successful job completion and value-add services.

### Revenue Streams
| Source | Who Pays | Details |
|---|---|---|
| **Success Commission** | Worker | 10% automatically deducted from the completed job payout |
| **Featured Listing (Boost)** | Worker | Small fee to rank on top of search results in their area |
| **Urgent Job Fee** | Worker (from job) | Higher commission margin (12–15%) on emergency/urgent jobs |
| **VIP Club Subscription** | Customer (Optional) | Optional monthly membership (200 BDT/mo) for priority dispatch and corporate invoicing |
| **In-App Advertisements** | Brands/Sponsors | Paint brands, tool manufacturers, electronic shops targeting users |

### Commission Calculation Example
```
Customer books an electrical repair job:
Job Cost Agreed:        500 BDT
Customer Pays:          500 BDT (Zero platform fee added)
Platform Commission:    50 BDT (10% deducted)
Worker Receives:        450 BDT net payout to wallet
```

---

## 4. Two Types of Users

### A. Customer (Job Requester) — 100% Free
- Instant OTP login via mobile number
- Posts any custom service request in plain Bangla/English
- Marks urgency (Normal or Urgent)
- Browses nearby matched workers, checks verified badges, reviews, and video stories
- In-app communication via masked calls and private chat
- Inspects "Before & After" photos and provides final release OTP
- Rates and reviews the worker

### B. Worker (Job Provider / Service Partner)
- Detailed registration with 3-tier identity verification (NID, Birth Certificate, Live Selfie)
- Describes skills in their own natural words (auto-categorized by AI/Admin)
- Sets base daily or hourly rates and geographic radius
- Receives instant job alerts within 3–5 km radius
- Submits custom bids or accepts fixed-price requests
- Maintains an in-app earnings and negative balance wallet
- Uploads "Job Done" photo proofs to build an organic portfolio

---

## 5. Open Platform & Dynamic Categorization (Key Differentiator)

Unlike rigid platforms with hardcoded menus, KaajBD uses an **Open Dynamic Skill Engine**:

```
Worker writes:   "আমি এসি গ্যাস রিফিল করি, ফ্যান ওয়্যারিং করি, মোটরের তার বাধি"
Natural Engine:  Extracts keywords [AC, Wiring, Motor, Fan]
Admin Workflow:  Assigns primary tags: [Electrical, AC Servicing] ✅
Customer Search: Searches "এসি" or "ফ্যান" → Finds worker immediately
```

- **Zero Limits:** Any trade can register (from CCTV technicians to wedding helpers, roof water-proofers, to well-diggers).
- **Admin Category Expansion:** Admins can create and tag new categories in real-time from the dashboard without software code updates.

---

## 6. Worker Registration & 3-Tier Verification System

Because workers enter private households, safety is non-negotiable.

### Mandatory Verification Documents
| Tier | Document | Verification Mechanism |
|---|---|---|
| **Tier 1** | Mobile Number | Live SMS OTP verification |
| **Tier 2** | National ID (NID) | Front and back clear photo capture with OCR extraction |
| **Tier 3** | Birth Certificate | Government birth registration certificate image upload |
| **Tier 4** | Live Selfie Camera | Mandatory real-time camera capture (gallery upload blocked) matched against NID |
| **Tier 5** | Location & Skills | Permanent and current address, skill text, and reference contact |

### Admin Approval Workflow
```
Worker Submits Profile & Documents
               ↓
Admin Dashboard Review (within 24–48 hours)
               ↓
Cross-check Live Selfie vs NID Picture
               ↓
   ┌───────────┴───────────┐
[Approved]              [Rejected]
   ↓                       ↓
Profile Goes Live       SMS Notification with
Receives Job Leads      specific fix instruction
```

---

## 7. Business & Job Execution Flow (4 Steps)

```
Step 1: Job Posting (Customer)
  - Enters task description + photos + location + timing
  - Selects urgency: Standard or Urgent (1-hour dispatch)

Step 2: Matching & Bidding (AirTasker Model)
  - Workers within proximity receive push notifications
  - Workers either accept standard rate or bid their custom quotation
  - Customer compares ratings, distance, bids, and profile video intros

Step 3: In-App Communication (TaskRabbit Model)
  - Customer accepts offer
  - Both parties communicate via masked calling (numbers hidden) or in-app chat
  - Real-time GPS location sharing when worker starts travel

Step 4: Completion & Settlement
  - Worker uploads "Job Done" photo proof
  - Worker requests payment (Digital or Cash)
  - Customer verifies, enters release OTP, and submits review
  - System settles wallet balance automatically
```

---

## 8. Payment & Negative Wallet Protection Engine

### Method A: Digital Payment (bKash / Nagad / Cards)
- Processed via secure local payment gateways (bKash Checkout, SSLCommerz).
- Held in platform escrow until customer provides the completion OTP.
- 10% platform commission is automatically retained; 90% is instantly moved to the worker's withdrawable wallet.
- **Incentive:** 10% promo discount for customers opting for digital checkout.

### Method B: Cash Payment (With Negative Wallet Lock)
To prevent workers from bypassing platform fees on cash transactions:

```
Customer hands over physical cash to worker on-site
                    ↓
Worker taps "Cash Received" in Worker App
                    ↓
System triggers 4-digit verification OTP to Customer's phone
                    ↓
Worker inputs OTP in app to certify completion
                    ↓
System deducts 10% commission from Worker's Wallet Balance
(e.g., Wallet Balance goes from 0 BDT to -50 BDT)
```

### Cash Limit & Enforcement Rule
- **Verified Worker Cash Limit:** Up to 500 BDT in negative balance allowed.
- **Limit Reached Alert:** If negative balance exceeds 500 BDT, the worker's account is **immediately locked**.
- **Lock Effect:** The worker cannot view, bid on, or accept new job leads.
- **Unlocking:** The worker must top up their due balance via bKash/Nagad in the app to instantly restore account privileges.

---

## 9. Global Marketplace Benchmark & Strategic Takeaways

| Global Benchmark | Country | Core Concept Borrowed for KaajBD |
|---|---|---|
| **Thumbtack** (USA) | USA | **100% Free for Customers.** Workers pay for value and commission upon winning jobs. |
| **TaskRabbit** (IKEA) | USA/Europe | **Closed-Loop In-App Experience.** Masked calling and zero off-platform direct number sharing. |
| **Urban Company** | India/UAE | **Standardized Trust.** Rigorous ID onboarding; future Worker Training & Certification Program. |
| **Airtasker** | Australia | **Flexible Worker Bidding.** Workers can negotiate rates depending on task complexity. |
| **Handy** | USA | **Recurring Household Subscription.** VIP recurring maintenance pass for apartments & offices. |

---

## 10. Innovation & Growth Features (KaajBD Exclusive)

### 1. Urgency Badge (জরুরি সার্ভিস) 🔴
- Customers can mark emergency requests (e.g., active water leak, total blackout, broken lock).
- Urgent requests sound high-priority siren notifications to workers within a 2 km radius.
- Carries a premium pricing multiplier (e.g., 20% higher earnings for workers, 12–15% commission for platform).

### 2. Worker Story Video (৩০ সেকেন্ডের ভিডিও প্রোফাইল) 🎥
- Workers can record a short 30-second self-introduction via camera:
  *"আমি আব্দুল্লাহ, মিরপুরে ১২ বছর ধরে স্যানিটারি ও প্লাম্বিং কাজ করি..."*
- Drastically boosts customer trust and humanizes the gig workforce.

### 3. "Job Done" Photo Proof (কাজের ছবি আপলোড) 📸
- Before marking a job complete, workers snap a "Before" and "After" photo in the app.
- Protects workers against unfair disputes and automatically builds their public portfolio gallery.

### 4. Neighborhood Group Booking (এলাকাভিত্তিক গ্রুপ বুকিং) 👥
- Multiple flats or neighbors in an apartment building can pool bookings on the same day (e.g., AC cleaning for 5 flats).
- Customers get a 10% volume discount; worker saves commute time and completes back-to-back jobs; platform captures 5x commissions.

### 5. VIP Customer Pass / Business Subscription 💎
- Target: Small offices, restaurants, residential building committees.
- For 200–500 BDT/month, subscribers receive:
  - Zero surge pricing
  - Priority matching under 15 minutes
  - Consolidated monthly VAT invoicing and dedicated customer manager

---

## 11. Technical Architecture & Tech Stack

```mermaid
flowchart TD
    subgraph ClientLayer [Client Applications]
        CA[Customer App - Flutter]
        WA[Worker App - Flutter]
        AP[Admin Portal - React.js Web]
    end

    subgraph APILayer [Backend Services]
        GW[API Gateway / Auth Service]
        MATCH[Proximity & Bidding Engine]
        ESCROW[Payment & Negative Wallet Service]
        NOTIF[FCM Push & Masked Call Service]
    end

    subgraph DataLayer [Storage & Data]
        DB[(PostgreSQL - Relational Data)]
        REDIS[(Redis - Live GPS & Queue Cache)]
        S3[AWS S3 / Firebase Cloud Storage - KYC & Photos]
    end

    ClientLayer --> GW
    GW --> MATCH & ESCROW & NOTIF
    MATCH & ESCROW --> DB
    MATCH --> REDIS
    GW --> S3
```

- **Frontend:** Flutter (Single cross-platform code base for Android & iOS).
- **Backend:** Node.js (NestJS) or Laravel REST API with WebSocket support for live bidding & tracking.
- **Database:** PostgreSQL for ACID transaction integrity; Redis for spatial geo-indexing.
- **Third-Party Integrations:**
  - SMS OTP: SSL Wireless Bangladesh
  - Payments: bKash Merchant API, Nagad Gateway, SSLCommerz
  - Cloud Storage: AWS S3 or Firebase Storage for encrypted NID and image vaults
  - Maps: Google Maps SDK / Mapbox for local ward and road navigation

---

## 12. Critical Business Barriers, Risks & Mitigation Playbook

Every local aggregator faces specific operational barriers in Bangladesh. Below is the bulletproof mitigation blueprint:

### Barrier 1: Platform Leakage & Disintermediation (বাইপাস ঝুঁকি)
* **Risk:** Customers and workers exchange direct phone numbers after their first visit and conduct subsequent work offline to dodge the 10% commission.
* **Mitigation Strategy:**
  1. **Masked VoIP Calling:** The app masks personal phone numbers using virtual session tokens (like Uber); neither party sees the other's real phone number.
  2. **Platform Guarantee & Insurance:** Only jobs executed and paid in-app qualify for the "KaajBD Safety & Damage Warranty" (up to 5,000 BDT damage coverage). If they transact offline, customer has zero protection.
  3. **Worker Gamification (Top Pro Status):** Workers who log high volumes of completed in-app transactions unlock the **"Gold Verified"** badge and receive first dibs on high-value commercial and urgent tasks. Offline work does not build their ranking.

### Barrier 2: Trust, Theft & Home Safety Liability (নিরাপত্তা ও অপরাধের দায়)
* **Risk:** A technician commits theft, harassment, or accidental property damage inside a private residence, triggering police complications and brand destruction.
* **Mitigation Strategy:**
  1. **Tri-Factor Identity Verification:** Uncompromising KYC requiring NID (both sides) + government Birth Certificate + real-time live selfie camera capture.
  2. **Physical Referral / Guarantor:** During pilot rollout, workers provide a local merchant or shopkeeper reference in their area.
  3. **Terms of Service & Intermediary Shield:** Clear user agreements stating KaajBD is a technology marketplace, while actively logging GPS time-stamps, entry/exit times, and verified IDs to provide directly to law enforcement if needed.
  4. **SOS Emergency Button:** Live panic button inside the Customer App that immediately alerts the 24/7 admin desk with live coordinates.

### Barrier 3: Worker Tech Illiteracy & Low Digital Adoption (ওয়ার্কারদের স্মার্টফোন ব্যবহারে অনীহা)
* **Risk:** Blue-collar workers struggle to read long text, fill forms, or navigate complex app flows.
* **Mitigation Strategy:**
  1. **Voice-First & Audio Prompts:** Address details and task descriptions have an audio playback button ("শুনুন") that reads the address in clear Bangla.
  2. **Minimal Visual UI:** High-contrast, large icon buttons (Green = Accept, Red = Reject, Blue = Call) eliminating dependency on literacy.
  3. **WhatsApp / SMS Gateway Fallback:** Critical alerts are mirrored to WhatsApp so workers can receive notifications even if their mobile app is closed.
  4. **Local Hardware Hub Onboarding:** Ground ambassadors physically set up profiles for workers at local electrical and plumbing supply markets.

### Barrier 4: Cash Commission Default & SIM Swapping (কমিশন ফাঁকি ও সিম বদলানো)
* **Risk:** Workers collect cash, accumulate negative commission balance up to the limit, then throw away the SIM card and register with a new number.
* **Mitigation Strategy:**
  1. **NID-Locked Database Constraint:** The system restricts one account per National ID number permanently. Swapping SIM cards will fail because the NID remains blacklisted until past dues are cleared.
  2. **Micro Credit Limits for Beginners:** New, untested workers start with a conservative **200 BDT cash due limit**. Only workers with 5+ five-star jobs unlock the 500 BDT limit.
  3. **Compelling Digital Payment Discount:** Offering a 10% instant promo discount to customers who pay via bKash/Nagad ensures 60–70% of transactions bypass cash entirely, with commissions deducted at the source.

### Barrier 5: Quality Inconsistency & On-Site Price Bargaining (কাজের মান ও দাম নিয়ে বচসা)
* **Risk:** Workers demand extra money on-site or do a substandard repair job, causing customer friction.
* **Mitigation Strategy:**
  1. **Mandatory Photo Proofs:** Workers must capture clear "Before" and "After" photos before the system allows the completion OTP prompt.
  2. **In-App Scope Revision:** If a task requires extra labor or materials, the worker must submit a digital revised quote in the app. The customer must approve the new amount on their screen before work proceeds. Verbal bargaining is strictly void.
  3. **24-Hour Dispute Window:** Payouts have a review buffer where customers can flag substandard work with proof before final funds are unlocked.

### Barrier 6: High Customer Acquisition Cost (CAC) vs. Margin (মার্কেটিং খরচ বনাম সীমিত লাভ)
* **Risk:** Spending 150–200 BDT on digital ads to acquire a customer on a 500 BDT job yields only 50 BDT commission, resulting in net negative unit economics.
* **Mitigation Strategy:**
  1. **Hyper-Local Cluster Density:** Focus marketing exclusively on one compact neighborhood (e.g., Mirpur DOHS or Uttara Sector 3 & 4) using building association notices, gatekeeper flyer drops, and local grocery partnerships.
  2. **Viral Neighbor Referral Loops:** "Refer your neighbor — they get 50 BDT off, and you get 50 BDT credit on your next booking."
  3. **Promoting High-Frequency Trades:** Prioritize weekly/monthly repeat categories (maid/cleaner, driver on demand, day labor) rather than one-off annual repairs.

---

## 13. Phased Rollout Roadmap

```mermaid
flowchart LR
    P1["Phase 1: Pilot\n(Month 1-3)\n• 1 Sub-district (Mirpur)\n• Electric & Plumbing\n• 100 Workers, 500 Clients"] --> P2["Phase 2: Scale\n(Month 4-6)\n• 4 Key Dhaka Zones\n• Open Categories\n• 500 Workers, 3K Clients"]
    P2 --> P3["Phase 3: Metro\n(Month 7-12)\n• Full Dhaka Division\n• VIP Subscription & Video\n• 2K Workers, 15K Clients"]
    P3 --> P4["Phase 4: National\n(Year 2+)\n• Chittagong & Sylhet\n• Training Academies\n• Ad Network Integration"]
```

---

## 14. Investment & MVP Budget (Estimates)

| Expense Item | Purpose | Estimated Cost (BDT) |
|---|---|---|
| **App Development** | Flutter Client & Worker Apps + React Admin Dashboard | 90,000 – 1,80,000 |
| **Server Infrastructure** | 1 Year Cloud Server (DigitalOcean/AWS) + SSL + Domain | 10,000 – 18,000 |
| **SMS Gateway Credits** | 10,000 OTPs (SSL Wireless) | 4,000 – 6,000 |
| **Payment Gateway Setup** | bKash/Nagad merchant onboarding & compliance integration | 10,000 – 15,000 |
| **Ground Onboarding & Marketing** | Physical leafletting, hardware market worker onboarding | 25,000 – 40,000 |
| **Total Estimated Launch Budget** | | **1,39,000 – 2,59,000 BDT** |

---

## 15. Action Plan for This Week

1. **Brand & Asset Finalization:** Lock the brand name (KaajBD / SebaConnect) and register the `.com` / `.com.bd` domain.
2. **Field Validation:** Visit 10 local hardware shops and electrical supply stores in your pilot area (e.g., Mirpur); interview 10 technicians using the 3-tier registration pitch.
3. **Figma Screen Wireframing:** Map out the 7 core screens (Customer Request, Bidding Sheet, OTP Release, Worker KYC Upload, Wallet).
4. **Developer Hiring:** Post the detailed RFP specification on freelance platforms targeting Flutter/Laravel full-stack engineers with milestone-based contracts.

---
*Document Version: 2.1 (Comprehensive Global Aggregator Model with Barrier Playbook)*  
*Platform Status: Pre-Development Specification Ready*
