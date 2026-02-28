import type { Express, Request, Response } from "express";

interface ForecastPoint {
  hour: number;
  mean: number;
  min: number;
  max: number;
  p25: number;
  p75: number;
}

interface MitigationEstimate {
  tool: string;
  reduction: number;
  timeToEffect: number;
}

interface ForecastResult {
  curve: ForecastPoint[];
  mitigationEstimates: MitigationEstimate[];
  peakSeverity: number;
  peakHour: number;
  resolutionHour: number | null;
  computeTimeMs: number;
  iterations: number;
  mode: "basic" | "advanced";
}

const SPREAD_FACTORS: Record<string, { baseRate: number; windSensitivity: number; currentSensitivity: number; tempSensitivity: number }> = {
  oil_slick: { baseRate: 3.5, windSensitivity: 1.2, currentSensitivity: 0.8, tempSensitivity: 0.3 },
  oil_sheen: { baseRate: 3.2, windSensitivity: 1.1, currentSensitivity: 0.9, tempSensitivity: 0.3 },
  algae_bloom: { baseRate: 2.8, windSensitivity: 0.4, currentSensitivity: 0.6, tempSensitivity: 1.5 },
  plastic_patch: { baseRate: 1.5, windSensitivity: 0.9, currentSensitivity: 1.1, tempSensitivity: 0.1 },
  sewage_spill: { baseRate: 4.0, windSensitivity: 0.7, currentSensitivity: 1.3, tempSensitivity: 0.8 },
  ghost_gear: { baseRate: 1.8, windSensitivity: 0.6, currentSensitivity: 1.0, tempSensitivity: 0.1 },
  illegal_dumping: { baseRate: 2.0, windSensitivity: 0.5, currentSensitivity: 0.7, tempSensitivity: 0.2 },
  sensor_hack: { baseRate: 2.5, windSensitivity: 0.0, currentSensitivity: 0.0, tempSensitivity: 0.0 },
  data_tamper: { baseRate: 2.0, windSensitivity: 0.0, currentSensitivity: 0.0, tempSensitivity: 0.0 },
  data_tampering: { baseRate: 2.0, windSensitivity: 0.0, currentSensitivity: 0.0, tempSensitivity: 0.0 },
  fake_report: { baseRate: 1.5, windSensitivity: 0.0, currentSensitivity: 0.0, tempSensitivity: 0.0 },
  ddos_attack: { baseRate: 3.0, windSensitivity: 0.0, currentSensitivity: 0.0, tempSensitivity: 0.0 },
  ddos: { baseRate: 3.0, windSensitivity: 0.0, currentSensitivity: 0.0, tempSensitivity: 0.0 },
};

const MITIGATION_TOOLS: Record<string, { label: string; reduction: number; timeToEffect: number }> = {
  drone: { label: "Drone Scan", reduction: 8, timeToEffect: 1 },
  sensor: { label: "Sensor Sweep", reduction: 6, timeToEffect: 1 },
  boat: { label: "Cleanup Boat", reduction: 18, timeToEffect: 3 },
  boom: { label: "Containment Boom", reduction: 22, timeToEffect: 2 },
  volunteers: { label: "Volunteer Teams", reduction: 12, timeToEffect: 4 },
  notify: { label: "City Notification", reduction: 5, timeToEffect: 6 },
  isolate: { label: "Node Isolation", reduction: 25, timeToEffect: 1 },
  audit: { label: "Log Audit", reduction: 10, timeToEffect: 2 },
  patch: { label: "Security Patch", reduction: 20, timeToEffect: 3 },
  reset: { label: "Auth Reset", reduction: 15, timeToEffect: 2 },
};

