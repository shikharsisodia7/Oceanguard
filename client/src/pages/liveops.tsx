import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { getApiKeyHeaders } from "@/lib/apiKey";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { VoiceBriefing } from "@/components/voice-briefing";
import AdvancedForecast from "@/components/advanced-forecast";
import {
  Radio,
  Zap,
  Ship,
  Users,
  Radar,
  Shield,
  AlertTriangle,
  ChevronRight,
  X,
  Trophy,
  Clock,
  Target,
  TrendingUp,
  Star,
  Waves,
  Flame,
  Skull,
  Fish,
  Droplets,
  Anchor,
  Volume2,
  VolumeX,
  Eye,
  Lock,
  Bug,
  RefreshCw,
  CheckCircle,
  XCircle,
  Activity,
  Siren,
  Award,
  Crown,
  Sparkles,
} from "lucide-react";
import { ImpactStoryCard } from "@/components/impact-card";
import { CommunityPulse } from "@/components/community-pulse";
import { TrustBadge } from "@/components/trust-badge";

type IncidentType =
  | "oil_sheen"
  | "algae_bloom"
  | "plastic_patch"
  | "sewage_spill"
  | "ghost_gear"
  | "sensor_hack"
  | "data_tamper"
  | "fake_report"
  | "ddos_attack";

interface LiveIncident {
  id: string;
  type: IncidentType;
  zone: string;
  severity: number;
  timeLeft: number;
  maxTime: number;
  multiplier: number;
  claimed: boolean;
  resolved: boolean;
  isCyber: boolean;
}

interface BriefingData {
  briefing: string;
  strategy: string;
  confidence: number;
  publicMessage: string;
}

interface ImpactStats {
  wildlifeSaved: number;
  beachDays: number;
  carbonOffset: number;
  plasticRemoved: number;
}

interface DailyMission {
  id: string;
  title: string;
  target: number;
  current: number;
  reward: string;
}

const RANKS = [
  { name: "Harbor Rookie", minXP: 0, color: "#6b7280", icon: Anchor },
  { name: "Reef Ranger", minXP: 500, color: "#22c55e", icon: Fish },
  { name: "Tidal Strategist", minXP: 1500, color: "#3b82f6", icon: Target },
  { name: "Coastline Captain", minXP: 3500, color: "#8b5cf6", icon: Ship },
  { name: "Guardian Elite", minXP: 7000, color: "#f59e0b", icon: Shield },
  { name: "Ocean Apex", minXP: 15000, color: "#ef4444", icon: Crown },
];

const INCIDENT_TYPES: Record<IncidentType, { label: string; color: string; icon: any; isCyber: boolean; bestTools: string[] }> = {
  oil_sheen: { label: "Oil Sheen Detected", color: "#1e293b", icon: Droplets, isCyber: false, bestTools: ["boom", "boat", "notify"] },
  algae_bloom: { label: "Harmful Algae Bloom", color: "#16a34a", icon: Waves, isCyber: false, bestTools: ["drone", "sensor", "volunteers"] },
  plastic_patch: { label: "Microplastics Spike", color: "#d97706", icon: Anchor, isCyber: false, bestTools: ["boat", "volunteers", "drone"] },
  sewage_spill: { label: "Sewage Overflow", color: "#92400e", icon: Flame, isCyber: false, bestTools: ["boom", "notify", "sensor"] },
  ghost_gear: { label: "Ghost Gear Entanglement", color: "#4f46e5", icon: Fish, isCyber: false, bestTools: ["boat", "volunteers", "drone"] },
  sensor_hack: { label: "Sensor Network Breach", color: "#dc2626", icon: Bug, isCyber: true, bestTools: ["isolate", "patch", "audit"] },
  data_tamper: { label: "Data Tampering Detected", color: "#9333ea", icon: Eye, isCyber: true, bestTools: ["audit", "reset", "patch"] },
  fake_report: { label: "Fake Report Injected", color: "#e11d48", icon: AlertTriangle, isCyber: true, bestTools: ["audit", "isolate", "reset"] },
  ddos_attack: { label: "DDoS on Dispatch", color: "#b91c1c", icon: Skull, isCyber: true, bestTools: ["isolate", "patch", "reset"] },
};

const ZONES = ["Monterey Bay", "Santa Cruz", "Half Moon Bay", "SF Bay", "Pacifica", "Oakland/Alameda", "Marin Headlands", "Point Reyes"];

