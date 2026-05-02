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

const POLLUTION_TYPES = [
  "oil_sheen",
  "algae_bloom",
  "plastic_patch",
  "sewage_spill",
  "ghost_gear",
] as const;

const CYBER_TYPES = [
  "sensor_hack",
  "data_tampering",
  "fake_report",
  "ddos",
] as const;

type PollutionType = (typeof POLLUTION_TYPES)[number];
type CyberType = (typeof CYBER_TYPES)[number];
type IncidentType = PollutionType | CyberType;

const ZONES = [
  "Zone A - Pier 39",
  "Zone B - Ocean Beach",
  "Zone C - Alcatraz Sector",
  "Zone D - Golden Gate",
  "Zone E - Half Moon Bay",
  "Zone F - Point Reyes",
  "Zone G - Marin Headlands",
  "Zone H - Pacifica Coast",
];

const RANK_TIERS = [
  { name: "Harbor Rookie", minXp: 0 },
  { name: "Reef Ranger", minXp: 500 },
  { name: "Tidal Strategist", minXp: 1500 },
  { name: "Coastline Captain", minXp: 3500 },
  { name: "Guardian Elite", minXp: 7000 },
  { name: "Ocean Apex", minXp: 15000 },
];

interface Incident {
  id: string;
  type: IncidentType;
  category: "pollution" | "cyber";
  zone: string;
  severity: number;
  description: string;
  rewardMultiplier: number;
  createdAt: string;
  expiresAt: string;
  claimedBy: string | null;
  claimedAt: string | null;
  resolvedAt: string | null;
  status: "active" | "claimed" | "resolved" | "expired";
  isCrisisStorm: boolean;
}

interface Resolution {
  incidentId: string;
  toolsUsed: string[];
  timeTaken: number;
  score: number;
  speedBonus: number;
  accuracyBonus: number;
  comboBonus: number;
  streakMultiplier: number;
  totalScore: number;
  impactStats: {
    wildlifeSaved: number;
    beachDaysPreserved: number;
    carbonOffset: number;
    plasticRemoved: number;
  };
}

interface LeaderboardEntry {
  playerName: string;
  totalScore: number;
  incidentsResolved: number;
  longestStreak: number;
  rank: string;
  xp: number;
  timestamp: string;
}

interface DailyMission {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  reward: number;
  completed: boolean;
}

const incidents: Map<string, Incident> = new Map();
const leaderboard: LeaderboardEntry[] = [];
let incidentCounter = 0;
let streakCount = 0;
let lastResolveTime = 0;
let totalXp = 0;
let totalResolved = 0;
let longestStreak = 0;
let dailyMissions: DailyMission[] = [];
let dailyMissionsDate = "";
let generatorInterval: ReturnType<typeof setInterval> | null = null;
let crisisStormActive = false;
let demoMode = false;

const OPTIMAL_TOOLS: Record<IncidentType, string[]> = {
  oil_sheen: ["Deploy Drone Scan", "Dispatch Cleanup Boat", "Place Containment Boom", "Confirm Containment"],
  algae_bloom: ["Run Sensor Sweep", "Alert Volunteers", "Notify City", "Check Water Quality"],
  plastic_patch: ["Deploy Drone Scan", "Dispatch Cleanup Boat", "Alert Volunteers", "Confirm Containment"],
  sewage_spill: ["Run Sensor Sweep", "Place Containment Boom", "Notify City", "Check Water Quality"],
  ghost_gear: ["Deploy Drone Scan", "Dispatch Cleanup Boat", "Alert Volunteers", "Confirm Containment"],
  sensor_hack: ["Isolate Node", "Deploy Patch", "Reset Authentication", "Audit Logs"],
  data_tampering: ["Audit Logs", "Isolate Node", "Deploy Patch", "Reset Authentication"],
  fake_report: ["Audit Logs", "Isolate Node", "Reset Authentication", "Deploy Patch"],
  ddos: ["Isolate Node", "Deploy Patch", "Reset Authentication", "Audit Logs"],
};

function generateId(): string {
  incidentCounter++;
  return `inc_${Date.now()}_${incidentCounter}`;
}

