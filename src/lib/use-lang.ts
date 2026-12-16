"use client";

import { useEffect, useState } from "react";

export type Lang = "bn" | "en";

const STORAGE_KEY = "kaajbd_lang";
const EVENT_NAME = "kaajbd-lang-change";

export function useLang(): [Lang, (next: Lang) => void, () => void] {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "bn") {
      setLangState(saved);
    }

    const handleLangChange = (e: Event) => {
      const custom = e as CustomEvent<Lang>;
      if (custom.detail === "en" || custom.detail === "bn") {
        setLangState(custom.detail);
      }
    };

    window.addEventListener(EVENT_NAME, handleLangChange);
    return () => window.removeEventListener(EVENT_NAME, handleLangChange);
  }, []);

  const setLang = (next: Lang) => {
    setLangState(next);
    localStorage.setItem(STORAGE_KEY, next);
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: next }));
  };

  const toggleLang = () => {
    setLang(lang === "bn" ? "en" : "bn");
  };

  return [lang, setLang, toggleLang];
}
