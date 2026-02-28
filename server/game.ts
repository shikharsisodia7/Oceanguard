import OpenAI from "openai";
import type { Express, Request, Response } from "express";

const groqApiKey = process.env.GROQ_API_KEY;

const groq = groqApiKey
  ? new OpenAI({
      apiKey: groqApiKey,
      baseURL: "https://api.groq.com/openai/v1",
    })
  : null;

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

interface LeaderboardEntry {
  playerName: string;
  score: number;
  missionsCompleted: number;
  mode: "story" | "endless";
  timestamp: string;
}

const leaderboard: LeaderboardEntry[] = [];

async function generateBriefing(
  incidentType: string,
  zone: string,
  severity: number
): Promise<string> {
  const prompt = `You are an emergency ocean health AI system reporting on a coastal incident near the California coast. Generate a short, urgent news-style mission briefing (3-4 sentences max) for the following incident:

Incident Type: ${incidentType}
Zone: ${zone}
Severity: ${severity}/10

Include:
1. A brief description of what's happening
2. The potential environmental impact
3. A subtle hint about the best response strategy (without being too explicit)

Keep the tone professional and urgent, like a real-time emergency dispatch. Do not use emojis.`;

  const messages: OpenAI.ChatCompletionMessageParam[] = [
    { role: "system", content: "You are an emergency ocean health monitoring AI. Provide concise, factual briefings." },
    { role: "user", content: prompt },
  ];

  if (groq) {
    try {
      const response = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages,
        max_tokens: 256,
        temperature: 0.7,
      });
      const content = response.choices[0]?.message?.content;
      if (content) return content;
    } catch (err) {
      console.error("Groq briefing error, falling back to OpenAI:", err);
    }
  }

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages,
    max_tokens: 256,
    temperature: 0.7,
  });

  return response.choices[0]?.message?.content || "Unable to generate briefing. Proceed with standard protocols.";
}

export function registerGameRoutes(app: Express): void {
  app.post("/api/game/briefing", async (req: Request, res: Response) => {
    try {
      const { incidentType, zone, severity } = req.body;

      if (!incidentType || !zone || severity === undefined) {
        return res.status(400).json({ message: "incidentType, zone, and severity are required" });
      }

      const severityNum = Math.max(1, Math.min(10, Number(severity)));
      const briefing = await generateBriefing(incidentType, zone, severityNum);

      res.json({
        briefing,
        incidentType,
        zone,
        severity: severityNum,
        timestamp: new Date().toISOString(),
        provider: groq ? "groq" : "openai",
      });
    } catch (err: any) {
      console.error("Game briefing error:", err.message);
      res.status(500).json({ message: "Failed to generate briefing", error: err.message });
    }
  });

  app.post("/api/game/leaderboard", async (req: Request, res: Response) => {
    try {
      const { playerName, score, missionsCompleted, mode } = req.body;

      if (!playerName || score === undefined || !mode) {
        return res.status(400).json({ message: "playerName, score, and mode are required" });
      }

      if (typeof playerName !== "string" || playerName.length > 50) {
        return res.status(400).json({ message: "playerName must be a string under 50 characters" });
      }

      const entry: LeaderboardEntry = {
        playerName: playerName.trim(),
        score: Number(score),
        missionsCompleted: Number(missionsCompleted) || 0,
        mode: mode === "story" ? "story" : "endless",
        timestamp: new Date().toISOString(),
      };

      leaderboard.push(entry);
      leaderboard.sort((a, b) => b.score - a.score);

      if (leaderboard.length > 100) {
        leaderboard.length = 100;
      }

      const rank = leaderboard.findIndex(
        (e) => e.playerName === entry.playerName && e.timestamp === entry.timestamp
      ) + 1;

      res.status(201).json({ entry, rank });
    } catch (err: any) {
      console.error("Leaderboard save error:", err.message);
      res.status(500).json({ message: "Failed to save score", error: err.message });
    }
  });

  app.get("/api/game/leaderboard", async (_req: Request, res: Response) => {
    try {
      const top10 = leaderboard.slice(0, 10);
      res.json({ leaderboard: top10, total: leaderboard.length });
    } catch (err: any) {
      console.error("Leaderboard fetch error:", err.message);
      res.status(500).json({ message: "Failed to fetch leaderboard", error: err.message });
    }
  });
}