function randomItem<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function createIncident(isCrisisStorm = false): Incident {
  const isCyber = Math.random() < 0.3;
  const type: IncidentType = isCyber
    ? randomItem(CYBER_TYPES)
    : randomItem(POLLUTION_TYPES);
  const category = isCyber ? "cyber" : "pollution";
  const severity = Math.floor(Math.random() * 8) + (isCrisisStorm ? 3 : 1);
  const clampedSeverity = Math.min(10, severity);
  const zone = randomItem(ZONES);

  const descriptions: Record<IncidentType, string> = {
    oil_sheen: `Oil sheen detected on surface waters in ${zone}. Estimated spread: ${(Math.random() * 500 + 100).toFixed(0)}m radius.`,
    algae_bloom: `Harmful algal bloom forming in ${zone}. Chlorophyll-a levels elevated ${(Math.random() * 300 + 50).toFixed(0)}% above normal.`,
    plastic_patch: `Concentrated plastic debris field spotted in ${zone}. Estimated ${(Math.random() * 200 + 20).toFixed(0)}kg floating waste.`,
    sewage_spill: `Untreated sewage discharge detected in ${zone}. Bacterial counts exceeding safe limits by ${(Math.random() * 10 + 2).toFixed(1)}x.`,
    ghost_gear: `Abandoned fishing gear entangling marine life in ${zone}. ${Math.floor(Math.random() * 8 + 1)} species at risk.`,
    sensor_hack: `Unauthorized access to ocean monitoring sensors in ${zone}. ${Math.floor(Math.random() * 5 + 1)} nodes compromised.`,
    data_tampering: `Data integrity breach detected in ${zone} monitoring feeds. Historical records modified.`,
    fake_report: `Suspicious cleanup report submitted for ${zone}. Anomalous patterns detected in verification data.`,
    ddos: `Distributed denial-of-service attack targeting ${zone} sensor network. ${Math.floor(Math.random() * 80 + 20)}% capacity degraded.`,
  };

  const now = Date.now();
  const ttl = isCrisisStorm ? 45000 : (Math.random() * 30000 + 30000);

  return {
    id: generateId(),
    type,
    category: category as "pollution" | "cyber",
    zone,
    severity: clampedSeverity,
    description: descriptions[type],
    rewardMultiplier: isCrisisStorm ? 2.0 : 1.0 + (clampedSeverity - 1) * 0.1,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + ttl).toISOString(),
    claimedBy: null,
    claimedAt: null,
    resolvedAt: null,
    status: "active",
    isCrisisStorm,
  };
}

function expireOldIncidents(): void {
  const now = Date.now();
  const entries = Array.from(incidents.entries());
  for (const [id, incident] of entries) {
    if (incident.status === "active" && new Date(incident.expiresAt).getTime() < now) {
      incident.status = "expired";
    }
    if (
      (incident.status === "expired" || incident.status === "resolved") &&
      now - new Date(incident.createdAt).getTime() > 300000
    ) {
      incidents.delete(id);
    }
  }
}

function spawnIncidents(): void {
  expireOldIncidents();
  const activeCount = Array.from(incidents.values()).filter(
    (i) => i.status === "active" || i.status === "claimed"
  ).length;

  if (activeCount < 3) {
    const inc = createIncident(false);
    incidents.set(inc.id, inc);
  }
}

function triggerCrisisStorm(): void {
  crisisStormActive = true;
  const count = Math.floor(Math.random() * 3) + 3;
  for (let i = 0; i < count; i++) {
    const inc = createIncident(true);
    incidents.set(inc.id, inc);
  }
  setTimeout(() => {
    crisisStormActive = false;
  }, 60000);
}

function startIncidentGenerator(): void {
  if (generatorInterval) return;
  spawnIncidents();
  generatorInterval = setInterval(() => {
    spawnIncidents();
    if (!crisisStormActive && Math.random() < 0.08) {
      triggerCrisisStorm();
    }
  }, demoMode ? 8000 : 35000);
}

