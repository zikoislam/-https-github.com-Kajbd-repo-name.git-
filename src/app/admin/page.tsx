"use client";

import React from "react";
import { useLang } from "@/lib/use-lang";
import { ShieldCheck, Users, AlertTriangle, Layers } from "lucide-react";

export default function AdminDashboardPage() {
  const [lang] = useLang();
  const isEn = lang === "en";
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <h1 className="text-xl font-bold">{isEn ? "KaajBD Super Admin" : "কাজবিডি সুপার অ্যাডমিন"}</h1>
          </div>
          <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-full">
            {isEn ? "2FA Protected Session" : "2FA সুরক্ষিত সেশন"}
          </span>
        </header>

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
              <Users className="w-4 h-4" /> {isEn ? "Pending KYC Queue" : "অপেক্ষমাণ KYC তালিকা"}
            </div>
            <div className="text-2xl font-bold">{isEn ? "14 Workers" : "১৪ জন ওয়ার্কার"}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
              <Layers className="w-4 h-4" /> {isEn ? "Dynamic Categories" : "ডাইনামিক ক্যাটাগরি"}
            </div>
            <div className="text-2xl font-bold">{isEn ? "28 Active" : "২৮টি সক্রিয়"}</div>
          </div>
          <div className="bg-slate-900 border border-red-900/40 p-4 rounded-xl">
            <div className="flex items-center gap-2 text-red-400 text-xs mb-1">
              <AlertTriangle className="w-4 h-4" /> {isEn ? "Active SOS Alerts" : "সক্রিয় SOS অ্যালার্ট"}
            </div>
            <div className="text-2xl font-bold text-red-400">{isEn ? "0 Active" : "০টি সক্রিয়"}</div>
          </div>
        </div>

        {/* Pending Shop KYC Section */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-100">
              {isEn ? "Pending Shop / Service Center KYC" : "অপেক্ষমাণ দোকান / সার্ভিস সেন্টার KYC"}
            </h2>
            <span className="text-xs text-amber-400 font-semibold">
              {isEn ? "2 Pending Review" : "২টি যাচাই বাকি"}
            </span>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-100">Dhaka AC Care</p>
                <p className="text-slate-400">Trade License: TRAD/DSCC/004821 • Mirpur 10</p>
              </div>
              <button className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-500">
                {isEn ? "Approve" : "অনুমোদন"}
              </button>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-100">Bhai Bhai Mobile Repair</p>
                <p className="text-slate-400">Trade License: TRAD/DNCC/009112 • Uttara</p>
              </div>
              <button className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-500">
                {isEn ? "Approve" : "অনুমোদন"}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
