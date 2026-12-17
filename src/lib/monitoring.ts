export function captureException(error: unknown, context?: Record<string, unknown>) {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN;
  const err = error instanceof Error ? error : new Error(String(error));

  if (dsn && typeof window !== "undefined") {
    try {
      const url = new URL(dsn);
      const projectId = url.pathname.replace("/", "");
      const key = url.username;
      const envelopeUrl = `${url.protocol}//${url.host}/api/${projectId}/store/?sentry_key=${key}&sentry_version=7`;

      fetch(envelopeUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: err.message,
          level: "error",
          platform: "javascript",
          extra: { stack: err.stack, ...context },
        }),
      }).catch(() => {});
    } catch {
      // Ignore malformed DSN
    }
  }

  if (process.env.NODE_ENV !== "production") {
    console.error("[Sentry]", err.message, context || "");
  }
}

export function trackEvent(action: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof gtag === "function") {
    gtag("event", action, params || {});
  }
}