function calculateScore(
  incident: Incident,
  toolsUsed: string[],
  timeTaken: number
): Resolution {
  const maxTime = 60;
  const speedRatio = Math.max(0, 1 - timeTaken / maxTime);
  const speedBonus = Math.round(speedRatio * 200);

  const optimal = OPTIMAL_TOOLS[incident.type] || [];
  const matchCount = toolsUsed.filter((t) => optimal.includes(t)).length;
  const accuracyRatio = optimal.length > 0 ? matchCount / Math.min(toolsUsed.length, optimal.length) : 0.5;
  const accuracyBonus = Math.round(accuracyRatio * 300);

  const now = Date.now();
  const timeSinceLastResolve = now - lastResolveTime;
  if (timeSinceLastResolve < 120000 && lastResolveTime > 0) {
    streakCount++;
  } else if (lastResolveTime > 0) {
    streakCount = 1;
  } else {
    streakCount = 1;
  }
  lastResolveTime = now;
  if (streakCount > longestStreak) longestStreak = streakCount;

  let streakMultiplier = 1.0;
  if (streakCount >= 8) streakMultiplier = 2.0;
  else if (streakCount >= 5) streakMultiplier = 1.5;
  else if (streakCount >= 3) streakMultiplier = 1.2;

  const comboBonus = Math.round((streakCount - 1) * 50);
  const baseScore = 100 + speedBonus + accuracyBonus + comboBonus;
  const totalScore = Math.round(baseScore * incident.rewardMultiplier * streakMultiplier);

  totalXp += totalScore;
  totalResolved++;

  const impactStats = {
    wildlifeSaved: Math.round(incident.severity * (Math.random() * 5 + 2)),
    beachDaysPreserved: Math.round(incident.severity * (Math.random() * 3 + 1)),
    carbonOffset: Math.round(incident.severity * (Math.random() * 50 + 10)),
    plasticRemoved: incident.category === "pollution"
      ? Math.round(incident.severity * (Math.random() * 20 + 5))
      : 0,
  };

  updateMissionProgress("incidents_resolved", 1);
  if (accuracyRatio >= 0.8) updateMissionProgress("perfect_matches", 1);
  updateMissionProgress("streak", streakCount);

  return {
    incidentId: incident.id,
    toolsUsed,
    timeTaken,
    score: baseScore,
    speedBonus,
    accuracyBonus,
    comboBonus,
    streakMultiplier,
    totalScore,
    impactStats,
  };
}

function getRank(xp: number): { name: string; currentXp: number; nextXp: number; progress: number } {
  let current = RANK_TIERS[0];
  let next = RANK_TIERS[1] || RANK_TIERS[0];
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (xp >= RANK_TIERS[i].minXp) {
      current = RANK_TIERS[i];
      next = RANK_TIERS[i + 1] || RANK_TIERS[i];
      break;
    }
  }
  const range = next.minXp - current.minXp;
  const progress = range > 0 ? Math.min(1, (xp - current.minXp) / range) : 1;
  return { name: current.name, currentXp: current.minXp, nextXp: next.minXp, progress };
}

function generateDailyMissions(): DailyMission[] {
  const today = new Date().toISOString().split("T")[0];
  if (dailyMissionsDate === today && dailyMissions.length > 0) return dailyMissions;
  dailyMissionsDate = today;
  dailyMissions = [
    {
      id: "handle_5",
      title: "Handle 5 incidents",
      description: "Resolve 5 incidents of any type",
      target: 5,
      progress: 0,
      reward: 500,
      completed: false,
    },
    {
      id: "perfect_3",
      title: "Get 3 perfect matches",
      description: "Use optimal tools for 3 incidents",
      target: 3,
      progress: 0,
      reward: 750,
      completed: false,
    },
    {
      id: "streak_4",
      title: "Maintain 4-win streak",
      description: "Resolve 4 incidents in a row without losing streak",
      target: 4,
      progress: 0,
      reward: 1000,
      completed: false,
    },
  ];
  return dailyMissions;
}

function updateMissionProgress(type: string, value: number): void {
  generateDailyMissions();
  for (const mission of dailyMissions) {
    if (type === "incidents_resolved" && mission.id === "handle_5") {
      mission.progress = Math.min(mission.target, mission.progress + value);
      if (mission.progress >= mission.target && !mission.completed) {
        mission.completed = true;
        totalXp += mission.reward;
      }
    }
    if (type === "perfect_matches" && mission.id === "perfect_3") {
      mission.progress = Math.min(mission.target, mission.progress + value);
      if (mission.progress >= mission.target && !mission.completed) {
        mission.completed = true;
        totalXp += mission.reward;
      }
    }
    if (type === "streak" && mission.id === "streak_4") {
      mission.progress = Math.max(mission.progress, value);
      if (mission.progress >= mission.target && !mission.completed) {
        mission.completed = true;
        totalXp += mission.reward;
      }
    }
  }
}

