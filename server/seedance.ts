import type { Express } from "express";

const RAW_KEYS =
  process.env.SEEDANCE_API_KEYS ||
  process.env.SEEDANCE_API_KEY ||
  "";

// Accept commas, semicolons, whitespace, or newlines as separators so users can
// paste keys however they like. Lowercase to normalize (UUIDs are case-insensitive).
const KEYS = Array.from(
  new Set(
    RAW_KEYS
      .split(/[\s,;]+/)
      .map((k) => k.trim().replace(/^["']|["']$/g, "").toLowerCase())
      .filter((k) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(k)),
  ),
);
const BASE_URL = (process.env.SEEDANCE_BASE_URL || "https://ark.cn-beijing.volces.com/api/v3").replace(/\/+$/, "");
const MODEL = process.env.SEEDANCE_MODEL || "doubao-seedance-1-0-pro-250528";

let keyIdx = 0;
function rotateKey(): string {
  if (KEYS.length === 0) throw new Error("SEEDANCE_API_KEYS is not configured");
  const k = KEYS[keyIdx % KEYS.length];
  keyIdx = (keyIdx + 1) % KEYS.length;
  return k;
}

async function withKeyRotation<T>(fn: (key: string) => Promise<T>): Promise<T> {
  if (KEYS.length === 0) throw new Error("SEEDANCE_API_KEYS is not configured");
  let lastErr: any;
  for (let attempt = 0; attempt < KEYS.length; attempt++) {
    const key = rotateKey();
    try {
      return await fn(key);
    } catch (e: any) {
      lastErr = e;
      const msg = String(e?.message || "");
      const isRetryable = /\b(401|403|429|5\d\d)\b/.test(msg) || /quota|rate.?limit|unauthor/i.test(msg);
      if (!isRetryable) throw e;
    }
  }
  throw lastErr || new Error("All Seedance API keys failed");
}

export interface SeedanceCreateInput {
  prompt: string;
  duration?: number;
  ratio?: string;
  resolution?: string;
}

export async function createSeedanceTask(input: SeedanceCreateInput): Promise<{ id: string; raw: any }> {
  const promptText = `${input.prompt} --ratio ${input.ratio || "16:9"} --duration ${input.duration || 5} --resolution ${input.resolution || "720p"}`;
  return withKeyRotation(async (key) => {
    const res = await fetch(`${BASE_URL}/contents/generations/tasks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: MODEL,
        content: [{ type: "text", text: promptText }],
      }),
    });
    const text = await res.text();
    let data: any;
    try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
    if (!res.ok) throw new Error(`Seedance ${res.status}: ${text.slice(0, 200)}`);
    const id = data?.id || data?.task_id || data?.data?.id;
    if (!id) throw new Error(`Seedance returned no task id: ${text.slice(0, 200)}`);
    return { id, raw: data };
  });
}

export async function getSeedanceTask(taskId: string): Promise<any> {
  return withKeyRotation(async (key) => {
    const res = await fetch(`${BASE_URL}/contents/generations/tasks/${encodeURIComponent(taskId)}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    const text = await res.text();
    let data: any;
    try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
    if (!res.ok) throw new Error(`Seedance ${res.status}: ${text.slice(0, 200)}`);
    return data;
  });
}

function normalizeTask(data: any) {
  const status = data?.status || data?.state || data?.data?.status;
  const videoUrl =
    data?.content?.video_url ||
    data?.video_url ||
    data?.data?.video_url ||
    data?.output?.video_url ||
    (Array.isArray(data?.output) ? data.output[0] : undefined);
  const errorMsg = data?.error?.message || data?.failure_reason || data?.message;
  let normalized: "queued" | "processing" | "succeeded" | "failed" = "queued";
  const s = String(status || "").toLowerCase();
  if (["succeeded", "completed", "success", "done"].includes(s)) normalized = "succeeded";
  else if (["failed", "cancelled", "canceled", "error"].includes(s)) normalized = "failed";
  else if (["running", "processing", "in_progress", "in_queue", "pending", "queued"].includes(s)) {
    normalized = s === "queued" || s === "pending" || s === "in_queue" ? "queued" : "processing";
  }
  return { status: normalized, rawStatus: status, videoUrl, error: normalized === "failed" ? errorMsg || "Generation failed" : null };
}

export function isSeedanceConfigured(): boolean {
  return KEYS.length > 0;
}

export function registerSeedanceRoutes(app: Express) {
  app.get("/api/seedance/status", (_req, res) => {
    res.json({
      configured: isSeedanceConfigured(),
      keyCount: KEYS.length,
      keyFingerprints: KEYS.map((k) => `${k.slice(0, 8)}…${k.slice(-4)}`),
      rawLength: RAW_KEYS.length,
      model: MODEL,
      baseUrl: BASE_URL,
    });
  });

  app.post("/api/seedance/generate", async (req, res) => {
    try {
      const prompt = String(req.body?.prompt || "").trim().slice(0, 1500);
      if (!prompt) return res.status(400).json({ error: "prompt is required" });
      const duration = Number(req.body?.duration) || 5;
      const ratio = String(req.body?.ratio || "16:9");
      const resolution = String(req.body?.resolution || "720p");
      const out = await createSeedanceTask({ prompt, duration, ratio, resolution });
      res.json({ id: out.id });
    } catch (e: any) {
      console.error("[seedance] generate failed:", e?.message || e);
      res.status(500).json({ error: e?.message || "Seedance generation failed" });
    }
  });

  app.get("/api/seedance/task/:id", async (req, res) => {
    try {
      const data = await getSeedanceTask(req.params.id);
      const normalized = normalizeTask(data);
      res.json({ ...normalized, raw: data });
    } catch (e: any) {
      res.status(500).json({ error: e?.message || "Seedance task lookup failed" });
    }
  });
}
