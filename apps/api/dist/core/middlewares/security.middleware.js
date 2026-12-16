"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.securityHeadersMiddleware = securityHeadersMiddleware;
exports.createRateLimiter = createRateLimiter;
/**
 * Sets strict HTTP security headers (Helmet-equivalent) and disables X-Powered-By.
 */
function securityHeadersMiddleware(_req, res, next) {
    res.removeHeader("X-Powered-By");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "geolocation=(self), camera=(self), microphone=()");
    res.setHeader("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'self';");
    if (process.env.NODE_ENV === "production") {
        res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    }
    next();
}
const memoryStore = new Map();
/**
 * Lightweight rate limiter with in-memory sliding window (Redis-ready).
 */
function createRateLimiter(options) {
    return (req, res, next) => {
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