async function generateBriefing(
  incidentType: string,
  zone: string,
  severity: number,
  windSpeed?: number,
  currentDirection?: string
): Promise<{
  briefing: string;
  predictedSpread: string;
  recommendedStrategy: string;
  publicMessaging: string;
  confidence: number;
}> {
  const isCyber = CYBER_TYPES.includes(incidentType as CyberType);
  const prompt = isCyber
    ? `You are OceanGuard's cybersecurity AI. Generate a tactical cyber threat briefing.

Threat Type: ${incidentType.replace(/_/g, " ")}
Zone: ${zone}
Severity: ${severity}/10

Respond in JSON with these fields:
- briefing: 3-4 sentence situation overview
- predictedSpread: how the threat could escalate
- recommendedStrategy: step-by-step response plan
- publicMessaging: draft public statement
- confidence: number 0-100

Return only valid JSON, no markdown.`
    : `You are OceanGuard's emergency ocean AI. Generate a tactical environmental incident briefing.

Incident Type: ${incidentType.replace(/_/g, " ")}
Zone: ${zone}
Severity: ${severity}/10
Wind Speed: ${windSpeed || Math.floor(Math.random() * 25 + 5)} knots
Current Direction: ${currentDirection || ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.floor(Math.random() * 8)]}

Respond in JSON with these fields:
- briefing: 3-4 sentence situation overview
- predictedSpread: spread prediction with timeline
- recommendedStrategy: step-by-step response plan
- publicMessaging: draft public statement
- confidence: number 0-100

Return only valid JSON, no markdown.`;

  const messages: OpenAI.ChatCompletionMessageParam[] = [
    { role: "system", content: "You are an emergency response AI. Always respond with valid JSON only." },
    { role: "user", content: prompt },
  ];

  let content: string | null = null;

  if (groq) {
    try {
      const response = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages,
        max_tokens: 512,
        temperature: 0.7,
      });
      content = response.choices[0]?.message?.content || null;
    } catch (err) {
      console.error("Groq briefing error, falling back to OpenAI:", err);
    }
  }

  if (!content) {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages,
      max_tokens: 512,
      temperature: 0.7,
    });
    content = response.choices[0]?.message?.content || null;
  }

  try {
    const cleaned = (content || "").replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(cleaned);
    return {
      briefing: parsed.briefing || "Unable to generate briefing.",
      predictedSpread: parsed.predictedSpread || "Analysis pending.",
      recommendedStrategy: parsed.recommendedStrategy || "Follow standard protocols.",
      publicMessaging: parsed.publicMessaging || "Authorities are investigating.",
      confidence: typeof parsed.confidence === "number" ? parsed.confidence : 75,
    };
  } catch {
    return {
      briefing: content || "Unable to generate briefing. Proceed with standard protocols.",
      predictedSpread: "Spread analysis unavailable.",
      recommendedStrategy: "Deploy assessment team and follow standard response procedures.",
      publicMessaging: "Environmental authorities are investigating the reported incident.",
      confidence: 60,
    };
  }
}

