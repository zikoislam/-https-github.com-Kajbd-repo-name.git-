"use client";

import { useEffect, useState } from "react";
import { Globe, MapPin, Navigation, Search } from "lucide-react";
import { useLang } from "@/lib/use-lang";
import { COUNTRIES } from "@/lib/countries";

interface LocationPickerProps {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
}

interface LocationSuggestion {
  label: string;
  lat: number;
  lng: number;
}

export default function LocationPicker({ lat, lng, onChange }: LocationPickerProps) {
  const [lang] = useLang();
  const isEn = lang === "en";

  const [countryCode, setCountryCode] = useState("BD");
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [selectedLabel, setSelectedLabel] = useState("");
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("fixora_country") : null;
    if (saved && COUNTRIES.some((c) => c.code === saved)) {
      setCountryCode(saved);
    }
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/v1/locations/search?q=${encodeURIComponent(trimmed)}&country=${encodeURIComponent(countryCode)}`
        );
        const json = await res.json();
        if (json?.success && Array.isArray(json.data?.results)) {
          setSuggestions(json.data.results);
        }
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [query, countryCode]);

  const handleCountryChange = (code: string) => {
    setCountryCode(code);
    setQuery("");
    setSuggestions([]);
    setSelectedLabel("");
    if (typeof window !== "undefined") {
      localStorage.setItem("fixora_country", code);
    }
    const found = COUNTRIES.find((c) => c.code === code);
    if (found) {
      onChange(found.lat, found.lng);
    }
  };

  const detectLocation = () => {
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setSelectedLabel(isEn ? "Current GPS Location" : "বর্তমান GPS লোকেশন");
          onChange(Number(pos.coords.latitude.toFixed(4)), Number(pos.coords.longitude.toFixed(4)));
        },
        () => {
          const found = COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];
          onChange(found.lat, found.lng);
        }
      );
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
          <Globe className="h-4 w-4 text-emerald-600 shrink-0" />
          <select
            value={countryCode}
            onChange={(e) => handleCountryChange(e.target.value)}
            aria-label={isEn ? "Select Country" : "দেশ নির্বাচন করুন"}
            className="w-full bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        </div>

        <div className="relative">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
            <Search className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isEn ? "Search city, area, or ZIP..." : "শহর, এলাকা বা পোস্টকোড লিখুন..."}
              className="w-full bg-transparent text-xs font-medium text-slate-800 focus:outline-none"
            />
          </div>

          {suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
              {suggestions.map((item, idx) => (
                <button
                  key={`${item.lat}-${item.lng}-${idx}`}
                  type="button"
                  onClick={() => {
                    onChange(item.lat, item.lng);
                    setSelectedLabel(item.label);
                    setQuery(item.label.split(",")[0]);
                    setSuggestions([]);
                  }}
                  className="block w-full border-b border-slate-100 px-3 py-2 text-left text-xs text-slate-700 hover:bg-emerald-50 last:border-b-0"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-700 truncate">
          <MapPin className="h-4 w-4 text-emerald-600 shrink-0" />
          <span className="truncate">
            {selectedLabel
              ? `${selectedLabel} (${lat.toFixed(4)}, ${lng.toFixed(4)})`
              : `${isEn ? "Location" : "লোকেশন"}: ${lat.toFixed(4)}, ${lng.toFixed(4)}`}
            {searching ? (isEn ? " — Searching..." : " — খোঁজা হচ্ছে...") : ""}
          </span>
        </div>
        <button
          type="button"
          onClick={detectLocation}
          className="flex shrink-0 items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-200"
        >
          <Navigation className="h-3.5 w-3.5" />
          {isEn ? "Get GPS" : "GPS নিন"}
        </button>
      </div>
    </div>
  );
}
