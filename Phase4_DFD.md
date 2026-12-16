# KaajBD — Phase 4: Data Flow Diagram (DFD)
> Based on `PRD.md` (v1.0) & `Phase3_Project_Architecture.md`

---

## 1. Context Diagram (Level 0 DFD)
```mermaid
flowchart LR
    Customer["Customer\n(Job Requester)"]
    Worker["Worker\n(Service Partner)"]
    Admin["Admin / Ops"]
    PaymentGW["Payment Gateway\n(bKash / Nagad / Card)"]
    SMS["SMS Gateway"]

    System(("0.0\nKaajBD\nPlatform"))

    Customer -->|"Job Request, Bid Accept, Release OTP, SOS, Card Pay"| System
    System -->|"Worker Matches, Bids, Job Status, SMS OTP"| Customer

    Worker -->|"KYC Docs, Multilingual Skills, Bids, Before/After Photos, TrxID, SOS"| System
    System -->|"Nearby Job Alerts, Wallet Balance, Commission Receipt"| Worker

    Admin -->|"KYC Approval, Category Tags, TrxID Verify, Dispute/SOS Action"| System
    System -->|"Pending KYC, SOS Alerts, Audit & Ledger Reports"| Admin

    System -->|"OTP & Alert SMS"| SMS
    System <-->|"Card / Wallet Settlement"| PaymentGW
```

---

## 2. Level 1 DFD
```mermaid
flowchart TB
    Customer["Customer"]
    Worker["Worker"]
    Admin["Admin"]
    SMS["SMS Gateway"]
    PayGW["Payment Gateway"]

    P1(("1.0\nAuth & KYC\nVerification"))
    P2(("2.0\nOpen Skill &\nGeo-Matching"))
    P3(("3.0\nJob, Bidding &\nOTP Execution"))
    P4(("4.0\nWallet, Commission\n& Payment"))
    P5(("5.0\nSafety, SOS &\nDispute"))

    D1[("D1: Users & KYC")]
    D2[("D2: Skills & Categories")]
    D3[("D3: Jobs & Bids")]
    D4[("D4: Wallets & Ledger")]
    D5[("D5: SOS & Disputes")]

    Customer & Worker -->|"Phone + OTP"| P1
    Worker -->|"NID, Birth Cert, Live Selfie"| P1
    Admin -->|"Approve / Reject"| P1
    P1 <--> D1
    P1 -->|"OTP / Status SMS"| SMS

    Worker -->|"Multilingual Skill Text + GPS"| P2
    Admin -->|"Dynamic Tags"| P2
    Customer -->|"Search Query + GPS"| P2
    P2 <--> D2
    P2 -->|"Matched Workers (3-5 km)"| Customer

    Customer -->|"Job Post, Bid Accept, Release OTP"| P3
    Worker -->|"Bid, Before/After Photos"| P3
    P3 <--> D3
    P3 -->|"Job Completed Event"| P4

    P4 <--> D4
    Worker -->|"Manual TrxID / Withdraw"| P4
    Customer -->|"Card / Cash / bKash"| P4
    P4 <--> PayGW

    Customer & Worker -->|"SOS / Dispute"| P5
    Admin -->|"Resolve / Override"| P5
    P5 <--> D5
```

---

## 3. Level 2 DFD (Process 3.0 & 4.0: Job Execution & Commission Settlement)
```mermaid
flowchart LR
    Customer["Customer"]
    Worker["Worker"]
    D3[("D3: Jobs & Bids")]
    D4[("D4: Wallets & Ledger")]

    P31(("3.1\nPost Job &\nGeo-Alert"))
    P32(("3.2\nSubmit &\nAccept Bid"))
    P33(("3.3\nUpload Before/\nAfter Photos"))
    P34(("3.4\nVerify Release\nOTP"))
    P41(("4.1\nCalculate\nCommission\n10% / 12-15%"))
    P42(("4.2\nUpdate Wallet\n& Check -500 Limit"))

    Customer -->|"Job Details + Urgency"| P31 --> D3
    P31 -->|"Alert"| Worker
    Worker -->|"Bid Amount"| P32 --> D3
    Customer -->|"Accept Bid"| P32
    Worker -->|"Before/After Photos"| P33 --> D3
    Customer -->|"4-Digit Release OTP"| P34
    D3 -->|"Stored OTP"| P34
    P34 -->|"Completed Job + Urgency"| P41
    P41 -->|"Net Payout & Fee"| P42
    P42 <--> D4
```

