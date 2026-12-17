import React from "react";

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
      <p className="text-sm text-slate-500">Last updated: December 2026</p>
      <section className="space-y-3 text-slate-700 leading-relaxed">
        <p>
          Fixora respects your privacy and is committed to protecting your personal data. We collect
          only the information necessary to connect customers with verified local service providers
          across Bangladesh.
        </p>
        <h2 className="text-lg font-semibold text-slate-900 pt-2">1. Information We Collect</h2>
        <p>
          We collect your name, phone number, service location, and payment transaction references
          when you register, post a job, or recharge your wallet.
        </p>
        <h2 className="text-lg font-semibold text-slate-900 pt-2">2. How We Use Information</h2>
        <p>
          Your data is used for OTP verification, matching nearby workers, processing payments via
          SSLCommerz, bKash, Nagad, or Stripe, and sending job status notifications.
        </p>
        <h2 className="text-lg font-semibold text-slate-900 pt-2">3. Contact</h2>
        <p>For privacy inquiries, contact us at support@fixora.com.</p>
      </section>
    </div>
  );
}
