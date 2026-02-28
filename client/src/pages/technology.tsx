import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";
import {
  Cpu,
  Radar,
  Wifi,
  Database,
  BarChart3,
  Camera,
  Thermometer,
  Droplets,
  Leaf,
  Code,
  Server,
  ArrowRight,
  Brain,
  Cloud,
  Shield,
  Coins,
  Layers,
  Mic,
} from "lucide-react";

function TechStackItem({ icon: Icon, name, description }: { icon: any; name: string; description: string }) {
  return (
    <div className="flex items-start gap-3 p-3">
      <div className="rounded-md bg-primary/10 p-2 shrink-0">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div>
        <p className="text-sm font-medium text-foreground">{name}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

export default function Technology() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground mb-1" data-testid="text-tech-title">Technology Stack</h1>
        <p className="text-sm text-muted-foreground">
          The hardware, software, AI systems, and sponsor integrations powering our ocean monitoring platform.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="relative rounded-md overflow-hidden"
      >
        <img
          src="/images/data-viz.png"
          alt="Data visualization"
          className="w-full h-48 object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
        <div className="absolute bottom-0 left-0 p-6">
          <h2 className="text-xl font-bold text-white mb-1">End-to-End Intelligence Pipeline</h2>
          <p className="text-sm text-white/70">From drone sensor to actionable insight in minutes</p>
        </div>
      </motion.div>

      <div className="grid md:grid-cols-4 gap-4">
        {[
          { step: "1", icon: Radar, title: "Capture", desc: "Drone collects multispectral imagery and sensor data" },
          { step: "2", icon: Wifi, title: "Transmit", desc: "Data uploaded via cellular or satellite link in real-time" },
          { step: "3", icon: Cpu, title: "Process", desc: "AI models classify algae, measure water quality metrics" },
          { step: "4", icon: BarChart3, title: "Visualize", desc: "Dashboard displays results with alerts and trends" },
        ].map((s) => (
          <Card key={s.step} className="p-4 text-center">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground text-sm font-bold mx-auto mb-3">
              {s.step}
            </div>
            <s.icon className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
            <h3 className="font-semibold text-foreground text-sm mb-1">{s.title}</h3>
            <p className="text-xs text-muted-foreground">{s.desc}</p>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="hardware">
        <TabsList>
          <TabsTrigger value="hardware" data-testid="tab-hardware">Hardware</TabsTrigger>
          <TabsTrigger value="software" data-testid="tab-software">Software</TabsTrigger>
          <TabsTrigger value="ai" data-testid="tab-ai">AI / ML</TabsTrigger>
          <TabsTrigger value="integrations" data-testid="tab-integrations">Integrations</TabsTrigger>
          <TabsTrigger value="sponsors" data-testid="tab-sponsors">H4H Sponsors</TabsTrigger>
        </TabsList>

        <TabsContent value="hardware">
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-5">
              <h3 className="font-semibold text-foreground mb-4">Drone Platform</h3>
              <div className="space-y-0.5">
                <TechStackItem icon={Radar} name="DJI Matrice 350 RTK" description="Enterprise-grade drone with 55-min flight time and RTK precision positioning" />
                <TechStackItem icon={Camera} name="MicaSense RedEdge-P" description="5-band multispectral camera for vegetation and water analysis (Blue, Green, Red, RedEdge, NIR)" />
                <TechStackItem icon={Wifi} name="4G/LTE Module" description="Real-time data transmission during flight for live monitoring" />
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-semibold text-foreground mb-4">Sensor Suite</h3>
              <div className="space-y-0.5">
                <TechStackItem icon={Thermometer} name="Water Temperature Sensor" description="Infrared thermal imaging for surface temperature mapping (0.1 C accuracy)" />
                <TechStackItem icon={Droplets} name="pH & DO Sensors" description="Drop-probe sensors for pH level and dissolved oxygen readings at survey points" />
                <TechStackItem icon={Leaf} name="Chlorophyll-a Fluorometer" description="Specialized sensor to directly measure chlorophyll concentration in water" />
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="software">
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-5">
              <h3 className="font-semibold text-foreground mb-4">Frontend</h3>
              <div className="space-y-0.5">
                <TechStackItem icon={Code} name="React + TypeScript" description="Type-safe component architecture with Vite for fast builds" />
                <TechStackItem icon={BarChart3} name="Recharts" description="Interactive data visualization for environmental metrics and trends" />
                <TechStackItem icon={Layers} name="Tailwind CSS + Shadcn/UI" description="Responsive design system with dark/light mode support" />
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-semibold text-foreground mb-4">Backend</h3>
              <div className="space-y-0.5">
                <TechStackItem icon={Server} name="Node.js + Express" description="RESTful API with streaming support for real-time data" />
                <TechStackItem icon={Database} name="PostgreSQL + Drizzle ORM" description="Persistent storage for scan records, alerts, and historical data" />
                <TechStackItem icon={Cloud} name="Cloud Data Pipeline" description="Scalable ingestion and analytics for high-throughput sensor streams" />
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="ai">
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-5">
              <h3 className="font-semibold text-foreground mb-4">Detection Models</h3>
              <div className="space-y-0.5">
                <TechStackItem icon={Cpu} name="Algae Classifier (CNN)" description="ResNet-50 fine-tuned on 50,000+ labeled algae images with 98% accuracy" />
                <TechStackItem icon={Leaf} name="NDVI Calculator" description="Normalized Difference Vegetation Index from multispectral bands: (NIR - Red) / (NIR + Red)" />
                <TechStackItem icon={BarChart3} name="Bloom Predictor (LSTM)" description="Time-series model predicting algae bloom probability 72 hours ahead" />
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-semibold text-foreground mb-4">AI Intelligence Layer</h3>
              <div className="space-y-0.5">
                <TechStackItem icon={Brain} name="Gemini AI Analysis" description="Multimodal AI generates comprehensive environmental impact reports from scan data" />
                <TechStackItem icon={Mic} name="Voice Intelligence" description="Natural language voice narration for alerts and report summaries" />
                <TechStackItem icon={Shield} name="Anomaly Detection" description="ML-based outlier detection flags unusual readings for immediate review" />
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="integrations">
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-5">
              <h3 className="font-semibold text-foreground mb-4">Data & Analytics</h3>
              <div className="space-y-0.5">
                <TechStackItem icon={Database} name="Distributed Sensor Storage" description="High-throughput document storage for flexible sensor data schemas" />
                <TechStackItem icon={Cloud} name="Cloud Analytics Warehouse" description="SQL-based analytics engine for historical trend analysis across all scan data" />
                <TechStackItem icon={Server} name="Workflow Automation" description="Event-driven alert routing and notification delivery pipeline" />
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-semibold text-foreground mb-4">Verification & Access</h3>
              <div className="space-y-0.5">
                <TechStackItem icon={Coins} name="Blockchain Verification" description="On-chain carbon credit tracking with transparent environmental impact audit trail" />
                <TechStackItem icon={Brain} name="AI Advisory Engine" description="Sustainability guidance powered by multi-model AI with live data context" />
                <TechStackItem icon={Wifi} name="Public API" description="RESTful API endpoints for third-party access to ocean health data" />
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="sponsors">
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-5">
              <h3 className="font-semibold text-foreground mb-4">ElevenLabs - Voice AI</h3>
              <div className="space-y-0.5">
                <TechStackItem icon={Mic} name="AI Voice Synthesis" description="Natural, human-quality text-to-speech using eleven_flash_v2_5 model for outreach calls" />
                <TechStackItem icon={Mic} name="Dashboard Narration" description="Real-time voice summaries of ocean health metrics with instant audio generation" />
                <TechStackItem icon={Shield} name="Ethical Voice Use" description="All AI calls clearly identify as AI-powered at start; consent-based conversation flow" />
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-semibold text-foreground mb-4">AMD - High Performance Compute</h3>
              <div className="space-y-0.5">
                <TechStackItem icon={Cpu} name="AMD Developer Cloud" description="AMD Instinct GPU access for AI model training, inference benchmarking, and optimization" />
                <TechStackItem icon={Cpu} name="Ryzen AI Acceleration" description="Local AI acceleration for edge deployment of environmental detection models" />
                <TechStackItem icon={Cpu} name="Data Center Infrastructure" description="Enterprise-grade AMD EPYC processors powering backend analytics and real-time processing" />
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-semibold text-foreground mb-4">Groq - Ultra-Fast AI Inference</h3>
              <div className="space-y-0.5">
                <TechStackItem icon={Brain} name="Llama 3.3 70B" description="Meta's latest open-source LLM running on Groq's LPU hardware for near-instant chatbot responses" />
                <TechStackItem icon={Brain} name="Sub-Second Latency" description="Groq's Language Processing Units deliver 10x faster inference than GPU-based alternatives" />
                <TechStackItem icon={Brain} name="OpenAI Fallback" description="Automatic failover to OpenAI GPT when Groq is unavailable, ensuring 100% uptime" />
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-semibold text-foreground mb-4">CrowdStrike - Security</h3>
              <div className="space-y-0.5">
                <TechStackItem icon={Shield} name="API Security" description="AI-enabled threat detection protecting environmental data endpoints from unauthorized access" />
                <TechStackItem icon={Shield} name="Data Integrity" description="Endpoint security ensuring sensor data and AI model outputs are tamper-proof" />
                <TechStackItem icon={Shield} name="Audit Logging" description="Comprehensive security event logging for regulatory compliance and data governance" />
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-semibold text-foreground mb-4">WebSpatial - AR/VR Ready</h3>
              <div className="space-y-0.5">
                <TechStackItem icon={Layers} name="Spatial Web Architecture" description="React-based component structure compatible with WebSpatial SDK for VisionOS deployment" />
                <TechStackItem icon={Layers} name="3D Globe Visualization" description="Interactive Three.js globe with real-time data layers, ready for spatial computing extension" />
                <TechStackItem icon={Layers} name="Immersive Data Exploration" description="Dashboard and tracking views designed for transition to AR/VR spatial interfaces" />
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <Card className="p-6">
        <h3 className="font-semibold text-foreground mb-4">Data Pipeline Architecture</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Our end-to-end pipeline processes drone telemetry through AI classification, distributes results to analytics and blockchain layers, and triggers real-time alerts.
        </p>
        <div className="grid md:grid-cols-4 gap-3">
          {[
            { label: "Drone API", desc: "HTTP trigger receives processed scan data and sensor readings" },
            { label: "AI Processing", desc: "Gemini analysis and CNN classification in parallel" },
            { label: "Data Distribution", desc: "Results stored in SQL, document DB, and analytics warehouse" },
            { label: "Action Layer", desc: "Alerts, reports, carbon credits, and dashboard updates" },
          ].map((item, i) => (
            <div key={i} className="flex items-start gap-2">
              <div className="flex items-center gap-1 shrink-0 mt-1">
                <div className="w-5 h-5 rounded-sm bg-primary/10 flex items-center justify-center">
                  <span className="text-xs font-bold text-primary">{i + 1}</span>
                </div>
                {i < 3 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
              </div>
              <div>
                <p className="text-xs font-medium text-foreground">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
