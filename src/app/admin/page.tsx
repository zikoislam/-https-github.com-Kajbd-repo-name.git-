"use client";

import React, { useState } from "react";
import { useLang } from "@/lib/use-lang";
import {
  ShieldCheck,
  Users,
  AlertTriangle,
  Layers,
  CreditCard,
  BarChart3,
  CheckCircle2,
  XCircle,
  Search,
  Bell,
} from "lucide-react";

type Tab = "overview" | "users" | "payments" | "reports" | "content";

interface AdminUser {
  id: string;
  name: string;
  phone: string;
  role: "customer" | "worker" | "admin";
  active: boolean;
  vip: boolean;
}

interface AdminPayment {
  id: string;
  user: string;
  gateway: "SSLCommerz" | "bKash" | "Nagad" | "Stripe";
  amountBdt: number;
  status: "pending" | "approved" | "rejected";
  date: string;
}

const INITIAL_USERS: AdminUser[] = [
  { id: "u1", name: "Rahim Uddin", phone: "01711000001", role: "worker", active: true, vip: true },
  { id: "u2", name: "Karim Hasan", phone: "01811000002", role: "customer", active: true, vip: false },
  { id: "u3", name: "Sadia Akter", phone: "01911000003", role: "worker", active: false, vip: false },
];

const INITIAL_PAYMENTS: AdminPayment[] = [
  { id: "trx_101", user: "Rahim Uddin", gateway: "bKash", amountBdt: 1500, status: "pending", date: "2026-12-16" },
  { id: "trx_102", user: "Karim Hasan", gateway: "SSLCommerz", amountBdt: 3200, status: "approved", date: "2026-12-16" },
  { id: "trx_103", user: "Global Client", gateway: "Stripe", amountBdt: 6000, status: "approved", date: "2026-12-15" },
  { id: "trx_104", user: "Sadia Akter", gateway: "Nagad", amountBdt: 800, status: "pending", date: "2026-12-15" },
];

