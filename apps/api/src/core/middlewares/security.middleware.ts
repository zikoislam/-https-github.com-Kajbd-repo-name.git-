import { Request, Response, NextFunction } from "express";

/**
 * Sets strict HTTP security headers (Helmet-equivalent) and disables X-Powered-By.
 */
export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.removeHeader("X-Powered-By");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "geolocation=(self), camera=(self), microphone=()");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; frame-ancestors 'none'; base-uri 'self';"
  );
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }
  next();
}

interface RateLimitOptions {
  windowMs: number;
  max: number;
  keyPrefix: string;
}

const memoryStore = new Map<string, { count: number; resetAt: number }>();

/**
 * Lightweight rate limiter with in-memory sliding window (Redis-ready).
 */
export function createRateLimiter(options: RateLimitOptions) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const key = `${options.keyPrefix}:${ip}`;
    const now = Date.now();

    const entry = memoryStore.get(key);
    if (!entry || now > entry.resetAt) {
      memoryStore.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    entry.count += 1;
    if (entry.count > options.max) {
      const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retryAfterSec));
      res.status(429).json({
        error: "Too many requests. Please try again later.",
        retryAfterSeconds: retryAfterSec,
      });
      return;
    }

    next();
  };
}
