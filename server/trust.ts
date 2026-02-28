import type { Express, Request, Response } from "express";
import { storage } from "./storage";

interface TrustEvent {
  id: string;
  entityType: string;
  entityId: string;
  reason: string;
  severity: "low" | "medium" | "high";
  timestamp: string;
  details: string;
}

const trustTimeline: TrustEvent[] = [];
let eventCounter = 0;

function addEvent(entityType: string, entityId: string, reason: string, severity: "low" | "medium" | "high", details: string) {
  eventCounter++;
  trustTimeline.push({
    id: `evt_${Date.now()}_${eventCounter}`,
    entityType,
    entityId,
    reason,
    severity,
    timestamp: new Date().toISOString(),
    details,
  });
  if (trustTimeline.length > 500) trustTimeline.splice(0, trustTimeline.length - 500);
}

function scoreScan(scan: any): { score: number; label: "trusted" | "warning" | "unverified"; reasons: string[] } {
  let score = 100;
  const reasons: string[] = [];

  if (scan.algaeLevel > 95 || scan.algaeLevel < 0) {
    score -= 30;
    reasons.push("Algae level outside plausible range");
  }
  if (scan.waterQuality > 100 || scan.waterQuality < 0) {
    score -= 25;
    reasons.push("Water quality value out of bounds");
  }
  if (scan.greeneryIndex > 1.0 || scan.greeneryIndex < -1.0) {
    score -= 20;
    reasons.push("NDVI index out of valid range");
  }
  if (scan.temperature !== null && scan.temperature !== undefined) {
    if (scan.temperature > 45 || scan.temperature < -5) {
      score -= 20;
      reasons.push("Temperature reading implausible");
    }
  }
  if (scan.phLevel !== null && scan.phLevel !== undefined) {
    if (scan.phLevel > 14 || scan.phLevel < 0) {
      score -= 15;
      reasons.push("pH level outside valid range");
    }
  }

  const scanTime = new Date(scan.scanDate).getTime();
  const now = Date.now();
  if (scanTime > now + 60000) {
    score -= 25;
    reasons.push("Timestamp in the future");
  }

  if (scan.latitude > 90 || scan.latitude < -90 || scan.longitude > 180 || scan.longitude < -180) {
    score -= 30;
    reasons.push("Coordinates outside valid geographic range");
  }

  score = Math.max(0, Math.min(100, score));
  const label = score >= 75 ? "trusted" : score >= 40 ? "warning" : "unverified";

  if (reasons.length > 0) {
    const severity = score < 40 ? "high" : score < 75 ? "medium" : "low";
    addEvent("scan", scan.id, reasons[0], severity, reasons.join("; "));
  }

  return { score, label, reasons };
}

function scoreAlert(alert: any): { score: number; label: "trusted" | "warning" | "unverified"; reasons: string[] } {
  let score = 100;
  const reasons: string[] = [];

  if (!alert.message || alert.message.trim().length < 5) {
    score -= 20;
    reasons.push("Alert message too short or empty");
  }

  if (!["info", "warning", "critical"].includes(alert.severity)) {
    score -= 15;
    reasons.push("Unknown severity classification");
  }

  if (!alert.scanId) {
    score -= 10;
    reasons.push("No associated scan reference");
  }

  const alertTime = new Date(alert.createdAt).getTime();
  const now = Date.now();
  if (alertTime > now + 60000) {
    score -= 25;
    reasons.push("Alert timestamp in the future");
  }

  score = Math.max(0, Math.min(100, score));
  const label = score >= 75 ? "trusted" : score >= 40 ? "warning" : "unverified";

  if (reasons.length > 0) {
    const severity = score < 40 ? "high" : score < 75 ? "medium" : "low";
    addEvent("alert", alert.id, reasons[0], severity, reasons.join("; "));
  }

  return { score, label, reasons };
}

function scoreIncident(incident: any): { score: number; label: "trusted" | "warning" | "unverified"; reasons: string[] } {
  let score = 100;
  const reasons: string[] = [];

  if (incident.severity > 10 || incident.severity < 1) {
    score -= 20;
    reasons.push("Severity outside expected range");
  }

  if (incident.multiplier > 5) {
    score -= 15;
    reasons.push("Unusually high reward multiplier");
  }

  if (incident.timeLeft <= 0 && !incident.resolved && !incident.claimed) {
    score -= 10;
    reasons.push("Expired but not cleaned up");
  }

  if (incident.isCyber && incident.severity >= 9) {
    score -= 5;
    reasons.push("High-severity cyber threat requires verification");
  }

  score = Math.max(0, Math.min(100, score));
  const label = score >= 75 ? "trusted" : score >= 40 ? "warning" : "unverified";

  if (reasons.length > 0) {
    const severity = score < 40 ? "high" : score < 75 ? "medium" : "low";
    addEvent("incident", incident.id, reasons[0], severity, reasons.join("; "));
  }

  return { score, label, reasons };
}

export function registerTrustRoutes(app: Express): void {
  app.get("/api/trust/score/:type/:id", async (req: Request, res: Response) => {
    const type = req.params.type as string;
    const id = req.params.id as string;

    try {
      if (type === "scan") {
        const scan = await storage.getScan(id);
        if (!scan) return res.status(404).json({ message: "Scan not found" });
        return res.json(scoreScan(scan));
      }

      if (type === "alert") {
        const allAlerts = await storage.getAlerts();
        const alert = allAlerts.find(a => a.id === id);
        if (!alert) return res.status(404).json({ message: "Alert not found" });
        return res.json(scoreAlert(alert));
      }

      if (type === "incident") {
        return res.json(scoreIncident({ id, severity: 5, multiplier: 1, timeLeft: 30, resolved: false, claimed: false, isCyber: false }));
      }

      return res.status(400).json({ message: "Unknown entity type. Use scan, alert, or incident." });
    } catch (err: any) {
      res.status(500).json({ message: "Trust scoring failed", error: err.message });
    }
  });

  app.post("/api/trust/score-batch", async (req: Request, res: Response) => {
    const { items } = req.body;
    if (!items || !Array.isArray(items)) {
      return res.status(400).json({ message: "items array required" });
    }

    const results: Record<string, any> = {};
    for (const item of items) {
      if (item.type === "scan") {
        results[item.id] = scoreScan(item.data);
      } else if (item.type === "alert") {
        results[item.id] = scoreAlert(item.data);
      } else if (item.type === "incident") {
        results[item.id] = scoreIncident(item.data);
      }
    }
    res.json(results);
  });

  app.get("/api/trust/timeline", (_req: Request, res: Response) => {
    const sorted = [...trustTimeline].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    res.json({
      events: sorted.slice(0, 100),
      totalEvents: trustTimeline.length,
      summary: {
        high: trustTimeline.filter(e => e.severity === "high").length,
        medium: trustTimeline.filter(e => e.severity === "medium").length,
        low: trustTimeline.filter(e => e.severity === "low").length,
      },
    });
  });
}
