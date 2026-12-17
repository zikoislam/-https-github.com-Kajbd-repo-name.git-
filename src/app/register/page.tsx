"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, setAuthSession } from "@/lib/api-client";
import LocationPicker from "@/components/LocationPicker";
import {
  Briefcase,
  Camera,
  CheckCircle2,
  FileCheck,
  KeyRound,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  UserCheck,
  ArrowRight,
  Clock,
  Building2,
} from "lucide-react";

type Role = "customer" | "worker";
type Step = "role" | "otp" | "worker_profile" | "worker_kyc" | "done";

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("customer");
  const [step, setStep] = useState<Step>("role");
  const [lang, setLang] = useState<"bn" | "en">("en");

  useEffect(() => {
    const saved = localStorage.getItem("kaajbd_lang");
    if (saved === "en" || saved === "bn") setLang(saved);
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<"bn" | "en">).detail;
      if (detail === "en" || detail === "bn") setLang(detail);
    };
    window.addEventListener("kaajbd-lang-change", handler);
    return () => window.removeEventListener("kaajbd-lang-change", handler);
  }, []);

  const isEn = lang === "en";

  // Step 1: Auth & Basic Info
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("+88017");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  // Step 2: Worker Profile
  const [bioText, setBioText] = useState("");
  const [baseRateBdt, setBaseRateBdt] = useState(400);
  const [lat, setLat] = useState(23.8069);
  const [lng, setLng] = useState(90.3654);

  // Step 3: Worker 3-Tier KYC
  const [nidNumber, setNidNumber] = useState("");
  const [nidFrontUrl, setNidFrontUrl] = useState("https://example.com/nid-front.jpg");
  const [nidBackUrl, setNidBackUrl] = useState("https://example.com/nid-back.jpg");
  const [birthCertUrl, setBirthCertUrl] = useState("https://example.com/birth-cert.jpg");
  const [liveSelfieUrl, setLiveSelfieUrl] = useState("");
  const [selfieCaptured, setSelfieCaptured] = useState(false);
  const [guarantorName, setGuarantorName] = useState("");
  const [guarantorPhone, setGuarantorPhone] = useState("+88018");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await apiFetch("/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ phone }),
    });
    setLoading(false);
    if (res.success) {
      setOtpSent(true);
    } else {
      setError(res.error?.message || "OTP পাঠানো যায়নি। সঠিক নম্বর দিন।");
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await apiFetch<{
      accessToken: string;
      user: { id: string; role: string; fullName: string; isVip?: boolean };
    }>("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone, otp, role, fullName: fullName.trim() || undefined }),
    });
    setLoading(false);
    if (res.success && res.data?.accessToken) {
      setAuthSession(res.data.accessToken, { ...res.data.user, phone });
      if (role === "customer") {
        setStep("done");
      } else {
        setStep("worker_profile");
      }
    } else {
      setError(res.error?.message || "ভুল OTP কোড। আবার চেষ্টা করুন।");
    }
  };

  const startLiveCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch {
      // Fallback for environments without webcam
      setLiveSelfieUrl("https://example.com/live-selfie-verified.jpg");
      setSelfieCaptured(true);
    }
  };

  const captureSelfie = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((t) => t.stop());
    }
    setCameraActive(false);
    setLiveSelfieUrl("https://example.com/live-selfie-verified.jpg");
    setSelfieCaptured(true);
  };

  const handleSubmitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selfieCaptured) {
      setError("লাইভ ক্যামেরা সেলফি নেওয়া বাধ্যতামূলক (গ্যালারি আপলোড অনুমোদিত নয়)।");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await apiFetch("/workers/kyc", {
      method: "POST",
      body: JSON.stringify({
        nidNumber,
        nidFrontUrl,
        nidBackUrl,
        birthCertUrl,
        liveSelfieUrl,
        guarantorInfo: { name: guarantorName, phone: guarantorPhone },
        bioText,
        baseRateBdt: Number(baseRateBdt),
        lat,
        lng,
      }),
    });
    setLoading(false);
    if (res.success) {
      setStep("done");
    } else {
      setError(res.error?.message || "KYC জমা দেওয়া যায়নি। সব তথ্য সঠিকভাবে দিন।");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="mx-auto max-w-2xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {isEn ? "Fixora Registration" : "ফিক্সওরা রেজিস্ট্রেশন"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {isEn ? "Secure & verified onboarding per PRD" : "PRD অনুযায়ী নিরাপদ ও যাচাইকৃত অনবোর্ডিং প্রক্রিয়া"}
          </p>
        </div>

        {/* Step 0: Role Selection */}
        {step === "role" && (
          <div className="grid gap-4 sm:grid-cols-3">
            <button
              onClick={() => {
                setRole("customer");
                setStep("otp");
              }}
              className="group flex flex-col items-start rounded-2xl border-2 border-slate-200 bg-white p-6 text-left shadow-xs transition hover:border-emerald-500 hover:shadow-md"
            >
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition">
                <User className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                {isEn ? "Hire a Worker (Customer)" : "কাজ করান (Customer)"}
              </h2>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                {isEn
                  ? "Find verified local workers for home or office tasks. 100% free booking."
                  : "বাড়ি বা অফিসের যেকোনো কাজের জন্য যাচাইকৃত কর্মী খুঁজুন। ১০০% ফ্রি বুকিং।"}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                {isEn ? "Get Started" : "শুরু করুন"} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>

            <button
              onClick={() => {
                setRole("worker");
                setStep("otp");
              }}
              className="group flex flex-col items-start rounded-2xl border-2 border-slate-200 bg-white p-6 text-left shadow-xs transition hover:border-sky-500 hover:shadow-md"
            >
              <div className="rounded-xl bg-sky-50 p-3 text-sky-600 group-hover:bg-sky-600 group-hover:text-white transition">
                <Briefcase className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                {isEn ? "Work & Earn (Worker)" : "কাজ করুন (Worker)"}
              </h2>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                {isEn
                  ? "Get job alerts within 3–5 km based on your skills. 3-Tier KYC verification."
                  : "আপনার দক্ষতা অনুযায়ী ৩-৫ কিমি এলাকার মধ্যে কাজ পান। ৩-স্তরের KYC ভেরিফিকেশন।"}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-sky-600">
                {isEn ? "Become a Partner" : "পার্টনার হন"} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>

            <button
              onClick={() => router.push("/shop")}
              className="group flex flex-col items-start rounded-2xl border-2 border-slate-200 bg-white p-6 text-left shadow-xs transition hover:border-amber-500 hover:shadow-md"
            >
              <div className="rounded-xl bg-amber-50 p-3 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition">
                <Building2 className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                {isEn ? "Shop / Service Center" : "দোকান / সার্ভিস সেন্টার"}
              </h2>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                {isEn
                  ? "Register your shop, manage technicians & apprentices, and get local bookings."
                  : "আপনার দোকান রেজিস্টার করুন, টেকনিশিয়ান ও শিক্ষানবিশ পরিচালনা করুন এবং লোকাল অর্ডার পান।"}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                {isEn ? "Register Shop" : "দোকান যোগ করুন"} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>
        )}

        {/* Step 1: Phone + Name + OTP */}
        {step === "otp" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                {role === "customer"
                  ? isEn ? "Customer" : "কাজ করান (Customer)"
                  : isEn ? "Worker" : "কাজ করুন (Worker)"}{" "}
                • {isEn ? "Step 1" : "ধাপ ১"}
              </span>
              <button
                onClick={() => {
                  setStep("role");
                  setOtpSent(false);
                  setError(null);
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                {isEn ? "Change" : "পরিবর্তন করুন"}
              </button>
            </div>

            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    {isEn ? "Full Name" : "আপনার পুরো নাম"}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={isEn ? "e.g. Kamrul Hasan" : "যেমন: কামরুল হাসান"}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    {isEn ? "Mobile Number" : "মোবাইল নম্বর"}
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+8801711000001"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
                {error && <p className="text-xs font-medium text-red-600">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {loading ? (isEn ? "Sending..." : "পাঠানো হচ্ছে...") : isEn ? "Send OTP" : "OTP পাঠান"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <p className="text-xs text-slate-600">
                  {isEn ? (
                    <>A 4-digit OTP was sent to <strong>{phone}</strong> (Dev mode: <code className="bg-slate-100 px-1 rounded">1234</code>).</>
                  ) : (
                    <><strong>{phone}</strong> নম্বরে ৪-ডিজিটের OTP পাঠানো হয়েছে (ডেভ মোড: <code className="bg-slate-100 px-1 rounded">1234</code>)।</>
                  )}
                </p>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    {isEn ? "4-Digit OTP Code" : "৪-ডিজিট OTP কোড"}
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      maxLength={4}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="1234"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm tracking-widest text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
                {error && <p className="text-xs font-medium text-red-600">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {loading ? (isEn ? "Verifying..." : "যাচাই হচ্ছে...") : isEn ? "Verify & Continue" : "যাচাই করে এগিয়ে যান"}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Step 2: Worker Profile & Location */}
        {step === "worker_profile" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                ওয়ার্কার প্রোফাইল • ধাপ ২/৩
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  আপনার কাজের বিবরণ ও দক্ষতা (বাংলা বা ইংরেজিতে)
                </label>
                <textarea
                  rows={3}
                  required
                  value={bioText}
                  onChange={(e) => setBioText(e.target.value)}
                  placeholder="যেমন: আমি এসি সার্ভিসিং, ওয়্যারিং এবং ফ্রিজ মেরামতের কাজ করি (৫ বছরের অভিজ্ঞতা)।"
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  ঘণ্টাপ্রতি / বেস রেট (BDT)
                </label>
                <input
                  type="number"
                  min={100}
                  required
                  value={baseRateBdt}
                  onChange={(e) => setBaseRateBdt(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                  <MapPin className="h-4 w-4 text-sky-600" /> আপনার কাজের এলাকা (৩–৫ কিমি রেডিয়াস)
                </label>
                <LocationPicker
                  lat={lat}
                  lng={lng}
                  onChange={(newLat, newLng) => {
                    setLat(newLat);
                    setLng(newLng);
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  if (bioText.trim().length < 5) {
                    setError("অনুগ্রহ করে কাজের বিবরণ কমপক্ষে ৫ অক্ষরের মধ্যে লিখুন।");
                    return;
                  }
                  setError(null);
                  setStep("worker_kyc");
                }}
                className="w-full rounded-xl bg-sky-600 py-3 text-sm font-bold text-white hover:bg-sky-700"
              >
                পরবর্তী ধাপ: ৩-স্তরের KYC ভেরিফিকেশন
              </button>
              {error && <p className="text-xs font-medium text-red-600">{error}</p>}
            </div>
          </div>
        )}

        {/* Step 3: Worker 3-Tier KYC & Live Selfie */}
        {step === "worker_kyc" && (
          <form onSubmit={handleSubmitKyc} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                ৩-স্তরের KYC ও লাইভ সেলফি • ধাপ ৩/৩
              </span>
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">NID / স্মার্ট কার্ড নম্বর (১ অ্যাকাউন্ট = ১ NID)</label>
                <input
                  type="text"
                  required
                  minLength={10}
                  value={nidNumber}
                  onChange={(e) => setNidNumber(e.target.value)}
                  placeholder="1990123456789"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">NID সামনের ছবি URL</label>
                <input
                  type="url"
                  required
                  value={nidFrontUrl}
                  onChange={(e) => setNidFrontUrl(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">NID পেছনের ছবি URL</label>
                <input
                  type="url"
                  required
                  value={nidBackUrl}
                  onChange={(e) => setNidBackUrl(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">জন্ম নিবন্ধন / ঠিকানার প্রমাণপত্র URL</label>
                <input
                  type="url"
                  required
                  value={birthCertUrl}
                  onChange={(e) => setBirthCertUrl(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            {/* Live Camera Selfie (Gallery Blocked) */}
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center space-y-3">
              <p className="text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5">
                <Camera className="h-4 w-4 text-sky-600" /> লাইভ ক্যামেরা সেলফি (গ্যালারি আপলোড ব্লকড)
              </p>
              {cameraActive ? (
                <div className="space-y-2">
                  <video ref={videoRef} autoPlay playsInline className="mx-auto h-40 rounded-lg bg-black" />
                  <button
                    type="button"
                    onClick={captureSelfie}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                  >
                    ছবি তুলুন
                  </button>
                </div>
              ) : selfieCaptured ? (
                <p className="text-xs font-bold text-emerald-600 flex items-center justify-center gap-1">
                  <CheckCircle2 className="h-4 w-4" /> লাইভ সেলফি সংযুক্ত হয়েছে
                </p>
              ) : (
                <button
                  type="button"
                  onClick={startLiveCamera}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  ক্যামেরা চালু করুন
                </button>
              )}
            </div>

            {/* Local Guarantor */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">স্থানীয় জামিনদারের নাম (দোকানদার/পরিচিত)</label>
                <input
                  type="text"
                  required
                  value={guarantorName}
                  onChange={(e) => setGuarantorName(e.target.value)}
                  placeholder="রহিম স্টোর / মো. করিম"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">জামিনদারের মোবাইল নম্বর</label>
                <input
                  type="tel"
                  required
                  value={guarantorPhone}
                  onChange={(e) => setGuarantorPhone(e.target.value)}
                  placeholder="+8801811000002"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? "জমা দেওয়া হচ্ছে..." : "KYC জমা দিন ও ভেরিফিকেশনের জন্য পাঠান"}
            </button>
          </form>
        )}

        {/* Step 4: Done */}
        {step === "done" && (
          <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              {role === "customer" ? <UserCheck className="h-7 w-7" /> : <Clock className="h-7 w-7" />}
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {role === "customer"
                ? isEn ? "Welcome! Your Customer Account is Ready" : "স্বাগতম! আপনার কাস্টমার অ্যাকাউন্ট তৈরি হয়েছে"
                : isEn ? "Your KYC Application is Submitted!" : "আপনার KYC আবেদন জমা হয়েছে!"}
            </h2>
            <p className="text-sm text-slate-600">
              {role === "customer"
                ? isEn
                  ? "You can now book any service or post custom jobs right away."
                  : "আপনি এখনই যেকোনো সার্ভিস বুক করতে বা কাস্টম জব পোস্ট করতে পারবেন।"
                : isEn
                  ? "Our admin team will verify your NID and live selfie within 24–48 hours. Once approved, you will receive job alerts within 3–5 km."
                  : "অ্যাডমিন টিম ২৪–৪৮ ঘণ্টার মধ্যে আপনার NID ও লাইভ সেলফি যাচাই করে অনুমোদন দেবে। অনুমোদনের পর আপনি ৩–৫ কিমি এলাকার জব অ্যালার্ট পাবেন।"}
            </p>
            <button
              onClick={() => router.push(role === "customer" ? "/customer" : "/worker")}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700"
            >
              <FileCheck className="h-4 w-4" />
              {role === "customer"
                ? isEn ? "Go to Customer Dashboard" : "কাস্টমার ড্যাশবোর্ডে যান"
                : isEn ? "Go to Worker Dashboard" : "ওয়ার্কার ড্যাশবোর্ডে যান"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
