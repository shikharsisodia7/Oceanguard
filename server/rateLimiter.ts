import type { Request, Response, NextFunction } from "express";

interface WindowEntry {
  count: number;
  windowStart: number;
}

const minuteStore = new Map<string, WindowEntry>();
const hourlyStore = new Map<string, WindowEntry>();
const dailyStore  = new Map<string, WindowEntry>();

const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
setInterval(() => {
  const now = Date.now();
  for (const store of [minuteStore, hourlyStore, dailyStore]) {
    for (const [key, entry] of store.entries()) {
      if (now - entry.windowStart > 25 * 60 * 60 * 1000) store.delete(key);
    }
  }
}, CLEANUP_INTERVAL_MS);

function getRouteKey(req: Request): string {
  return (req.route?.path as string | undefined) || req.path;
}

function slidingWindow(
  store: Map<string, WindowEntry>,
  key: string,
  max: number,
  windowMs: number,
): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || now - entry.windowStart >= windowMs) {
    store.set(key, { count: 1, windowStart: now });
    return { allowed: true };
  }

  if (entry.count >= max) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.windowStart + windowMs - now) / 1000) };
  }

  entry.count += 1;
  return { allowed: true };
}

function createRateLimiter(perMinute: number, perHour: number, perDay: number) {
  return function rateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
    const ip = req.ip || "unknown";
    const routeKey = getRouteKey(req);

    const checks: [Map<string, WindowEntry>, string, number, number][] = [
      [minuteStore, `min:${ip}:${routeKey}`,  perMinute, 60 * 1000],
      [hourlyStore, `hr:${ip}:${routeKey}`,   perHour,   60 * 60 * 1000],
      [dailyStore,  `day:${ip}:${routeKey}`,  perDay,    24 * 60 * 60 * 1000],
    ];

    for (const [store, key, max, windowMs] of checks) {
      const result = slidingWindow(store, key, max, windowMs);
      if (!result.allowed) {
        res.setHeader("Retry-After", result.retryAfterSec!);
        res.status(429).json({ message: "Rate limit exceeded. Please try again later.", retryAfter: result.retryAfterSec });
        return;
      }
    }

    next();
  };
}

export const aiRateLimit    = createRateLimiter(20, 200, 500);
export const voiceRateLimit = createRateLimiter(10, 100, 200);

export { requireSession as requireApiKey } from "./auth";
