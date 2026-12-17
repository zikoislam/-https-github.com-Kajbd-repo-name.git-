"use client";

import React, { useState } from "react";
import { useLang } from "@/lib/use-lang";
import { apiFetch } from "@/lib/api-client";
import LocationPicker from "@/components/LocationPicker";
import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Plus,
  Users,
  Wallet,
  Wrench,
  Clock,
  ShieldCheck,
} from "lucide-react";

export default function ShopDashboardPage() {
  const [lang] = useLang();
  const isEn = lang === "en";

  const [tab, setTab] = useState<"dashboard" | "register">("dashboard");
  const [shopName, setShopName] = useState("");
  const [serviceCategory, setServiceCategory] = useState("AC & Refrigeration");
  const [tradeLicense, setTradeLicense] = useState("");
  const [nidNumber, setNidNumber] = useState("");
  const [address, setAddress] = useState("");
  const [openTime, setOpenTime] = useState("09:00");
  const [closeTime, setCloseTime] = useState("21:00");
  const [lat, setLat] = useState(23.8069);
  const [lng, setLng] = useState(90.3654);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const [services, setServices] = useState([
    { id: 1, nameEn: "AC Jet Wash", nameBn: "এসি জেট ওয়াশ", price: 800 },
    { id: 2, nameEn: "Switchboard & Wiring Fix", nameBn: "সুইচবোর্ড ও ওয়্যারিং", price: 450 },
  ]);
  const [newServiceName, setNewServiceName] = useState("");
  const [newServicePrice, setNewServicePrice] = useState("");

  const [team, setTeam] = useState([
    { id: 1, name: "Kamrul Hasan", role: "Senior Technician", status: "Available" },
    { id: 2, name: "Sajib Mia", role: "Apprentice (শিক্ষানবিশ)", status: "On Job" },
  ]);
  const [newTechName, setNewTechName] = useState("");
  const [newTechRole, setNewTechRole] = useState("Technician");

  const handleRegisterShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg(null);
    const res = await apiFetch("/shops/register", {
      method: "POST",
      body: JSON.stringify({
        shopName,
        serviceCategory,
        tradeLicense,
        nidNumber,
        address,
        openTime,
        closeTime,
        lat,
        lng,
      }),
    });
    setSaving(false);
    if (res.success) {
      setSaveMsg(
        isEn
          ? "Shop KYC submitted! Admin will verify your trade license shortly."
          : "দোকানের তথ্য ও KYC জমা হয়েছে! অ্যাডমিন শীঘ্রই ভেরিফাই করবেন।"
      );
    } else {
      setSaveMsg(
        res.error?.message ||
          (isEn ? "Please login first to register your shop." : "দোকান রেজিস্টার করতে আগে লগইন করুন।")
      );
    }
  };

  const addService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName.trim() || !newServicePrice) return;
    setServices([
      ...services,
      { id: Date.now(), nameEn: newServiceName, nameBn: newServiceName, price: Number(newServicePrice) },
    ]);
    setNewServiceName("");
    setNewServicePrice("");
  };

  const addTeamMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTechName.trim()) return;
    setTeam([...team, { id: Date.now(), name: newTechName, role: newTechRole, status: "Available" }]);
    setNewTechName("");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      <header className="bg-slate-900 text-white px-4 py-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-6 w-6 text-emerald-400" />
            <div>
              <h1 className="text-lg font-bold">
                {isEn ? "Fixora Shop & Service Center" : "ফিক্সওরা দোকান ও সার্ভিস সেন্টার"}
              </h1>
              <p className="text-xs text-slate-400">
                {isEn
                  ? "Manage services, technicians, apprentices & live local orders"
                  : "সার্ভিস, টেকনিশিয়ান, শিক্ষানবিশ এবং লোকাল অর্ডার পরিচালনা করুন"}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setTab("dashboard")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === "dashboard" ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300"
              }`}
            >
              {isEn ? "Shop Dashboard" : "শপ ড্যাশবোর্ড"}
            </button>
            <button
              onClick={() => setTab("register")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === "register" ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300"
              }`}
            >
              {isEn ? "Register / KYC" : "দোকান রেজিস্ট্রেশন / KYC"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 space-y-6">
        {tab === "register" ? (
          <form
            onSubmit={handleRegisterShop}
            className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              {isEn ? "Shop & Trade License KYC" : "দোকান ও ট্রেড লাইসেন্স KYC"}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {isEn ? "Shop / Center Name" : "দোকান / সেন্টারের নাম"}
                </label>
                <input
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder={isEn ? "e.g. Dhaka AC Care" : "যেমন: ঢাকা এসি কেয়ার"}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {isEn ? "Service Category" : "সার্ভিসের ধরন"}
                </label>
                <select
                  value={serviceCategory}
                  onChange={(e) => setServiceCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="AC & Refrigeration">{isEn ? "AC & Refrigeration" : "এসি ও ফ্রিজ"}</option>
                  <option value="Mobile Repair">{isEn ? "Mobile Repair" : "মোবাইল রিপিয়ার"}</option>
                  <option value="Electrical Shop">{isEn ? "Electrical Shop" : "ইলেকট্রিক্যাল শপ"}</option>
                  <option value="Salon & Grooming">{isEn ? "Salon & Grooming" : "সেলুন ও গ্রুমিং"}</option>
                  <option value="Plumbing & Sanitary">{isEn ? "Plumbing & Sanitary" : "প্লাম্বিং ও স্যানিটারি"}</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {isEn ? "Trade License No." : "ট্রেড লাইসেন্স নম্বর"}
                </label>
                <input
                  required
                  value={tradeLicense}
                  onChange={(e) => setTradeLicense(e.target.value)}
                  placeholder="TRAD/DSCC/001234"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {isEn ? "Owner NID Number" : "মালিকের NID নম্বর"}
                </label>
                <input
                  required
                  value={nidNumber}
                  onChange={(e) => setNidNumber(e.target.value)}
                  placeholder="1990123456789"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  <Clock className="mr-1 inline h-3.5 w-3.5" />
                  {isEn ? "Opening Time" : "খোলার সময়"}
                </label>
                <input
                  type="time"
                  value={openTime}
                  onChange={(e) => setOpenTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  <Clock className="mr-1 inline h-3.5 w-3.5" />
                  {isEn ? "Closing Time" : "বন্ধের সময়"}
                </label>
                <input
                  type="time"
                  value={closeTime}
                  onChange={(e) => setCloseTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {isEn ? "Shop Address" : "দোকানের ঠিকানা"}
              </label>
              <input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={isEn ? "House 12, Road 4, Mirpur 10, Dhaka" : "বাড়ি ১২, রোড ৪, মিরপুর ১০, ঢাকা"}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <LocationPicker
              lat={lat}
              lng={lng}
              onChange={(newLat, newLng) => {
                setLat(newLat);
                setLng(newLng);
              }}
            />
            {saveMsg && (
              <div className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">{saveMsg}</div>
            )}
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {saving
                ? isEn ? "Submitting..." : "জমা হচ্ছে..."
                : isEn ? "Submit Shop for Verification" : "ভেরিফিকেশনের জন্য জমা দিন"}
            </button>
          </form>
        ) : (
          <div className="grid gap-5 lg:grid-cols-3">
            {/* Master Shop Wallet */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Wallet className="h-4 w-4 text-emerald-600" />
                {isEn ? "Master Shop Wallet" : "মাস্টার শপ ওয়ালেট"}
              </h2>
              <div className="mt-3 text-3xl font-extrabold text-slate-900">৳ 4,250</div>
              <p className="mt-1 text-xs text-slate-500">
                {isEn ? "Platform Commission: 10% • Instant bKash/Nagad" : "প্ল্যাটফর্ম কমিশন: ১০% • বিকাশ/নগদ"}
              </p>
              <button className="mt-4 w-full rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800">
                {isEn ? "Withdraw / Recharge" : "টাকা তুলুন / রিচার্জ"}
              </button>
            </div>

            {/* Services & Price List */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Wrench className="h-4 w-4 text-emerald-600" />
                {isEn ? "Shop Services & Rates" : "দোকানের সার্ভিস ও রেট"}
              </h2>
              <ul className="mt-3 space-y-2 text-xs">
                {services.map((s) => (
                  <li key={s.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span className="font-semibold">{isEn ? s.nameEn : s.nameBn}</span>
                    <span className="font-bold text-emerald-700">৳{s.price}</span>
                  </li>
                ))}
              </ul>
              <form onSubmit={addService} className="mt-3 flex gap-2">
                <input
                  value={newServiceName}
                  onChange={(e) => setNewServiceName(e.target.value)}
                  placeholder={isEn ? "Service name" : "সার্ভিসের নাম"}
                  className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  value={newServicePrice}
                  onChange={(e) => setNewServicePrice(e.target.value)}
                  placeholder="৳"
                  className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                />
                <button type="submit" className="rounded-lg bg-emerald-600 p-1.5 text-white">
                  <Plus className="h-4 w-4" />
                </button>
              </form>
            </div>

            {/* Team & Apprentice Management */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Users className="h-4 w-4 text-emerald-600" />
                {isEn ? "Technicians & Apprentices" : "টেকনিশিয়ান ও শিক্ষানবিশ"}
              </h2>
              <ul className="mt-3 space-y-2 text-xs">
                {team.map((m) => (
                  <li key={m.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <div>
                      <p className="font-semibold text-slate-900">{m.name}</p>
                      <p className="text-[11px] text-slate-500">{m.role}</p>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      {m.status}
                    </span>
                  </li>
                ))}
              </ul>
              <form onSubmit={addTeamMember} className="mt-3 flex gap-2">
                <input
                  value={newTechName}
                  onChange={(e) => setNewTechName(e.target.value)}
                  placeholder={isEn ? "Add technician/apprentice" : "নাম লিখুন"}
                  className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                />
                <select
                  value={newTechRole}
                  onChange={(e) => setNewTechRole(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                >
                  <option value="Technician">{isEn ? "Tech" : "টেকনিশিয়ান"}</option>
                  <option value="Apprentice (শিক্ষানবিশ)">{isEn ? "Apprentice" : "শিক্ষানবিশ"}</option>
                </select>
                <button type="submit" className="rounded-lg bg-emerald-600 p-1.5 text-white">
                  <Plus className="h-4 w-4" />
                </button>
              </form>
            </div>

            {/* Live Job Requests */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ClipboardList className="h-4 w-4 text-emerald-600" />
                {isEn ? "Live Local Job Requests (3–5 km)" : "আশেপাশের লাইভ কাজের অনুরোধ (৩–৫ কিমি)"}
              </h2>
              <div className="mt-3 flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {isEn ? "AC Gas Refill & Servicing • Mirpur 11" : "এসি গ্যাস রিফিল ও সার্ভিসিং • মিরপুর ১১"}
                  </p>
                  <p className="text-xs text-slate-600">
                    {isEn ? "1.4 km away • Budget: ৳1,200" : "১.৪ কিমি দূরে • বাজেট: ৳১,২০০"}
                  </p>
                </div>
                <button className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {isEn ? "Accept & Assign Technician" : "গ্রহণ করুন ও টেকনিশিয়ান দিন"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