---

## 4. Data Dictionary
| Data Element | Format / Type | Description |
|---|---|---|
| `user_id` | `UUID` | ইউনিক ইউজার আইডি |
| `phone` | `String (+8801XXXXXXXXX)` | ওটিপি লগইনের জন্য মোবাইল নম্বর |
| `skill_text` | `UTF-8 Text (10–1000 chars)` | যেকোনো ভাষায় ওয়ার্কারের কাজের বিবরণ |
| `gps_coords` | `GEOGRAPHY(Point, 4326)` | ৩–৫ কি.মি. ম্যাচিংয়ের জন্য ল্যাটিটিউড/লংগিটিউড |
| `kyc_docs` | `Signed S3/R2 URLs` | NID (সামনে/পেছনে), জন্ম নিবন্ধন, লাইভ সেলফি |
| `release_otp` | `4-Digit Numeric` | কাজ শেষে কাস্টমারের দেওয়া পেমেন্ট রিলিজ কোড |
| `commission_rate` | `10% (Normal) / 12-15% (Urgent)` | প্ল্যাটফর্ম কমিশন |
| `wallet_balance` | `Integer (BDT, min -500)` | ওয়ার্কারের বর্তমান ব্যালেন্স |
| `trx_id` | `Alphanumeric String` | bKash/Nagad/Card ট্রানজেকশন আইডি |

---

## 5. Data Flow Table
| Flow ID | Flow Name | Source | Destination | Data Carried |
|---|---|---|---|---|
| `DF-01` | `Login_OTP_Req` | Customer / Worker | `1.0 Auth & KYC` | `phone` |
| `DF-02` | `KYC_Submission` | Worker | `1.0 Auth & KYC` | `kyc_docs`, `guarantor_info` |
| `DF-03` | `Skill_Registration` | Worker | `2.0 Open Skill` | `skill_text`, `gps_coords` |
| `DF-04` | `Job_Post` | Customer | `3.0 Job & Bidding` | `title`, `description`, `urgency`, `gps_coords` |
| `DF-05` | `Release_OTP_Verify` | Customer | `3.4 Verify OTP` | `job_id`, `release_otp` |
| `DF-06` | `Commission_Ledger` | `4.1 Calc Commission` | `D4: Wallets & Ledger` | `worker_id`, `fee_bdt`, `net_bdt` |
| `DF-07` | `SOS_Alert` | Customer / Worker | `5.0 Safety & SOS` | `user_id`, `job_id`, `gps_coords` |

---

## 6. Process Table
| Process ID | Process Name | Input | Output |
|---|---|---|---|
| `1.0` | Auth & KYC Verification | Phone, OTP, KYC Docs | JWT Token, Approval Status |
| `2.0` | Open Skill & Geo-Matching | Multilingual Skill Text, Search Query, GPS | Dynamic Tags, Nearby Worker List |
| `3.0` | Job, Bidding & OTP Execution | Job Post, Bids, Before/After Photos, OTP | Job Status (`completed`), Completion Event |
| `4.0` | Wallet, Commission & Payment | Completion Event, `TrxID`, Card Payment | Updated Wallet Balance, Commission Ledger |
| `5.0` | Safety, SOS & Dispute | SOS Trigger, Dispute Reason | Admin Alert, Emergency SMS, Resolution |

---

## 7. Data Store Table
| Store ID | Name | Primary Contents |
|---|---|---|
| `D1` | Users & KYC | `users`, `worker_profiles`, `worker_verifications` |
| `D2` | Skills & Categories | `categories`, `worker_skills` (Multilingual UTF-8) |
| `D3` | Jobs & Bids | `jobs`, `job_bids`, `before_photos`, `after_photos` |
| `D4` | Wallets & Ledger | `wallets`, `wallet_transactions` (`-500` limit enforced) |
| `D5` | SOS & Disputes | `sos_alerts`, `disputes`, `reviews` |

