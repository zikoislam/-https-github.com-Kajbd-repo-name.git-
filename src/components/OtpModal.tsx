"use client";

import { useState } from "react";
import { apiFetch, setAuthSession } from "@/lib/api-client";
import { useLang } from "@/lib/use-lang";
import { KeyRound, Phone, X } from "lucide-react";

interface OtpModalProps {
  role: "customer" | "worker" | "admin";
  onSuccess: () => void;
  onClose?: () => void;
}

export default function OtpModal({ role, onSuccess, onClose }: OtpModalProps) {
  const [lang] = useLang();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("+88017");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await apiFetch("/auth/otp/send", {
      method: "POST",
      body: JSON.stringify({ phone }),
    });
    setLoading(false);
    if (res.success) {
      setStep("otp");
    } else {
      setError(res.error?.message || (lang === "en" ? "Failed to send OTP. Check phone number." : "OTP পাঠানো যায়নি। নম্বর চেক করুন।"));
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await apiFetch<{ accessToken: string; user: { id: string; role: string; isVip?: boolean } }>(
      "/auth/otp/verify",
      {
        method: "POST",
        body: JSON.stringify({ phone, otp, role }),
      }
    );
    setLoading(false);
    if (res.success && res.data?.accessToken) {
      setAuthSession(res.data.accessToken, { ...res.data.user, phone });
      onSuccess();
    } else {
      setError(res.error?.message || (lang === "en" ? "Invalid OTP code. Please try again." : "ভুল OTP কোড। আবার চেষ্টা করুন।"));
    }
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">
          {role === "customer"
            ? lang === "en" ? "Customer Login" : "কাস্টমার লগইন"
            : role === "worker"
            ? lang === "en" ? "Worker Login" : "ওয়ার্কার লগইন"
            : lang === "en" ? "Admin Login" : "অ্যাডমিন লগইন"}
        </h2>
        {onClose && (
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <p className="mt-1 text-sm text-slate-500">
        {lang === "en" ? "Enter your mobile number & 4-digit OTP" : "মোবাইল নম্বর ও ৪-ডিজিটের OTP দিয়ে প্রবেশ করুন"}
      </p>

      {step === "phone" ? (
        <form onSubmit={sendOtp} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              {lang === "en" ? "Mobile Number" : "মোবাইল নম্বর"}
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+8801711000001"
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-slate-900 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>
          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-sky-600 py-3 font-bold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            {loading
              ? lang === "en" ? "Sending..." : "পাঠানো হচ্ছে..."
              : lang === "en" ? "Send OTP" : "OTP পাঠান"}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyOtp} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              {lang === "en" ? "4-Digit OTP Code" : "৪-ডিজিট OTP কোড"}
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="4821"
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-center text-lg font-bold tracking-widest text-slate-900 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>
          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading
              ? lang === "en" ? "Verifying..." : "যাচাই হচ্ছে..."
              : lang === "en" ? "Verify & Login" : "ভেরিফাই ও লগইন"}
          </button>
          <button
            type="button"
            onClick={() => setStep("phone")}
            className="w-full text-center text-xs font-medium text-sky-600 hover:underline"
          >
            {lang === "en" ? "Change Number" : "নম্বর পরিবর্তন করুন"}
          </button>
        </form>
      )}
    </div>
  );
}
