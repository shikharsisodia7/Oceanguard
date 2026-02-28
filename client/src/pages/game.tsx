import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { VoiceBriefing } from "@/components/voice-briefing";
import AdvancedForecast from "@/components/advanced-forecast";
import {
  Play,
  Pause,
  RotateCcw,
  Zap,
  Ship,
  Users,
  Radar,
  Shield,
  Gavel,
  AlertTriangle,
  ChevronRight,
  X,
  Trophy,
  Heart,
  Clock,
  Target,
  TrendingDown,
  TrendingUp,
  Star,
  Lock,
  Waves,
  Flame,
  Skull,
  Fish,
  Droplets,
  Anchor,
} from "lucide-react";

interface Incident {
  id: string;
  type: "oil_slick" | "algae_bloom" | "plastic_patch" | "sewage_spill" | "illegal_dumping" | "ghost_gear";
  zone: number;
  severity: number;
  spreadRate: number;
  publicImpact: number;
  currentSpread: number;
  mitigated: boolean;
  assignedResources: string[];
  comboTimer: number | null;
}

interface Resources {
  drones: number;
  boats: number;
  volunteers: number;
  sensors: number;
  booms: number;
  enforcement: number;
}

interface Upgrades {
  droneCamera: number;
  boatSpeed: number;
  volunteerTurnout: number;
  sensorAccuracy: number;
}

interface Zone {
  id: number;
  name: string;
  x: number;
  y: number;
  health: number;
}

interface Mission {
  id: number;
  name: string;
  description: string;
  incidentTypes: Incident["type"][];
  maxIncidents: number;
  difficulty: number;
}

const ZONES: Zone[] = [
  { id: 0, name: "Point Reyes", x: 120, y: 60, health: 100 },
  { id: 1, name: "Marin Headlands", x: 155, y: 110, health: 100 },
  { id: 2, name: "SF Bay", x: 200, y: 140, health: 100 },
  { id: 3, name: "Pacifica", x: 145, y: 180, health: 100 },
  { id: 4, name: "Half Moon Bay", x: 120, y: 240, health: 100 },
  { id: 5, name: "Oakland/Alameda", x: 240, y: 155, health: 100 },
  { id: 6, name: "Santa Cruz", x: 160, y: 340, health: 100 },
  { id: 7, name: "Monterey", x: 190, y: 400, health: 100 },
];

const INCIDENT_CONFIG: Record<Incident["type"], { label: string; color: string; icon: any; baseSpread: number }> = {
  oil_slick: { label: "Oil Slick", color: "#1a1a2e", icon: Droplets, baseSpread: 3.5 },
  algae_bloom: { label: "Algae Bloom", color: "#22c55e", icon: Waves, baseSpread: 2.8 },
  plastic_patch: { label: "Plastic Patch", color: "#f59e0b", icon: Anchor, baseSpread: 1.5 },
  sewage_spill: { label: "Sewage Spill", color: "#854d0e", icon: Flame, baseSpread: 4.0 },
  illegal_dumping: { label: "Illegal Dumping", color: "#dc2626", icon: Skull, baseSpread: 2.0 },
  ghost_gear: { label: "Ghost Gear", color: "#6366f1", icon: Fish, baseSpread: 1.8 },
};

const RESOURCE_CONFIG: Record<string, { label: string; icon: any; cost: number; effectiveness: number }> = {
  drones: { label: "Drones", icon: Radar, cost: 50, effectiveness: 1.5 },
  boats: { label: "Cleanup Boats", icon: Ship, cost: 80, effectiveness: 2.5 },
  volunteers: { label: "Volunteers", icon: Users, cost: 30, effectiveness: 1.0 },
  sensors: { label: "Sensor Buoys", icon: Zap, cost: 40, effectiveness: 1.2 },
  booms: { label: "Coast Booms", icon: Shield, cost: 60, effectiveness: 2.0 },
  enforcement: { label: "Enforcement", icon: Gavel, cost: 100, effectiveness: 3.0 },
};