const POLLUTION_TOOLS = [
  { id: "drone", label: "Deploy Drone Scan", icon: Radar, step: 1 },
  { id: "sensor", label: "Run Sensor Sweep", icon: Activity, step: 1 },
  { id: "boat", label: "Dispatch Cleanup Boat", icon: Ship, step: 2 },
  { id: "boom", label: "Place Containment Boom", icon: Shield, step: 2 },
  { id: "volunteers", label: "Alert Volunteers", icon: Users, step: 2 },
  { id: "notify", label: "Notify City Officials", icon: Siren, step: 3 },
];

const CYBER_TOOLS = [
  { id: "isolate", label: "Isolate Node", icon: Lock, step: 1 },
  { id: "audit", label: "Audit Logs", icon: Eye, step: 1 },
  { id: "patch", label: "Deploy Patch", icon: Shield, step: 2 },
  { id: "reset", label: "Reset Authentication", icon: RefreshCw, step: 2 },
];

function genId() {
  return Math.random().toString(36).substring(2, 9);
}

function getRank(xp: number) {
  let rank = RANKS[0];
  for (const r of RANKS) {
    if (xp >= r.minXP) rank = r;
  }
  return rank;
}

function getNextRank(xp: number) {
  for (const r of RANKS) {
    if (xp < r.minXP) return r;
  }
  return null;
}

function getThreatLevel(incidents: LiveIncident[]) {
  const active = incidents.filter(i => !i.resolved && !i.claimed);
  if (active.length >= 5) return { level: "RED", color: "#ef4444", bg: "bg-red-500/10" };
  if (active.length >= 3) return { level: "ORANGE", color: "#f97316", bg: "bg-orange-500/10" };
  if (active.length >= 1) return { level: "YELLOW", color: "#eab308", bg: "bg-yellow-500/10" };
  return { level: "GREEN", color: "#22c55e", bg: "bg-green-500/10" };
}

