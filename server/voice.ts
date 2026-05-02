import type { Express, Request, Response } from "express";
import { textToSpeechBuffer } from "./elevenlabs";
import crypto from "crypto";
import { voiceRateLimit, requireApiKey } from "./rateLimiter";

const audioCache = new Map<string, { buffer: Buffer; createdAt: number }>();

const CACHE_TTL = 30 * 60 * 1000;

function getTextHash(text: string, mode: string): string {
  return crypto.createHash("md5").update(`${mode}:${text}`).digest("hex");
}

function cleanExpiredCache(): void {
  const now = Date.now();
  const keys = Array.from(audioCache.keys());
  for (const key of keys) {
    const entry = audioCache.get(key);
    if (entry && now - entry.createdAt > CACHE_TTL) {
      audioCache.delete(key);
    }
  }
}

const VOICE_MODES: Record<string, { voiceId: string; stability: number; similarityBoost: number }> = {
  standard: { voiceId: "pFZP5JQG7iQjIQuC4Bku", stability: 0.5, similarityBoost: 0.75 },
  advisory: { voiceId: "pFZP5JQG7iQjIQuC4Bku", stability: 0.7, similarityBoost: 0.9 },
};

export function registerVoiceRoutes(app: Express): void {
  app.post("/api/voice/briefing", requireApiKey, voiceRateLimit, async (req: Request, res: Response) => {
    try {
      const { text, mode } = req.body;
      if (!text || typeof text !== "string") {
        return res.status(400).json({ message: "text is required" });
      }

      const voiceMode = mode === "advisory" ? "advisory" : "standard";
      const truncated = text.slice(0, 1500);
      const hash = getTextHash(truncated, voiceMode);

      cleanExpiredCache();

      const cached = audioCache.get(hash);
      if (cached) {
        const base64 = cached.buffer.toString("base64");
        return res.json({
          audio: base64,
          format: "audio/mpeg",
          cached: true,
          mode: voiceMode,
          textLength: truncated.length,
          timestamp: new Date().toISOString(),
        });
      }

      const audioBuffer = await textToSpeechBuffer(truncated, VOICE_MODES[voiceMode].voiceId);

      audioCache.set(hash, { buffer: audioBuffer, createdAt: Date.now() });

      const base64 = audioBuffer.toString("base64");
      res.json({
        audio: base64,
        format: "audio/mpeg",
        cached: false,
        mode: voiceMode,
        textLength: truncated.length,
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error("Voice briefing error:", err.message);
      res.status(500).json({
        message: "Voice generation failed",
        error: err.message,
        fallback: "speechSynthesis",
      });
    }
  });
}
