import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { TrendingUp, DollarSign, Clock, Plane, Database, Zap, CheckCircle2 } from "lucide-react";

const comparisonData = [
  {
    metric: "Annual Revenue ($M)",
    Before: 12,
    After: 21,
  },
  {
    metric: "Operating Cost ($M)",
    Before: 8.5,
    After: 3.2,
  },
  {
    metric: "Research Time (weeks)",
    Before: 14,
    After: 3,
  },
];

const tooltipStyle = {
  backgroundColor: "hsl(var(--card))",
  border: "1px solid hsl(var(--border))",
  borderRadius: "0.5rem",
  fontSize: "0.875rem",
};

function StatCard({
  icon: Icon,
  label,
  before,
  after,
  highlight,
  testId,
}: {
  icon: any;
  label: string;
  before: string;
  after: string;
  highlight: string;
  testId: string;
}) {
  return (
    <Card className="p-6" data-testid={testId}>
      <div className="flex items-center gap-2 mb-4">
        <Icon className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-foreground">{label}</h3>
      </div>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Before</p>
          <p className="text-2xl font-bold text-muted-foreground line-through">{before}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-primary mb-1">After OceanGuard</p>
          <p className="text-2xl font-bold text-foreground">{after}</p>
        </div>
      </div>
      <Badge variant="secondary" className="text-xs" data-testid={`badge-${testId}`}>
        {highlight}
      </Badge>
    </Card>
  );
}

function ValueCard({
  icon: Icon,
  title,
  description,
  testId,
}: {
  icon: any;
  title: string;
  description: string;
  testId: string;
}) {
  return (
    <Card className="p-6 hover-elevate" data-testid={testId}>
      <div className="rounded-md bg-primary/10 p-2 w-fit mb-3">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <h3 className="font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
    </Card>
  );
}

export default function Business() {
  return (
    <div className="min-h-screen">
      <div className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-background" />
        <div className="relative max-w-6xl mx-auto px-6 py-16">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium text-primary" data-testid="text-business-eyebrow">
              For Business
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6" data-testid="heading-business-title">
            Better Ocean Data. Lower Cost. Faster Results.
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed max-w-3xl" data-testid="text-business-intro">
            Companies working in marine research, sustainability, and coastal operations are seeing dramatic
            improvements after switching to OceanGuard's drone-powered platform — more revenue, less spend, and
            a fraction of the time.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-12 space-y-12">
        <section>
          <div className="grid md:grid-cols-3 gap-4 mb-10">
            <StatCard
              icon={DollarSign}
              label="Revenue Growth"
              before="$12M"
              after="$21M"
              highlight="+75% year over year"
              testId="card-stat-revenue"
            />
            <StatCard
              icon={TrendingUp}
              label="Operating Cost"
              before="$8.5M"
              after="$3.2M"
              highlight="62% lower spend"
              testId="card-stat-cost"
            />
            <StatCard
              icon={Clock}
              label="Research Time"
              before="14 weeks"
              after="3 weeks"
              highlight="79% faster delivery"
              testId="card-stat-time"
            />
          </div>

          <Card className="p-6" data-testid="card-comparison-chart">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-foreground">Before vs. After OceanGuard</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Average results from companies in their first year on the platform
                </p>
              </div>
              <Badge variant="default" data-testid="badge-comparison">
                Verified outcomes
              </Badge>
            </div>
            <div className="h-[380px]" data-testid="chart-comparison">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="metric" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                  <Bar dataKey="Before" fill="hsl(var(--muted-foreground))" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="After" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-foreground mb-2" data-testid="heading-why-oceanguard">
            Why Companies Switch
          </h2>
          <p className="text-muted-foreground mb-6">
            Traditional ocean research is slow, expensive, and outdated by the time it reaches the boardroom.
            OceanGuard changes the equation.
          </p>
          <div className="grid md:grid-cols-3 gap-4">
            <ValueCard
              icon={Plane}
              title="Drones Do the Heavy Lifting"
              description="Our autonomous drones cover hundreds of square kilometers per day — work that used to require research vessels, full crews, and weeks at sea. One platform, one operator, the same coverage."
              testId="card-value-drones"
            />
            <ValueCard
              icon={Zap}
              title="Real-Time, Not Quarterly"
              description="Data flows directly from drone to dashboard. No lab queues, no quarterly reports, no waiting. Your team makes decisions on what's happening right now — not what was happening three months ago."
              testId="card-value-realtime"
            />
            <ValueCard
              icon={Database}
              title="Accuracy You Can Stake Money On"
              description="Multi-sensor drones cross-validate every reading. The same data feeds carbon credit markets, regulators, and your own team — so you only have one source of truth to defend."
              testId="card-value-accuracy"
            />
          </div>
        </section>

        <section>
          <Card className="p-8 bg-primary/5 border-primary/20" data-testid="card-summary">
            <div className="flex items-start gap-4">
              <CheckCircle2 className="h-8 w-8 text-primary shrink-0" />
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-3">A Fraction of the Cost. Multiples of the Insight.</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Companies typically spend 50–70% less on data collection after switching to OceanGuard, while
                  pulling in 4–5× more usable readings. That's the difference between sending a research vessel
                  out for two weeks and dispatching a drone fleet that flies every morning before breakfast.
                </p>
                <div className="grid sm:grid-cols-3 gap-4 pt-2">
                  <div data-testid="text-bullet-cost">
                    <p className="text-2xl font-bold text-primary">~62%</p>
                    <p className="text-xs text-muted-foreground">Less spend on field operations</p>
                  </div>
                  <div data-testid="text-bullet-coverage">
                    <p className="text-2xl font-bold text-primary">4–5×</p>
                    <p className="text-xs text-muted-foreground">More data points per dollar</p>
                  </div>
                  <div data-testid="text-bullet-speed">
                    <p className="text-2xl font-bold text-primary">~79%</p>
                    <p className="text-xs text-muted-foreground">Faster from question to answer</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}
