"use client";

import React, { useState } from "react";
import { useLang } from "@/lib/use-lang";
import {
  Search,
  Zap,
  Star,
  Leaf,
  ShoppingCart,
  MapPin,
  ShieldAlert,
  KeyRound,
  CheckCircle2,
} from "lucide-react";

const PACKAGES = [
  { id: "pkg_1", title: "AC Jet Wash & Gas Check", price: 800, duration: "60 mins" },
  { id: "pkg_2", title: "Full Home Deep Cleaning", price: 1500, duration: "180 mins" },
  { id: "pkg_3", title: "Electrical Wiring & Switch Fix", price: 450, duration: "45 mins" },
];

const WORKERS = [
  {
    id: "wrk_101",
    name: "Kamrul Hasan",
    baseRate: 400,
    rating: 4.9,
    jobsDone: 142,
    ecoBadge: true,
    distance: "1.8 km",
  },
  {
    id: "wrk_102",
    name: "Rafiqul Islam",
    baseRate: 350,
    rating: 4.7,
    jobsDone: 89,
    ecoBadge: false,
    distance: "3.2 km",
  },
];

export default function CustomerAppPage() {
  const [lang] = useLang();
  const isEn = lang === "en";
  const [expressOnly, setExpressOnly] = useState(false);
  const [cart, setCart] = useState<typeof PACKAGES>([]);
  const [releaseOtp] = useState("4829");
  const [sosTriggered, setSosTriggered] = useState(false);

  const total = cart.reduce((sum, item) => sum + item.price, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            {isEn ? "Fixora Customer" : "ফিক্সওরা কাস্টমার"}
          </h1>
          <p className="text-xs text-slate-500 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-emerald-600" />{" "}
            {isEn ? "Mirpur, Dhaka (3–5 km)" : "মিরপুর, ঢাকা (৩–৫ কিমি)"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSosTriggered(true)}
            className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1 shadow-sm"
          >
            <ShieldAlert className="w-3.5 h-3.5" /> SOS
          </button>
          <div className="relative p-2 bg-slate-100 rounded-full">
            <ShoppingCart className="w-4 h-4" />
            {cart.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-emerald-600 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                {cart.length}
              </span>
            )}
          </div>
        </div>
      </header>

      {sosTriggered && (
        <div className="bg-red-600 text-white px-4 py-2 text-xs font-medium text-center">
          {isEn ? (
            <>SOS Alert Sent to Admin & Emergency Contacts! Direct Call: <strong>999</strong></>
          ) : (
            <>অ্যাডমিন ও জরুরি কন্টাক্টে SOS অ্যালার্ট পাঠানো হয়েছে! সরাসরি কল করুন: <strong>৯৯৯</strong></>
          )}
        </div>
      )}

      <main className="max-w-5xl mx-auto p-4 space-y-6">
        {/* Search + Express Toggle */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder={
                isEn
                  ? "Search in Bangla or English (e.g. AC repair, Plumber)..."
                  : "বাংলা বা ইংরেজিতে খুঁজুন (যেমন: এসি মেরামত, প্লাম্বার)..."
              }
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="flex items-center justify-between">
            <button
              onClick={() => setExpressOnly(!expressOnly)}
              className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                expressOnly
                  ? "bg-amber-500 text-white border-amber-500"
                  : "bg-slate-50 text-slate-700 border-slate-200"
              }`}
            >
              <Zap className="w-3.5 h-3.5" /> {isEn ? "Express (Within 2 Hours)" : "এক্সপ্রেস (২ ঘণ্টার মধ্যে)"}
            </button>
            <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full font-medium">
              {isEn ? "Cost Guide: 500 – 1,200 BDT (Avg in Dhaka)" : "খরচের ধারণা: ৫০০ – ১,২০০ টাকা (ঢাকায় গড়)"}
            </span>
          </div>
        </div>

        {/* Urban Company-Style Service Catalog */}
        <section>
          <h2 className="text-base font-bold mb-3">
            {isEn ? "Service Packages (Fixed Price)" : "সার্ভিস প্যাকেজ (নির্ধারিত মূল্য)"}
          </h2>
          <div className="grid sm:grid-cols-3 gap-3">
            {PACKAGES.map((pkg) => (
              <div key={pkg.id} className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
                <div>
                  <h3 className="font-semibold text-sm">{pkg.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{pkg.duration}</p>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-bold text-emerald-700">
                    {pkg.price} {isEn ? "BDT" : "টাকা"}
                  </span>
                  <button
                    onClick={() => setCart([...cart, pkg])}
                    className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-lg hover:bg-slate-800"
                  >
                    {isEn ? "Add to Cart" : "কার্টে যোগ করুন"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Instant Hourly Rate Comparison */}
        <section>
          <h2 className="text-base font-bold mb-3">
            {isEn ? "Instant Hourly Rate Comparison" : "তাৎক্ষণিক ঘণ্টাপ্রতি রেট তুলনা"}
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {WORKERS.map((w) => (
              <div key={w.id} className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-sm">{w.name}</h3>
                    {w.ecoBadge && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-medium">
                        <Leaf className="w-2.5 h-2.5" /> {isEn ? "Eco Pro" : "ইকো প্রো"}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                    <span className="flex items-center gap-0.5 text-amber-600 font-medium">
                      <Star className="w-3 h-3 fill-amber-500" /> {w.rating}
                    </span>
                    <span>{w.jobsDone} {isEn ? "jobs" : "টি কাজ"}</span>
                    <span>{w.distance}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-sm">
                    {w.baseRate} {isEn ? "BDT/hr" : "টাকা/ঘণ্টা"}
                  </div>
                  <button className="mt-1.5 text-xs bg-emerald-600 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-500">
                    {isEn ? "Book Now" : "বুক করুন"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Live Tracking + Release OTP + Cart Summary */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <h3 className="font-bold text-sm mb-2 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-emerald-600" />{" "}
              {isEn ? "Active Job & Release OTP" : "চলমান কাজ ও রিলিজ OTP"}
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              {isEn
                ? "Share this 4-digit OTP with the worker only after inspecting the completed work."
                : "কাজ সম্পন্ন হওয়ার পর ভালোভাবে যাচাই করে তবেই ওয়ার্কারকে এই ৪-ডিজিটের OTP দিন।"}
            </p>
            <div className="bg-slate-900 text-emerald-400 font-mono text-2xl tracking-[0.4em] text-center py-3 rounded-xl">
              {releaseOtp}
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-sm mb-2">{isEn ? "Cart & Checkout" : "কার্ট ও চেকআউট"}</h3>
              <p className="text-xs text-slate-500">
                {cart.length} {isEn ? "item(s) selected" : "টি আইটেম নির্বাচিত"}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t pt-3">
              <span className="font-bold">
                {isEn ? "Total" : "মোট"}: {total} {isEn ? "BDT" : "টাকা"}
              </span>
              <button className="bg-emerald-600 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />{" "}
                {isEn ? "Checkout (Cash / bKash / Card)" : "চেকআউট (নগদ / বিকাশ / কার্ড)"}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
