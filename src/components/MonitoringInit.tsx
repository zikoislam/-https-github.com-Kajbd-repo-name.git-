"use client";

import { useEffect } from "react";
import { captureException } from "@/lib/monitoring";

export default function MonitoringInit() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      captureException(event.error || event.message, {
        filename: event.filename,
        lineno: event.lineno,
      });
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      captureException(event.reason, { type: "unhandledrejection" });
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}
