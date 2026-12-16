# KaajBD — Phase 6: API Structure & Contract Design
> Derived from `PRD.md`, `Phase2_Requirement_Validation.md`, `Phase3_Project_Architecture.md`, `Phase4_DFD.md`, `Phase5_Database.md`

---

## 1. API Conventions
- **Base URL:** `/api/v1`
- **Auth Header:** `Authorization: Bearer <JWT_ACCESS_TOKEN>`
- **Standard Response Envelope:**
```json
{
  "success": true,
  "data": {},
  "error": null,
  "meta": { "requestId": "req_123", "timestamp": "2026-12-13T16:00:00Z" }
}
```
- **Error Codes:** `400` Validation Error, `401` Unauthorized, `403` Forbidden (RBAC / `-500` Limit), `404` Not Found, `409` Conflict (Duplicate `TrxID`), `429` Rate Limited (OTP).

---

## 2. Auth Endpoints
### `POST /api/v1/auth/otp/send`
- **Request:** `{ "phone": "+8801711000001" }`
- **Response (`200`):** `{ "message": "OTP sent", "expiresInSec": 180 }`

### `POST /api/v1/auth/otp/verify`
- **Request:** `{ "phone": "+8801711000001", "otp": "4821", "role": "customer" }`
- **Response (`200`):** `{ "accessToken": "jwt...", "user": { "id": "uuid", "role": "customer", "isVip": false } }`

---

## 3. Worker KYC & Open Multilingual Skill Search
### `POST /api/v1/workers/kyc` (Worker)
- **Request:**
```json
{
  "nidNumber": "1995261000123",
  "nidFrontUrl": "https://r2.../nid_f.jpg",
  "nidBackUrl": "https://r2.../nid_b.jpg",
  "birthCertUrl": "https://r2.../birth.jpg",
  "liveSelfieUrl": "https://r2.../selfie.jpg",
  "guarantorInfo": { "name": "হাজী হার্ডওয়্যার", "phone": "+8801811000099" },
  "bioText": "আমি এসি গ্যাস রিফিল, ফ্যান ওয়্যারিং ও ইলেকট্রিক কাজ করি",
  "baseRateBdt": 500,
  "lat": 23.8069,
  "lng": 90.3654
}
```
- **Response (`201`):** `{ "verificationStatus": "pending" }`

### `GET /api/v1/workers/search?q=এসি&lat=23.8069&lng=90.3654&radiusKm=5` (Public)
- **Response (`200`):**
```json
{
  "workers": [
    {
      "id": "uuid",
      "fullName": "করিম মিয়া",
      "bioText": "আমি এসি গ্যাস রিফিল...",
      "ratingAvg": 4.9,
      "baseRateBdt": 500,
      "distanceKm": 1.4
    }
  ]
}
```

---

## 4. Jobs, Bidding & OTP Completion
### `POST /api/v1/jobs` (Customer)
- **Request:** `{ "title": "AC Servicing", "description": "গ্যাস রিফিল", "urgency": "normal", "lat": 23.8069, "lng": 90.3654 }`
- **Response (`201`):** `{ "jobId": "uuid", "releaseOtp": "7392", "status": "open" }`

### `POST /api/v1/jobs/:id/bid` (Verified Worker, `balance > -500`)
- **Request:** `{ "bidAmountBdt": 500, "note": "৩০ মিনিটে আসছি" }`
- **Response (`201`):** `{ "bidId": "uuid", "status": "pending" }`

### `POST /api/v1/jobs/:id/accept-bid` (Customer)
- **Request:** `{ "bidId": "uuid" }`
- **Response (`200`):** `{ "status": "assigned", "agreedPriceBdt": 500 }`

### `POST /api/v1/jobs/:id/photos` (Assigned Worker)
- **Request:** `{ "type": "before", "urls": ["https://r2.../before1.jpg"] }`
- **Response (`200`):** `{ "status": "in_progress" }`

### `POST /api/v1/jobs/:id/complete` (Customer)
- **Request:** `{ "releaseOtp": "7392" }`
- **Response (`200`):** `{ "status": "completed", "commissionBdt": 50, "workerNetBdt": 450 }`

### `POST /api/v1/jobs/:id/cancel` (Customer / Worker)
- **Request:** `{ "reason": "সময় পরিবর্তন হয়েছে" }`
- **Response (`200`):** `{ "status": "cancelled", "warningApplied": false }`

---

## 5. Wallet & Payment (Cash, bKash/Nagad, Card)
### `GET /api/v1/wallet` (Worker)
- **Response (`200`):** `{ "balanceBdt": -150, "limitBdt": -500, "canAcceptJobs": true }`

### `POST /api/v1/wallet/recharge/manual` (Worker — bKash/Nagad)
- **Request:** `{ "method": "bkash", "amountBdt": 500, "trxId": "BKH9X2310A" }`
- **Response (`201`):** `{ "status": "pending_admin_verification" }`

### `POST /api/v1/payments/card/init` (Customer / Worker — Visa/Mastercard/Amex)
- **Request:** `{ "purpose": "job_payment", "jobId": "uuid", "amountBdt": 500 }`
- **Response (`200`):** `{ "gatewayUrl": "https://sandbox.sslcommerz.com/...", "sessionId": "ses_123" }`

---

## 6. Safety (SOS) & Admin
- `POST /api/v1/sos` → `{ "jobId": "uuid", "lat": 23.8069, "lng": 90.3654 }` (Triggers Admin Alert + Emergency SMS)
- `GET /api/v1/admin/kyc/pending` (Admin)
- `PATCH /api/v1/admin/kyc/:id` → `{ "status": "approved" | "rejected", "reason": "..." }`
- `PATCH /api/v1/admin/wallet/trx/:id` → `{ "status": "completed" | "rejected" }`

---

## 7. Consistency Check Update
- ✅ **PRD & Validation Alignment:** সবগুলো বিজনেস রুল (`-500` লিমিট, `>= 100` টাকা, ৪-ডিজিট `releaseOtp`, `Before/After` ছবি, Card + bKash/Nagad + Cash) এন্ডপয়েন্টে এনফোর্স করা হয়েছে।
- ✅ **DB & DFD Alignment:** প্রতিটি এন্ডপয়েন্ট `Phase5_Database.md`-এর টেবিল এবং `Phase4_DFD.md`-এর প্রসেসের সাথে ১০০% সামঞ্জস্যপূর্ণ।
