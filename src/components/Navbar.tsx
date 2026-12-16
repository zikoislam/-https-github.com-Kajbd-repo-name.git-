"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { clearAuthSession, getAuthUser } from "@/lib/api-client";
import { useLang } from "@/lib/use-lang";
import { Briefcase, Globe, Home, LogOut, ShieldCheck, User, UserPlus, Wrench } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  const [user, setUser] = useState<{ id: string; role: string; phone?: string } | null>(null);
  const [lang, , toggleLang] = useLang();

  useEffect(() => {
    setUser(getAuthUser());
  }, []);

  const handleLogout = () => {
    clearAuthSession();
    setUser(null);
    window.location.href = "/";
  };

  const navItems = [
    { href: "/", label: lang === "en" ? "Home" : "হোম", icon: Home },
    { href: "/customer", label: lang === "en" ? "Hire" : "কাজ করান", icon: User },
    { href: "/worker", label: lang === "en" ? "Work" : "কাজ করুন", icon: Briefcase },
    { href: "/register", label: lang === "en" ? "Register" : "রেজিস্টার", icon: UserPlus },
    { href: "/admin", label: lang === "en" ? "Admin" : "অ্যাডমিন", icon: ShieldCheck },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-300/80 bg-[#F1F5F9] shadow-xs backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        {/* Brand Logo */}
        <Link href="/" className="group flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-sm transition group-hover:scale-105">
            <Wrench className="h-5 w-5 text-emerald-400" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-extrabold leading-none tracking-tight text-slate-900">
              {lang === "bn" ? (
                <>কাজ<span className="text-emerald-600">বিডি</span></>
              ) : (
                <>Kaaj<span className="text-emerald-600">BD</span></>
              )}
            </span>
            <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {lang === "bn" ? "ভেরিফায়েড প্রো" : "Verified Pros"}
            </span>
          </div>
        </Link>

        {/* Center Pill Navigation */}
        <nav className="flex items-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-1 text-xs font-semibold sm:text-sm">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-2 transition ${
                  isActive
                    ? "bg-white text-emerald-700 shadow-xs ring-1 ring-slate-200/80"
                    : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-emerald-600" : "text-slate-400"}`} />
                <span className={item.href === "/admin" ? "hidden sm:inline" : ""}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Action */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleLang}
            title={lang === "bn" ? "ভাষা পরিবর্তন করুন" : "Switch Language"}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
          >
            <Globe className="h-3.5 w-3.5 text-emerald-600" />
            <span>{lang === "bn" ? "EN" : "বাংলা"}</span>
          </button>
          {user ? (
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{lang === "en" ? "Logout" : "লগআউট"}</span>
            </button>
          ) : (
            <Link
              href="/register"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              {lang === "en" ? "Login / Start" : "লগইন / শুরু করুন"}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