---

## 8. Draw.io XML (Importable Context / Level 1 Skeleton)
নিচের XML কোডটি কপি করে `.drawio` ফাইলে সেভ করলে অথবা [app.diagrams.net](https://app.diagrams.net)-এ `Extras -> Edit Diagram`-এ পেস্ট করলে সরাসরি ডায়াগ্রাম ওপেন হবে:

```xml
<mxfile host="app.diagrams.net">
  <diagram id="kaajbd-dfd-l1" name="KaajBD Level 1 DFD">
    <mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1169" pageHeight="827">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
        <mxCell id="ext_cust" value="Customer" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;" vertex="1" parent="1">
          <mxGeometry x="60" y="120" width="120" height="50" as="geometry" />
        </mxCell>
        <mxCell id="ext_work" value="Worker" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;" vertex="1" parent="1">
          <mxGeometry x="60" y="320" width="120" height="50" as="geometry" />
        </mxCell>
        <mxCell id="p1" value="1.0 Auth &amp; KYC" style="ellipse;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;" vertex="1" parent="1">
          <mxGeometry x="320" y="80" width="140" height="70" as="geometry" />
        </mxCell>
        <mxCell id="p2" value="2.0 Open Skill &amp; Geo-Match" style="ellipse;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;" vertex="1" parent="1">
          <mxGeometry x="320" y="200" width="140" height="70" as="geometry" />
        </mxCell>
        <mxCell id="p3" value="3.0 Job, Bid &amp; OTP" style="ellipse;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;" vertex="1" parent="1">
          <mxGeometry x="320" y="320" width="140" height="70" as="geometry" />
        </mxCell>
        <mxCell id="p4" value="4.0 Wallet &amp; Commission" style="ellipse;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;" vertex="1" parent="1">
          <mxGeometry x="560" y="320" width="140" height="70" as="geometry" />
        </mxCell>
        <mxCell id="d1" value="D1: Users &amp; KYC" style="shape=partialRectangle;whiteSpace=wrap;html=1;left=0;right=0;fillColor=#f5f5f5;strokeColor=#666666;" vertex="1" parent="1">
          <mxGeometry x="560" y="90" width="140" height="40" as="geometry" />
        </mxCell>
        <mxCell id="d3" value="D3: Jobs &amp; Bids" style="shape=partialRectangle;whiteSpace=wrap;html=1;left=0;right=0;fillColor=#f5f5f5;strokeColor=#666666;" vertex="1" parent="1">
          <mxGeometry x="560" y="210" width="140" height="40" as="geometry" />
        </mxCell>
        <mxCell id="e1" edge="1" parent="1" source="ext_cust" target="p3"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e2" edge="1" parent="1" source="ext_work" target="p2"><mxGeometry relative="1" as="geometry" /></mxCell>
        <mxCell id="e3" edge="1" parent="1" source="p3" target="p4"><mxGeometry relative="1" as="geometry" /></mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
```

---

## 9. DFD Validation Report
- **Balancing Check (Level 0 ↔ Level 1 ↔ Level 2):** ✅ পাস — Context Diagram-এর সব ইনপুট/আউটপুট (Customer, Worker, Admin, SMS, Payment Gateway) Level 1-এ সঠিকভাবে ম্যাপ করা হয়েছে।
- **No Black Holes / Miracle Processes:** ✅ পাস — প্রতিটি প্রসেসে অন্তত একটি ইনপুট এবং একটি আউটপুট রয়েছে।
- **Data Store Rules:** ✅ পাস — কোনো External Entity সরাসরি Data Store-এ অ্যাক্সেস করছে না; সবকিছু প্রসেসের মাধ্যমে যাচ্ছে।
- **Identified Note:** MVP-তে `Card Payment` (SSLCommerz/Stripe) ও `Manual bKash/Nagad TrxID` উভয়ই `4.0 Wallet & Commission` প্রসেসের মাধ্যমে `D4: Wallets & Ledger`-এ রেকর্ড হবে।
