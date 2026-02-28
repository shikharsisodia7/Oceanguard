import { useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Cpu, TrendingUp, Clock, Zap, AlertTriangle } from "lucide-react";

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

interface ForecastData {
  curve: ForecastPoint[];
  mitigationEstimates: MitigationEstimate[];
  peakSeverity: number;
  peakHour: number;
  resolutionHour: number | null;
  computeTimeMs: number;
  iterations: number;
  mode: "basic" | "advanced";
}

interface AdvancedForecastProps {
  incidentType: string;
  severity: number;
  currentSpread?: number;
  compact?: boolean;
}

export default function AdvancedForecast({
  incidentType,
  severity,
  currentSpread,
  compact = false,
}: AdvancedForecastProps) {
  const [isAdvanced, setIsAdvanced] = useState(false);
  const [data, setData] = useState<ForecastData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchForecast = useCallback(async (advanced: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch("/api/forecast/advanced", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          incidentType,
          severity,
          currentSpread: currentSpread ?? severity * 3,
          hours: advanced ? 24 : 12,
          mode: advanced ? "advanced" : "basic",
        }),
      });
      if (!resp.ok) throw new Error("Forecast request failed");
      const result = await resp.json();
      setData(result);
    } catch (err: any) {
      setError(err.message || "Failed to compute forecast");
    } finally {
      setLoading(false);
    }
  }, [incidentType, severity, currentSpread]);

  const handleToggle = useCallback((checked: boolean) => {
    setIsAdvanced(checked);
    fetchForecast(checked);
  }, [fetchForecast]);

  const handleRun = useCallback(() => {
    fetchForecast(isAdvanced);
  }, [fetchForecast, isAdvanced]);

  const chartData = data?.curve.map(p => ({
    name: `${p.hour}h`,
    mean: p.mean,
    min: p.min,
    max: p.max,
    p25: p.p25,
    p75: p.p75,
    confidenceLow: p.p25,
    confidenceHigh: p.p75 - p.p25,
    rangeLow: p.min,
    rangeHigh: p.max - p.min,
  })) ?? [];

  return (
    <Card className="p-3" data-testid="advanced-forecast-panel">
      <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-blue-500" />
          <h3 className="text-xs font-semibold text-muted-foreground uppercase">
            Spread Forecast
          </h3>
          <Badge variant="outline" className="text-[9px]">AMD</Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground">Advanced</span>
          <Switch
            checked={isAdvanced}
            onCheckedChange={handleToggle}
            data-testid="toggle-advanced-forecast"
          />
          {!data && !loading && (
            <Button
              size="sm"
              variant="outline"
              className="h-6 text-[10px]"
              onClick={handleRun}
              data-testid="button-run-forecast"
            >
              <Zap className="h-3 w-3 mr-1" />
              Run
            </Button>
          )}
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 p-3 bg-muted/50 rounded" data-testid="forecast-loading">
          <div className="animate-spin h-3.5 w-3.5 border-2 border-blue-500 border-t-transparent rounded-full" />
          <span className="text-xs text-muted-foreground">
            Computing {isAdvanced ? "200" : "30"}-iteration Monte Carlo simulation...
          </span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-2 bg-red-500/10 rounded text-xs text-red-500" data-testid="forecast-error">
          <AlertTriangle className="h-3.5 w-3.5" />
          {error}
        </div>
      )}

      {data && !loading && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-red-500" />
                <span className="text-[10px] text-muted-foreground">
                  Peak: <span className="font-semibold text-foreground">{data.peakSeverity.toFixed(1)}%</span> at {data.peakHour}h
                </span>
              </div>
              {data.resolutionHour && (
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3 text-green-500" />
                  <span className="text-[10px] text-muted-foreground">
                    Resolution: <span className="font-semibold text-foreground">{data.resolutionHour}h</span>
                  </span>
                </div>
              )}
            </div>
            <Badge
              variant="secondary"
              className="text-[9px]"
              data-testid="text-compute-time"
            >
              <Cpu className="h-2.5 w-2.5 mr-0.5" />
              {data.computeTimeMs}ms / {data.iterations} iter
            </Badge>
          </div>

          <div className={compact ? "h-32" : "h-44"}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 100]}
                  width={28}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "6px",
                    fontSize: "11px",
                  }}
                  labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }}
                  formatter={(value: number, name: string) => {
                    const labels: Record<string, string> = {
                      mean: "Mean Spread",
                      rangeHigh: "Max Range",
                      rangeLow: "Min",
                      confidenceHigh: "P75 Band",
                      confidenceLow: "P25",
                    };
                    return [`${value.toFixed(1)}%`, labels[name] || name];
                  }}
                />
                {isAdvanced && (
                  <Area
                    type="monotone"
                    dataKey="rangeLow"
                    stackId="range"
                    stroke="none"
                    fill="transparent"
                  />
                )}
                {isAdvanced && (
                  <Area
                    type="monotone"
                    dataKey="rangeHigh"
                    stackId="range"
                    stroke="none"
                    fill="hsl(var(--primary))"
                    fillOpacity={0.05}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="confidenceLow"
                  stackId="confidence"
                  stroke="none"
                  fill="transparent"
                />
                <Area
                  type="monotone"
                  dataKey="confidenceHigh"
                  stackId="confidence"
                  stroke="none"
                  fill="hsl(var(--primary))"
                  fillOpacity={0.15}
                />
                <Area
                  type="monotone"
                  dataKey="mean"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  fill="none"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {isAdvanced && data.mitigationEstimates.length > 0 && !compact && (
            <div>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase mb-1">Mitigation Impact</p>
              <div className="grid grid-cols-3 gap-1">
                {data.mitigationEstimates.slice(0, 6).map(est => (
                  <div key={est.tool} className="p-1.5 rounded bg-muted/50 text-center">
                    <p className="text-[10px] font-medium text-foreground truncate">{est.tool}</p>
                    <p className="text-[9px] text-green-500">-{est.reduction}%</p>
                    <p className="text-[8px] text-muted-foreground">{est.timeToEffect}h effect</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data && (
            <Button
              size="sm"
              variant="ghost"
              className="h-6 text-[10px] w-full"
              onClick={handleRun}
              data-testid="button-rerun-forecast"
            >
              <Zap className="h-3 w-3 mr-1" />
              Re-run Simulation
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