const MISSIONS: Mission[] = [
  { id: 1, name: "Tutorial: First Response", description: "Learn the basics. A small plastic patch has appeared near Half Moon Bay.", incidentTypes: ["plastic_patch"], maxIncidents: 1, difficulty: 1 },
  { id: 2, name: "Storm Surge Microplastics", description: "A storm has washed microplastics across multiple zones. Contain the spread.", incidentTypes: ["plastic_patch", "ghost_gear"], maxIncidents: 2, difficulty: 2 },
  { id: 3, name: "Port Oil Spill", description: "A tanker accident in Oakland has caused a major oil spill spreading toward SF Bay.", incidentTypes: ["oil_slick"], maxIncidents: 2, difficulty: 3 },
  { id: 4, name: "Heatwave Algae Bloom", description: "Record temperatures are triggering massive algae blooms along the coast.", incidentTypes: ["algae_bloom"], maxIncidents: 3, difficulty: 4 },
  { id: 5, name: "Sewage Line Rupture", description: "A major sewage line has ruptured near Pacifica. Public health is at risk.", incidentTypes: ["sewage_spill", "algae_bloom"], maxIncidents: 3, difficulty: 5 },
  { id: 6, name: "Illegal Dumping Ring", description: "Intelligence reports coordinated illegal dumping operations across the coast.", incidentTypes: ["illegal_dumping", "sewage_spill"], maxIncidents: 4, difficulty: 6 },
  { id: 7, name: "Perfect Storm", description: "Multiple simultaneous crises. Everything at once. This is the final test.", incidentTypes: ["oil_slick", "algae_bloom", "plastic_patch", "sewage_spill", "illegal_dumping", "ghost_gear"], maxIncidents: 6, difficulty: 8 },
];

function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

function getHealthColor(health: number): string {
  if (health > 70) return "#22c55e";
  if (health > 40) return "#f59e0b";
  return "#ef4444";
}

