import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ShieldCheck, ShieldAlert, ShieldQuestion } from "lucide-react";

interface TrustResult {
  score: number;
  label: "trusted" | "warning" | "unverified";
  reasons: string[];
}

const TRUST_CONFIG = {
  trusted: {
    icon: ShieldCheck,
    badgeClass: "text-green-600 border-green-500/40 bg-green-500/10 dark:text-green-400 dark:border-green-400/30 dark:bg-green-400/10",
    text: "Trusted",
  },
  warning: {
    icon: ShieldAlert,
    badgeClass: "text-yellow-600 border-yellow-500/40 bg-yellow-500/10 dark:text-yellow-400 dark:border-yellow-400/30 dark:bg-yellow-400/10",
    text: "Warning",
  },
  unverified: {
    icon: ShieldQuestion,
    badgeClass: "text-red-600 border-red-500/40 bg-red-500/10 dark:text-red-400 dark:border-red-400/30 dark:bg-red-400/10",
    text: "Unverified",
  },
};

interface TrustBadgeProps {
  entityType: "scan" | "alert" | "incident";
  entityId: string;
  entityData?: any;
  compact?: boolean;
}

function computeLocalTrust(entityType: string, data: any): TrustResult {
  if (entityType === "scan" && data) {
    let score = 100;
    const reasons: string[] = [];
    if (data.algaeLevel > 95 || data.algaeLevel < 0) { score -= 30; reasons.push("Algae level outside plausible range"); }
    if (data.waterQuality > 100 || data.waterQuality < 0) { score -= 25; reasons.push("Water quality value out of bounds"); }
    if (data.greeneryIndex > 1.0 || data.greeneryIndex < -1.0) { score -= 20; reasons.push("NDVI index out of valid range"); }
    if (data.temperature !== null && data.temperature !== undefined && (data.temperature > 45 || data.temperature < -5)) { score -= 20; reasons.push("Temperature reading implausible"); }
    const scanTime = new Date(data.scanDate).getTime();
    if (scanTime > Date.now() + 60000) { score -= 25; reasons.push("Timestamp in the future"); }
    score = Math.max(0, Math.min(100, score));
    const label = score >= 75 ? "trusted" : score >= 40 ? "warning" : "unverified";
    return { score, label, reasons };
  }

  if (entityType === "alert" && data) {
    let score = 100;
    const reasons: string[] = [];
    if (!data.message || data.message.trim().length < 5) { score -= 20; reasons.push("Alert message too short"); }
    if (!data.scanId) { score -= 10; reasons.push("No associated scan reference"); }
    const alertTime = new Date(data.createdAt).getTime();
    if (alertTime > Date.now() + 60000) { score -= 25; reasons.push("Timestamp in the future"); }
    score = Math.max(0, Math.min(100, score));
    const label = score >= 75 ? "trusted" : score >= 40 ? "warning" : "unverified";
    return { score, label, reasons };
  }

  if (entityType === "incident" && data) {
    let score = 100;
    const reasons: string[] = [];
    if (data.severity > 10 || data.severity < 1) { score -= 20; reasons.push("Severity outside expected range"); }
    if (data.multiplier > 5) { score -= 15; reasons.push("Unusually high multiplier"); }
    if (data.isCyber && data.severity >= 9) { score -= 5; reasons.push("High-severity cyber threat"); }
    score = Math.max(0, Math.min(100, score));
    const label = score >= 75 ? "trusted" : score >= 40 ? "warning" : "unverified";
    return { score, label, reasons };
  }

  return { score: 100, label: "trusted", reasons: [] };
}

export function TrustBadge({ entityType, entityId, entityData, compact = false }: TrustBadgeProps) {
  const [trust, setTrust] = useState<TrustResult | null>(null);

  useEffect(() => {
    if (entityData) {
      setTrust(computeLocalTrust(entityType, entityData));
    } else {
      fetch(`/api/trust/score/${entityType}/${entityId}`)
        .then(r => r.ok ? r.json() : null)
        .then(data => { if (data) setTrust(data); })
        .catch(() => {});
    }
  }, [entityType, entityId, entityData]);

  if (!trust) return null;

  const config = TRUST_CONFIG[trust.label];
  const Icon = config.icon;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          className={`inline-flex items-center rounded-md border whitespace-nowrap font-semibold ${config.badgeClass} ${compact ? "text-[8px] px-1 py-0 gap-0.5" : "text-[9px] px-1.5 py-0 gap-1"}`}
          data-testid={`trust-badge-${entityType}-${entityId}`}
        >
          <Icon className={compact ? "h-2.5 w-2.5" : "h-3 w-3"} />
          {!compact && config.text}
        </div>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-[240px]">
        <div className="space-y-1">
          <p className="text-xs font-semibold">CrowdStrike Trust Score: {trust.score}/100</p>
          {trust.reasons.length > 0 ? (
            <ul className="text-xs text-muted-foreground space-y-0.5">
              {trust.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted-foreground">All checks passed</p>
          )}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
