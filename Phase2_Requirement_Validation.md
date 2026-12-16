# KaajBD — Phase 2: Requirement Validation
> Based on `PRD.md` (v1.0) & `Architecture_and_DB_Design.md`

---

## 1. Missing Flow (যে ফ্লোগুলো এখনো সম্পূর্ণ ডিফাইন করা হয়নি)
1. **Worker Re-verification Flow:** ওয়ার্কারের NID বা ডকুমেন্ট রিজেক্ট হলে, সে কীভাবে শুধু রিজেক্ট হওয়া ডকুমেন্টটি আবার আপলোড করবে (পুরো ফর্ম নতুন করে পূরণ না করে)?
2. **Manual bKash/Nagad & Card Payment Flow:** ওয়ার্কার যখন `-৫০০ টাকা` নেগেটিভ ব্যালেন্স শোধ করতে bKash/Nagad-এ টাকা পাঠিয়ে Transaction ID (`TrxID`) সাবমিট করবে, তখন অ্যাডমিন যাচাই করে অ্যাপ্রুভ করবে। পাশাপাশি **Card Payment (Visa/Mastercard/Amex)**-এর মাধ্যমে কাস্টমার সরাসরি কাজের পেমেন্ট বা ওয়ার্কার ওয়ালেট রিচার্জ করতে পারবে।
3. **No-Bid / Timeout Flow:** কাস্টমার কাজ পোস্ট করার ১৫–৩০ মিনিটের মধ্যে কোনো ওয়ার্কার বিড না করলে কী হবে (অটো-রেডিয়াস বাড়িয়ে ৮–১০ কি.মি. করা হবে কিনা)?
4. **VIP Club Subscription Flow:** কাস্টমার কীভাবে ২০০ টাকা/মাস দিয়ে VIP মেম্বারশিপ নেবে এবং মেয়াদ শেষ হলে কীভাবে রিনিউ হবে?
5. **Multilingual Search Fallback Flow:** যদি কোনো ওয়ার্কার বিরল কোনো ভাষায় স্কিল লেখে এবং কাস্টমার অন্য ভাষায় সার্চ করে, তবে ট্রান্সলেশন/ট্যাগ ম্যাচিং কীভাবে কাজ করবে?

---

## 2. Edge Cases (ব্যতিক্রমী পরিস্থিতি)
1. **Same Phone Number Dual Role:** একজন মানুষ কি একই মোবাইল নম্বর দিয়ে Customer এবং Worker দুটি অ্যাকাউন্টই চালাতে পারবে? (হ্যাঁ হলে, সিস্টেমে Role Switcher থাকতে হবে)।
2. **Release OTP Abuse / Refusal:** ওয়ার্কার কাজ সম্পূর্ণ করার পর কাস্টমার যদি ইচ্ছাকৃতভাবে `Release OTP` না দেয়, তবে ওয়ার্কার কীভাবে পেমেন্ট/কাজ ক্লোজ করবে? (সমাধান: `After` ছবি আপলোডের পর কাস্টমার ২ ঘণ্টার মধ্যে রেসপন্স না করলে ওয়ার্কার Dispute/Admin Force-Complete রিকোয়েস্ট করতে পারবে)।
3. **Mid-Job Price Change:** কাজ শুরু করার পর যদি আসল সমস্যা বড় হয় এবং ওয়ার্কার বেশি টাকা চায়, তবে `agreed_price_bdt` কীভাবে আপডেট হবে? (কাস্টমারের ইন-অ্যাপ অ্যাপ্রুভাল ছাড়া দাম বাড়ানো যাবে না)।
4. **Offline / Poor Internet at Work Location:** বেজমেন্ট বা দুর্বল নেটওয়ার্কে ওয়ার্কার `Before/After` ছবি আপলোড করতে না পারলে কী হবে? (PWA-তে লোকাল কিউ/রিট্রাই মেকানিজম)।
5. **Duplicate `TrxID` Submission:** ওয়ার্কার একই bKash/Nagad `TrxID` বারবার সাবমিট করলে সিস্টেম তা আটকাবে।

---

## 3. Error Handling (সিস্টেম এরর ব্যবস্থাপনা)
| Scenario | System Behavior | User Message (Bangla/English) |
|---|---|---|
| **SMS OTP Gateway Down** | Fallback SMS প্রোভাইডার চেষ্টা করবে; ব্যর্থ হলে ৬০ সেকেন্ড পর রিট্রাই | *"OTP পাঠানো যাচ্ছে না, অনুগ্রহ করে ১ মিনিট পর আবার চেষ্টা করুন।"* |
| **GPS / Location Permission Denied** | ম্যানুয়ালি এলাকা/থানা (যেমন: মিরপুর-১০, উত্তরা) সিলেক্ট করার অপশন দেবে | *"লোকেশন পাওয়া যায়নি। আপনার এলাকা ম্যানুয়ালি সিলেক্ট করুন।"* |
| **Image Upload Failed** | ৩ বার অটো-রিট্রাই করবে, তারপর রিট্রাই বাটন দেখাবে | *"ছবি আপলোড ব্যর্থ হয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।"* |
| **WebSocket Disconnected** | অটোমেটিক রিকানেক্ট + Polling fallback দিয়ে নতুন জব/বিড ফেচ করবে | সাইলেন্ট রিকানেক্ট (ব্যানারে *"Reconnecting..."*) |