export default function Game() {
  const [gameState, setGameState] = useState<"menu" | "playing" | "briefing" | "between" | "gameover" | "victory">("menu");
  const [mode, setMode] = useState<"story" | "endless">("story");
  const [mission, setMission] = useState(1);
  const [day, setDay] = useState(1);
  const [score, setScore] = useState(100);
  const [budget, setBudget] = useState(300);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isPaused, setIsPaused] = useState(false);
  const [zones, setZones] = useState<Zone[]>(ZONES.map(z => ({ ...z })));
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [briefingText, setBriefingText] = useState("");
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [totalScore, setTotalScore] = useState(0);
  const [comboActive, setComboActive] = useState(false);
  const [comboMessage, setComboMessage] = useState("");
  const [resources, setResources] = useState<Resources>({
    drones: 3, boats: 2, volunteers: 5, sensors: 4, booms: 3, enforcement: 1,
  });
  const [upgrades, setUpgrades] = useState<Upgrades>({
    droneCamera: 0, boatSpeed: 0, volunteerTurnout: 0, sensorAccuracy: 0,
  });
  const [predictions, setPredictions] = useState<number[]>([]);
  const [log, setLog] = useState<string[]>([]);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const gameLoopRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const incidentsRef = useRef<Incident[]>(incidents);
  const upgradesRef = useRef<Upgrades>(upgrades);
  const gameStateRef = useRef(gameState);
  const briefingSeqRef = useRef(0);

  useEffect(() => { incidentsRef.current = incidents; }, [incidents]);
  useEffect(() => { upgradesRef.current = upgrades; }, [upgrades]);
  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);

  const starPositions = useMemo(() =>
    Array.from({ length: 20 }).map(() => ({
      w: 2 + Math.random() * 3,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      dur: `${2 + Math.random() * 3}s`,
      delay: `${Math.random() * 2}s`,
    })), []);

  const addLog = useCallback((msg: string) => {
    setLog(prev => [`[Day ${day}] ${msg}`, ...prev].slice(0, 50));
  }, [day]);

  const spawnIncident = useCallback((forceType?: Incident["type"]) => {
    const types: Incident["type"][] = mode === "story"
      ? MISSIONS[mission - 1].incidentTypes
      : ["oil_slick", "algae_bloom", "plastic_patch", "sewage_spill", "illegal_dumping", "ghost_gear"];
    const type = forceType || types[Math.floor(Math.random() * types.length)];
    const zone = Math.floor(Math.random() * ZONES.length);
    const difficulty = mode === "story" ? MISSIONS[mission - 1].difficulty : Math.min(1 + day * 0.5, 8);
    const severity = Math.min(10, Math.floor(Math.random() * 4 + difficulty));
    const config = INCIDENT_CONFIG[type];

    const incident: Incident = {
      id: generateId(),
      type,
      zone,
      severity,
      spreadRate: config.baseSpread * (0.8 + Math.random() * 0.4) * (1 + difficulty * 0.1),
      publicImpact: Math.floor(severity * (1 + Math.random())),
      currentSpread: severity * 2,
      mitigated: false,
      assignedResources: [],
      comboTimer: null,
    };

    setIncidents(prev => [...prev, incident]);
    addLog(`${config.label} detected in ${ZONES[zone].name}! Severity: ${severity}/10`);
    return incident;
  }, [mode, mission, day, addLog]);

  const startGame = useCallback((selectedMode: "story" | "endless", missionNum = 1) => {
    setMode(selectedMode);
    setMission(missionNum);
    setDay(1);
    setScore(100);
    setBudget(300);
    setTimeLeft(60);
    setIsPaused(false);
    setIncidents([]);
    setSelectedIncident(null);
    setTotalScore(0);
    setComboActive(false);
    setComboMessage("");
    setZones(ZONES.map(z => ({ ...z })));
    setResources({ drones: 3, boats: 2, volunteers: 5, sensors: 4, booms: 3, enforcement: 1 });
    setUpgrades({ droneCamera: 0, boatSpeed: 0, volunteerTurnout: 0, sensorAccuracy: 0 });
    setPredictions([]);
    setLog([]);
    setGameState("playing");
  }, []);

  useEffect(() => {
    if (gameState === "playing" && incidents.length === 0 && !isPaused) {
      const maxInc = mode === "story" ? MISSIONS[mission - 1].maxIncidents : Math.min(2 + Math.floor(day / 2), 6);
      const count = Math.min(maxInc, mode === "story" && mission === 1 ? 1 : Math.floor(Math.random() * 2) + 1);
      for (let i = 0; i < count; i++) {
        setTimeout(() => spawnIncident(), i * 1500);
      }
    }
  }, [gameState, day]);

  useEffect(() => {
    if (gameState !== "playing" || isPaused) {
      if (timerRef.current) clearInterval(timerRef.current);
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          if (gameLoopRef.current) clearInterval(gameLoopRef.current);
          setGameState("between");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    gameLoopRef.current = setInterval(() => {
      const upg = upgradesRef.current;

      setIncidents(prev => {
        const updated = prev.map(inc => {
          if (inc.mitigated) return inc;

          const mitigation = inc.assignedResources.reduce((sum, r) => {
            const config = RESOURCE_CONFIG[r];
            return sum + (config?.effectiveness || 0);
          }, 0);

          const upgradeBonus = 1 + (upg.droneCamera * 0.1) + (upg.sensorAccuracy * 0.1);
          const hasCombo = inc.assignedResources.includes("booms") && inc.assignedResources.includes("boats");
          const comboBonus = hasCombo ? 1.5 : 1;
          const totalMitigation = mitigation * upgradeBonus * comboBonus;

          const windFactor = 0.8 + Math.random() * 0.4;
          const currentFactor = 0.9 + Math.random() * 0.2;
          const spreadDelta = inc.spreadRate * windFactor * currentFactor * (hasCombo ? 0.75 : 1);
          const newSpread = Math.max(0, inc.currentSpread + (spreadDelta - totalMitigation) * 0.5);

          if (newSpread <= 0) {
            return { ...inc, currentSpread: 0, mitigated: true };
          }

          return { ...inc, currentSpread: Math.min(100, newSpread) };
        });

        setZones(zPrev => zPrev.map(zone => {
          const zoneIncs = updated.filter(i => i.zone === zone.id && !i.mitigated);
          const damage = zoneIncs.reduce((sum, i) => sum + i.currentSpread * 0.05, 0);
          return { ...zone, health: Math.max(0, Math.min(100, zone.health - damage)) };
        }));

        setScore(sPrev => {
          const activeIncs = updated.filter(i => !i.mitigated);
          const totalDamage = activeIncs.reduce((sum, i) => sum + i.currentSpread * 0.02 * i.severity * 0.1, 0);
          const newScore = Math.max(0, Math.min(100, sPrev - totalDamage));
          if (newScore <= 20) {
            setGameState("gameover");
          }
          return newScore;
        });

        return updated;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [gameState, isPaused]);

  useEffect(() => {
    if (gameState === "between") {
      const curIncidents = incidentsRef.current;
      const mitigatedCount = curIncidents.filter(i => i.mitigated).length;
      setTotalScore(prev => {
        const roundScore = Math.floor(score * 10 + mitigatedCount * 50 + budget * 0.5);
        return prev + roundScore;
      });

      const allMitigated = curIncidents.every(i => i.mitigated);
      if (mode === "story" && allMitigated && mission >= 7) {
        setGameState("victory");
      }
    }
  }, [gameState]);

  const nextRound = useCallback(() => {
    if (mode === "story") {
      setMission(prev => Math.min(prev + 1, 7));
    }
    setDay(prev => prev + 1);
    setTimeLeft(60);
    setIncidents([]);
    setSelectedIncident(null);
    setBudget(prev => prev + 150 + (mode === "story" ? MISSIONS[Math.min(mission, 6)].difficulty * 20 : day * 10));
    setResources(prev => ({
      drones: prev.drones + 1,
      boats: prev.boats + 1,
      volunteers: prev.volunteers + 2,
      sensors: prev.sensors + 1,
      booms: prev.booms + 1,
      enforcement: prev.enforcement + (day % 2 === 0 ? 1 : 0),
    }));
    setZones(prev => prev.map(z => ({ ...z, health: Math.min(100, z.health + 10) })));
    setGameState("playing");
  }, [mode, mission, day]);

  const assignResource = useCallback((incidentId: string, resourceType: string) => {
    const config = RESOURCE_CONFIG[resourceType];
    if (!config) return;

    setResources(prev => {
      const key = resourceType as keyof Resources;
      if (prev[key] <= 0) return prev;
      return { ...prev, [key]: prev[key] - 1 };
    });

    setBudget(prev => Math.max(0, prev - config.cost));

    setIncidents(prev => prev.map(inc => {
      if (inc.id !== incidentId) return inc;
      const updated = { ...inc, assignedResources: [...inc.assignedResources, resourceType] };

      if (resourceType === "booms" || resourceType === "boats") {
        const other = resourceType === "booms" ? "boats" : "booms";
        if (!inc.assignedResources.includes(other)) {
          updated.comboTimer = Date.now();
        } else if (inc.comboTimer && Date.now() - inc.comboTimer < 10000) {
          setComboActive(true);
          setComboMessage("Containment Bonus! -25% spread rate");
          setTimeout(() => { setComboActive(false); setComboMessage(""); }, 3000);
          addLog("COMBO: Containment Bonus activated! Booms + Boats = -25% spread");
        }
      }

      return updated;
    }));

    addLog(`Deployed ${config.label} to incident`);
  }, [addLog]);

  const fetchBriefing = useCallback(async (incident: Incident) => {
    const seq = ++briefingSeqRef.current;
    setBriefingLoading(true);
    setBriefingText("");
    try {
      const resp = await fetch("/api/game/briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          incidentType: incident.type,
          zone: ZONES[incident.zone].name,
          severity: incident.severity,
          spread: incident.currentSpread,
        }),
      });
      const data = await resp.json();
      if (seq === briefingSeqRef.current) {
        setBriefingText(data.briefing || "No briefing available.");
      }
    } catch {
      if (seq === briefingSeqRef.current) {
        const config = INCIDENT_CONFIG[incident.type];
        setBriefingText(`ALERT: ${config.label} detected in ${ZONES[incident.zone].name}. Severity level ${incident.severity}/10. Current spread: ${incident.currentSpread.toFixed(1)}%. Deploy cleanup resources immediately. Recommended: Use ${incident.type === "oil_slick" ? "booms and boats" : incident.type === "algae_bloom" ? "sensors and drones" : "volunteers and enforcement"} for maximum effectiveness.`);
      }
    } finally {
      if (seq === briefingSeqRef.current) {
        setBriefingLoading(false);
      }
    }
  }, []);

  const openIncident = useCallback((incident: Incident) => {
    setSelectedIncident(incident);
    fetchBriefing(incident);

    const config = INCIDENT_CONFIG[incident.type];
    const preds: number[] = [];
    let spread = incident.currentSpread;
    const mitigation = incident.assignedResources.reduce((sum, r) => sum + (RESOURCE_CONFIG[r]?.effectiveness || 0), 0);
    for (let t = 0; t < 6; t++) {
      spread = Math.max(0, spread + (config.baseSpread * 1.0 - mitigation) * 0.5);
      preds.push(Math.min(100, spread));
    }
    setPredictions(preds);
  }, [fetchBriefing]);

  const buyUpgrade = useCallback((type: keyof Upgrades, cost: number) => {
    if (budget < cost) return;
    setBudget(prev => prev - cost);
    setUpgrades(prev => ({ ...prev, [type]: prev[type] + 1 }));
    addLog(`Upgrade purchased: ${type} (Level ${upgrades[type] + 1})`);
  }, [budget, upgrades, addLog]);

  if (gameState === "menu") {
    return (
      <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-game-title">Ocean Response</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            You are the lead responder for an ocean-health AI system. Detect, predict, and stop pollution events
            across the California coast before it is too late.
          </p>
          <Badge className="mt-2">Powered by Groq AI</Badge>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          <Card className="p-6 cursor-pointer hover:border-primary transition-colors" onClick={() => startGame("story")} data-testid="button-story-mode">
            <div className="text-center space-y-3">
              <div className="w-14 h-14 rounded-md bg-primary/10 flex items-center justify-center mx-auto">
                <Target className="h-7 w-7 text-primary" />
              </div>
              <h2 className="text-xl font-bold text-foreground">Story Mode</h2>
              <p className="text-sm text-muted-foreground">
                7 escalating missions from tutorial to the Perfect Storm finale. Each mission introduces new threats and challenges.
              </p>
              <div className="flex flex-wrap gap-1 justify-center">
                {MISSIONS.map(m => (
                  <Badge key={m.id} variant="secondary" className="text-xs">{m.id}</Badge>
                ))}
              </div>
            </div>
          </Card>

          <Card className="p-6 cursor-pointer hover:border-primary transition-colors" onClick={() => startGame("endless")} data-testid="button-endless-mode">
            <div className="text-center space-y-3">
              <div className="w-14 h-14 rounded-md bg-orange-500/10 flex items-center justify-center mx-auto">
                <Waves className="h-7 w-7 text-orange-500" />
              </div>
              <h2 className="text-xl font-bold text-foreground">Endless Mode</h2>
              <p className="text-sm text-muted-foreground">
                Continuous waves of incidents with increasing difficulty. How long can you keep the ocean healthy?
              </p>
              <Badge variant="outline">High Score Challenge</Badge>
            </div>
          </Card>
        </div>

        <Card className="p-6 max-w-3xl mx-auto">
          <h3 className="font-semibold text-foreground mb-3">How to Play</h3>
          <div className="grid md:grid-cols-3 gap-4 text-sm text-muted-foreground">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
              <span>Incidents spawn each round. Click zones on the map to respond.</span>
            </div>
            <div className="flex items-start gap-2">
              <Ship className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
              <span>Deploy resources (drones, boats, volunteers) to contain and mitigate threats.</span>
            </div>
            <div className="flex items-start gap-2">
              <Star className="h-4 w-4 text-yellow-500 shrink-0 mt-0.5" />
              <span>Deploy booms + boats within 10s for a Containment Bonus combo!</span>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (gameState === "gameover") {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center space-y-6">
        <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mx-auto">
          <Skull className="h-10 w-10 text-red-500" />
        </div>
        <h1 className="text-3xl font-bold text-foreground">Mission Failed</h1>
        <p className="text-muted-foreground">
          Ocean health dropped below critical levels. Marine ecosystems have suffered irreversible damage.
        </p>
        <Card className="p-6 inline-block">
          <div className="grid grid-cols-3 gap-6">
            <div><p className="text-2xl font-bold text-foreground">{totalScore}</p><p className="text-xs text-muted-foreground">Total Score</p></div>
            <div><p className="text-2xl font-bold text-foreground">{day}</p><p className="text-xs text-muted-foreground">Days Survived</p></div>
            <div><p className="text-2xl font-bold text-foreground">{Math.round(score)}</p><p className="text-xs text-muted-foreground">Final Health</p></div>
          </div>
        </Card>
        <div className="flex gap-3 justify-center">
          <Button onClick={() => startGame(mode, mode === "story" ? mission : 1)} data-testid="button-retry">
            <RotateCcw className="h-4 w-4 mr-2" /> Retry
          </Button>
          <Button variant="outline" onClick={() => setGameState("menu")} data-testid="button-menu">
            Main Menu
          </Button>
        </div>
      </div>
    );
  }

  if (gameState === "victory") {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center space-y-6">
        <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center mx-auto">
          <Trophy className="h-10 w-10 text-green-500" />
        </div>
        <h1 className="text-3xl font-bold text-foreground">Mission Complete!</h1>
        <p className="text-muted-foreground">
          You've successfully defended the California coast through all 7 missions.
          The ocean is safe -- for now.
        </p>
        <Card className="p-6 inline-block">
          <div className="grid grid-cols-3 gap-6">
            <div><p className="text-2xl font-bold text-green-500">{totalScore}</p><p className="text-xs text-muted-foreground">Total Score</p></div>
            <div><p className="text-2xl font-bold text-foreground">7/7</p><p className="text-xs text-muted-foreground">Missions</p></div>
            <div><p className="text-2xl font-bold text-foreground">{Math.round(score)}</p><p className="text-xs text-muted-foreground">Final Health</p></div>
          </div>
        </Card>
        <div className="flex gap-3 justify-center">
          <Button onClick={() => startGame("endless")} data-testid="button-endless-after-victory">
            Try Endless Mode <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
          <Button variant="outline" onClick={() => setGameState("menu")} data-testid="button-menu-victory">
            Main Menu
          </Button>
        </div>
      </div>
    );
  }

  if (gameState === "between") {
    return (
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground mb-1">
            {mode === "story" ? `Mission ${mission} Complete` : `Day ${day} Complete`}
          </h2>
          <p className="text-muted-foreground">Prepare for the next challenge. Purchase upgrades with your budget.</p>
          <p className="text-lg font-semibold text-primary mt-2">Score: {totalScore} | Budget: ${budget}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Card className="p-5">
            <h3 className="font-semibold text-foreground mb-3">Upgrades</h3>
            <div className="space-y-2">
              {[
                { key: "droneCamera" as const, label: "Drone Camera", desc: "+10% detection effectiveness", cost: 100 },
                { key: "boatSpeed" as const, label: "Boat Speed", desc: "+10% cleanup speed", cost: 120 },
                { key: "volunteerTurnout" as const, label: "Volunteer Turnout", desc: "+2 volunteers per round", cost: 80 },
                { key: "sensorAccuracy" as const, label: "Sensor Accuracy", desc: "+10% mitigation accuracy", cost: 90 },
              ].map(upg => (
                <div key={upg.key} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                  <div>
                    <p className="text-sm font-medium text-foreground">{upg.label} (Lv.{upgrades[upg.key]})</p>
                    <p className="text-xs text-muted-foreground">{upg.desc}</p>
                  </div>
                  <Button
                    size="sm"
                    disabled={budget < upg.cost}
                    onClick={() => buyUpgrade(upg.key, upg.cost)}
                    data-testid={`button-upgrade-${upg.key}`}
                  >
                    ${upg.cost}
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-semibold text-foreground mb-3">
              {mode === "story" ? `Next: Mission ${Math.min(mission + 1, 7)}` : `Day ${day + 1} Preview`}
            </h3>
            {mode === "story" && mission < 7 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">{MISSIONS[mission].name}</p>
                <p className="text-sm text-muted-foreground">{MISSIONS[mission].description}</p>
                <div className="flex gap-1 flex-wrap">
                  {MISSIONS[mission].incidentTypes.map(t => (
                    <Badge key={t} variant="outline" className="text-xs">{INCIDENT_CONFIG[t].label}</Badge>
                  ))}
                </div>
                <Badge variant="secondary">Difficulty: {MISSIONS[mission].difficulty}/8</Badge>
              </div>
            )}
            {(mode === "endless" || mission >= 7) && (
              <p className="text-sm text-muted-foreground">Increasing threat levels. More incidents, faster spread, higher stakes.</p>
            )}

            <div className="mt-4">
              <h4 className="text-sm font-medium text-foreground mb-2">Current Resources</h4>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(resources).map(([key, val]) => (
                  <div key={key} className="text-center p-1.5 rounded bg-muted/50">
                    <p className="text-lg font-bold text-foreground">{val}</p>
                    <p className="text-xs text-muted-foreground">{RESOURCE_CONFIG[key]?.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        <div className="text-center">
          <Button onClick={nextRound} className="gap-2" data-testid="button-next-round">
            {mode === "story" ? `Start Mission ${Math.min(mission + 1, 7)}` : `Start Day ${day + 1}`}
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between p-3 border-b border-border bg-background">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 text-red-500" />
            <div className="w-32">
              <Progress value={score} className="h-2" />
            </div>
            <span className="text-sm font-bold" style={{ color: getHealthColor(score) }} data-testid="text-health-score">
              {Math.round(score)}%
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span className="font-mono font-bold" data-testid="text-timer">{timeLeft}s</span>
          </div>
          <Badge variant="secondary" data-testid="text-budget">${budget}</Badge>
          <Badge variant="outline">
            {mode === "story" ? `Mission ${mission}/7` : `Day ${day}`}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground" data-testid="text-total-score">Score: {totalScore}</span>
          <Button size="icon" variant="ghost" onClick={() => setIsPaused(!isPaused)} data-testid="button-pause">
            {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </Button>
          <Button size="icon" variant="ghost" onClick={() => setGameState("menu")} data-testid="button-back-menu">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {comboActive && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute top-14 left-1/2 -translate-x-1/2 z-50"
          >
            <Badge className="bg-yellow-500 text-black text-sm px-4 py-1 animate-pulse">{comboMessage}</Badge>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 relative bg-gradient-to-b from-[#0a1628] to-[#0d2847] overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            {starPositions.map((s, i) => (
              <div
                key={i}
                className="absolute rounded-full bg-cyan-400"
                style={{
                  width: s.w,
                  height: s.w,
                  left: s.left,
                  top: s.top,
                  animation: `pulse ${s.dur} ease-in-out infinite`,
                  animationDelay: s.delay,
                }}
              />
            ))}
          </div>

          <svg viewBox="0 0 380 480" className="w-full h-full" style={{ maxHeight: "calc(100vh - 120px)" }}>
            <defs>
              <linearGradient id="coastGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2d5016" />
                <stop offset="100%" stopColor="#1a3a0a" />
              </linearGradient>
            </defs>

            <path
              d="M 80,20 C 100,40 130,50 140,80 C 150,100 160,90 170,110 C 175,120 190,125 210,130 C 230,135 260,140 270,155 C 280,165 260,175 250,180 C 235,190 200,200 160,200 C 140,210 130,230 125,250 C 120,270 115,290 120,320 C 130,340 145,350 155,370 C 165,390 180,400 195,420 C 200,430 195,450 185,460 L 80,460 L 60,400 L 50,300 L 55,200 L 60,100 Z"
              fill="url(#coastGrad)"
              stroke="#3d6b22"
              strokeWidth="1"
              opacity="0.7"
            />

            <text x="50" y="470" fill="#4a7a2a" fontSize="8" fontFamily="monospace">California Coast</text>

            {zones.map((zone) => {
              const zoneIncidents = incidents.filter(i => i.zone === zone.id && !i.mitigated);
              const hasIncident = zoneIncidents.length > 0;
              const healthColor = getHealthColor(zone.health);

              return (
                <g
                  key={zone.id}
                  onClick={() => {
                    if (hasIncident) openIncident(zoneIncidents[0]);
                  }}
                  className="cursor-pointer"
                  data-testid={`zone-${zone.id}`}
                >
                  <circle
                    cx={zone.x}
                    cy={zone.y}
                    r={hasIncident ? 18 : 14}
                    fill={hasIncident ? "rgba(239, 68, 68, 0.15)" : "rgba(6, 182, 212, 0.1)"}
                    stroke={hasIncident ? "#ef4444" : healthColor}
                    strokeWidth={hasIncident ? 2 : 1}
                    opacity={0.8}
                  >
                    {hasIncident && (
                      <animate attributeName="r" values="18;22;18" dur="1.5s" repeatCount="indefinite" />
                    )}
                  </circle>
                  <circle cx={zone.x} cy={zone.y} r={5} fill={healthColor} />
                  <text
                    x={zone.x}
                    y={zone.y + (zone.id < 4 ? -22 : 28)}
                    textAnchor="middle"
                    fill="white"
                    fontSize="9"
                    fontFamily="sans-serif"
                    fontWeight="600"
                  >
                    {zone.name}
                  </text>
                  <text
                    x={zone.x}
                    y={zone.y + (zone.id < 4 ? -13 : 37)}
                    textAnchor="middle"
                    fill={healthColor}
                    fontSize="8"
                    fontFamily="monospace"
                  >
                    {Math.round(zone.health)}%
                  </text>
                  {zoneIncidents.map((inc, idx) => {
                    const cfg = INCIDENT_CONFIG[inc.type];
                    return (
                      <g key={inc.id}>
                        <circle
                          cx={zone.x + 20 + idx * 12}
                          cy={zone.y - 5}
                          r={6}
                          fill={cfg.color}
                          stroke="white"
                          strokeWidth="1"
                          opacity="0.9"
                        />
                        <text
                          x={zone.x + 20 + idx * 12}
                          y={zone.y - 2}
                          textAnchor="middle"
                          fill="white"
                          fontSize="6"
                          fontWeight="bold"
                        >
                          {inc.severity}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {incidents.filter(i => !i.mitigated).map(inc => {
              const zone = zones[inc.zone];
              const spreadRadius = 5 + inc.currentSpread * 0.3;
              const cfg = INCIDENT_CONFIG[inc.type];
              return (
                <circle
                  key={`spread-${inc.id}`}
                  cx={zone.x}
                  cy={zone.y}
                  r={spreadRadius}
                  fill={cfg.color}
                  opacity={0.15}
                >
                  <animate attributeName="opacity" values="0.15;0.25;0.15" dur="2s" repeatCount="indefinite" />
                </circle>
              );
            })}
          </svg>

          {isPaused && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-40">
              <div className="text-center">
                <Pause className="h-12 w-12 text-white mx-auto mb-3" />
                <p className="text-xl font-bold text-white">PAUSED</p>
                <Button className="mt-4" onClick={() => setIsPaused(false)}>Resume</Button>
              </div>
            </div>
          )}
        </div>

        <div className="w-80 border-l border-border bg-background overflow-y-auto">
          <div className="p-3 space-y-3">
            <div>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Resources</h3>
              <div className="grid grid-cols-3 gap-1.5">
                {Object.entries(resources).map(([key, val]) => {
                  const cfg = RESOURCE_CONFIG[key];
                  return (
                    <div key={key} className="text-center p-1.5 rounded bg-muted/50">
                      <cfg.icon className="h-3.5 w-3.5 mx-auto text-primary mb-0.5" />
                      <p className="text-sm font-bold text-foreground">{val}</p>
                      <p className="text-[10px] text-muted-foreground leading-tight">{cfg.label}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Active Incidents ({incidents.filter(i => !i.mitigated).length})
              </h3>
              <div className="space-y-1.5">
                {incidents.filter(i => !i.mitigated).map(inc => {
                  const cfg = INCIDENT_CONFIG[inc.type];
                  return (
                    <Card
                      key={inc.id}
                      className="p-2.5 cursor-pointer hover:border-primary transition-colors"
                      onClick={() => openIncident(inc)}
                      data-testid={`incident-${inc.id}`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="rounded p-1" style={{ backgroundColor: cfg.color + "33" }}>
                          <cfg.icon className="h-3.5 w-3.5" style={{ color: cfg.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{cfg.label}</p>
                          <p className="text-[10px] text-muted-foreground">{ZONES[inc.zone].name}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold" style={{ color: inc.currentSpread > 50 ? "#ef4444" : "#f59e0b" }}>
                            {inc.currentSpread.toFixed(0)}%
                          </p>
                          <p className="text-[10px] text-muted-foreground">Sev {inc.severity}</p>
                        </div>
                      </div>
                      {inc.assignedResources.length > 0 && (
                        <div className="flex gap-0.5 mt-1">
                          {inc.assignedResources.map((r, i) => (
                            <Badge key={i} variant="secondary" className="text-[9px] px-1 py-0">{r}</Badge>
                          ))}
                        </div>
                      )}
                    </Card>
                  );
                })}
                {incidents.filter(i => i.mitigated).length > 0 && (
                  <p className="text-xs text-green-500">
                    {incidents.filter(i => i.mitigated).length} incident(s) mitigated
                  </p>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Event Log</h3>
              <div className="space-y-0.5 max-h-32 overflow-y-auto">
                {log.slice(0, 10).map((entry, i) => (
                  <p key={i} className="text-[10px] text-muted-foreground leading-tight">{entry}</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {selectedIncident && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedIncident(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg"
            >
              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="rounded-md p-2" style={{ backgroundColor: INCIDENT_CONFIG[selectedIncident.type].color + "33" }}>
                      {(() => { const Icon = INCIDENT_CONFIG[selectedIncident.type].icon; return <Icon className="h-5 w-5" style={{ color: INCIDENT_CONFIG[selectedIncident.type].color }} />; })()}
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{INCIDENT_CONFIG[selectedIncident.type].label}</h3>
                      <p className="text-sm text-muted-foreground">{ZONES[selectedIncident.zone].name} - Severity {selectedIncident.severity}/10</p>
                    </div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => setSelectedIncident(null)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center p-2 rounded bg-muted/50">
                    <p className="text-lg font-bold text-foreground">{selectedIncident.currentSpread.toFixed(1)}%</p>
                    <p className="text-xs text-muted-foreground">Spread</p>
                  </div>
                  <div className="text-center p-2 rounded bg-muted/50">
                    <p className="text-lg font-bold text-foreground">{selectedIncident.severity}</p>
                    <p className="text-xs text-muted-foreground">Severity</p>
                  </div>
                  <div className="text-center p-2 rounded bg-muted/50">
                    <p className="text-lg font-bold text-foreground">{selectedIncident.publicImpact}</p>
                    <p className="text-xs text-muted-foreground">Impact</p>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
                    AI Mission Briefing <Badge variant="outline" className="text-[9px] ml-1">Groq</Badge>
                  </h4>
                  {briefingLoading ? (
                    <div className="flex items-center gap-2 p-3 bg-muted/50 rounded">
                      <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                      <span className="text-sm text-muted-foreground">Generating briefing...</span>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded leading-relaxed">{briefingText}</p>
                      {briefingText && (
                        <div className="mt-2">
                          <VoiceBriefing text={briefingText} showAdvisory label="Play Briefing" />
                        </div>
                      )}
                    </>
                  )}
                </div>

                <AdvancedForecast
                  incidentType={selectedIncident.type}
                  severity={selectedIncident.severity}
                  currentSpread={selectedIncident.currentSpread}
                  compact
                />

                {predictions.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
                      30s Spread Forecast
                    </h4>
                    <div className="flex items-end gap-1 h-16 p-2 bg-muted/50 rounded">
                      {predictions.map((val, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
                          <div
                            className="w-full rounded-sm transition-all"
                            style={{
                              height: `${Math.max(4, val * 0.6)}px`,
                              backgroundColor: val > 60 ? "#ef4444" : val > 30 ? "#f59e0b" : "#22c55e",
                            }}
                          />
                          <span className="text-[8px] text-muted-foreground">{5 * (i + 1)}s</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                        {predictions[predictions.length - 1] > selectedIncident.currentSpread
                          ? <><TrendingUp className="h-3 w-3 text-red-500" /> Worsening</>
                          : <><TrendingDown className="h-3 w-3 text-green-500" /> Improving</>
                        }
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Deploy Resources</h4>
                  <div className="grid grid-cols-3 gap-1.5">
                    {Object.entries(RESOURCE_CONFIG).map(([key, cfg]) => {
                      const available = resources[key as keyof Resources];
                      const alreadyAssigned = selectedIncident.assignedResources.filter(r => r === key).length;
                      return (
                        <Button
                          key={key}
                          size="sm"
                          variant={alreadyAssigned > 0 ? "default" : "outline"}
                          disabled={available <= 0 || budget < cfg.cost}
                          onClick={() => assignResource(selectedIncident.id, key)}
                          className="flex flex-col h-auto py-1.5 text-[10px]"
                          data-testid={`button-deploy-${key}`}
                        >
                          <cfg.icon className="h-3.5 w-3.5 mb-0.5" />
                          <span>{cfg.label}</span>
                          <span className="opacity-70">{available} left (${cfg.cost})</span>
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
