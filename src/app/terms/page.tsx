import React from "react";

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Terms & Conditions</h1>
      <p className="text-sm text-slate-500">Last updated: December 2026</p>
      <section className="space-y-3 text-slate-700 leading-relaxed">
        <p>
          By accessing or using Fixora, you agree to comply with these Terms & Conditions.
        </p>
        <h2 className="text-lg font-semibold text-slate-900 pt-2">1. Platform Role</h2>
        <p>
          Fixora acts as a marketplace connecting customers with independent local workers and
          service shops. Workers must complete KYC verification before accepting jobs.
        </p>
        <h2 className="text-lg font-semibold text-slate-900 pt-2">2. Payments & Fees</h2>
        <p>
          Posting jobs is free for customers. Service payments and worker wallet recharges are
          processed securely through authorized payment gateways.
        </p>
        <h2 className="text-lg font-semibold text-slate-900 pt-2">3. Account Conduct</h2>
        <p>
          Fraudulent activity, abusive behavior, or bypassing platform safety guidelines may result
          in account suspension.
        </p>
      </section>
    </div>
  );
}
