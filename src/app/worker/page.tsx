"use client";

import React, { useState } from "react";
import { useLang } from "@/lib/use-lang";
import { Camera, Wallet, ShieldAlert, CheckSquare, BellRing, Power } from "lucide-react";

export default function WorkerAppPage() {
  const [lang] = useLang();
  const isEn = lang === "en";
  const [isOnline, setIsOnline] = useState(true);
  const [balance] = useState(-520);
  const [checklist, setChecklist] = useState([
    { id: 1, labelEn: "Before photo uploaded", labelBn: "কাজের আগের ছবি আপলোড করা হয়েছে", done: true },
    { id: 2, labelEn: "Safety & tools check", labelBn: "নিরাপত্তা ও যন্ত্রপাতি যাচাই", done: true },
    { id: 3, labelEn: "Area cleaned after work", labelBn: "কাজের পর এলাকা পরিষ্কার করা হয়েছে", done: false },
  ]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      <header className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold">{isEn ? "Fixora Worker" : "ফিক্সওরা ওয়ার্কার"}</h1>
          <p className="text-xs text-slate-400">
            {isEn ? "Verified Partner • Quality Score 4.9" : "ভেরিফায়েড পার্টনার • কোয়ালিটি স্কোর ৪.৯"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsOnline(!isOnline)}
            className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full ${
              isOnline ? "bg-emerald-500 text-white" : "bg-slate-700 text-slate-300"
            }`}
          >
            <Power className="w-3.5 h-3.5" /> {isOnline ? (isEn ? "ONLINE" : "অনলাইন") : isEn ? "OFFLINE" : "অফলাইন"}
          </button>
          <button className="bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5" /> SOS
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-5">
        {/* Negative Balance Warning */}
        {balance < -500 && (
          <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl text-sm flex items-center justify-between">
            <div>
              <strong>{isEn ? "Alerts Paused!" : "অ্যালার্ট বন্ধ!"}</strong>{" "}
              {isEn
                ? `Your wallet balance (${balance} BDT) exceeded the -500 BDT limit.`
                : `আপনার ওয়ালেট ব্যালেন্স (${balance} টাকা) -৫০০ টাকার সীমা অতিক্রম করেছে।`}
            </div>
            <button className="bg-red-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg">
              {isEn ? "Recharge via bKash/Nagad" : "বিকাশ/নগদে রিচার্জ করুন"}
            </button>
          </div>
        )}

        {/* Live Job Alert Popup */}
        {isOnline && (
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-600 text-white rounded-xl">
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm text-emerald-950">
                  {isEn ? "New Urgent Job (1.8 km away)" : "নতুন জরুরি কাজ (১.৮ কিমি দূরে)"}
                </h2>
                <p className="text-xs text-emerald-800">
                  {isEn ? "AC Jet Wash • Mirpur 10 • 800 BDT" : "এসি জেট ওয়াশ • মিরপুর ১০ • ৮০০ টাকা"}
                </p>
              </div>
            </div>
            <button className="bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-lg">
              {isEn ? "Accept Job" : "কাজ গ্রহণ করুন"}
            </button>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          {/* 3-Tier Verification */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
            <h3 className="font-bold text-sm flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-emerald-600" />{" "}
              {isEn ? "3-Tier KYC & Live Selfie" : "৩-স্তরের KYC ও লাইভ সেলফি"}
            </h3>
            <ul className="text-xs text-slate-600 space-y-1.5">
              <li>✓ {isEn ? "NID / Passport (Front & Back) — Approved" : "এনআইডি / পাসপোর্ট (সামনে ও পেছনে) — অনুমোদিত"}</li>
              <li>✓ {isEn ? "Birth Certificate / Address Proof — Approved" : "জন্ম নিবন্ধন / ঠিকানার প্রমাণ — অনুমোদিত"}</li>
              <li>✓ {isEn ? "Live Camera Selfie (Gallery Blocked) — Approved" : "লাইভ ক্যামেরা সেলফি (গ্যালারি ব্লকড) — অনুমোদিত"}</li>
            </ul>
          </div>

          {/* Wallet */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
            <h3 className="font-bold text-sm flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-emerald-600" /> {isEn ? "Worker Wallet" : "ওয়ার্কার ওয়ালেট"}
            </h3>
            <div className="text-2xl font-bold">{balance} {isEn ? "BDT" : "টাকা"}</div>
            <p className="text-xs text-slate-500">
              {isEn
                ? "Negative limit: -500 BDT • Commission: 10% (15% Urgent)"
                : "নেগেটিভ সীমা: -৫০০ টাকা • কমিশন: ১০% (জরুরি ১৫%)"}
            </p>
          </div>
        </div>

        {/* Digital Checklist */}
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <h3 className="font-bold text-sm mb-3 flex items-center gap-1.5">
            <CheckSquare className="w-4 h-4 text-emerald-600" />{" "}
            {isEn ? "Digital Job Checklist" : "ডিজিটাল কাজের চেকলিস্ট"}
          </h3>
          <div className="space-y-2">
            {checklist.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={c.done}
                  onChange={() =>
                    setChecklist(checklist.map((item) => (item.id === c.id ? { ...item, done: !item.done } : item)))
                  }
                  className="rounded text-emerald-600"
                />
                <span className={c.done ? "line-through text-slate-400" : ""}>
                  {isEn ? c.labelEn : c.labelBn}
                </span>
              </label>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
