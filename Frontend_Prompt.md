# KaajBD v2.0 — Frontend Development Prompt

Use this prompt to generate or build the **KaajBD Frontend (Web/PWA MVP)** aligned with `PRD.md` (v2.0) and `Architecture_and_DB_Design.md` (v2.0).

---

## Prompt

You are a Senior Frontend & UI/UX Engineer. Build the **KaajBD (v2.0)** Web/PWA application — a global, Urban Company-inspired, hyper-local open service marketplace (not just a landing page, but a full interactive software app).

### 1. Tech Stack
- **Framework:** **Next.js (App Router, TypeScript)**
- **Styling & UI:** **Tailwind CSS** + **shadcn/ui** (or clean custom design system) + **Lucide Icons**
- **State & Data:** **TanStack Query (React Query)** + **Zustand**
- **Real-Time & Maps:** **Socket.io-client** (live job alerts, GPS tracking, translated chat) + **Google Maps / Leaflet**
- **PWA:** `next-pwa` (installable mobile app-like experience on Android/iOS browsers + desktop)
- **i18n:** Multilingual support (`en`, `bn`, and extensible to any language)

### 2. Key Portals & User Flows to Build
1. **Customer App (Urban Company-Style + TaskRabbit + Open Bidding):**
   - **Home & Discovery:** Hero search bar (multilingual), **"Express (Within 2 Hours)"** Same-Day filter, AI image-diagnosis upload, and Urban Company-style **Service Catalog** with fixed-price packages, add-ons, and time-slot picker.
   - **Instant Hourly Rate Comparison (MVP):** Side-by-side worker cards showing `base_rate`, ratings, `total_jobs_done`, `Eco-Friendly / Pro` badges, and a direct **"Book Now"** button.
   - **Open Job Posting & Cost Guide:** Custom job form with area-based **Cost Guide** (`min_avg_price` – `max_avg_price`), photos, description, location pin, `Normal` / `Urgent` toggle, and **Auto-Quote** (Phase 1.5/2).
   - **Cart, Checkout & Payments:** Support for Cash, Manual bKash/Nagad (TxID), and Card (`Stripe` / `SSLCommerz`), plus `KaajBD Plus` subscription & gift cards.
   - **Live Job Tracking:** Map showing worker's live GPS en route, masked call/translated chat, **Video Inspection** button (Phase 2), `Before`/`After` photo & **Digital Checklist** viewer, 4-digit **Release OTP** display, tipping, and digital invoice download.
   - **Recurring Bookings & Favorites:** One-click rebook, favorite workers list, and **Worker Replacement Guarantee** status (Phase 1.5/2).

2. **Worker / Agency App (Simple, Icon-Driven & Voice-Friendly):**
   - **Onboarding & 3-Tier Verification:** Country-aware ID upload (`NID`/`Passport`), secondary doc, and **live camera-only selfie** capture.
   - **Dashboard:** Online/Offline availability toggle, real-time 3–5 km job alert popup (with sound/vibration), schedule calendar, and `quality_score` / training badges.
   - **Job Execution:** Accept/bid on jobs, upload mandatory `Before` & `After` photos, complete quality checklist, and enter customer's 4-digit `Release OTP`.
   - **Wallet & Payouts:** Balance display (with `-500 BDT` negative limit warning), commission history, and bKash/Nagad/Stripe recharge & withdrawal.

3. **Safety & SOS (Global):**
   - Persistent red **SOS Panic Button** during active jobs (triggers live GPS alert to Admin, SMS to emergency contacts, and one-tap regional emergency call `999` / `911` / `112`).

4. **Admin & B2B Corporate Portals:**
   - **Separate Admin Login (`/admin/login`):** Dedicated, isolated login page for Admins (Email + Password + 2FA), completely separate from Customer/Worker OTP login.
   - **Admin:** Worker verification queue (Approve/Reject with reason), zero-code dynamic category/package manager, surge pricing controls, dispute resolution (`Before`/`After` comparison), and live SOS alert map.
   - **B2B Portal:** Bulk service booking, multi-location management, and monthly GST/VAT invoices.

### 3. Security & Anti-Hacking Guidelines (Frontend)
- **Token & Session Safety:** Store auth sessions in `HttpOnly`, `Secure` cookies (never store sensitive JWTs/refresh tokens in `localStorage`).
- **XSS & CSP Protection:** Strict Content Security Policy (CSP) headers in Next.js, zero use of `dangerouslySetInnerHTML`, and sanitized user inputs.
- **CSRF & API Security:** Include CSRF protection on state-changing requests and never expose secret API keys in client-side (`NEXT_PUBLIC_*`) bundles.

### 4. Design & UX Guidelines
- Mobile-first responsive design (looks like a native app on mobile, clean dashboard on desktop).
- Accessible, icon-heavy, and simple UI for non-tech-savvy workers.
- Clean, modern, trustworthy aesthetic inspired by **Urban Company**.