export function registerLiveOpsRoutes(app: Express): void {
  startIncidentGenerator();

  app.get("/api/liveops/incidents", (_req: Request, res: Response) => {
    expireOldIncidents();
    const active = Array.from(incidents.values())
      .filter((i) => i.status === "active" || i.status === "claimed")
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json({
      incidents: active,
      crisisStormActive,
      threatLevel: active.length >= 6 ? "Red" : active.length >= 4 ? "Orange" : active.length >= 2 ? "Yellow" : "Green",
      totalXp,
      rank: getRank(totalXp),
      streakCount,
      streakMultiplier: streakCount >= 8 ? 2.0 : streakCount >= 5 ? 1.5 : streakCount >= 3 ? 1.2 : 1.0,
    });
  });

  app.post("/api/liveops/claim/:id", (req: Request, res: Response) => {
    const incident = incidents.get(req.params.id as string);
    if (!incident) return res.status(404).json({ message: "Incident not found" });
    if (incident.status !== "active") return res.status(400).json({ message: "Incident not available" });

    incident.status = "claimed";
    incident.claimedBy = "player";
    incident.claimedAt = new Date().toISOString();

    const optimalTools = OPTIMAL_TOOLS[incident.type] || [];

    res.json({
      incident,
      optimalToolHints: incident.category === "pollution"
        ? ["Deploy Drone Scan", "Run Sensor Sweep", "Dispatch Cleanup Boat", "Place Containment Boom", "Alert Volunteers", "Notify City", "Confirm Containment", "Check Water Quality"]
        : ["Isolate Node", "Deploy Patch", "Reset Authentication", "Audit Logs"],
    });
  });

  app.post("/api/liveops/resolve/:id", (req: Request, res: Response) => {
    const incident = incidents.get(req.params.id as string);
    if (!incident) return res.status(404).json({ message: "Incident not found" });
    if (incident.status !== "claimed") return res.status(400).json({ message: "Incident not claimed" });

    const { toolsUsed, timeTaken } = req.body;
    if (!toolsUsed || !Array.isArray(toolsUsed)) {
      return res.status(400).json({ message: "toolsUsed array required" });
    }

    incident.status = "resolved";
    incident.resolvedAt = new Date().toISOString();

    const resolution = calculateScore(incident, toolsUsed, timeTaken || 30);

    res.json({
      resolution,
      rank: getRank(totalXp),
      totalXp,
      totalResolved,
      streakCount,
      longestStreak,
    });
  });

  app.post("/api/liveops/briefing", requireApiKey, aiRateLimit, async (req: Request, res: Response) => {
    try {
      const { incidentType, zone, severity, windSpeed, currentDirection } = req.body;
      if (!incidentType || !zone || severity === undefined) {
        return res.status(400).json({ message: "incidentType, zone, and severity required" });
      }

      const result = await generateBriefing(
        incidentType,
        zone,
        Math.max(1, Math.min(10, Number(severity))),
        windSpeed,
        currentDirection
      );

      res.json({
        ...result,
        incidentType,
        zone,
        severity: Number(severity),
        timestamp: new Date().toISOString(),
        provider: groq ? "groq" : "openai",
      });
    } catch (err: any) {
      console.error("LiveOps briefing error:", err.message);
      res.status(500).json({ message: "Failed to generate briefing", error: err.message });
    }
  });

  app.post("/api/liveops/voice-alert", requireApiKey, voiceRateLimit, async (req: Request, res: Response) => {
    try {
      const { text } = req.body;
      if (!text || typeof text !== "string") {
        return res.status(400).json({ message: "text is required" });
      }

      const truncated = text.slice(0, 500);
      const audioBuffer = await textToSpeechBuffer(truncated);
      const base64 = audioBuffer.toString("base64");

      res.json({
        audio: base64,
        format: "audio/mpeg",
        textLength: truncated.length,
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error("LiveOps voice alert error:", err.message);
      res.status(500).json({ message: "Voice alert generation failed", error: err.message });
    }
  });

  app.get("/api/liveops/leaderboard", (_req: Request, res: Response) => {
    const enriched = leaderboard
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, 20)
      .map((entry, index) => ({
        ...entry,
        position: index + 1,
        rank: getRank(entry.xp).name,
      }));

    const playerEntry = {
      playerName: "You",
      totalScore: totalXp,
      incidentsResolved: totalResolved,
      longestStreak,
      rank: getRank(totalXp).name,
      xp: totalXp,
    };

    res.json({ leaderboard: enriched, player: playerEntry, rankTiers: RANK_TIERS });
  });

  app.post("/api/liveops/leaderboard", (req: Request, res: Response) => {
    const { playerName } = req.body;
    if (!playerName || typeof playerName !== "string") {
      return res.status(400).json({ message: "playerName required" });
    }

    const entry: LeaderboardEntry = {
      playerName: playerName.trim().slice(0, 50),
      totalScore: totalXp,
      incidentsResolved: totalResolved,
      longestStreak,
      rank: getRank(totalXp).name,
      xp: totalXp,
      timestamp: new Date().toISOString(),
    };

    const existing = leaderboard.findIndex((e) => e.playerName === entry.playerName);
    if (existing >= 0) {
      leaderboard[existing] = entry;
    } else {
      leaderboard.push(entry);
    }
    leaderboard.sort((a, b) => b.totalScore - a.totalScore);
    if (leaderboard.length > 100) leaderboard.length = 100;

    const position = leaderboard.findIndex((e) => e.playerName === entry.playerName) + 1;
    res.json({ entry, position });
  });

  app.get("/api/liveops/missions", (_req: Request, res: Response) => {
    const missions = generateDailyMissions();
    res.json({
      missions,
      date: dailyMissionsDate,
      totalXp,
      rank: getRank(totalXp),
    });
  });

  app.post("/api/liveops/demo-mode", (req: Request, res: Response) => {
    demoMode = !!req.body.enabled;
    if (generatorInterval) {
      clearInterval(generatorInterval);
      generatorInterval = null;
    }
    startIncidentGenerator();
    if (demoMode) {
      for (let i = 0; i < 3; i++) {
        const inc = createIncident(false);
        incidents.set(inc.id, inc);
      }
    }
    res.json({ demoMode, message: demoMode ? "Demo mode enabled - incidents spawn faster" : "Demo mode disabled" });
  });

  app.post("/api/liveops/crisis-storm", (_req: Request, res: Response) => {
    triggerCrisisStorm();
    res.json({ crisisStormActive: true, message: "Crisis Storm triggered!" });
  });
}