export default function LiveOps() {
  const [incidents, setIncidents] = useState<LiveIncident[]>([]);
  const [claimedIncident, setClaimedIncident] = useState<LiveIncident | null>(null);
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [resolveStep, setResolveStep] = useState(0);
  const [briefing, setBriefing] = useState<BriefingData | null>(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [resolveTimer, setResolveTimer] = useState(45);
  const [totalScore, setTotalScore] = useState(0);
  const [xp, setXP] = useState(0);
  const [streak, setStreak] = useState(0);
  const [incidentsHandled, setIncidentsHandled] = useState(0);
  const [perfectMatches, setPerfectMatches] = useState(0);
  const [showOutcome, setShowOutcome] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<{ success: boolean; score: number; impact: ImpactStats; accuracy: boolean; incidentType?: IncidentType; zone?: string; severity?: number } | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [crisisStorm, setCrisisStorm] = useState(false);
  const [cyberThreatScore, setCyberThreatScore] = useState(0);
  const [showImpact, setShowImpact] = useState(false);

  const spawnTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tickTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const resolveTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stormTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const missions: DailyMission[] = useMemo(() => [
    { id: "m1", title: "Handle 5 incidents", target: 5, current: Math.min(incidentsHandled, 5), reward: "Speed Badge" },
    { id: "m2", title: "Get 3 perfect tool matches", target: 3, current: Math.min(perfectMatches, 3), reward: "Accuracy Badge" },
    { id: "m3", title: "Maintain a 4-win streak", target: 4, current: Math.min(streak, 4), reward: "Streak Badge" },
  ], [incidentsHandled, perfectMatches, streak]);

  const streakMultiplier = useMemo(() => {
    if (streak >= 8) return 2.0;
    if (streak >= 5) return 1.5;
    if (streak >= 3) return 1.2;
    return 1.0;
  }, [streak]);

  const rank = useMemo(() => getRank(xp), [xp]);
  const nextRank = useMemo(() => getNextRank(xp), [xp]);
  const threat = useMemo(() => getThreatLevel(incidents), [incidents]);

  const spawnIncident = useCallback(() => {
    const types = Object.keys(INCIDENT_TYPES) as IncidentType[];
    const type = types[Math.floor(Math.random() * types.length)];
    const config = INCIDENT_TYPES[type];
    const zone = ZONES[Math.floor(Math.random() * ZONES.length)];
    const severity = Math.floor(Math.random() * 7) + 3;
    const maxTime = config.isCyber ? 40 : 60;

    const incident: LiveIncident = {
      id: genId(),
      type,
      zone,
      severity,
      timeLeft: maxTime,
      maxTime,
      multiplier: 1 + (severity - 3) * 0.15,
      claimed: false,
      resolved: false,
      isCyber: config.isCyber,
    };

    setIncidents(prev => [incident, ...prev].slice(0, 15));
  }, []);

  const triggerCrisisStorm = useCallback(() => {
    setCrisisStorm(true);
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        const cyberTypes: IncidentType[] = ["sensor_hack", "data_tamper", "ddos_attack"];
        const pollTypes: IncidentType[] = ["oil_sheen", "algae_bloom", "sewage_spill"];
        const type = i < 2 ? pollTypes[Math.floor(Math.random() * pollTypes.length)] : cyberTypes[Math.floor(Math.random() * cyberTypes.length)];
        const config = INCIDENT_TYPES[type];
        const zone = ZONES[Math.floor(Math.random() * ZONES.length)];

        setIncidents(prev => [{
          id: genId(),
          type,
          zone,
          severity: Math.floor(Math.random() * 3) + 7,
          timeLeft: 45,
          maxTime: 45,
          multiplier: 2.0,
          claimed: false,
          resolved: false,
          isCyber: config.isCyber,
        }, ...prev].slice(0, 15));
      }, i * 800);
    }

    if (voiceEnabled) playVoiceAlert("Crisis Storm detected. Multiple simultaneous threats across the California coast. All units respond immediately.");

    setTimeout(() => setCrisisStorm(false), 30000);
  }, [voiceEnabled]);

  useEffect(() => {
    const interval = demoMode ? 5000 : 30000 + Math.random() * 30000;
    spawnIncident();
    setTimeout(() => spawnIncident(), 2000);

    spawnTimerRef.current = setInterval(spawnIncident, interval);

    tickTimerRef.current = setInterval(() => {
      setIncidents(prev => prev
        .map(inc => inc.claimed || inc.resolved ? inc : { ...inc, timeLeft: inc.timeLeft - 1 })
        .filter(inc => inc.timeLeft > 0 || inc.claimed || inc.resolved)
      );
    }, 1000);

    stormTimerRef.current = setInterval(() => {
      if (Math.random() < 0.15) triggerCrisisStorm();
    }, demoMode ? 30000 : 120000);

    return () => {
      if (spawnTimerRef.current) clearInterval(spawnTimerRef.current);
      if (tickTimerRef.current) clearInterval(tickTimerRef.current);
      if (stormTimerRef.current) clearInterval(stormTimerRef.current);
      if (resolveTimerRef.current) clearInterval(resolveTimerRef.current);
      if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    };
  }, [demoMode]);

  const claimIncident = useCallback((incident: LiveIncident) => {
    setIncidents(prev => prev.map(i => i.id === incident.id ? { ...i, claimed: true } : i));
    setClaimedIncident({ ...incident, claimed: true });
    setSelectedTools([]);
    setResolveStep(0);
    setResolveTimer(incident.isCyber ? 40 : 45);
    setBriefing(null);
    setCyberThreatScore(incident.isCyber ? 30 + incident.severity * 5 : 0);

    fetchBriefing(incident);

    if (resolveTimerRef.current) clearInterval(resolveTimerRef.current);
    resolveTimerRef.current = setInterval(() => {
      setResolveTimer(prev => {
        if (prev <= 1) {
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const fetchBriefing = useCallback(async (incident: LiveIncident) => {
    setBriefingLoading(true);
    try {
      const resp = await fetch("/api/liveops/briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getApiKeyHeaders()) },
        body: JSON.stringify({
          incidentType: incident.type,
          zone: incident.zone,
          severity: incident.severity,
          isCyber: incident.isCyber,
        }),
      });
      const data = await resp.json();
      setBriefing(data);
    } catch {
      setBriefing({
        briefing: `${INCIDENT_TYPES[incident.type].label} detected in ${incident.zone}. Severity: ${incident.severity}/10. Immediate response required.`,
        strategy: incident.isCyber
          ? "Isolate affected systems, audit logs for intrusion patterns, deploy security patches."
          : "Deploy containment resources, assess spread trajectory, coordinate cleanup teams.",
        confidence: 75 + Math.floor(Math.random() * 20),
        publicMessage: `Environmental monitoring systems have detected an incident near ${incident.zone}. Response teams are being mobilized.`,
      });
    } finally {
      setBriefingLoading(false);
    }
  }, []);

  const playVoiceAlert = useCallback(async (text: string) => {
    if (!voiceEnabled) return;
    setAudioPlaying(true);
    try {
      const resp = await fetch("/api/liveops/voice-alert", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getApiKeyHeaders()) },
        body: JSON.stringify({ text }),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.audio) {
          const byteChars = atob(data.audio);
          const byteArray = new Uint8Array(byteChars.length);
          for (let i = 0; i < byteChars.length; i++) byteArray[i] = byteChars.charCodeAt(i);
          const blob = new Blob([byteArray], { type: "audio/mpeg" });
          const url = URL.createObjectURL(blob);
          if (audioRef.current) audioRef.current.pause();
          const audio = new Audio(url);
          audioRef.current = audio;
          audio.onended = () => { setAudioPlaying(false); URL.revokeObjectURL(url); };
          audio.onerror = () => setAudioPlaying(false);
          await audio.play();
        } else {
          setAudioPlaying(false);
        }
      } else {
        setAudioPlaying(false);
      }
    } catch {
      setAudioPlaying(false);
    }
  }, [voiceEnabled]);

  const selectTool = useCallback((toolId: string) => {
    setSelectedTools(prev => {
      if (prev.includes(toolId)) return prev;
      const updated = [...prev, toolId];
      if (updated.length >= 3) {
        setResolveStep(3);
      } else if (updated.length >= 2) {
        setResolveStep(2);
      } else {
        setResolveStep(1);
      }

      if (claimedIncident?.isCyber) {
        const config = INCIDENT_TYPES[claimedIncident.type];
        const isCorrect = config.bestTools.includes(toolId);
        setCyberThreatScore(prev =>
          isCorrect ? Math.max(0, prev - 20) : Math.min(100, prev + 15)
        );
      }

      return updated;
    });
  }, [claimedIncident]);

  const resolveIncident = useCallback(() => {
    if (!claimedIncident || selectedTools.length < 3) return;
    if (resolveTimerRef.current) clearInterval(resolveTimerRef.current);

    const config = INCIDENT_TYPES[claimedIncident.type];
    const correctTools = config.bestTools;
    const matchCount = selectedTools.filter(t => correctTools.includes(t)).length;
    const isAccurate = matchCount >= 2;
    const isPerfect = matchCount >= 3;

    const timeBonus = Math.floor(resolveTimer * 2);
    const accuracyBonus = isAccurate ? 100 : 0;
    const perfectBonus = isPerfect ? 150 : 0;
    const severityBonus = claimedIncident.severity * 20;
    const comboBonus = selectedTools.length >= 3 ? 50 : 0;
    const rawScore = (timeBonus + accuracyBonus + perfectBonus + severityBonus + comboBonus);
    const finalScore = Math.floor(rawScore * streakMultiplier * claimedIncident.multiplier);

    const impact: ImpactStats = {
      wildlifeSaved: Math.floor(claimedIncident.severity * 12 + Math.random() * 30),
      beachDays: Math.floor(claimedIncident.severity * 2 + Math.random() * 5),
      carbonOffset: parseFloat((claimedIncident.severity * 0.8 + Math.random() * 2).toFixed(1)),
      plasticRemoved: parseFloat((claimedIncident.severity * 3.5 + Math.random() * 10).toFixed(1)),
    };

    setTotalScore(prev => prev + finalScore);
    setXP(prev => prev + finalScore);
    setStreak(prev => isAccurate ? prev + 1 : 0);
    setIncidentsHandled(prev => prev + 1);
    if (isPerfect) setPerfectMatches(prev => prev + 1);

    setIncidents(prev => prev.map(i => i.id === claimedIncident.id ? { ...i, resolved: true } : i));

    setLastOutcome({ success: isAccurate, score: finalScore, impact, accuracy: isPerfect, incidentType: claimedIncident.type, zone: claimedIncident.zone, severity: claimedIncident.severity });
    setShowOutcome(true);
    setShowImpact(true);

    if (isAccurate && voiceEnabled && claimedIncident.severity >= 7) {
      playVoiceAlert(`Incident resolved. ${impact.wildlifeSaved} marine species protected. Ocean health stabilizing.`);
    }

    setTimeout(() => {
      setShowOutcome(false);
      setShowImpact(false);
      setClaimedIncident(null);
      setBriefing(null);
      setSelectedTools([]);
      setResolveStep(0);
    }, 8000);
  }, [claimedIncident, selectedTools, resolveTimer, streakMultiplier, voiceEnabled, playVoiceAlert]);

  const handleTimeout = useCallback(() => {
    if (resolveTimerRef.current) clearInterval(resolveTimerRef.current);
    setStreak(0);

    setLastOutcome({
      success: false,
      score: 0,
      impact: { wildlifeSaved: 0, beachDays: 0, carbonOffset: 0, plasticRemoved: 0 },
      accuracy: false,
    });
    setShowOutcome(true);

    setTimeout(() => {
      setShowOutcome(false);
      setClaimedIncident(null);
      setBriefing(null);
      setSelectedTools([]);
      setResolveStep(0);
    }, 2500);
  }, []);

  const xpProgress = useMemo(() => {
    if (!nextRank) return 100;
    const prevMin = rank.minXP;
    const range = nextRank.minXP - prevMin;
    return Math.min(100, ((xp - prevMin) / range) * 100);
  }, [xp, rank, nextRank]);

  return (
    <div className="h-full flex flex-col relative overflow-hidden">
      <div className={`flex items-center justify-between px-4 py-2.5 border-b border-border bg-background transition-colors ${crisisStorm ? "border-red-500/50 bg-red-500/5" : ""}`}>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Radio className={`h-4 w-4 ${crisisStorm ? "text-red-500 animate-pulse" : "text-primary"}`} />
            <h1 className="text-sm font-bold text-foreground" data-testid="text-liveops-title">LIVE OPS</h1>
          </div>

          <Badge className={threat.bg} style={{ color: threat.color, borderColor: threat.color + "40" }} variant="outline" data-testid="text-threat-level">
            Threat: {threat.level}
          </Badge>

          {crisisStorm && (
            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
              <Badge className="bg-red-500 text-white animate-pulse">CRISIS STORM</Badge>
            </motion.div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <rank.icon className="h-3.5 w-3.5" style={{ color: rank.color }} />
            <span className="text-xs font-semibold" style={{ color: rank.color }} data-testid="text-rank">{rank.name}</span>
          </div>
          <Badge variant="secondary" className="text-xs" data-testid="text-score">
            <Star className="h-3 w-3 mr-1 text-yellow-500" />{totalScore}
          </Badge>
          {streak > 0 && (
            <Badge variant="outline" className="text-xs text-orange-500 border-orange-500/40" data-testid="text-streak">
              {streak} streak (x{streakMultiplier})
            </Badge>
          )}
          <Button
            size="sm"
            variant={demoMode ? "default" : "outline"}
            className="text-xs h-7"
            onClick={() => setDemoMode(!demoMode)}
            data-testid="button-demo-mode"
          >
            {demoMode ? "Demo ON" : "Demo"}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            data-testid="button-voice-toggle"
          >
            {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-[380px] border-r border-border bg-background overflow-y-auto">
          <div className="p-3">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Incident Feed</h2>
              <span className="text-xs text-muted-foreground">{incidents.filter(i => !i.resolved && !i.claimed).length} active</span>
            </div>

            <div className="space-y-2">
              <AnimatePresence>
                {incidents.filter(i => !i.resolved).map(inc => {
                  const config = INCIDENT_TYPES[inc.type];
                  const Icon = config.icon;
                  const timePercent = (inc.timeLeft / inc.maxTime) * 100;

                  return (
                    <motion.div
                      key={inc.id}
                      initial={{ opacity: 0, x: -20, height: 0 }}
                      animate={{ opacity: 1, x: 0, height: "auto" }}
                      exit={{ opacity: 0, x: 20, height: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <Card
                        className={`p-3 transition-all ${
                          inc.claimed
                            ? "border-primary/50 bg-primary/5 opacity-60"
                            : inc.severity >= 8
                            ? "border-red-500/40 hover:border-red-500/60"
                            : "hover:border-primary/40"
                        } ${crisisStorm && !inc.claimed ? "animate-pulse" : ""}`}
                        data-testid={`incident-card-${inc.id}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div
                            className="rounded-md p-1.5 shrink-0"
                            style={{ backgroundColor: config.color + "20" }}
                          >
                            <Icon className="h-4 w-4" style={{ color: config.color }} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <p className="text-xs font-semibold text-foreground truncate">{config.label}</p>
                              {inc.isCyber && <Badge variant="outline" className="text-[9px] px-1 py-0 text-red-500 border-red-500/40">CYBER</Badge>}
                              <TrustBadge entityType="incident" entityId={inc.id} entityData={inc} compact />
                            </div>
                            <p className="text-[11px] text-muted-foreground">{inc.zone} — Severity {inc.severity}/10</p>
                            <div className="flex items-center gap-2 mt-1.5">
                              <div className="flex-1">
                                <div className="h-1 rounded-full bg-muted overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all"
                                    style={{
                                      width: `${timePercent}%`,
                                      backgroundColor: timePercent > 50 ? "#22c55e" : timePercent > 25 ? "#f59e0b" : "#ef4444",
                                    }}
                                  />
                                </div>
                              </div>
                              <span className="text-[10px] font-mono text-muted-foreground">{inc.timeLeft}s</span>
                              <Badge variant="secondary" className="text-[9px] px-1 py-0">x{inc.multiplier.toFixed(1)}</Badge>
                            </div>
                          </div>
                          {!inc.claimed && (
                            <Button
                              size="sm"
                              className="h-7 text-xs shrink-0"
                              onClick={() => claimIncident(inc)}
                              disabled={!!claimedIncident}
                              data-testid={`button-claim-${inc.id}`}
                            >
                              CLAIM
                            </Button>
                          )}
                          {inc.claimed && (
                            <Badge className="bg-primary/20 text-primary text-[9px]">CLAIMED</Badge>
                          )}
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {incidents.filter(i => !i.resolved).length === 0 && (
                <div className="text-center py-8">
                  <Waves className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">All clear. Monitoring...</p>
                </div>
              )}
            </div>

            <div className="mt-3">
              <CommunityPulse incidents={incidents} />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-gradient-to-br from-background to-muted/20">
          {!claimedIncident && !showOutcome && (
            <div className="p-6 space-y-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="rounded-md p-2" style={{ backgroundColor: rank.color + "20" }}>
                  <rank.icon className="h-5 w-5" style={{ color: rank.color }} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold" style={{ color: rank.color }}>{rank.name}</span>
                    <span className="text-xs text-muted-foreground">{xp} XP{nextRank ? ` / ${nextRank.minXP}` : ""}</span>
                  </div>
                  <Progress value={xpProgress} className="h-2 mt-1" />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <Card className="p-3 text-center">
                  <p className="text-2xl font-bold text-foreground" data-testid="text-incidents-handled">{incidentsHandled}</p>
                  <p className="text-[10px] text-muted-foreground">Handled</p>
                </Card>
                <Card className="p-3 text-center">
                  <p className="text-2xl font-bold text-foreground">{perfectMatches}</p>
                  <p className="text-[10px] text-muted-foreground">Perfect</p>
                </Card>
                <Card className="p-3 text-center">
                  <p className="text-2xl font-bold text-orange-500">{streak}</p>
                  <p className="text-[10px] text-muted-foreground">Streak</p>
                </Card>
                <Card className="p-3 text-center">
                  <p className="text-2xl font-bold text-primary">x{streakMultiplier}</p>
                  <p className="text-[10px] text-muted-foreground">Multiplier</p>
                </Card>
              </div>

              <Card className="p-4">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Daily Missions</h3>
                <div className="space-y-3">
                  {missions.map(m => (
                    <div key={m.id} className="flex items-center gap-3">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-foreground">{m.title}</span>
                          <span className="text-[10px] text-muted-foreground">{m.current}/{m.target}</span>
                        </div>
                        <Progress value={(m.current / m.target) * 100} className="h-1.5" />
                      </div>
                      {m.current >= m.target ? (
                        <Badge className="bg-green-500/20 text-green-500 text-[9px]"><Award className="h-3 w-3 mr-0.5" />{m.reward}</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[9px]">{m.reward}</Badge>
                      )}
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-4">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Rank Progression</h3>
                <div className="grid grid-cols-3 gap-2">
                  {RANKS.map(r => {
                    const achieved = xp >= r.minXP;
                    return (
                      <div
                        key={r.name}
                        className={`text-center p-2 rounded-md border transition-all ${
                          achieved ? "border-primary/30 bg-primary/5" : "border-border bg-muted/30 opacity-50"
                        }`}
                      >
                        <r.icon className="h-4 w-4 mx-auto mb-1" style={{ color: achieved ? r.color : "#6b7280" }} />
                        <p className="text-[10px] font-medium" style={{ color: achieved ? r.color : "#6b7280" }}>{r.name}</p>
                        <p className="text-[9px] text-muted-foreground">{r.minXP} XP</p>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <div className="text-center">
                <p className="text-xs text-muted-foreground">Claim an incident from the feed to begin response</p>
              </div>
            </div>
          )}

          {claimedIncident && !showOutcome && (
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {(() => { const Icon = INCIDENT_TYPES[claimedIncident.type].icon; return <Icon className="h-5 w-5" style={{ color: INCIDENT_TYPES[claimedIncident.type].color }} />; })()}
                  <div>
                    <h2 className="text-sm font-bold text-foreground">{INCIDENT_TYPES[claimedIncident.type].label}</h2>
                    <p className="text-xs text-muted-foreground">{claimedIncident.zone} — Severity {claimedIncident.severity}/10</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`flex items-center gap-1 px-2.5 py-1 rounded-md ${resolveTimer <= 10 ? "bg-red-500/20" : "bg-muted"}`}>
                    <Clock className={`h-3.5 w-3.5 ${resolveTimer <= 10 ? "text-red-500 animate-pulse" : "text-muted-foreground"}`} />
                    <span className={`text-sm font-mono font-bold ${resolveTimer <= 10 ? "text-red-500" : "text-foreground"}`} data-testid="text-resolve-timer">
                      {resolveTimer}s
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (resolveTimerRef.current) { clearInterval(resolveTimerRef.current); resolveTimerRef.current = null; }
                      if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
                      setAudioPlaying(false);
                      setClaimedIncident(null);
                      setBriefing(null);
                      setSelectedTools([]);
                      setResolveStep(0);
                    }}
                    data-testid="button-cancel-claim"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {claimedIncident.isCyber && (
                <Card className="p-3 border-red-500/30 bg-red-500/5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-red-500 uppercase">Cyber Threat Score</span>
                    <span className="text-sm font-bold text-red-500">{cyberThreatScore}%</span>
                  </div>
                  <Progress value={cyberThreatScore} className="h-2" />
                  <p className="text-[10px] text-muted-foreground mt-1">
                    Powered by CrowdStrike AI threat detection
                  </p>
                </Card>
              )}

              <Card className="p-3">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase">
                    AI Briefing
                    <Badge variant="outline" className="text-[9px] ml-1.5">Groq</Badge>
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 text-[10px] gap-1"
                    disabled={audioPlaying || !voiceEnabled}
                    onClick={() => {
                      if (briefing) playVoiceAlert(briefing.briefing);
                    }}
                    data-testid="button-voice-brief"
                  >
                    <Volume2 className="h-3 w-3" />
                    {audioPlaying ? "Playing..." : "Voice Alert"}
                    <Badge variant="secondary" className="text-[8px] px-1">ElevenLabs</Badge>
                  </Button>
                </div>
                {briefingLoading ? (
                  <div className="flex items-center gap-2 p-2 bg-muted/50 rounded">
                    <div className="animate-spin h-3.5 w-3.5 border-2 border-primary border-t-transparent rounded-full" />
                    <span className="text-xs text-muted-foreground">AI analyzing incident...</span>
                  </div>
                ) : briefing ? (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground leading-relaxed bg-muted/50 p-2 rounded">{briefing.briefing}</p>
                    <div className="mt-1.5">
                      <VoiceBriefing text={briefing.briefing} showAdvisory compact={false} label="Play Briefing" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2 rounded bg-muted/50">
                        <p className="text-[9px] font-semibold text-muted-foreground uppercase mb-0.5">Strategy</p>
                        <p className="text-[11px] text-foreground">{briefing.strategy}</p>
                      </div>
                      <div className="p-2 rounded bg-muted/50">
                        <p className="text-[9px] font-semibold text-muted-foreground uppercase mb-0.5">Confidence</p>
                        <div className="flex items-center gap-1.5">
                          <Progress value={briefing.confidence} className="h-1.5 flex-1" />
                          <span className="text-xs font-bold text-foreground">{briefing.confidence}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </Card>

              <AdvancedForecast
                incidentType={claimedIncident.type}
                severity={claimedIncident.severity}
                compact
              />

              <Card className="p-3">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase">
                    {claimedIncident.isCyber ? "Cyber Defense Actions" : "Response Actions"}
                  </h3>
                  <div className="flex gap-1">
                    {[1, 2, 3].map(s => (
                      <div
                        key={s}
                        className={`w-5 h-1.5 rounded-full ${resolveStep >= s ? "bg-primary" : "bg-muted"}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(claimedIncident.isCyber ? CYBER_TOOLS : POLLUTION_TOOLS).map(tool => {
                    const isSelected = selectedTools.includes(tool.id);
                    const Icon = tool.icon;
                    const bestTools = INCIDENT_TYPES[claimedIncident.type].bestTools;
                    const isCorrect = isSelected && bestTools.includes(tool.id);
                    const isWrong = isSelected && !bestTools.includes(tool.id);

                    return (
                      <Button
                        key={tool.id}
                        variant={isSelected ? "default" : "outline"}
                        className={`h-auto py-2.5 px-3 justify-start gap-2 text-xs transition-all ${
                          isCorrect ? "bg-green-600 hover:bg-green-700 border-green-500" :
                          isWrong ? "bg-orange-600 hover:bg-orange-700 border-orange-500" : ""
                        }`}
                        disabled={isSelected || selectedTools.length >= 3}
                        onClick={() => selectTool(tool.id)}
                        data-testid={`button-tool-${tool.id}`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{tool.label}</span>
                        {isCorrect && <CheckCircle className="h-3 w-3 ml-auto" />}
                        {isWrong && <XCircle className="h-3 w-3 ml-auto" />}
                      </Button>
                    );
                  })}
                </div>

                {selectedTools.length >= 3 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3"
                  >
                    <Button
                      className="w-full h-10 text-sm font-bold gap-2"
                      onClick={resolveIncident}
                      data-testid="button-resolve"
                    >
                      <Zap className="h-4 w-4" />
                      RESOLVE INCIDENT
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </motion.div>
                )}
              </Card>

              {claimedIncident.isCyber && (
                <Card className="p-3 border-purple-500/20">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="h-4 w-4 text-purple-500" />
                    <h3 className="text-xs font-semibold text-purple-500 uppercase">CrowdStrike Security Console</h3>
                  </div>
                  <div className="space-y-1 font-mono text-[10px] text-muted-foreground bg-black/50 rounded p-2 max-h-24 overflow-y-auto">
                    <p className="text-red-400">[ALERT] Anomalous traffic pattern detected - {claimedIncident.zone} sensor node</p>
                    <p className="text-yellow-400">[WARN] Authentication token mismatch on endpoint /api/sensors/{Math.floor(Math.random() * 99)}</p>
                    <p className="text-green-400">[INFO] Initiating automated threat assessment...</p>
                    <p className="text-red-400">[ALERT] Potential {claimedIncident.type.replace("_", " ")} in progress</p>
                    <p className="text-blue-400">[SCAN] Running behavioral analysis on network traffic</p>
                    {selectedTools.includes("isolate") && <p className="text-green-400">[OK] Node isolation successful</p>}
                    {selectedTools.includes("audit") && <p className="text-green-400">[OK] Log audit initiated - 847 entries scanned</p>}
                    {selectedTools.includes("patch") && <p className="text-green-400">[OK] Security patch deployed to affected systems</p>}
                    {selectedTools.includes("reset") && <p className="text-green-400">[OK] Authentication tokens regenerated</p>}
                  </div>
                </Card>
              )}
            </div>
          )}

          <AnimatePresence>
            {showOutcome && lastOutcome && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="absolute inset-0 flex items-center justify-center bg-black/40 z-50"
              >
                <Card className={`p-6 w-96 text-center max-h-[90vh] overflow-y-auto ${lastOutcome.success ? "border-green-500/50" : "border-red-500/50"}`}>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", damping: 10 }}
                  >
                    {lastOutcome.success ? (
                      <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                    ) : (
                      <XCircle className="h-12 w-12 text-red-500 mx-auto mb-3" />
                    )}
                  </motion.div>

                  <h3 className="text-lg font-bold text-foreground mb-1">
                    {lastOutcome.success
                      ? lastOutcome.accuracy ? "PERFECT RESPONSE!" : "INCIDENT RESOLVED"
                      : "RESPONSE FAILED"
                    }
                  </h3>

                  {lastOutcome.success && (
                    <>
                      <motion.p
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="text-2xl font-bold text-primary mb-3"
                      >
                        +{lastOutcome.score} pts
                      </motion.p>

                      {lastOutcome.accuracy && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.3 }}
                        >
                          <Badge className="bg-yellow-500/20 text-yellow-500 mb-3">
                            <Sparkles className="h-3 w-3 mr-1" /> Perfect Tool Match!
                          </Badge>
                        </motion.div>
                      )}

                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.5 }}
                        className="grid grid-cols-2 gap-2 text-left"
                      >
                        <div className="p-2 rounded bg-muted/50">
                          <p className="text-[10px] text-muted-foreground">Wildlife Saved</p>
                          <p className="text-sm font-bold text-green-500">{lastOutcome.impact.wildlifeSaved}</p>
                        </div>
                        <div className="p-2 rounded bg-muted/50">
                          <p className="text-[10px] text-muted-foreground">Beach Days</p>
                          <p className="text-sm font-bold text-blue-500">{lastOutcome.impact.beachDays}</p>
                        </div>
                        <div className="p-2 rounded bg-muted/50">
                          <p className="text-[10px] text-muted-foreground">CO₂ Offset (tons)</p>
                          <p className="text-sm font-bold text-emerald-500">{lastOutcome.impact.carbonOffset}</p>
                        </div>
                        <div className="p-2 rounded bg-muted/50">
                          <p className="text-[10px] text-muted-foreground">Plastic (kg)</p>
                          <p className="text-sm font-bold text-amber-500">{lastOutcome.impact.plasticRemoved}</p>
                        </div>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.7 }}
                        className="mt-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ImpactStoryCard
                          incidentType={lastOutcome.incidentType ? INCIDENT_TYPES[lastOutcome.incidentType].label : "Incident"}
                          location={lastOutcome.zone || "Unknown"}
                          healthBefore={Math.max(20, 85 - (lastOutcome.severity || 5) * 7)}
                          healthAfter={Math.min(98, 85 + Math.floor(lastOutcome.score / 50))}
                          wasteRemoved={lastOutcome.impact.plasticRemoved}
                          wildlifeSaved={lastOutcome.impact.wildlifeSaved}
                          carbonOffset={lastOutcome.impact.carbonOffset}
                          score={lastOutcome.score}
                          isPerfect={lastOutcome.accuracy}
                        />
                      </motion.div>
                    </>
                  )}

                  {!lastOutcome.success && (
                    <p className="text-sm text-muted-foreground">Time expired. Streak lost. Try again!</p>
                  )}
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
