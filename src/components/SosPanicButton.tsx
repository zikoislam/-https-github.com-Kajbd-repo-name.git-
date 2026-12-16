"use client";

import { useState } from "react";
import { AlertTriangle, PhoneCall, X } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { useLang } from "@/lib/use-lang";

interface SosPanicButtonProps {
  jobId?: string;
}

export default function SosPanicButton({ jobId }: SosPanicButtonProps) {
  const [lang] = useLang();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const triggerSos = async () => {
    setLoading(true);
    setError(null);

    let lat = 23.8069;
    let lng = 90.3654;

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 4000 })
        );
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } catch {
        // Fallback to default Dhaka coordinates if GPS denied
      }
    }

    const res = await apiFetch("/sos", {
      method: "POST",
      body: JSON.stringify({ jobId: jobId || "00000000-0000-0000-0000-000000000000", lat, lng }),
    });

    setLoading(false);
    if (res.success) {
      setSent(true);
    } else {
      setError(res.error?.message || (lang === "en" ? "Could not send SOS alert. Call 999 directly." : "SOS অ্যালার্ট পাঠানো যায়নি। সরাসরি ৯৯৯-এ কল করুন।"));
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-red-600 px-4 py-3 font-bold text-white shadow-lg shadow-red-600/40 transition hover:bg-red-700 active:scale-95"
      >
        <AlertTriangle className="h-5 w-5 animate-pulse" />
        <span>SOS</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-red-600">
                <AlertTriangle className="h-6 w-6" />
                <h3 className="text-lg font-bold">{lang === "en" ? "Emergency SOS Support" : "জরুরি SOS সহায়তা"}</h3>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <p className="text-sm text-slate-600">
                {lang === "en"
                  ? "Press the button below in an emergency. Your live location will be sent to the Admin Desk and your saved emergency contacts."
                  : "জরুরি বিপদে পড়লে নিচের বাটনে চাপ দিন। আপনার লাইভ লোকেশন অ্যাডমিন ডেস্কে এবং সেভ করা ইমার্জেন্সি নম্বরে পাঠানো হবে।"}
              </p>

              {sent ? (
                <div className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                  {lang === "en"
                    ? "✅ SOS alert sent to Admin Desk! Help is on the way."
                    : "✅ SOS অ্যালার্ট অ্যাডমিন ডেস্কে পাঠানো হয়েছে! সহায়তা আসছে।"}
                </div>
              ) : (
                <button
                  onClick={triggerSos}
                  disabled={loading}
                  className="w-full rounded-xl bg-red-600 py-3.5 text-center font-bold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {loading
                    ? lang === "en" ? "Sending alert..." : "অ্যালার্ট পাঠানো হচ্ছে..."
                    : lang === "en" ? "🚨 Send Emergency Alert" : "🚨 জরুরি অ্যালার্ট পাঠান"}
                </button>
              )}

              {error && <p className="text-xs font-medium text-red-600">{error}</p>}

              <a
                href="tel:999"
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-red-600 py-3 font-bold text-red-600 hover:bg-red-50"
              >
                <PhoneCall className="h-5 w-5" />
                {lang === "en" ? "Call 999 Directly" : "সরাসরি ৯৯৯ (999) কল করুন"}
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