export default function AdminDashboardPage() {
  const [lang] = useLang();
  const isEn = lang === "en";
  const [tab, setTab] = useState<Tab>("overview");
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<AdminUser[]>(INITIAL_USERS);
  const [payments, setPayments] = useState<AdminPayment[]>(INITIAL_PAYMENTS);
  const [categories, setCategories] = useState<string[]>([
    "Electrician",
    "Plumber",
    "AC Repair",
    "Home Cleaning",
    "Appliance Repair",
  ]);
  const [newCategory, setNewCategory] = useState("");

  const toggleUserStatus = (id: string) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, active: !u.active } : u)));
  };

  const updatePaymentStatus = (id: string, status: "approved" | "rejected") => {
    setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
  };

  const addCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategory.trim();
    if (!trimmed || categories.includes(trimmed)) return;
    setCategories((prev) => [...prev, trimmed]);
    setNewCategory("");
  };

  const filteredUsers = users.filter(
    (u) => u.name.toLowerCase().includes(search.toLowerCase()) || u.phone.includes(search)
  );

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: isEn ? "Overview" : "ওভারভিউ", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "users", label: isEn ? "Users" : "ইউজার", icon: <Users className="w-4 h-4" /> },
    { id: "payments", label: isEn ? "Payments" : "পেমেন্ট", icon: <CreditCard className="w-4 h-4" /> },
    { id: "reports", label: isEn ? "Reports & SOS" : "রিপোর্ট ও SOS", icon: <AlertTriangle className="w-4 h-4" /> },
    { id: "content", label: isEn ? "Content & KYC" : "কনটেন্ট ও KYC", icon: <Layers className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <h1 className="text-xl font-bold">{isEn ? "Fixora Super Admin" : "ফিক্সওরা সুপার অ্যাডমিন"}</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs bg-blue-500/10 text-blue-400 border border-blue-500/30 px-3 py-1 rounded-full flex items-center gap-1">
              <Bell className="w-3.5 h-3.5" /> {isEn ? "SMS & Email Active" : "SMS ও Email সক্রিয়"}
            </span>
            <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-full">
              {isEn ? "2FA Protected Session" : "2FA সুরক্ষিত সেশন"}
            </span>
          </div>
        </header>

        <nav className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                tab === t.id
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </nav>

        {tab === "overview" && (
          <div className="grid sm:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
              <div className="text-slate-400 text-xs mb-1">{isEn ? "Total Users" : "মোট ইউজার"}</div>
              <div className="text-2xl font-bold">{users.length}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
              <div className="text-slate-400 text-xs mb-1">{isEn ? "Pending Payments" : "অপেক্ষমাণ পেমেন্ট"}</div>
              <div className="text-2xl font-bold text-amber-400">
                {payments.filter((p) => p.status === "pending").length}
              </div>
            </div>
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
              <div className="text-slate-400 text-xs mb-1">{isEn ? "Service Categories" : "সার্ভিস ক্যাটাগরি"}</div>
              <div className="text-2xl font-bold">{categories.length}</div>
            </div>
            <div className="bg-slate-900 border border-red-900/40 p-4 rounded-xl">
              <div className="text-red-400 text-xs mb-1">{isEn ? "Active SOS Alerts" : "সক্রিয় SOS অ্যালার্ট"}</div>
              <div className="text-2xl font-bold text-red-400">0</div>
            </div>
          </div>
        )}

        {tab === "users" && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-semibold">{isEn ? "User Management" : "ইউজার ম্যানেজমেন্ট"}</h2>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isEn ? "Search name or phone..." : "নাম বা ফোন খুঁজুন..."}
                  className="bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2">{isEn ? "Name" : "নাম"}</th>
                    <th className="py-2">{isEn ? "Phone" : "ফোন"}</th>
                    <th className="py-2">{isEn ? "Role" : "রোল"}</th>
                    <th className="py-2">{isEn ? "Status" : "স্ট্যাটাস"}</th>
                    <th className="py-2 text-right">{isEn ? "Action" : "অ্যাকশন"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 font-medium">{u.name}</td>
                      <td className="py-3 text-slate-400">{u.phone}</td>
                      <td className="py-3 capitalize">{u.role}</td>
                      <td className="py-3">
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full ${
                            u.active ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {u.active ? (isEn ? "Active" : "সক্রিয়") : isEn ? "Suspended" : "স্থগিত"}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => toggleUserStatus(u.id)}
                          className="text-xs px-3 py-1 rounded bg-slate-800 hover:bg-slate-700"
                        >
                          {u.active ? (isEn ? "Suspend" : "স্থগিত করুন") : isEn ? "Activate" : "সক্রিয় করুন"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "payments" && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="font-semibold">
              {isEn ? "Payment Gateways (SSLCommerz, bKash, Nagad, Stripe)" : "পেমেন্ট গেটওয়ে ও লেনদেন"}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2">ID</th>
                    <th className="py-2">{isEn ? "User" : "ইউজার"}</th>
                    <th className="py-2">{isEn ? "Gateway" : "গেটওয়ে"}</th>
                    <th className="py-2">{isEn ? "Amount (BDT)" : "পরিমাণ (BDT)"}</th>
                    <th className="py-2">{isEn ? "Status" : "স্ট্যাটাস"}</th>
                    <th className="py-2 text-right">{isEn ? "Action" : "অ্যাকশন"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 text-slate-400">{p.id}</td>
                      <td className="py-3">{p.user}</td>
                      <td className="py-3">{p.gateway}</td>
                      <td className="py-3 font-semibold">৳{p.amountBdt}</td>
                      <td className="py-3 capitalize">{p.status}</td>
                      <td className="py-3 text-right space-x-2">
                        {p.status === "pending" && (
                          <>
                            <button
                              onClick={() => updatePaymentStatus(p.id, "approved")}
                              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> {isEn ? "Approve" : "অনুমোদন"}
                            </button>
                            <button
                              onClick={() => updatePaymentStatus(p.id, "rejected")}
                              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white"
                            >
                              <XCircle className="w-3.5 h-3.5" /> {isEn ? "Reject" : "বাতিল"}
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "reports" && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
            <h2 className="font-semibold">{isEn ? "Disputes & SOS Reports" : "ডিসপিউট ও SOS রিপোর্ট"}</h2>
            <p className="text-sm text-slate-400">
              {isEn
                ? "No active SOS alerts or unresolved job disputes right now."
                : "বর্তমানে কোনো সক্রিয় SOS অ্যালার্ট বা অমীমাংসিত ডিসপিউট নেই।"}
            </p>
          </div>
        )}

        {tab === "content" && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="font-semibold">{isEn ? "Service Categories & Content" : "সার্ভিস ক্যাটাগরি ও কনটেন্ট"}</h2>
            <form onSubmit={addCategory} className="flex gap-2">
              <input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder={isEn ? "New category name..." : "নতুন ক্যাটাগরির নাম..."}
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm flex-1 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-sm font-semibold hover:bg-emerald-400"
              >
                {isEn ? "Add" : "যোগ করুন"}
              </button>
            </form>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <span
                  key={cat}
                  className="text-xs bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-full"
                >
                  {cat}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
