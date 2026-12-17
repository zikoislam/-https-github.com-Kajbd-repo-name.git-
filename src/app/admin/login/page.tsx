"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/lib/use-lang";
import { ShieldCheck, Lock, Mail, KeyRound, AlertCircle } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [lang] = useLang();
  const isEn = lang === "en";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [requires2FA, setRequires2FA] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${apiBase}/api/admin/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email,
          password,
          ...(totpCode ? { totpCode } : {}),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.requires2FA) {
          setRequires2FA(true);
        }
        setError(data.error || (isEn ? "Authentication failed" : "লগইন ব্যর্থ হয়েছে"));
        return;
      }

      router.push("/admin");
    } catch {
      setError(isEn ? "Unable to connect to authentication server." : "অথেনটিকেশন সার্ভারে সংযোগ করা যাচ্ছে না।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {isEn ? "Fixora Admin Portal" : "ফিক্সওরা অ্যাডমিন পোর্টাল"}
            </h1>
            <p className="text-xs text-slate-400">
              {isEn ? "Isolated Security-Hardened Login" : "নিরাপদ অ্যাডমিন লগইন"}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-500/10 border border-red-500/30 p-3 text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              {isEn ? "Admin Email" : "অ্যাডমিন ইমেইল"}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@fixora.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              {isEn ? "Password" : "পাসওয়ার্ড"}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {requires2FA && (
            <div>
              <label className="block text-xs font-medium text-emerald-400 mb-1.5">
                {isEn ? "2FA Authenticator Code (6 digits)" : "2FA অথেনটিকেটর কোড (৬ ডিজিট)"}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-emerald-500 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  pattern="\d{6}"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="123456"
                  className="w-full bg-slate-950 border border-emerald-500/40 rounded-lg pl-10 pr-3 py-2.5 text-sm tracking-widest focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors text-sm"
          >
            {loading ? (isEn ? "Verifying..." : "যাচাই হচ্ছে...") : isEn ? "Sign In to Admin" : "অ্যাডমিনে সাইন ইন করুন"}
          </button>
        </form>
      </div>
    </div>
  );
}
