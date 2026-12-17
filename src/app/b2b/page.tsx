"use client";

import React from "react";
import { useLang } from "@/lib/use-lang";
import { Building2, FileText, MapPin } from "lucide-react";

export default function B2BPortalPage() {
  const [lang] = useLang();
  const isEn = lang === "en";
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2">
            <Building2 className="w-6 h-6 text-emerald-600" />
            <h1 className="text-xl font-bold">
              {isEn ? "Fixora Corporate & B2B Portal" : "ফিক্সওরা কর্পোরেট ও B2B পোর্টাল"}
            </h1>
          </div>
          <button className="bg-emerald-600 text-white text-xs font-semibold px-4 py-2 rounded-lg">
            {isEn ? "+ Bulk Service Booking" : "+ বাল্ক সার্ভিস বুকিং"}
          </button>
        </header>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <h2 className="font-bold text-sm flex items-center gap-1.5 mb-2">
              <MapPin className="w-4 h-4 text-emerald-600" />{" "}
              {isEn ? "Multi-Location Management" : "মাল্টি-লোকেশন ম্যানেজমেন্ট"}
            </h2>
            <p className="text-xs text-slate-500">
              {isEn
                ? "Manage recurring maintenance, cleaning, and electrical services across all office branches."
                : "আপনার সব অফিস শাখায় নিয়মিত রক্ষণাবেক্ষণ, পরিচ্ছন্নতা এবং ইলেকট্রিক্যাল সার্ভিস পরিচালনা করুন।"}
            </p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <h2 className="font-bold text-sm flex items-center gap-1.5 mb-2">
              <FileText className="w-4 h-4 text-emerald-600" />{" "}
              {isEn ? "Monthly GST / VAT Invoices" : "মাসিক GST / VAT ইনভয়েস"}
            </h2>
            <p className="text-xs text-slate-500">
              {isEn
                ? "Download consolidated monthly corporate invoices with automated tax/VAT breakdown."
                : "স্বয়ংক্রিয় ট্যাক্স/ভ্যাট হিসাবসহ মাসিক কর্পোরেট ইনভয়েস ডাউনলোড করুন।"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
