"use client";

import { MapPin, Navigation } from "lucide-react";
import { useLang } from "@/lib/use-lang";

interface LocationPickerProps {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
}

export default function LocationPicker({ lat, lng, onChange }: LocationPickerProps) {
  const [lang] = useLang();
  const detectLocation = () => {
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          onChange(Number(pos.coords.latitude.toFixed(4)), Number(pos.coords.longitude.toFixed(4)));
        },
        () => {
          // Fallback Mirpur-10
          onChange(23.8069, 90.3654);
        }
      );
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <MapPin className="h-4 w-4 text-sky-600" />
          <span>{lang === "en" ? "Location" : "লোকেশন"}: {lat.toFixed(4)}, {lng.toFixed(4)}</span>
        </div>
        <button
          type="button"
          onClick={detectLocation}
          className="flex items-center gap-1 rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-200"
        >
          <Navigation className="h-3.5 w-3.5" />
          {lang === "en" ? "Get GPS" : "GPS নিন"}
        </button>
      </div>
    </div>
  );
}
