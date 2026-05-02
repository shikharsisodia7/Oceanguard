import { useState, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  TrendingUp,
  Waves,
  Trash2,
  Clock,
  Shield,
  Users,
  AlertTriangle,
  FileText,
  Download,
  Leaf,
  Droplets,
  Globe,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

interface ImpactMetrics {
  totalIncidents: number;
  resolvedIncidents: number;
  avgResponseHours: number;
  totalPlasticKg: number;
  beachClosureDaysPrevented: number;
  communityReports: number;
  trustFlagsResolved: number;
  coastlineHealthTrend: Array<{ label: string; score: number }>;
  cityBreakdown: Array<{ city: string; score: number; trashLevel: number; incidents: number }>;
  totalCleanupOps: number;
  totalDonations: number;
  totalFundsRaised: number;
  activeMonitoringZones: number;
  avgWaterQuality: number;
}

function MetricCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: any;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <div className="rounded-md bg-primary/10 p-2 shrink-0">
          <Icon className="h-4 w-4 text-primary" />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-xl font-bold text-foreground" data-testid={`text-metric-${label.toLowerCase().replace(/\s+/g, "-")}`}>{value}</p>
          {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
        </div>
      </div>
    </Card>
  );
}

function ExecutiveSummary({ metrics }: { metrics: ImpactMetrics }) {
  const summaryRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  const handleDownload = () => {
    if (!summaryRef.current) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`<!DOCTYPE html><html><head><title>OceanGuard Executive Summary</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:system-ui,-apple-system,sans-serif;color:#1a1a2e;padding:48px;max-width:800px;margin:0 auto;line-height:1.5}
h1{font-size:28px;font-weight:700;margin-bottom:4px}
h2{font-size:18px;font-weight:600;margin:28px 0 12px;border-bottom:2px solid #0ea5e9;padding-bottom:6px}
.subtitle{font-size:14px;color:#64748b;margin-bottom:32px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:24px}
.stat{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;text-align:center}
.stat .val{font-size:24px;font-weight:700;color:#0ea5e9}
.stat .lbl{font-size:11px;color:#64748b;margin-top:4px}
p{font-size:13px;color:#334155;margin-bottom:10px}
.footer{margin-top:40px;font-size:11px;color:#94a3b8;text-align:center;border-top:1px solid #e2e8f0;padding-top:16px}
@media print{body{padding:24px}}
</style></head><body>
<h1>OceanGuard</h1>
<p class="subtitle">Executive Impact Summary &middot; Generated ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>

<h2>The Problem</h2>
<p>Over 8 million metric tons of plastic enter our oceans every year, devastating marine ecosystems, contaminating food chains, and threatening coastal communities worldwide. Traditional monitoring methods are slow, expensive, and fail to provide real-time actionable data.</p>

<h2>What OceanGuard Does</h2>
<p>OceanGuard is an AI-powered ocean monitoring platform that combines drone scanning, real-time satellite tracking, machine learning analytics, and community coordination to detect, predict, and respond to marine pollution threats before they escalate.</p>

<h2>Traction &amp; Usage Metrics</h2>
<div class="grid">
<div class="stat"><div class="val">${metrics.totalIncidents}</div><div class="lbl">Total Incidents Handled</div></div>
<div class="stat"><div class="val">${metrics.resolvedIncidents}</div><div class="lbl">Incidents Resolved</div></div>
<div class="stat"><div class="val">${metrics.avgResponseHours.toFixed(1)}h</div><div class="lbl">Avg Response Time</div></div>
<div class="stat"><div class="val">${metrics.totalPlasticKg.toFixed(0)} kg</div><div class="lbl">Plastic Removed</div></div>
<div class="stat"><div class="val">${metrics.beachClosureDaysPrevented}</div><div class="lbl">Beach Closures Prevented</div></div>
<div class="stat"><div class="val">${metrics.communityReports}</div><div class="lbl">Community Reports</div></div>
<div class="stat"><div class="val">${metrics.activeMonitoringZones}</div><div class="lbl">Monitoring Zones</div></div>
<div class="stat"><div class="val">${metrics.totalCleanupOps}</div><div class="lbl">Cleanup Operations</div></div>
<div class="stat"><div class="val">$${metrics.totalFundsRaised.toFixed(0)}</div><div class="lbl">Funds Raised</div></div>
</div>

<h2>Next Steps</h2>
<p>1. Scale drone coverage to 50+ coastal cities by partnering with local governments and NGOs.</p>
<p>2. Integrate satellite imagery feeds for deep-ocean microplastic detection and predictive bloom modeling.</p>
<p>3. Launch the OceanGuard mobile app for citizen scientists to submit geo-tagged pollution reports.</p>
<p>4. Pursue carbon-credit certification for verified cleanup operations to create sustainable funding.</p>

<div class="footer">OceanGuard &middot; Real-Time Ocean Intelligence &middot; ${new Date().getFullYear()}</div>
</body></html>`);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div>
      <Button
        onClick={() => setVisible(!visible)}
        className="gap-2"
        data-testid="button-executive-summary"
      >
        <FileText className="h-4 w-4" />
        {visible ? "Hide Executive Summary" : "Generate Executive Summary"}
      </Button>

      {visible && (
        <Card className="mt-4 p-6" data-testid="section-executive-summary">
          <div className="flex items-center justify-between gap-4 flex-wrap mb-6">
            <div>
              <h2 className="text-lg font-bold text-foreground">Executive Impact Summary</h2>
              <p className="text-xs text-muted-foreground">
                Generated {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={handleDownload} data-testid="button-download-summary" className="gap-1.5">
              <Download className="h-3.5 w-3.5" />
              Print / Save
            </Button>
          </div>

          <div ref={summaryRef}>
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-foreground mb-2">The Problem</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Over 8 million metric tons of plastic enter our oceans every year, devastating marine ecosystems, contaminating food chains, and threatening coastal communities worldwide. Traditional monitoring methods are slow, expensive, and fail to provide real-time actionable data.
              </p>
            </div>

            <div className="mb-6">
              <h3 className="text-sm font-semibold text-foreground mb-2">What OceanGuard Does</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                OceanGuard is an AI-powered ocean monitoring platform that combines drone scanning, real-time satellite tracking, machine learning analytics, and community coordination to detect, predict, and respond to marine pollution threats before they escalate.
              </p>
            </div>

            <div className="mb-6">
              <h3 className="text-sm font-semibold text-foreground mb-2">Traction &amp; Usage Metrics</h3>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Incidents Handled", value: metrics.totalIncidents },
                  { label: "Incidents Resolved", value: metrics.resolvedIncidents },
                  { label: "Avg Response Time", value: `${metrics.avgResponseHours.toFixed(1)}h` },
                  { label: "Plastic Removed", value: `${metrics.totalPlasticKg.toFixed(0)} kg` },
                  { label: "Closures Prevented", value: metrics.beachClosureDaysPrevented },
                  { label: "Community Reports", value: metrics.communityReports },
                  { label: "Monitoring Zones", value: metrics.activeMonitoringZones },
                  { label: "Cleanup Ops", value: metrics.totalCleanupOps },
                  { label: "Funds Raised", value: `$${metrics.totalFundsRaised.toFixed(0)}` },
                ].map((s) => (
                  <div key={s.label} className="bg-muted rounded-md p-3 text-center">
                    <p className="text-lg font-bold text-primary">{s.value}</p>
                    <p className="text-[10px] text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">Next Steps</h3>
              <ul className="space-y-1.5 text-xs text-muted-foreground leading-relaxed list-disc pl-4">
                <li>Scale drone coverage to 50+ coastal cities by partnering with local governments and NGOs.</li>
                <li>Integrate satellite imagery feeds for deep-ocean microplastic detection and predictive bloom modeling.</li>
                <li>Launch the OceanGuard mobile app for citizen scientists to submit geo-tagged pollution reports.</li>
                <li>Pursue carbon-credit certification for verified cleanup operations to create sustainable funding.</li>
              </ul>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

export default function Impact() {
  const { data: metrics, isLoading } = useQuery<ImpactMetrics>({
    queryKey: ["/api/impact/metrics"],
  });

  if (isLoading || !metrics) {
    return (
      <div className="p-6 space-y-6 max-w-6xl mx-auto">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-16" />
            </Card>
          ))}
        </div>
        <Card className="p-6">
          <Skeleton className="h-64" />
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div>
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <h1 className="text-2xl font-bold text-foreground" data-testid="text-impact-title">Impact Dashboard</h1>
          <Badge variant="secondary" className="gap-1">
            <BarChart3 className="h-3 w-3" />
            Ciocca Impact Report
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Measuring OceanGuard's real-world environmental and community impact
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          icon={AlertTriangle}
          label="Incidents Handled"
          value={metrics.totalIncidents.toString()}
          sub={`${metrics.resolvedIncidents} resolved`}
        />
        <MetricCard
          icon={Clock}
          label="Avg Response Time"
          value={`${metrics.avgResponseHours.toFixed(1)}h`}
          sub="From detection to action"
        />
        <MetricCard
          icon={Trash2}
          label="Plastic Removed"
          value={`${metrics.totalPlasticKg.toFixed(0)} kg`}
          sub="Estimated from cleanup ops"
        />
        <MetricCard
          icon={Waves}
          label="Closures Prevented"
          value={metrics.beachClosureDaysPrevented.toString()}
          sub="Beach closure days averted"
        />
        <MetricCard
          icon={Users}
          label="Community Reports"
          value={metrics.communityReports.toString()}
          sub="Citizen science submissions"
        />
        <MetricCard
          icon={Shield}
          label="Trust Flags Resolved"
          value={metrics.trustFlagsResolved.toString()}
          sub="Data integrity checks passed"
        />
        <MetricCard
          icon={Globe}
          label="Monitoring Zones"
          value={metrics.activeMonitoringZones.toString()}
          sub="Active scanning coverage"
        />
        <MetricCard
          icon={Droplets}
          label="Avg Water Quality"
          value={`${metrics.avgWaterQuality.toFixed(0)}%`}
          sub="Across all monitored zones"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-semibold text-foreground mb-4 text-sm">Coastline Health Trend</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={metrics.coastlineHealthTrend}>
              <defs>
                <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(195, 82%, 48%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(195, 82%, 48%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(210, 12%, 85%)" strokeOpacity={0.3} />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="hsl(210, 8%, 60%)" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(210, 8%, 60%)" domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(210, 15%, 96%)",
                  border: "1px solid hsl(210, 12%, 90%)",
                  borderRadius: "6px",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey="score"
                name="Health Score"
                stroke="hsl(195, 82%, 48%)"
                fill="url(#healthGrad)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold text-foreground mb-4 text-sm">City Impact Breakdown</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={metrics.cityBreakdown.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(210, 12%, 85%)" strokeOpacity={0.3} />
              <XAxis dataKey="city" tick={{ fontSize: 9 }} stroke="hsl(210, 8%, 60%)" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(210, 8%, 60%)" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(210, 15%, 96%)",
                  border: "1px solid hsl(210, 12%, 90%)",
                  borderRadius: "6px",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="score" name="Health Score" fill="hsl(195, 82%, 48%)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="trashLevel" name="Trash Level %" fill="hsl(25, 85%, 55%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card className="p-6" data-testid="section-key-achievements">
        <h3 className="font-semibold text-foreground mb-4 text-sm flex items-center gap-2">
          <Leaf className="h-4 w-4 text-primary" />
          Key Achievements
        </h3>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-muted rounded-md p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">Cleanup Operations</span>
            </div>
            <p className="text-2xl font-bold text-foreground">{metrics.totalCleanupOps}</p>
            <p className="text-[10px] text-muted-foreground mt-1">
              Total operations coordinated across {metrics.cityBreakdown.length} cities
            </p>
          </div>
          <div className="bg-muted rounded-md p-4">
            <div className="flex items-center gap-2 mb-2">
              <Globe className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">Donations Received</span>
            </div>
            <p className="text-2xl font-bold text-foreground">{metrics.totalDonations}</p>
            <p className="text-[10px] text-muted-foreground mt-1">
              ${metrics.totalFundsRaised.toFixed(0)} total raised for ocean conservation
            </p>
          </div>
          <div className="bg-muted rounded-md p-4">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">Resolution Rate</span>
            </div>
            <p className="text-2xl font-bold text-foreground">
              {metrics.totalIncidents > 0
                ? `${((metrics.resolvedIncidents / metrics.totalIncidents) * 100).toFixed(0)}%`
                : "N/A"}
            </p>
            <p className="text-[10px] text-muted-foreground mt-1">
              {metrics.resolvedIncidents} of {metrics.totalIncidents} incidents resolved
            </p>
          </div>
        </div>
      </Card>

      <ExecutiveSummary metrics={metrics} />
    </div>
  );
}
