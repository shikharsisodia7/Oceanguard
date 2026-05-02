import OpenAI from "openai";
import type { Express, Request, Response } from "express";
import { textToSpeechBuffer } from "./elevenlabs";
import { aiRateLimit, voiceRateLimit, requireApiKey } from "./rateLimiter";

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

interface TopDetection {
  type: string;
  confidence: number;
}

interface MissionData {
  zone: string;
  detectionsCount: number;
  detectionTypes: string[];
  topDetections: TopDetection[];
  routeLength: number;
  duration: number;
  scanCoverage: number;
  batteryUsed: number;
}

async function generateMissionReport(mission: MissionData): Promise<string> {
  const typeCounts = mission.detectionTypes.reduce((acc: Record<string, number>, t) => {
    acc[t] = (acc[t] || 0) + 1;
    return acc;
  }, {});

  const routeMeters = mission.routeLength;

  const prompt = `You are an OceanGuard drone mission report AI. Generate a professional mission debrief report based on the following data:

Zone: ${mission.zone}
Route Length: ${routeMeters} meters
Duration: ${Math.floor(mission.duration / 60)} minutes ${Math.floor(mission.duration % 60)} seconds
Total Detections: ${mission.detectionsCount}
Detection Breakdown: ${Object.entries(typeCounts).map(([k, v]) => `${k}: ${v}`).join(", ") || "None"}
Top Detections: ${mission.topDetections.map((d, i) => `${i + 1}. ${d.type} (${d.confidence}% confidence)`).join("; ") || "None"}
Scan Coverage: ${mission.scanCoverage.toFixed(0)}%
Battery Used: ${mission.batteryUsed.toFixed(0)}%

Include:
1. Executive summary (2-3 sentences)
2. Key findings with specific data references
3. Estimated pollution level (Low/Moderate/High/Critical) based on detections
4. 3 recommended follow-up actions
5. Overall mission assessment

Keep the tone professional and technical, like a real drone operations report. Do not use emojis. Use markdown formatting.`;

  const messages: OpenAI.ChatCompletionMessageParam[] = [
    { role: "system", content: "You are an OceanGuard drone operations AI analyst. Generate concise, data-driven mission reports." },
    { role: "user", content: prompt },
  ];

  if (groq) {
    try {
      const response = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages,
        max_tokens: 800,
        temperature: 0.6,
      });
      const content = response.choices[0]?.message?.content;
      if (content) return content;
    } catch (err) {
      console.error("Groq drone report error, falling back to OpenAI:", err);
    }
  }

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages,
    max_tokens: 800,
    temperature: 0.6,
  });

  return response.choices[0]?.message?.content || "Unable to generate mission report. Manual review required.";
}

export function registerDroneRoutes(app: Express): void {
  app.post("/api/drone/report", requireApiKey, aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { zone, detectionsCount, detectionTypes, topDetections, routeLength, duration, scanCoverage, batteryUsed } = req.body;

      if (!zone) {
        return res.status(400).json({ message: "zone is required" });
      }

      const missionData: MissionData = {
        zone: zone || "Unknown",
        detectionsCount: Number(detectionsCount) || 0,
        detectionTypes: Array.isArray(detectionTypes) ? detectionTypes : [],
        topDetections: Array.isArray(topDetections) ? topDetections : [],
        routeLength: Number(routeLength) || 0,
        duration: Number(duration) || 0,
        scanCoverage: Number(scanCoverage) || 0,
        batteryUsed: Number(batteryUsed) || 0,
      };

      const report = await generateMissionReport(missionData);

      res.json({
        report,
        zone: missionData.zone,
        totalDetections: missionData.detectionsCount,
        duration: missionData.duration,
        routeLength: missionData.routeLength,
        timestamp: new Date().toISOString(),
        provider: groq ? "groq" : "openai",
      });
    } catch (err: any) {
      console.error("Drone report generation error:", err.message);
      res.status(500).json({ message: "Failed to generate mission report", error: err.message });
    }
  });

  app.post("/api/drone/voice-report", requireApiKey, voiceRateLimit, async (req: Request, res: Response) => {
    try {
      const { text } = req.body;

      if (!text || typeof text !== "string") {
        return res.status(400).json({ message: "text is required" });
      }

      const truncated = text.slice(0, 2000);
      const audioBuffer = await textToSpeechBuffer(truncated);
      const base64Audio = audioBuffer.toString("base64");

      res.json({
        audio: base64Audio,
        format: "audio/mpeg",
        textLength: truncated.length,
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error("Drone voice report error:", err.message);
      res.status(500).json({ message: "Failed to generate voice report", error: err.message });
    }
  });
}