---

## 4. Security (নিরাপত্তা ব্যবস্থা)
1. **Sensitive Document Protection:** NID, জন্ম নিবন্ধন এবং লাইভ সেলফি পাবলিক URL-এ রাখা যাবে না; শুধুমাত্র **Signed/Expiring URLs** দিয়ে অ্যাডমিন দেখতে পারবে।
2. **Live Selfie Anti-Spoofing:** ওয়ার্কার রেজিস্ট্রেশনে `<input type="file" capture="user">` ব্যবহার করে গ্যালারি থেকে ছবি আপলোড ব্লক করতে হবে।
3. **Phone Number Masking:** কাজ কনফার্ম হলেও কাস্টমার ও ওয়ার্কার একে অপরের আসল নম্বর দেখতে পাবে না (ইন-অ্যাপ চ্যাট বা মাস্কড কল)।
4. **Rate Limiting & Brute Force Protection:**
   - OTP রিকোয়েস্ট: প্রতি নম্বরে ১ মিনিটে ১ বার, দিনে সর্বোচ্চ ৫ বার।
   - `Release OTP` ভুল দিলে: ৫ বার ভুলের পর লক এবং অ্যাডমিন অ্যালার্ট।
5. **Wallet & Ledger Integrity:** ওয়ালেট ব্যালেন্স কখনো সরাসরি ফ্রন্টএন্ড থেকে আপডেট হবে না; প্রতিটি ট্রানজেকশন `wallet_transactions` টেবিলে **Atomic DB Transaction** হিসেবে সেভ হবে।

---

## 5. Validation Rules (ইনপুট ও ডাটা যাচাই)
- **Phone Number:** বাংলাদেশি ফরম্যাট (`^(\+8801|01)[3-9]\d{8}$`) যাচাই।
- **Skill Text (Multilingual):** সর্বনিম্ন ১০ অক্ষর, সর্বোচ্চ ১০০০ অক্ষর; যেকোনো UTF-8 ভাষা অনুমোদিত।
- **Job Price / Bid:** সর্বনিম্ন **১০০ টাকা** (`BR-09`), শুধুমাত্র পজিটিভ পূর্ণসংখ্যা।
- **File Uploads:** ছবি সাইজ সর্বোচ্চ ৫ MB; ফরম্যাট শুধুমাত্র `JPG`, `JPEG`, `PNG`, `WEBP`।
- **Release OTP:** ঠিক ৪-ডিজিটের সংখ্যা।
- **bKash/Nagad TrxID:** ইউনিক এবং আলফানিউমেরিক ভ্যালিডেশন।

---

## 6. Permissions (Role-Based Access Control - RBAC)
| Action | Guest | Customer | Pending Worker | Verified Worker | Admin |
|---|---|---|---|---|---|
| Browse Landing / Search | ✅ | ✅ | ✅ | ✅ | ✅ |
| Post a Job | ❌ | ✅ | ❌ | ❌ (Unless switched to Customer) | ✅ |
| View Nearby Job Alerts & Bid | ❌ | ❌ | ❌ | ✅ (If balance > -500) | ❌ |
| Upload Before/After Photos | ❌ | ❌ | ❌ | ✅ (Assigned job only) | ❌ |
| Enter Release OTP | ❌ | ✅ (Job owner only) | ❌ | ❌ | ✅ (Dispute override) |
| Approve/Reject Workers & TrxID | ❌ | ❌ | ❌ | ❌ | ✅ |
| View SOS Live Location | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## 7. Notifications (নোটিফিকেশন ম্যাট্রিক্স)
| Event | Recipient | Channel |
|---|---|---|
| Login OTP | Customer / Worker | SMS |
| Worker Approved / Rejected | Worker | SMS + In-App |
| New Job Posted (within 3–5 km) | Verified Workers | In-App / WebSocket Push |
| New Bid Received | Customer | In-App / Push |
| Bid Accepted / Job Assigned | Worker | In-App / SMS |
| Worker Arrived / Before Photo Uploaded | Customer | In-App |
| Job Completed & Commission Deducted | Worker + Customer | In-App + SMS Receipt |
| Negative Balance Limit (`-500`) Reached | Worker | SMS + In-App Banner |
| SOS Button Triggered | Admin + Emergency Contacts | Admin Live Alert + SMS |

---

## 8. Exceptions (বিশেষ ব্যতিক্রম ও হ্যান্ডলিং)
1. **Worker Balance Drops Below `-500 BDT` Mid-Job:** চলমান কাজটি সম্পন্ন করতে দেওয়া হবে, কিন্তু কাজ শেষ হওয়ার পর নতুন কোনো জব অ্যালার্ট বা বিড করতে দেওয়া হবে না।
2. **Admin Override on Dispute:** কাস্টমার ও ওয়ার্কারের মধ্যে বড় কোনো ঝামেলা হলে অ্যাডমিন ম্যানুয়ালি জব স্ট্যাটাস `completed` বা `cancelled` করতে পারবে এবং ওয়ালেট অ্যাডজাস্ট করতে পারবে।
3. **Account Suspension:** পরপর ৩ বার কাজ লোকেশনে যাওয়ার পর বাতিল করলে কাস্টমার অ্যাকাউন্ট অটো-সাসপেন্ড হবে (অ্যাডমিন আনলক করতে পারবে)।
