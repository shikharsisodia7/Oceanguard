import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import {
  Shield,
  Eye,
  Brain,
  Scale,
  AlertTriangle,
  CheckCircle,
  Lock,
  Users,
  FileText,
  Zap,
  Globe,
  Mic,
  MessageSquare,
  BarChart3,
  Leaf,
  Heart,
} from "lucide-react";

const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 },
};

const staggerContainer = {
  animate: {
    transition: { staggerChildren: 0.08 },
  },
};

function PrincipleCard({ icon: Icon, title, description, items }: { icon: any; title: string; description: string; items: string[] }) {
  return (
    <Card className="p-6 h-full" data-testid={`card-principle-${title.toLowerCase().replace(/\s+/g, "-")}`}>
      <div className="flex items-start gap-4">
        <div className="rounded-md bg-primary/10 p-3 shrink-0">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground mb-1">{title}</h3>
          <p className="text-sm text-muted-foreground leading-relaxed mb-3">{description}</p>
          <ul className="space-y-1.5">
            {items.map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                <CheckCircle className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}

function AuditItem({ model, purpose, bias, mitigation, transparency }: {
  model: string;
  purpose: string;
  bias: string;
  mitigation: string;
  transparency: string;
}) {
  return (
    <Card className="p-5" data-testid={`card-audit-${model.toLowerCase().replace(/\s+/g, "-")}`}>
      <div className="flex items-center gap-2 mb-3">
        <Brain className="h-4 w-4 text-primary" />
        <h4 className="font-semibold text-foreground text-sm">{model}</h4>
        <Badge variant="secondary" className="text-xs ml-auto">{purpose}</Badge>
      </div>
      <div className="space-y-2">
        <div>
          <p className="text-xs font-medium text-foreground">Potential Bias</p>
          <p className="text-xs text-muted-foreground">{bias}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-foreground">Mitigation</p>
          <p className="text-xs text-muted-foreground">{mitigation}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-foreground">Transparency</p>
          <p className="text-xs text-muted-foreground">{transparency}</p>
        </div>
      </div>
    </Card>
  );
}

export default function ResponsibleAI() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-10">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <Shield className="h-7 w-7 text-primary" />
          <h1 className="text-2xl font-bold text-foreground" data-testid="text-responsible-ai-title">Responsible AI</h1>
        </div>
        <p className="text-sm text-muted-foreground max-w-2xl">
          OceanGuard is built on the principle that AI for social good must be transparent, fair, and accountable.
          Every AI system in our platform follows strict ethical guidelines to ensure environmental decisions
          serve communities equitably.
        </p>
      </div>

      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="relative rounded-md overflow-hidden"
      >
        <div className="bg-gradient-to-r from-primary/20 via-primary/10 to-transparent p-8 rounded-md border border-primary/20">
          <div className="max-w-2xl">
            <Badge variant="outline" className="mb-3 border-primary/30 text-primary">Our Commitment</Badge>
            <h2 className="text-xl font-bold text-foreground mb-3">AI That Serves Humanity, Not the Other Way Around</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Every AI model in OceanGuard is designed to augment human decision-making, not replace it.
              Our systems provide recommendations with confidence scores, explain their reasoning,
              and always defer final decisions to human operators. We believe responsible AI is not
              just a feature, it is the foundation.
            </p>
          </div>
        </div>
      </motion.section>

      <section>
        <h2 className="text-xl font-bold text-foreground mb-2">Core Principles</h2>
        <p className="text-sm text-muted-foreground mb-6">The ethical framework guiding every AI decision in our platform.</p>

        <motion.div
          variants={staggerContainer}
          initial="initial"
          whileInView="animate"
          viewport={{ once: true }}
          className="grid md:grid-cols-2 gap-4"
        >
          <motion.div variants={fadeIn}>
            <PrincipleCard
              icon={Eye}
              title="Transparency"
              description="Every AI output includes its reasoning and data sources."
              items={[
                "AI reports show which data points informed each conclusion",
                "Chatbot responses cite live sensor data when making claims",
                "Prediction models display confidence intervals, not just results",
                "All AI-generated content is clearly labeled as AI-produced",
              ]}
            />
          </motion.div>
          <motion.div variants={fadeIn}>
            <PrincipleCard
              icon={Scale}
              title="Fairness & Equity"
              description="Environmental monitoring must serve all communities equally."
              items={[
                "City monitoring covers diverse geographies, not just wealthy coastlines",
                "Cleanup prioritization uses environmental severity, not economic value",
                "School scoreboard is accessible to all schools regardless of resources",
                "Donation system uses near-zero fee blockchain to minimize barriers",
              ]}
            />
          </motion.div>
          <motion.div variants={fadeIn}>
            <PrincipleCard
              icon={Lock}
              title="Privacy & Security"
              description="User data and environmental data are protected at every layer."
              items={[
                "No personal data is used for AI training without explicit consent",
                "Call transcripts are stored securely with access controls",
                "Donation wallet addresses are public by design (blockchain), never linked to identity",
                "Environmental data is open-access for research use",
              ]}
            />
          </motion.div>
          <motion.div variants={fadeIn}>
            <PrincipleCard
              icon={Users}
              title="Human-in-the-Loop"
              description="AI assists decisions but humans always have final authority."
              items={[
                "Cleanup operations require human approval before execution",
                "AI-generated job listings are reviewed before posting",
                "School actions go through admin review before points are awarded",
                "Environmental alerts include human verification workflows",
              ]}
            />
          </motion.div>
        </motion.div>
      </section>

      <section>
        <h2 className="text-xl font-bold text-foreground mb-2">AI Model Audit Trail</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Every AI system in OceanGuard has been evaluated for bias, with documented mitigation strategies.
        </p>

        <motion.div
          variants={staggerContainer}
          initial="initial"
          whileInView="animate"
          viewport={{ once: true }}
          className="grid md:grid-cols-2 gap-4"
        >
          <motion.div variants={fadeIn}>
            <AuditItem
              model="GreenBot (OpenAI GPT)"
              purpose="Sustainability Chatbot"
              bias="May favor well-documented environmental issues over underreported ones"
              mitigation="System prompt includes diverse topic coverage requirements; live data injection ensures responses reflect actual conditions, not training biases"
              transparency="All responses streamed in real-time; users can see the AI thinking process"
            />
          </motion.div>
          <motion.div variants={fadeIn}>
            <AuditItem
              model="Gemini 2.0 Flash"
              purpose="Environmental Reports"
              bias="Could overweight dramatic findings for engagement"
              mitigation="Reports include raw data tables alongside AI analysis; confidence levels shown for each finding; users can regenerate with different parameters"
              transparency="Report generation shows streaming output; data sources listed in every report"
            />
          </motion.div>
          <motion.div variants={fadeIn}>
            <AuditItem
              model="ElevenLabs Voice AI"
              purpose="Voice Outreach & Narration"
              bias="Synthetic voice could mislead callers about AI identity"
              mitigation="Outreach calls clearly identify as AI-powered at start; consent-based conversation flow; fallback to standard TTS if ElevenLabs unavailable"
              transparency="Live transcript shown during calls; call outcomes logged and auditable"
            />
          </motion.div>
          <motion.div variants={fadeIn}>
            <AuditItem
              model="Snowflake Cortex AI"
              purpose="Data Analytics"
              bias="Analytics could reflect gaps in sensor coverage areas"
              mitigation="Coverage maps show monitored vs. unmonitored zones; analysis disclaimers note data limitations; cross-validated with multiple data sources"
              transparency="Query prompts and raw responses are logged; users see the exact question asked to the AI"
            />
          </motion.div>
        </motion.div>
      </section>

      <section>
        <h2 className="text-xl font-bold text-foreground mb-2">Social Impact Metrics</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Measurable outcomes that demonstrate how AI is driving real-world environmental and social change.
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: Globe, value: "20", label: "Cities Monitored", detail: "Across 6 continents" },
            { icon: Leaf, value: "500+", label: "Scans Processed", detail: "AI-analyzed environmental data" },
            { icon: Heart, value: "8", label: "Schools Engaged", detail: "Competing on sustainability" },
            { icon: BarChart3, value: "24/7", label: "Real-Time Monitoring", detail: "Continuous AI oversight" },
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
            >
              <Card className="p-4 text-center" data-testid={`card-impact-${stat.label.toLowerCase().replace(/\s+/g, "-")}`}>
                <stat.icon className="h-6 w-6 text-primary mx-auto mb-2" />
                <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="text-sm font-medium text-foreground">{stat.label}</p>
                <p className="text-xs text-muted-foreground">{stat.detail}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold text-foreground mb-2">How We Use AI Responsibly</h2>
        <p className="text-sm text-muted-foreground mb-6">
          A walkthrough of our AI decision pipeline showing where human oversight occurs.
        </p>

        <Card className="p-6">
          <div className="space-y-4">
            {[
              {
                step: "1",
                icon: Zap,
                title: "Data Collection",
                desc: "Autonomous drones collect environmental data. No personal data is captured. Sensor readings are validated against calibration baselines before processing.",
              },
              {
                step: "2",
                icon: Brain,
                title: "AI Analysis",
                desc: "Multiple AI models process data independently. Gemini generates reports, CNN classifies images, LSTM predicts trends. Each output includes confidence scores.",
              },
              {
                step: "3",
                icon: AlertTriangle,
                title: "Anomaly Flagging",
                desc: "When AI detects concerning patterns (high pollution, declining kelp), it generates alerts with severity levels. Alerts are recommendations, not automated actions.",
              },
              {
                step: "4",
                icon: Users,
                title: "Human Review",
                desc: "Environmental managers review AI recommendations. Cleanup operations, school verifications, and critical alerts require human approval before any action is taken.",
              },
              {
                step: "5",
                icon: FileText,
                title: "Audit & Accountability",
                desc: "All AI decisions are logged with timestamps, model versions, input data, and outputs. This audit trail enables post-hoc review and continuous improvement.",
              },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground text-sm font-bold shrink-0">
                  {item.step}
                </div>
                <div className="flex-1 pb-4 border-b border-border last:border-0 last:pb-0">
                  <div className="flex items-center gap-2 mb-1">
                    <item.icon className="h-4 w-4 text-primary" />
                    <h4 className="font-semibold text-foreground text-sm">{item.title}</h4>
                  </div>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section className="pb-8">
        <Card className="p-6 bg-primary/5 border-primary/20">
          <div className="flex items-start gap-4">
            <Shield className="h-8 w-8 text-primary shrink-0" />
            <div>
              <h3 className="font-semibold text-foreground mb-2">Open Source Commitment</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                OceanGuard's AI methodology, training approaches, and ethical guidelines are documented publicly.
                We believe that responsible AI in environmental monitoring requires community scrutiny and collaboration.
                Our codebase is available on GitHub, and we welcome contributions from researchers, environmental
                scientists, and AI ethics practitioners.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Badge>Open Source</Badge>
                <Badge variant="secondary">Ethical AI</Badge>
                <Badge variant="secondary">Community Driven</Badge>
                <Badge variant="secondary">Auditable</Badge>
              </div>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
