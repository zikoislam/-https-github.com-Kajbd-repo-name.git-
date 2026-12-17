import React from "react";

export default function RefundPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Refund Policy</h1>
      <p className="text-sm text-slate-500">Last updated: December 2026</p>
      <section className="space-y-3 text-slate-700 leading-relaxed">
        <p>
          Fixora aims to ensure fair and transparent transactions for both customers and workers.
        </p>
        <h2 className="text-lg font-semibold text-slate-900 pt-2">1. Cancelled Jobs</h2>
        <p>
          If a prepaid job is cancelled before work begins, the full amount is eligible for a
          refund to your original payment method (bKash, Nagad, SSLCommerz, or Stripe) within 5–7
          business days.
        </p>
        <h2 className="text-lg font-semibold text-slate-900 pt-2">2. Disputed Services</h2>
        <p>
          If a service is incomplete or unsatisfactory, please raise a dispute within 48 hours of
          job completion. Our admin team will review evidence and issue a partial or full refund
          where applicable.
        </p>
        <h2 className="text-lg font-semibold text-slate-900 pt-2">3. Wallet Recharges</h2>
        <p>
          Accidental duplicate wallet recharges can be refunded upon verification with your
          transaction ID at support@fixora.com.
        </p>
      </section>
    </div>
  );
}
