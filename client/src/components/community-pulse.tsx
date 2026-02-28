import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { MapPin, TrendingUp, Activity } from "lucide-react";

interface IncidentRecord {
  type: string;
  zone: string;
  resolved: boolean;
}

interface CommunityPulseProps {
  incidents: IncidentRecord[];
}

const INCIDENT_LABELS: Record<string, string> = {
  oil_sheen: "Oil Sheen",
  algae_bloom: "Algae Bloom",
  plastic_patch: "Microplastics",
  sewage_spill: "Sewage Spill",
  ghost_gear: "Ghost Gear",
  sensor_hack: "Sensor Hack",
  data_tamper: "Data Tamper",
  fake_report: "Fake Report",
  ddos_attack: "DDoS Attack",
};

const INCIDENT_COLORS: Record<string, string> = {
  oil_sheen: "#1e293b",
  algae_bloom: "#16a34a",
  plastic_patch: "#d97706",
  sewage_spill: "#92400e",
  ghost_gear: "#4f46e5",
  sensor_hack: "#dc2626",
  data_tamper: "#9333ea",
  fake_report: "#e11d48",
  ddos_attack: "#b91c1c",
};

export function CommunityPulse({ incidents }: CommunityPulseProps) {
  const regionStats = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const inc of incidents) {
      counts[inc.zone] = (counts[inc.zone] || 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [incidents]);

  const trendingTypes = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const inc of incidents) {
      counts[inc.type] = (counts[inc.type] || 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [incidents]);

  const maxRegionCount = regionStats.length > 0 ? regionStats[0][1] : 1;
  const maxTypeCount = trendingTypes.length > 0 ? trendingTypes[0][1] : 1;
  const resolvedCount = incidents.filter(i => i.resolved).length;
  const resolveRate = incidents.length > 0 ? Math.round((resolvedCount / incidents.length) * 100) : 0;

  return (
    <Card className="p-3" data-testid="community-pulse">
      <div className="flex items-center gap-2 mb-3">
        <Activity className="h-3.5 w-3.5 text-primary" />
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Community Pulse</h3>
        <Badge variant="outline" className="text-[9px] ml-auto">
          {resolveRate}% resolved
        </Badge>
      </div>

      {regionStats.length > 0 && (
        <div className="mb-3">
          <div className="flex items-center gap-1 mb-1.5">
            <MapPin className="h-3 w-3 text-muted-foreground" />
            <span className="text-[10px] font-semibold text-muted-foreground uppercase">Top Regions</span>
          </div>
          <div className="space-y-1.5">
            {regionStats.map(([zone, count]) => (
              <div key={zone} className="flex items-center gap-2">
                <span className="text-[11px] text-foreground w-24 truncate">{zone}</span>
                <Progress value={(count / maxRegionCount) * 100} className="h-1 flex-1" />
                <span className="text-[10px] text-muted-foreground font-mono w-4 text-right">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {trendingTypes.length > 0 && (
        <div>
          <div className="flex items-center gap-1 mb-1.5">
            <TrendingUp className="h-3 w-3 text-muted-foreground" />
            <span className="text-[10px] font-semibold text-muted-foreground uppercase">Trending Incidents</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {trendingTypes.map(([type, count]) => (
              <Badge
                key={type}
                variant="outline"
                className="text-[9px] gap-1"
                style={{
                  borderColor: (INCIDENT_COLORS[type] || "#6b7280") + "40",
                  color: INCIDENT_COLORS[type] || "#6b7280",
                }}
                data-testid={`pulse-trend-${type}`}
              >
                <div
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: INCIDENT_COLORS[type] || "#6b7280" }}
                />
                {INCIDENT_LABELS[type] || type} ({count})
              </Badge>
            ))}
          </div>
        </div>
      )}

      {incidents.length === 0 && (
        <p className="text-[11px] text-muted-foreground text-center py-2">No activity yet</p>
      )}
    </Card>
  );
}
