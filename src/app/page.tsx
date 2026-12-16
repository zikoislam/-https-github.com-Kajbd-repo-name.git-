"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api-client";
import { useLang } from "@/lib/use-lang";
import LocationPicker from "@/components/LocationPicker";
import {
  AirVent,
  Droplets,
  MapPin,
  Mic,
  Scissors,
  Search,
  ShieldCheck,
  Shirt,
  Smartphone,
  Sparkles,
  Star,
  Wrench,
  Zap,
  CheckCircle2,
} from "lucide-react";

interface WorkerResult {
  id: string;
  fullName: string;
  bioText: string;
  ratingAvg: number;
  baseRateBdt: number;
  distanceKm: number;
}

interface ShopResult {
  id: string;
  shopName: string;
  serviceCategory: string;
  address: string;
  ratingAvg: number;
  distanceKm: number;
}

const QUICK_CATEGORIES = [
  { labelEn: "Mobile Repair", labelBn: "মোবাইল মেরামত", query: "Mobile", icon: Smartphone, color: "text-indigo-600 bg-indigo-50" },
  { labelEn: "Tailoring", labelBn: "দর্জি কাজ", query: "Tailor", icon: Shirt, color: "text-rose-600 bg-rose-50" },
  { labelEn: "Haircut", labelBn: "চুল কাটা", query: "Hair", icon: Scissors, color: "text-amber-600 bg-amber-50" },
  { labelEn: "Electrician", labelBn: "ইলেকট্রিশিয়ান", query: "Electric", icon: Zap, color: "text-yellow-600 bg-yellow-50" },
  { labelEn: "Plumber", labelBn: "প্লাম্বার", query: "Plumber", icon: Droplets, color: "text-sky-600 bg-sky-50" },
  { labelEn: "AC Service", labelBn: "এসি সার্ভিস", query: "AC", icon: AirVent, color: "text-cyan-600 bg-cyan-50" },
  { labelEn: "Cleaning", labelBn: "পরিচ্ছন্নতা", query: "Clean", icon: Sparkles, color: "text-emerald-600 bg-emerald-50" },
  { labelEn: "Delivery / Errand", labelBn: "ডেলিভারি ও বাজার", query: "Delivery", icon: MapPin, color: "text-orange-600 bg-orange-50" },
  { labelEn: "Helper / Shifting", labelBn: "হেল্পার ও শিফটিং", query: "Helper", icon: Wrench, color: "text-violet-600 bg-violet-50" },
  { labelEn: "Any Job", labelBn: "যেকোনো কাজ", query: "", icon: Wrench, color: "text-slate-700 bg-slate-100" },
];

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [lat, setLat] = useState(23.8069);
  const [lng, setLng] = useState(90.3654);
  const [workers, setWorkers] = useState<WorkerResult[]>([]);
  const [shops, setShops] = useState<ShopResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [listening, setListening] = useState(false);
  const [lang] = useLang();

  const isEn = lang === "en";

  const startVoiceSearch = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      alert(isEn ? "Voice search is not supported in your browser. Please use Chrome." : "আপনার ব্রাউজারে ভয়েস সার্চ সাপোর্ট নেই। Chrome ব্যবহার করুন।");
      return;
    }

    const recognition = new (SpeechRec as new () => {
      lang: string;
      onstart: () => void;
      onend: () => void;
      onresult: (e: { results: { [key: number]: { [key: number]: { transcript: string } } } }) => void;
      start: () => void;
    })();
    recognition.lang = "bn-BD";
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setQuery(transcript);
      runSearch(transcript);
    };
    recognition.start();
  };

  const runSearch = async (searchQuery: string) => {
    setLoading(true);
    setSearched(true);
    const [res, shopRes] = await Promise.all([
      apiFetch<{ workers: WorkerResult[] }>(
        `/workers/search?q=${encodeURIComponent(searchQuery)}&lat=${lat}&lng=${lng}&radiusKm=5`
      ),
      apiFetch<{ shops: ShopResult[] }>(
        `/shops/search?q=${encodeURIComponent(searchQuery)}&lat=${lat}&lng=${lng}&radiusKm=5`
      ),
    ]);
    setLoading(false);
    if (res.success && res.data?.workers) {
      setWorkers(res.data.workers);
    } else {
      setWorkers([]);
    }
    if (shopRes.success && shopRes.data?.shops) {
      setShops(shopRes.data.shops);
    } else {
      setShops([]);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await runSearch(query);
  };

  return (
    <div className="bg-slate-50">
      {/* Urban Company-Style Split Hero with Smooth Gradient Shadow */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        {/* Left-side Service Pro Image + Smooth Dark Gradient Shadow */}
        <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-full lg:block lg:w-[48%]">
          <img
            src="/hero-pro.jpg"
            alt="KaajBD Verified Professional"
            className="h-full w-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-950/65 to-slate-950" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/30" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 py-8 sm:py-12">
          <div className="grid items-start gap-10 lg:grid-cols-12">
            {/* Left Column: Headline + Search + Category Grid */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300 backdrop-blur-xs">
                <ShieldCheck className="h-4 w-4" />
                {isEn
                  ? "100% Free for Customers • NID Verified Workers"
                  : "কাস্টমারদের জন্য ১০০% ফ্রি • NID ভেরিফাইড ওয়ার্কার"}
              </div>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
                {isEn ? (
                  <>Quality local services, <span className="text-emerald-400">on demand.</span></>
                ) : (
                  <>মানসম্মত লোকাল সার্ভিস, <span className="text-emerald-400">যখনই প্রয়োজন।</span></>
                )}
              </h1>
              <p className="mt-3 text-base font-medium text-slate-200">
                {isEn
                  ? "Verified, skilled professionals ready to serve at your doorstep."
                  : "দক্ষ ও ভেরিফায়েড প্রফেশনালরা আপনার দোরগোড়ায় সেবা দিতে প্রস্তুত।"}
              </p>
              <p className="mt-1.5 text-sm text-slate-400">
                {isEn
                  ? "No fixed menu — describe what you need in Bangla or English and connect directly with verified workers within 3–5 km."
                  : "কোনো ফিক্সড মেনু নয় — বাংলা বা ইংরেজিতে আপনার প্রয়োজন লিখুন, ৩–৫ কি.মি. এলাকার ভেরিফাইড কর্মীদের সাথে সরাসরি যুক্ত হোন।"}
              </p>

              {/* Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mt-6 space-y-3 rounded-2xl border border-white/15 bg-white p-3 text-slate-900 shadow-xl"
              >
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-400" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={
                        isEn
                          ? "What do you need? (e.g., AC, plumber, fan, cleaner)..."
                          : "কী কাজ দরকার? (যেমন: এসি, প্লাম্বার, ফ্যান, cleaner)..."
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-12 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={startVoiceSearch}
                      title="Search by voice"
                      className={`absolute right-2.5 top-2.5 rounded-lg p-1.5 transition ${listening
                        ? "animate-pulse bg-red-100 text-red-600"
                        : "text-slate-400 hover:bg-slate-100 hover:text-emerald-600"
                        }`}
                    >
                      <Mic className="h-5 w-5" />
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    {loading ? (isEn ? "Searching..." : "খোঁজা হচ্ছে...") : isEn ? "Search" : "সার্চ করুন"}
                  </button>
                </div>

                {/* Where do you need a service? City Dropdown + Typeable Input */}
                <div className="flex flex-col gap-1.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <label htmlFor="city-input" className="text-xs font-bold text-slate-700">
                    📍 {isEn ? "Where do you need a service?" : "কোন এলাকায় সার্ভিস প্রয়োজন?"}
                  </label>
                  <div className="w-full sm:w-64">
                    <input
                      id="city-input"
                      list="bd-cities"
                      placeholder={isEn ? "Select or type your city/area" : "শহর বা এলাকা নির্বাচন করুন"}
                      onChange={(e) => {
                        const val = e.target.value;
                        const coords: Record<string, [number, number]> = {
                          "Dhaka — Mirpur (মিরপুর)": [23.8069, 90.3654],
                          "Dhaka — Uttara (উত্তরা)": [23.8759, 90.3795],
                          "Dhaka — Dhanmondi (ধানমন্ডি)": [23.7461, 90.3742],
                          "Dhaka — Gulshan / Banani (গুলশান/বনানী)": [23.7925, 90.4078],
                          "Dhaka — Mohammadpur (মোহাম্মদপুর)": [23.7662, 90.3589],
                          "Chattogram (চট্টগ্রাম)": [22.3569, 91.7832],
                          "Sylhet (সিলেট)": [24.8949, 91.8687],
                          "Rajshahi (রাজশাহী)": [24.3745, 88.6042],
                          "Khulna (খুলনা)": [22.8456, 89.5403],
                        };
                        if (coords[val]) {
                          setLat(coords[val][0]);
                          setLng(coords[val][1]);
                        }
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none"
                    />
                    <datalist id="bd-cities">
                      <option value="Dhaka — Mirpur (মিরপুর)" />
                      <option value="Dhaka — Uttara (উত্তরা)" />
                      <option value="Dhaka — Dhanmondi (ধানমন্ডি)" />
                      <option value="Dhaka — Gulshan / Banani (গুলশান/বনানী)" />
                      <option value="Dhaka — Mohammadpur (মোহাম্মদপুর)" />
                      <option value="Chattogram (চট্টগ্রাম)" />
                      <option value="Sylhet (সিলেট)" />
                      <option value="Rajshahi (রাজশাহী)" />
                      <option value="Khulna (খুলনা)" />
                    </datalist>
                  </div>
                </div>

                <LocationPicker
                  lat={lat}
                  lng={lng}
                  onChange={(newLat, newLng) => {
                    setLat(newLat);
                    setLng(newLng);
                  }}
                />
              </form>

              {/* Structured Category Tile Grid */}
              <div className="mt-7">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                  জনপ্রিয় সার্ভিসসমূহ
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {QUICK_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.labelEn}
                        type="button"
                        onClick={() => {
                          setQuery(cat.query);
                          runSearch(cat.query);
                        }}
                        className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-center transition hover:border-emerald-500 hover:shadow-md"
                      >
                        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${cat.color}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="text-xs font-semibold text-slate-800">{isEn ? cat.labelEn : cat.labelBn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Hero Showcase Image + Trust Bento */}
            <div className="space-y-4 lg:col-span-5">
              <div className="relative overflow-hidden rounded-3xl border border-slate-200 shadow-lg">
                <img
                  src="/images/hero-worker.jpg"
                  alt="Verified Bangladeshi home-service technician"
                  className="h-56 w-full object-cover sm:h-64"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      {isEn ? "3-Tier Verified Pros" : "৩-স্তরের ভেরিফায়েড প্রো"}
                    </p>
                    <p className="text-sm font-bold">
                      {isEn ? "NID + Birth Certificate + Live Selfie" : "NID + জন্ম নিবন্ধন + লাইভ সেলফি"}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-extrabold text-slate-950">
                    {isEn ? "100% Safe" : "১০০% নিরাপদ"}
                  </span>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white shadow-lg">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  {isEn ? "KaajBD Safety Promise" : "KaajBD নিরাপত্তা প্রতিশ্রুতি"}
                </p>
                <h2 className="mt-2 text-2xl font-bold">
                  {isEn ? "3-Tier Identity Verified Workers" : "৩-স্তরের পরিচয় যাচাইকৃত কর্মী"}
                </h2>
                <ul className="mt-4 space-y-3 text-sm text-slate-300">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    <span>
                      {isEn
                        ? "NID (Front/Back) & Birth Certificate Verification"
                        : "NID (সামনে ও পেছনে) এবং জন্ম নিবন্ধন যাচাই"}
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    <span>
                      {isEn
                        ? "Live Camera Selfie Verification (Gallery Blocked)"
                        : "লাইভ ক্যামেরা সেলফি যাচাই (গ্যালারি ব্লকড)"}
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    <span>
                      {isEn
                        ? "Before & After Job Photos + 4-Digit Release OTP"
                        : "কাজের আগে ও পরের ছবি + ৪-ডিজিট রিলিজ OTP"}
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    <span>
                      {isEn
                        ? "Emergency SOS Panic Button & Direct 999 Support"
                        : "জরুরি SOS প্যানিক বাটন ও সরাসরি ৯৯৯ সহায়তা"}
                    </span>
                  </li>
                </ul>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <Link
                    href="/customer"
                    className="rounded-xl bg-emerald-500 py-3 text-center text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
                  >
                    {isEn ? "Post a Job (Free)" : "কাজ পোস্ট করুন (ফ্রি)"}
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-xl border border-slate-700 bg-slate-800 py-3 text-center text-xs font-bold text-white transition hover:bg-slate-700"
                  >
                    {isEn ? "Worker Registration" : "ওয়ার্কার রেজিস্ট্রেশন"}
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 backdrop-blur-sm">
                  <p className="text-2xl font-extrabold text-slate-900">{isEn ? "0 BDT" : "০ টাকা"}</p>
                  <p className="mt-1 text-xs text-slate-600">
                    {isEn ? "No booking fee for customers" : "কাস্টমারদের জন্য কোনো বুকিং ফি নেই"}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 backdrop-blur-sm">
                  <p className="text-2xl font-extrabold text-emerald-600">{isEn ? "15 Mins" : "১৫ মিনিট"}</p>
                  <p className="mt-1 text-xs text-slate-600">
                    {isEn ? "Fast bidding within 3–5 km" : "৩–৫ কি.মি. এলাকায় দ্রুত বিডিং"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Offered Section */}
      <section className="border-t border-slate-100 bg-slate-50/60 py-12">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                {isEn ? "Services Offered" : "আমাদের সেবাসমূহ"}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
                {isEn ? "Our Popular Services" : "আমাদের জনপ্রিয় সার্ভিসসমূহ"}
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              {isEn
                ? "You can also post a custom request for any job outside this list"
                : "তালিকার বাইরেও যেকোনো ধরনের কাজের জন্য কাস্টম রিকোয়েস্ট পোস্ট করতে পারবেন"}
            </p>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                titleEn: "Electrical, AC & Appliances",
                titleBn: "ইলেকট্রিক্যাল, এসি ও অ্যাপ্লায়েন্স",
                itemsEn: ["AC servicing, gas refill & installation", "Fan, light, switch & wiring", "Fridge, washing machine & IPS"],
                itemsBn: ["এসি সার্ভিসিং, গ্যাস রিফিল ও ইনস্টলেশন", "ফ্যান, লাইট, সুইচ ও ওয়্যারিং", "ফ্রিজ, ওয়াশিং মেশিন ও আইপিএস"],
                badgeEn: "Most Popular",
                badgeBn: "সবচেয়ে জনপ্রিয়",
                query: "AC",
              },
              {
                titleEn: "Plumbing & Sanitary",
                titleBn: "প্লাম্বিং ও স্যানিটারি",
                itemsEn: ["Pipe leakage & tap repair", "Water pump & tank cleaning", "Commode, basin & bathroom fittings"],
                itemsBn: ["পাইপ লিকেজ ও ট্যাপ মেরামত", "ওয়াটার পাম্প ও ট্যাংক পরিষ্কার", "কমোড, বেসিন ও বাথরুম ফিটিংস"],
                badgeEn: "Urgent Service",
                badgeBn: "জরুরি সেবা",
                query: "Plumber",
              },
              {
                titleEn: "Salon & Grooming (At Home)",
                titleBn: "সেলুন ও গ্রুমিং (বাসায় সেবা)",
                itemsEn: ["Haircut & beard grooming", "Facial & personal care", "Professional home-visit service"],
                itemsBn: ["চুল কাটা ও দাড়ি গ্রুমিং", "ফেসিয়াল ও ব্যক্তিগত যত্ন", "পেশাদার হোম-ভিজিট সার্ভিস"],
                badgeEn: "Home Visit",
                badgeBn: "হোম ভিজিট",
                query: "Hair",
              },
              {
                titleEn: "Mobile, Tech & Tailoring",
                titleBn: "মোবাইল, টেক ও দর্জি কাজ",
                itemsEn: ["Mobile display & battery repair", "CCTV camera & router setup", "Cloth stitching & alteration (Tailor)"],
                itemsBn: ["মোবাইল ডিসপ্লে ও ব্যাটারি মেরামত", "সিসিটিভি ক্যামেরা ও রাউটার সেটআপ", "কাপড় সেলাই ও অল্টারেশন (দর্জি)"],
                badgeEn: "Daily Service",
                badgeBn: "দৈনিক সেবা",
                query: "Mobile",
              },
              {
                titleEn: "Cleaning & Home Shifting",
                titleBn: "পরিচ্ছন্নতা ও বাসা বদল",
                itemsEn: ["Home & office deep cleaning", "Sofa, carpet & glass wash", "House shifting packing & labor"],
                itemsBn: ["বাসা ও অফিস ডিপ ক্লিনিং", "সোফা, কার্পেট ও গ্লাস ওয়াশ", "বাসা বদলের প্যাকিং ও লেবার"],
                badgeEn: "Verified Team",
                badgeBn: "ভেরিফায়েড টিম",
                query: "Clean",
              },
              {
                titleEn: "Painting, Furniture & Others",
                titleBn: "পেইন্টিং, ফার্নিচার ও অন্যান্য",
                itemsEn: ["Wall, grill & waterproof painting", "Carpentry & furniture repair", "Any custom job outside the list"],
                itemsBn: ["দেয়াল, গ্রিল ও ওয়াটারপ্রুফ পেইন্টিং", "কার্পেন্ট্রি ও ফার্নিচার মেরামত", "তালিকার বাইরের যেকোনো কাস্টম কাজ"],
                badgeEn: "Open Category",
                badgeBn: "ওপেন ক্যাটাগরি",
                query: "",
              },
            ].map((service) => (
              <div
                key={service.titleEn}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-500 hover:shadow-md"
              >
                <div>
                  <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    {isEn ? service.badgeEn : service.badgeBn}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-slate-900">
                    {isEn ? service.titleEn : service.titleBn}
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-slate-600">
                    {(isEn ? service.itemsEn : service.itemsBn).map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setQuery(service.query);
                    runSearch(service.query);
                  }}
                  className="mt-5 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-900 hover:text-white"
                >
                  {isEn ? "Find Workers →" : "কর্মী খুঁজুন →"}
                </button>
              </div>
            ))}
          </div>

          {/* All Services Directory (Clickable Tags) */}
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              {isEn
                ? "All Services Directory (Click any service to find workers)"
                : "সকল সার্ভিস ডিরেক্টরি (কর্মী খুঁজতে যেকোনো সার্ভিসে ক্লিক করুন)"}
            </h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {[
                { label: "AC Service & Repair", icon: "❄️" },
                { label: "Painting & Waterproofing", icon: "🎨" },
                { label: "Wall Panels Installation", icon: "🧱" },
                { label: "Salon Prime For Men", icon: "✂️" },
                { label: "Hair Studio For Women", icon: "💇‍♀️" },
                { label: "Salon Royale & Classic", icon: "💈" },
                { label: "Bathroom & Kitchen Cleaning", icon: "🧼" },
                { label: "Sofa & Carpet Cleaning", icon: "🛋️" },
                { label: "Disinfection Services", icon: "🧴" },
                { label: "Water Purifier Service", icon: "💧" },
                { label: "Refrigerator Repair", icon: "🧊" },
                { label: "Microwave Repair", icon: "📻" },
                { label: "Washing Machine Repair", icon: "🧺" },
                { label: "Television Repair", icon: "📺" },
                { label: "Laptop Repair", icon: "💻" },
                { label: "Mobile Repair", icon: "📱" },
                { label: "Stove & Chimney Repair", icon: "🔥" },
                { label: "Geyser Service & Repair", icon: "🚿" },
                { label: "Air Cooler & Air Purifier", icon: "🌬️" },
                { label: "Inverter & Flood Support", icon: "🔋" },
                { label: "Carpenter & Furniture Assembly", icon: "🔨" },
                { label: "Smart Lock Installation", icon: "🔐" },
                { label: "Plumber", icon: "🔧" },
                { label: "Electrician", icon: "⚡" },
                { label: "Spa & Ayurveda", icon: "🌿" },
                { label: "Massage For Men", icon: "💆‍♂️" },
                { label: "Makeup, Saree & Styling", icon: "💄" },
                { label: "Laser Hair Reduction", icon: "✨" },
                { label: "Pest Control (Ants & Bed Bugs)", icon: "🐜" },
                { label: "Festival Lights Installation", icon: "💡" },
                { label: "Tailoring (কাপড় সেলাই)", icon: "🧵" },
                { label: "Instant Video Consultation", icon: "📹" },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setQuery(item.label);
                    runSearch(item.label);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Search Results Section */}
      {searched && (
        <section className="border-t border-slate-100 bg-slate-50 py-10">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-xl font-bold text-slate-900">
              নিকটস্থ ভেরিফাইড ওয়ার্কার ({workers.length} জন)
            </h2>
            {workers.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                আপনার ৫ কি.মি. এলাকায় এই মুহূর্তে কোনো ম্যাচিং ওয়ার্কার পাওয়া যায়নি। সরাসরি{" "}
                <Link href="/customer" className="font-bold text-emerald-600 underline">
                  কাজের রিকোয়েস্ট পোস্ট করুন
                </Link>
                ।
              </div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {workers.map((w) => (
                  <div
                    key={w.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-lg font-bold text-slate-900">{w.fullName}</h3>
                          <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                            <span className="flex items-center gap-1 font-semibold text-amber-600">
                              <Star className="h-3.5 w-3.5 fill-amber-500" />
                              {w.ratingAvg.toFixed(1)}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                              {w.distanceKm.toFixed(1)} কি.মি.
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="inline-block rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                            শুরু: ৳{w.baseRateBdt}
                          </span>
                          <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                            আলোচনা সাপেক্ষ (কাজ অনুযায়ী)
                          </p>
                        </div>
                      </div>
                      <p className="mt-3 line-clamp-2 text-sm text-slate-600">{w.bioText}</p>
                    </div>
                    <Link
                      href="/customer"
                      className="mt-4 block w-full rounded-xl bg-slate-900 py-2.5 text-center text-xs font-bold text-white transition hover:bg-slate-800"
                    >
                      কাজ অফার করুন
                    </Link>
                  </div>
                ))}
                {shops.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-amber-50/30 p-5 shadow-xs transition hover:border-amber-400 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-slate-900">{s.shopName}</h3>
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              {isEn ? "Verified Shop" : "ভেরিফায়েড দোকান"}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                            <span className="flex items-center gap-1 font-semibold text-amber-600">
                              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                              {s.ratingAvg.toFixed(1)}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-slate-400" />
                              {s.distanceKm} km
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="mt-3 text-xs font-semibold text-slate-700">{s.serviceCategory}</p>
                      <p className="mt-1 line-clamp-1 text-xs text-slate-500">{s.address}</p>
                    </div>
                    <Link
                      href="/customer"
                      className="mt-4 block w-full rounded-xl bg-amber-600 py-2.5 text-center text-xs font-bold text-white transition hover:bg-amber-700"
                    >
                      {isEn ? "Book Shop Service" : "দোকান থেকে বুক করুন"}
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Start Working Without Experience (Unemployed Youth Focus) */}
      <section className="border-t border-slate-200 bg-gradient-to-br from-emerald-50 via-white to-sky-50 py-12">
        <div className="mx-auto max-w-6xl px-4">
          <div className="rounded-3xl border border-emerald-200/80 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  <Sparkles className="h-3.5 w-3.5" />
                  {isEn ? "For Unemployed Youth & Beginners" : "বেকার তরুণ ও নতুনদের জন্য বিশেষ সুযোগ"}
                </span>
                <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                  {isEn
                    ? "Skilled or Not — Start Working Today"
                    : "দক্ষতা থাকুক বা না থাকুক — আজই কাজ শুরু করুন"}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  {isEn
                    ? "No technical degree or upfront money needed. Start with daily micro-jobs (delivery, shifting helper, cleaning, bike wash) or join a verified shop as an apprentice to learn & earn."
                    : "কোনো বড় ডিগ্রি বা পুঁজির প্রয়োজন নেই। ডেলিভারি, শিফটিং হেল্পার, পরিচ্ছন্নতা বা বাইক ওয়াশের মতো সহজ কাজ দিয়ে আজই আয় শুরু করুন, অথবা অভিজ্ঞ দোকানে শিক্ষানবিশ হিসেবে কাজ শিখুন।"}
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-xs font-bold text-slate-900">
                      {isEn ? "0 BDT Entry" : "০ টাকায় শুরু"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {isEn ? "-500 BDT negative wallet limit" : "-৫০০ টাকা নেগেটিভ ওয়ালেট সুবিধা"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-xs font-bold text-slate-900">
                      {isEn ? "Daily Micro-Jobs" : "দৈনিক সহজ কাজ"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {isEn ? "Delivery, Helper, Cleaning" : "ডেলিভারি, হেল্পার, পরিচ্ছন্নতা"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-xs font-bold text-slate-900">
                      {isEn ? "Learn & Grow" : "কাজ শিখে উন্নতি"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {isEn ? "Apprenticeship with Verified Pros" : "ভেরিফায়েড প্রোদের সাথে শেখার সুযোগ"}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-2.5">
                <Link
                  href="/register"
                  className="rounded-xl bg-emerald-600 px-6 py-3.5 text-center text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  {isEn ? "Join as a New Worker (No Experience Needed)" : "নতুন কর্মী হিসেবে যোগ দিন (অভিজ্ঞতা ছাড়াই)"}
                </Link>
                <Link
                  href="/worker"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-6 py-2.5 text-center text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                >
                  {isEn ? "View Worker Dashboard" : "ওয়ার্কার ড্যাশবোর্ড দেখুন"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="border-t border-slate-200 bg-slate-900 py-12 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Fast • Verified • 100% Free for Customers
            </p>
            <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
              Book verified pros, right from your phone.
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              কোনো ঝামেলা ছাড়াই মোবাইল থেকেই আপনার এলাকার সেরা টেকনিশিয়ান বা কর্মী বুক করুন।
            </p>
          </div>
          <div className="flex shrink-0 gap-3">
            <Link
              href="/customer"
              className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              এখনই বুক করুন
            </Link>
            <Link
              href="/worker"
              className="rounded-xl border border-slate-700 bg-slate-800 px-6 py-3 text-sm font-bold text-white transition hover:bg-slate-700"
            >
              কাজ শুরু করুন
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
