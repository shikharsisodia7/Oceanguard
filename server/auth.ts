import type { Request, Response, NextFunction } from "express";
import { Router } from "express";
import crypto from "crypto";

interface Session {
  createdAt: number;
}

const sessions = new Map<string, Session>();
const SESSION_TTL_MS = 4 * 60 * 60 * 1000;

setInterval(() => {
  const now = Date.now();
  for (const [id, s] of sessions.entries()) {
    if (now - s.createdAt > SESSION_TTL_MS) sessions.delete(id);
  }
}, 15 * 60 * 1000);

const OPERATOR_KEY = process.env.OPERATOR_API_KEY;
const IS_PROD = process.env.NODE_ENV === "production";

// Auth is opt-in. To enforce operator-key auth on AI/TTS endpoints,
// set AUTH_REQUIRED=true in the environment. Per-IP rate limits still
// apply regardless and provide cost protection on their own.
export const authRequired = process.env.AUTH_REQUIRED === "true";

if (authRequired && !OPERATOR_KEY) {
  console.error(
    "[security] AUTH_REQUIRED=true but OPERATOR_API_KEY is not set. " +
    "All AI/TTS endpoints will return 503 until this is configured in Replit Secrets.",
  );
}

function parseCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k.trim() === name) return rest.join("=");
  }
  return undefined;
}

function isValidSession(req: Request): boolean {
  const sid = parseCookie(req, "_sid");
  if (!sid) return false;
  const session = sessions.get(sid);
  return !!session && Date.now() - session.createdAt < SESSION_TTL_MS;
}

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX = 10;
const loginAttempts = new Map<string, { count: number; windowStart: number }>();

function loginRateLimit(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || "unknown";
  const now = Date.now();
  const entry = loginAttempts.get(ip);

  if (!entry || now - entry.windowStart >= LOGIN_WINDOW_MS) {
    loginAttempts.set(ip, { count: 1, windowStart: now });
    next();
    return;
  }

  if (entry.count >= LOGIN_MAX) {
    const retryAfter = Math.ceil((entry.windowStart + LOGIN_WINDOW_MS - now) / 1000);
    res.setHeader("Retry-After", retryAfter);
    res.status(429).json({ message: "Too many login attempts. Please try again later." });
    return;
  }

  entry.count += 1;
  next();
}

export const authRouter = Router();

authRouter.post("/login", loginRateLimit, (req: Request, res: Response) => {
  if (!OPERATOR_KEY) {
    res.status(503).json({ message: "AI features require OPERATOR_API_KEY to be configured in server environment." });
    return;
  }
  const { key } = req.body as { key?: string };
  if (!key || key !== OPERATOR_KEY) {
    res.status(401).json({ message: "Invalid access key." });
    return;
  }
  const sid = crypto.randomBytes(32).toString("hex");
  sessions.set(sid, { createdAt: Date.now() });
  res.cookie("_sid", sid, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: "strict",
    maxAge: SESSION_TTL_MS,
  });
  res.json({ ok: true });
});

authRouter.get("/check", (req: Request, res: Response) => {
  if (!authRequired) {
    res.json({ authenticated: true, required: false });
    return;
  }
  res.json({ authenticated: isValidSession(req), required: true });
});

authRouter.post("/logout", (req: Request, res: Response) => {
  const sid = parseCookie(req, "_sid");
  if (sid) sessions.delete(sid);
  res.clearCookie("_sid");
  res.json({ ok: true });
});

export function requireSession(req: Request, res: Response, next: NextFunction): void {
  if (!authRequired) {
    next();
    return;
  }

  if (!OPERATOR_KEY) {
    res.status(503).json({
      message: "AI features require OPERATOR_API_KEY to be configured in server environment.",
    });
    return;
  }

  if (!isValidSession(req)) {
    res.status(401).json({ message: "Authentication required. Please log in with your access key." });
    return;
  }

  next();
}