function gaussianRandom(): number {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function runSimulation(
  incidentType: string,
  severity: number,
  currentSpread: number,
  hours: number,
  iterations: number
): { curves: number[][]; computeTimeMs: number } {
  const start = performance.now();
  const factors = SPREAD_FACTORS[incidentType] || SPREAD_FACTORS.oil_slick;
  const curves: number[][] = [];

  for (let iter = 0; iter < iterations; iter++) {
    const windFactor = 1.0 + gaussianRandom() * 0.3 * factors.windSensitivity;
    const currentFactor = 1.0 + gaussianRandom() * 0.25 * factors.currentSensitivity;
    const tempFactor = 1.0 + gaussianRandom() * 0.2 * factors.tempSensitivity;

    const points: number[] = [];
    let spread = currentSpread;

    for (let h = 0; h < hours; h++) {
      const hourlyWind = windFactor * (1 + gaussianRandom() * 0.1);
      const hourlyCurrent = currentFactor * (1 + gaussianRandom() * 0.08);
      const hourlyTemp = tempFactor * (1 + gaussianRandom() * 0.05);

      const growthRate = factors.baseRate * severity * 0.1 * hourlyWind * hourlyCurrent * hourlyTemp;
      const decay = spread * 0.02 * (1 + h * 0.01);
      spread = Math.max(0, Math.min(100, spread + growthRate - decay + gaussianRandom() * 1.5));
      points.push(spread);
    }
    curves.push(points);
  }

  const computeTimeMs = Math.round((performance.now() - start) * 100) / 100;
  return { curves, computeTimeMs };
}

function aggregateCurves(curves: number[][], hours: number): ForecastPoint[] {
  const result: ForecastPoint[] = [];

  for (let h = 0; h < hours; h++) {
    const values = curves.map(c => c[h]).sort((a, b) => a - b);
    const len = values.length;

    result.push({
      hour: h + 1,
      mean: Math.round(values.reduce((a, b) => a + b, 0) / len * 10) / 10,
      min: Math.round(values[0] * 10) / 10,
      max: Math.round(values[len - 1] * 10) / 10,
      p25: Math.round(values[Math.floor(len * 0.25)] * 10) / 10,
      p75: Math.round(values[Math.floor(len * 0.75)] * 10) / 10,
    });
  }

  return result;
}

export function registerForecastRoutes(app: Express): void {
  app.post("/api/forecast/advanced", (req: Request, res: Response) => {
    try {
      const {
        incidentType,
        severity,
        currentSpread,
        hours = 12,
        mode = "basic",
      } = req.body;

      if (!incidentType || severity === undefined) {
        return res.status(400).json({ message: "incidentType and severity required" });
      }

      const sev = Math.max(1, Math.min(10, Number(severity)));
      const spread = Math.max(0, Math.min(100, Number(currentSpread) || sev * 3));
      const forecastHours = Math.max(4, Math.min(48, Number(hours)));
      const isAdvanced = mode === "advanced";
      const iterations = isAdvanced ? 200 : 30;

      const { curves, computeTimeMs } = runSimulation(
        incidentType,
        sev,
        spread,
        forecastHours,
        iterations
      );

      const curve = aggregateCurves(curves, forecastHours);

      const peakPoint = curve.reduce((max, p) => p.mean > max.mean ? p : max, curve[0]);

      const resolutionPoint = curve.find(p => p.mean < 5 && p.hour > peakPoint.hour);

      const isCyber = ["sensor_hack", "data_tamper", "data_tampering", "fake_report", "ddos_attack", "ddos"].includes(incidentType);
      const toolKeys = isCyber
        ? ["isolate", "audit", "patch", "reset"]
        : ["drone", "sensor", "boat", "boom", "volunteers", "notify"];

      const mitigationEstimates: MitigationEstimate[] = toolKeys
        .filter(k => MITIGATION_TOOLS[k])
        .map(k => {
          const tool = MITIGATION_TOOLS[k];
          return {
            tool: tool.label,
            reduction: Math.round(tool.reduction * (1 + sev * 0.05)),
            timeToEffect: tool.timeToEffect,
          };
        });

      const result: ForecastResult = {
        curve,
        mitigationEstimates,
        peakSeverity: peakPoint.mean,
        peakHour: peakPoint.hour,
        resolutionHour: resolutionPoint?.hour || null,
        computeTimeMs,
        iterations,
        mode: isAdvanced ? "advanced" : "basic",
      };

      res.json(result);
    } catch (err: any) {
      console.error("Forecast error:", err.message);
      res.status(500).json({ message: "Forecast computation failed", error: err.message });
    }
  });
}
