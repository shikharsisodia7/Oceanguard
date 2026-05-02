import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { getApiKeyHeaders } from "@/lib/apiKey";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  RotateCcw,
  Navigation,
  Battery,
  Signal,
  Camera,
  Eye,
  MapPin,
  Crosshair,
  Radio,
  AlertTriangle,
  ChevronRight,
  X,
  Download,
  Volume2,
  Plane,
  Target,
  Wifi,
  Thermometer,
  Wind,
  Clock,
  CheckCircle,
  Circle,
  Scan,
  CornerDownLeft,
  FileText,
} from "lucide-react";

interface Waypoint {
  x: number;
  y: number;
  id: number;
}

interface Detection {
  id: string;
  type: "plastic" | "oil" | "algae" | "ghost_gear" | "sewage";
  confidence: number;
  x: number;
  y: number;
  timestamp: number;
  category: string;
}

interface MissionReport {
  zone: string;
  duration: number;
  routeLength: number;
  detections: Detection[];
  batteryUsed: number;
  aiSummary: string;
  scanCoverage: number;
}

type MissionState = "idle" | "waypoints" | "flying" | "scanning" | "returning" | "report" | "replay";

const ZONES = [
  { id: 0, name: "Point Reyes", x: 120, y: 60 },
  { id: 1, name: "Marin Headlands", x: 155, y: 110 },
  { id: 2, name: "SF Bay", x: 200, y: 140 },
  { id: 3, name: "Pacifica", x: 145, y: 180 },
  { id: 4, name: "Half Moon Bay", x: 120, y: 240 },
  { id: 5, name: "Oakland/Alameda", x: 240, y: 155 },
  { id: 6, name: "Santa Cruz", x: 160, y: 340 },
  { id: 7, name: "Monterey", x: 190, y: 400 },
];

const DETECTION_TYPES = {
  plastic: { label: "Plastic Debris", color: "#f59e0b", minConf: 72 },
  oil: { label: "Oil Sheen", color: "#1e293b", minConf: 78 },
  algae: { label: "Algae Bloom", color: "#22c55e", minConf: 65 },
  ghost_gear: { label: "Ghost Gear", color: "#6366f1", minConf: 70 },
  sewage: { label: "Sewage Discharge", color: "#92400e", minConf: 75 },
};

function genId() { return Math.random().toString(36).substring(2, 9); }

function generateWaypoints(zone: { x: number; y: number }): Waypoint[] {
  const radius = 40 + Math.random() * 20;
  const count = 4 + Math.floor(Math.random() * 2);
  const wps: Waypoint[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    wps.push({
      x: Math.max(20, Math.min(360, zone.x + Math.cos(angle) * radius + (Math.random() * 15 - 7.5))),
      y: Math.max(20, Math.min(460, zone.y + Math.sin(angle) * radius + (Math.random() * 15 - 7.5))),
      id: i,
    });
  }
  return wps;
}

function dist(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export default function DroneDemo() {
  const [missionState, setMissionState] = useState<MissionState>("idle");
  const [selectedZone, setSelectedZone] = useState<number | null>(null);
  const [waypoints, setWaypoints] = useState<Waypoint[]>([]);
  const [dronePos, setDronePos] = useState({ x: 200, y: 450 });
  const [droneTarget, setDroneTarget] = useState(0);
  const [battery, setBattery] = useState(100);
  const [signal, setSignal] = useState(95);
  const [altitude, setAltitude] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [scanProgress, setScanProgress] = useState(0);
  const [cameraMode, setCameraMode] = useState<"RGB" | "IR">("RGB");
  const [scanMode, setScanMode] = useState(false);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [selectedDetection, setSelectedDetection] = useState<Detection | null>(null);
  const [eventLog, setEventLog] = useState<string[]>([]);
  const [missionTime, setMissionTime] = useState(0);
  const [report, setReport] = useState<MissionReport | null>(null);
  const [aiReportText, setAiReportText] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [detectionFlash, setDetectionFlash] = useState(false);
  const [replayProgress, setReplayProgress] = useState(0);
  const [voicePlaying, setVoicePlaying] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const missionLoopRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const replayLoopRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const scanModeRef = useRef(false);
  const batteryRef = useRef(100);
  const scanProgressRef = useRef(0);
  const dronePosRef = useRef({ x: 200, y: 450 });
  const detectionsRef = useRef<Detection[]>([]);
  const missionTimeRef = useRef(0);
  const missionEndedRef = useRef(false);
  const selectedZoneRef = useRef<number | null>(null);
  const waypointsRef = useRef<Waypoint[]>([]);

  useEffect(() => { scanModeRef.current = scanMode; }, [scanMode]);
  useEffect(() => { batteryRef.current = battery; }, [battery]);
  useEffect(() => { scanProgressRef.current = scanProgress; }, [scanProgress]);
  useEffect(() => { dronePosRef.current = dronePos; }, [dronePos]);
  useEffect(() => { detectionsRef.current = detections; }, [detections]);
  useEffect(() => { missionTimeRef.current = missionTime; }, [missionTime]);
  useEffect(() => { selectedZoneRef.current = selectedZone; }, [selectedZone]);
  useEffect(() => { waypointsRef.current = waypoints; }, [waypoints]);

  const baseCoords = useMemo(() => ({
    lat: 37.7749 + (Math.random() * 0.01 - 0.005),
    lng: -122.4194 + (Math.random() * 0.01 - 0.005),
  }), []);

  const gpsCoords = useMemo(() => {
    const latOffset = (dronePos.y - 450) * -0.001;
    const lngOffset = (dronePos.x - 200) * 0.001;
    return {
      lat: (baseCoords.lat + latOffset).toFixed(4),
      lng: (baseCoords.lng + lngOffset).toFixed(4),
    };
  }, [dronePos, baseCoords]);

  const addLog = useCallback((msg: string) => {
    const t = missionTimeRef.current;
    setEventLog(prev => [`${formatTime(t)} ${msg}`, ...prev].slice(0, 50));
  }, []);

  const routeLength = useMemo(() => {
    if (waypoints.length < 2) return 0;
    let total = dist({ x: 200, y: 450 }, waypoints[0]);
    for (let i = 1; i < waypoints.length; i++) {
      total += dist(waypoints[i - 1], waypoints[i]);
    }
    return Math.round(total * 2.5);
  }, [waypoints]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;
    const render = () => {
      frame++;
      const w = canvas.width;
      const h = canvas.height;

      if (cameraMode === "IR") {
        ctx.fillStyle = "#0a0a1a";
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 200; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          const r = Math.random() * 3;
          const heat = Math.sin(frame * 0.02 + x * 0.01 + y * 0.01) * 0.5 + 0.5;
          ctx.fillStyle = `rgba(${Math.floor(heat * 100)}, ${Math.floor(heat * 50)}, ${Math.floor(200 - heat * 100)}, 0.3)`;
          ctx.fillRect(x, y, r, r);
        }
        for (let y = 0; y < h; y += 3) {
          ctx.fillStyle = `rgba(0, 200, 255, ${0.02 + Math.sin(y * 0.1 + frame * 0.05) * 0.015})`;
          ctx.fillRect(0, y, w, 1);
        }
      } else {
        const waterBase = 40 + Math.sin(frame * 0.01) * 5;
        ctx.fillStyle = `rgb(${waterBase - 20}, ${waterBase + 60}, ${waterBase + 100})`;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 15; i++) {
          const waveY = (i * 20 + frame * 0.5) % h;
          ctx.strokeStyle = `rgba(100, 200, 255, ${0.1 + Math.sin(i + frame * 0.02) * 0.05})`;
          ctx.beginPath();
          for (let x = 0; x < w; x += 5) {
            ctx.lineTo(x, waveY + Math.sin(x * 0.03 + frame * 0.02 + i) * 8);
          }
          ctx.stroke();
        }
        for (let i = 0; i < 30; i++) {
          const sx = (i * 37 + frame * 0.3) % w;
          const sy = (i * 23 + frame * 0.1) % h;
          ctx.fillStyle = `rgba(150, 220, 255, ${0.1 + Math.random() * 0.05})`;
          ctx.fillRect(sx, sy, 2, 2);
        }
      }

      if (detectionFlash) {
        ctx.strokeStyle = "rgba(255, 0, 0, 0.8)";
        ctx.lineWidth = 2;
        const bx = w * 0.3 + Math.random() * w * 0.4;
        const by = h * 0.2 + Math.random() * h * 0.4;
        const bw = 40 + Math.random() * 30;
        const bh = 30 + Math.random() * 20;
        ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = "rgba(255, 0, 0, 0.15)";
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = "#ff4444";
        ctx.font = "10px monospace";
        ctx.fillText(`DETECTED ${(70 + Math.random() * 25).toFixed(0)}%`, bx, by - 4);
      }

      ctx.strokeStyle = "rgba(0, 255, 200, 0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 60, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillRect(0, 0, w, 18);
      ctx.fillRect(0, h - 18, w, 18);
      ctx.fillStyle = "#00ffc8";
      ctx.font = "10px monospace";
      ctx.fillText(`CAM: ${cameraMode} | ALT: ${altitude.toFixed(0)}m | ${new Date().toLocaleTimeString()}`, 4, 12);
      ctx.fillText(`LAT: ${gpsCoords.lat} | LNG: ${gpsCoords.lng} | SPD: ${speed.toFixed(1)}m/s`, 4, h - 6);

      if (missionState === "flying" || missionState === "scanning" || missionState === "returning") {
        ctx.fillStyle = "#ff0000";
        ctx.font = "bold 8px monospace";
        ctx.fillText("● REC", w - 40, 12);
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [cameraMode, detectionFlash, altitude, gpsCoords, speed, missionState]);

  const doEndMission = useCallback((duration: number) => {
    if (missionEndedRef.current) return;
    missionEndedRef.current = true;
    if (missionLoopRef.current) { clearInterval(missionLoopRef.current); missionLoopRef.current = null; }
    setMissionState("returning");
    addLog("Returning to base...");

    const returnDur = 3000;
    const startPos = { ...dronePosRef.current };
    const startTime = Date.now();

    const returnAnim = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / returnDur);
      setDronePos({
        x: lerp(startPos.x, 200, t),
        y: lerp(startPos.y, 450, t),
      });
      setAltitude(lerp(120, 0, t));
      setSpeed(lerp(8, 0, t));
      if (t < 1) {
        requestAnimationFrame(returnAnim);
      } else {
        const zoneIdx = selectedZoneRef.current;
        const zoneName = zoneIdx !== null ? ZONES[zoneIdx].name : "Unknown";
        const dets = detectionsRef.current;
        const bat = batteryRef.current;
        const sp = scanProgressRef.current;
        const rl = waypointsRef.current.length < 2 ? 0 : (() => {
          let total = dist({ x: 200, y: 450 }, waypointsRef.current[0]);
          for (let i = 1; i < waypointsRef.current.length; i++) {
            total += dist(waypointsRef.current[i - 1], waypointsRef.current[i]);
          }
          return Math.round(total * 2.5);
        })();

        const rpt: MissionReport = {
          zone: zoneName,
          duration,
          routeLength: rl,
          detections: dets,
          batteryUsed: 100 - bat,
          aiSummary: "",
          scanCoverage: sp,
        };
        setReport(rpt);
        setMissionState("report");
        addLog("Mission complete. Generating report...");

        setReportLoading(true);
        getApiKeyHeaders().then(apiHeaders => fetch("/api/drone/report", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...apiHeaders },
          body: JSON.stringify({
            zone: zoneName,
            duration,
            routeLength: rl,
            detectionsCount: dets.length,
            detectionTypes: dets.map(d => d.type),
            topDetections: [...dets].sort((a, b) => b.confidence - a.confidence).slice(0, 3).map(d => ({
              type: d.category,
              confidence: d.confidence,
            })),
            scanCoverage: sp,
            batteryUsed: 100 - bat,
          }),
        })
          .then(r => r.json())
          .then(data => {
            setAiReportText(data.report || "Report generation failed.");
            rpt.aiSummary = data.report || "";
            setReport({ ...rpt });
          })
          .catch(() => {
            setAiReportText("Mission completed successfully. Full AI analysis unavailable at this time.");
          })
          .finally(() => setReportLoading(false)));
      }
    };
    requestAnimationFrame(returnAnim);
  }, [addLog]);

  const startMission = useCallback(() => {
    if (waypoints.length < 2 || selectedZone === null) return;

    missionEndedRef.current = false;
    setMissionState("flying");
    setDroneTarget(0);
    setDronePos({ x: 200, y: 450 });
    setBattery(100);
    setSignal(95);
    setAltitude(0);
    setSpeed(0);
    setScanProgress(0);
    setDetections([]);
    setMissionTime(0);
    setEventLog([]);
    setReport(null);
    setAiReportText("");
    setReplayProgress(0);

    batteryRef.current = 100;
    scanProgressRef.current = 0;
    detectionsRef.current = [];
    missionTimeRef.current = 0;

    addLog("Mission initialized. Launching drone...");
    setTimeout(() => addLog(`Target zone: ${ZONES[selectedZone].name}`), 500);
    setTimeout(() => addLog("Ascending to operational altitude..."), 1000);

    const wps = [...waypoints];
    let currentWP = 0;
    let progress = 0;
    let time = 0;
    let localBattery = 100;
    let localScanProgress = 0;
    let ended = false;

    if (missionLoopRef.current) clearInterval(missionLoopRef.current);

    missionLoopRef.current = setInterval(() => {
      if (ended) return;

      time += 0.5;
      missionTimeRef.current = time;
      setMissionTime(time);

      const isScan = scanModeRef.current;
      const drain = isScan ? 0.4 : 0.2;
      localBattery = Math.max(0, localBattery - drain);
      batteryRef.current = localBattery;
      setBattery(localBattery);

      if (localBattery <= 5 && !ended) {
        ended = true;
        addLog("WARNING: Battery critical! Initiating RTB...");
        doEndMission(time);
        return;
      }

      setSignal(Math.max(30, 90 - currentWP * 3 + (Math.random() * 10 - 5)));

      if (time < 3) {
        setAltitude(lerp(0, 120, time / 3));
      } else {
        setAltitude(120 + Math.sin(time * 0.3) * 5);
      }

      if (time < 2) {
        setSpeed(lerp(0, 8, time / 2));
      } else {
        setSpeed(6 + Math.random() * 4);
      }

      if (currentWP < wps.length) {
        const from = currentWP === 0 ? { x: 200, y: 450 } : wps[currentWP - 1];
        const to = wps[currentWP];
        const d = dist(from, to);
        const step = 3 / d;
        progress += step;

        if (progress >= 1) {
          progress = 0;
          currentWP++;
          setDroneTarget(currentWP);
          if (currentWP < wps.length) {
            addLog(`Waypoint ${currentWP} reached. Heading to WP${currentWP + 1}...`);
          } else {
            addLog("All waypoints reached. Scanning area...");
            setMissionState("scanning");
            setScanMode(true);
            scanModeRef.current = true;
          }
        }

        const x = lerp(from.x, to.x, Math.min(1, progress));
        const y = lerp(from.y, to.y, Math.min(1, progress));
        setDronePos({ x, y });

        const scanInc = isScan ? 2 : 0.5;
        localScanProgress = Math.min(100, localScanProgress + scanInc);
        scanProgressRef.current = localScanProgress;
        setScanProgress(localScanProgress);

        const detectionChance = isScan ? 0.08 : 0.03;
        if (Math.random() < detectionChance) {
          const types = Object.keys(DETECTION_TYPES) as Detection["type"][];
          const type = types[Math.floor(Math.random() * types.length)];
          const config = DETECTION_TYPES[type];
          const det: Detection = {
            id: genId(),
            type,
            confidence: config.minConf + Math.floor(Math.random() * (100 - config.minConf)),
            x: x + (Math.random() * 30 - 15),
            y: y + (Math.random() * 30 - 15),
            timestamp: time,
            category: config.label,
          };
          setDetections(prev => [...prev, det]);
          detectionsRef.current = [...detectionsRef.current, det];
          setDetectionFlash(true);
          setTimeout(() => setDetectionFlash(false), 800);
          addLog(`DETECTION: ${config.label} (${det.confidence}% confidence) at (${det.x.toFixed(0)}, ${det.y.toFixed(0)})`);
        }
      } else {
        localScanProgress = Math.min(100, localScanProgress + 1.5);
        scanProgressRef.current = localScanProgress;
        setScanProgress(localScanProgress);

        if (localScanProgress >= 100 && !ended) {
          ended = true;
          addLog("Scan complete. Initiating return to base...");
          doEndMission(time);
        }
      }
    }, 500);
  }, [waypoints, selectedZone, addLog, doEndMission]);

  const playReportVoice = useCallback(async () => {
    if (!aiReportText || voicePlaying) return;
    setVoicePlaying(true);
    try {
      const resp = await fetch("/api/drone/voice-report", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getApiKeyHeaders()) },
        body: JSON.stringify({ text: aiReportText.slice(0, 400) }),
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
          audio.onended = () => { setVoicePlaying(false); URL.revokeObjectURL(url); };
          audio.onerror = () => setVoicePlaying(false);
          await audio.play();
          return;
        }
      }
      if ("speechSynthesis" in window) {
        const utter = new SpeechSynthesisUtterance(aiReportText.slice(0, 300));
        utter.rate = 0.9;
        utter.onend = () => setVoicePlaying(false);
        speechSynthesis.speak(utter);
      } else {
        setVoicePlaying(false);
      }
    } catch {
      setVoicePlaying(false);
    }
  }, [aiReportText, voicePlaying]);

  const startReplay = useCallback(() => {
    if (waypoints.length < 2) return;
    if (replayLoopRef.current) clearInterval(replayLoopRef.current);
    setMissionState("replay");
    setReplayProgress(0);
    let step = 0;
    const totalSteps = 120;
    const wps = [...waypoints];
    replayLoopRef.current = setInterval(() => {
      step++;
      setReplayProgress((step / totalSteps) * 100);

      const waypointFraction = step / totalSteps;
      const totalSegments = wps.length;
      const segFloat = waypointFraction * totalSegments;
      const segIdx = Math.min(Math.floor(segFloat), totalSegments - 1);
      const segProgress = segFloat - segIdx;

      const from = segIdx === 0 ? { x: 200, y: 450 } : wps[segIdx - 1];
      const to = wps[Math.min(segIdx, wps.length - 1)];

      setDronePos({
        x: lerp(from.x, to.x, Math.min(1, segProgress)),
        y: lerp(from.y, to.y, Math.min(1, segProgress)),
      });

      if (step >= totalSteps) {
        if (replayLoopRef.current) { clearInterval(replayLoopRef.current); replayLoopRef.current = null; }
        setMissionState("report");
      }
    }, 750);
  }, [waypoints]);

  const resetMission = useCallback(() => {
    if (missionLoopRef.current) { clearInterval(missionLoopRef.current); missionLoopRef.current = null; }
    if (replayLoopRef.current) { clearInterval(replayLoopRef.current); replayLoopRef.current = null; }
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    missionEndedRef.current = false;
    batteryRef.current = 100;
    scanProgressRef.current = 0;
    detectionsRef.current = [];
    missionTimeRef.current = 0;
    scanModeRef.current = false;
    setMissionState("idle");
    setWaypoints([]);
    setSelectedZone(null);
    setDronePos({ x: 200, y: 450 });
    setBattery(100);
    setSignal(95);
    setAltitude(0);
    setSpeed(0);
    setScanProgress(0);
    setDetections([]);
    setEventLog([]);
    setMissionTime(0);
    setReport(null);
    setAiReportText("");
    setReplayProgress(0);
    setScanMode(false);
    setSelectedDetection(null);
  }, []);

  useEffect(() => {
    return () => {
      if (missionLoopRef.current) clearInterval(missionLoopRef.current);
      if (replayLoopRef.current) clearInterval(replayLoopRef.current);
      if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
      cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const handleMapClick = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (missionState !== "waypoints") return;
    if (waypoints.length >= 6) return;

    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const scaleX = 380 / rect.width;
    const scaleY = 480 / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    setWaypoints(prev => [...prev, { x, y, id: prev.length }]);
    addLog(`Waypoint ${waypoints.length + 1} set at (${x.toFixed(0)}, ${y.toFixed(0)})`);
  }, [missionState, waypoints, addLog]);

  const batteryColor = battery > 50 ? "#22c55e" : battery > 20 ? "#f59e0b" : "#ef4444";
  const signalColor = signal > 70 ? "#22c55e" : signal > 40 ? "#f59e0b" : "#ef4444";

  if (missionState === "report") {
    return (
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground" data-testid="text-report-title">Mission Report</h1>
            <p className="text-sm text-muted-foreground">Zone: {report?.zone} | Duration: {formatTime(report?.duration || 0)}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={startReplay} data-testid="button-replay">
              <Play className="h-4 w-4 mr-1" /> Replay Mission
            </Button>
            <Button variant="outline" size="sm" onClick={resetMission} data-testid="button-new-mission">
              <RotateCcw className="h-4 w-4 mr-1" /> New Mission
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-4 gap-3">
          <Card className="p-3 text-center">
            <p className="text-2xl font-bold text-foreground">{report?.detections.length || 0}</p>
            <p className="text-[10px] text-muted-foreground">Detections</p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-2xl font-bold text-foreground">{report?.routeLength || 0}m</p>
            <p className="text-[10px] text-muted-foreground">Route Length</p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-2xl font-bold text-foreground">{report?.scanCoverage.toFixed(0)}%</p>
            <p className="text-[10px] text-muted-foreground">Scan Coverage</p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-2xl font-bold text-foreground">{report?.batteryUsed.toFixed(0)}%</p>
            <p className="text-[10px] text-muted-foreground">Battery Used</p>
          </Card>
        </div>

        {report && report.detections.length > 0 && (
          <Card className="p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3">Top Detections</h3>
            <div className="space-y-2">
              {report.detections.sort((a, b) => b.confidence - a.confidence).slice(0, 5).map((det, i) => {
                const config = DETECTION_TYPES[det.type];
                return (
                  <div key={det.id} className="flex items-center gap-3 p-2 rounded bg-muted/50">
                    <span className="text-xs font-mono text-muted-foreground w-5">#{i + 1}</span>
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: config.color }} />
                    <span className="text-xs font-medium text-foreground flex-1">{config.label}</span>
                    <Badge variant="outline" className="text-xs">{det.confidence}%</Badge>
                    <span className="text-[10px] text-muted-foreground">{formatTime(det.timestamp)}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-foreground">
              AI Mission Analysis
              <Badge variant="outline" className="text-[9px] ml-1.5">Groq</Badge>
            </h3>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={playReportVoice} disabled={voicePlaying || !aiReportText} data-testid="button-play-report">
                <Volume2 className="h-3 w-3" />
                {voicePlaying ? "Playing..." : "Narrate Report"}
                <span className="text-[8px] px-1 py-0.5 rounded bg-secondary text-secondary-foreground">ElevenLabs</span>
              </Button>
            </div>
          </div>
          {reportLoading ? (
            <div className="flex items-center gap-2 p-3 bg-muted/50 rounded">
              <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
              <span className="text-sm text-muted-foreground">AI analyzing mission data...</span>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground leading-relaxed bg-muted/50 p-3 rounded whitespace-pre-line">{aiReportText}</p>
          )}
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-semibold text-foreground mb-2">Event Log</h3>
          <div className="space-y-0.5 max-h-40 overflow-y-auto font-mono text-[10px] text-muted-foreground bg-black/30 rounded p-2">
            {eventLog.map((entry, i) => (
              <p key={i} className={entry.includes("DETECTION") ? "text-yellow-400" : entry.includes("WARNING") ? "text-red-400" : ""}>{entry}</p>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-background">
        <div className="flex items-center gap-3">
          <Plane className="h-4 w-4 text-primary" />
          <h1 className="text-sm font-bold text-foreground" data-testid="text-drone-title">DRONE DEMO</h1>
          <Badge variant="outline" className="text-xs">
            {missionState === "idle" ? "STANDBY" : missionState === "waypoints" ? "SET WAYPOINTS" : missionState === "flying" ? "IN FLIGHT" : missionState === "scanning" ? "SCANNING" : missionState === "returning" ? "RTB" : missionState === "replay" ? "REPLAY" : "COMPLETE"}
          </Badge>
          {missionState === "replay" && <Progress value={replayProgress} className="w-32 h-2" />}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-muted-foreground">{formatTime(missionTime)}</span>
          <Button size="sm" variant="ghost" onClick={resetMission} data-testid="button-reset">
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 relative bg-gradient-to-b from-[#0a1628] to-[#0d2847]">
          <svg
            viewBox="0 0 380 480"
            className="w-full h-full cursor-crosshair"
            style={{ maxHeight: "calc(100vh - 120px)" }}
            onClick={handleMapClick}
          >
            <defs>
              <linearGradient id="droneCoastGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2d5016" />
                <stop offset="100%" stopColor="#1a3a0a" />
              </linearGradient>
            </defs>

            <rect x="0" y="0" width="380" height="480" fill="transparent" />

            <path
              d="M 80,20 C 100,40 130,50 140,80 C 150,100 160,90 170,110 C 175,120 190,125 210,130 C 230,135 260,140 270,155 C 280,165 260,175 250,180 C 235,190 200,200 160,200 C 140,210 130,230 125,250 C 120,270 115,290 120,320 C 130,340 145,350 155,370 C 165,390 180,400 195,420 C 200,430 195,450 185,460 L 80,460 L 60,400 L 50,300 L 55,200 L 60,100 Z"
              fill="url(#droneCoastGrad)"
              stroke="#3d6b22"
              strokeWidth="1"
              opacity="0.7"
            />

            {ZONES.map(zone => (
              <g
                key={zone.id}
                onClick={(e) => {
                  e.stopPropagation();
                  if (missionState === "idle") {
                    setSelectedZone(zone.id);
                    const autoWPs = generateWaypoints(zone);
                    setWaypoints(autoWPs);
                    waypointsRef.current = autoWPs;
                    setMissionState("waypoints");
                    addLog(`Zone selected: ${zone.name}`);
                    addLog(`Auto-generated ${autoWPs.length} waypoints for survey pattern`);
                  }
                }}
                className="cursor-pointer"
                data-testid={`drone-zone-${zone.id}`}
              >
                <circle cx={zone.x} cy={zone.y} r={20} fill="transparent" />
                <circle cx={zone.x} cy={zone.y} r={selectedZone === zone.id ? 16 : 12}
                  fill={selectedZone === zone.id ? "rgba(6, 182, 212, 0.25)" : "rgba(6, 182, 212, 0.1)"}
                  stroke={selectedZone === zone.id ? "#06b6d4" : "#06b6d466"}
                  strokeWidth={selectedZone === zone.id ? 2 : 1.5}
                />
                <circle cx={zone.x} cy={zone.y} r={4} fill="#06b6d4" />
                <text x={zone.x} y={zone.y - 16} textAnchor="middle" fill="white" fontSize="9" fontFamily="monospace" fontWeight="bold">{zone.name}</text>
              </g>
            ))}

            {waypoints.length > 0 && (
              <polyline
                points={[{ x: 200, y: 450 }, ...waypoints].map(p => `${p.x},${p.y}`).join(" ")}
                fill="none"
                stroke="#06b6d4"
                strokeWidth="1.5"
                strokeDasharray="4 3"
                opacity="0.6"
              />
            )}

            {waypoints.map((wp, i) => (
              <g key={wp.id}>
                <circle cx={wp.x} cy={wp.y} r={6} fill="rgba(6, 182, 212, 0.3)" stroke="#06b6d4" strokeWidth="1" />
                <text x={wp.x} y={wp.y + 3} textAnchor="middle" fill="#06b6d4" fontSize="7" fontFamily="monospace" fontWeight="bold">{i + 1}</text>
              </g>
            ))}

            {detections.map(det => {
              const config = DETECTION_TYPES[det.type];
              return (
                <g key={det.id} onClick={(e) => { e.stopPropagation(); setSelectedDetection(det); }} className="cursor-pointer">
                  <circle cx={det.x} cy={det.y} r={8} fill={config.color + "40"} stroke={config.color} strokeWidth="1.5">
                    <animate attributeName="r" values="8;11;8" dur="2s" repeatCount="indefinite" />
                  </circle>
                  <circle cx={det.x} cy={det.y} r={3} fill={config.color} />
                </g>
              );
            })}

            <g transform={`translate(${dronePos.x}, ${dronePos.y})`}>
              <circle r={12} fill="rgba(0, 255, 200, 0.1)" stroke="#00ffc8" strokeWidth="1">
                {(missionState === "flying" || missionState === "scanning") && (
                  <animate attributeName="r" values="12;18;12" dur="1.5s" repeatCount="indefinite" />
                )}
              </circle>
              <polygon points="0,-6 4,4 -4,4" fill="#00ffc8" stroke="#00ffc8" strokeWidth="0.5" />
              {scanMode && (
                <circle r={25} fill="none" stroke="#00ffc8" strokeWidth="0.5" strokeDasharray="3 3" opacity="0.4">
                  <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="3s" repeatCount="indefinite" />
                </circle>
              )}
            </g>

            <circle cx={200} cy={450} r={8} fill="rgba(255,255,255,0.1)" stroke="white" strokeWidth="1" strokeDasharray="2 2" />
            <text x={200} y={465} textAnchor="middle" fill="white" fontSize="7" fontFamily="monospace" opacity="0.5">BASE</text>
          </svg>

          <AnimatePresence>
            {selectedDetection && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-4 left-4 right-4 z-30"
              >
                <Card className="p-3 border-primary/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: DETECTION_TYPES[selectedDetection.type].color }} />
                      <span className="text-sm font-semibold text-foreground">{DETECTION_TYPES[selectedDetection.type].label}</span>
                      <Badge variant="outline">{selectedDetection.confidence}% confidence</Badge>
                    </div>
                    <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setSelectedDetection(null)}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    Detected at {formatTime(selectedDetection.timestamp)} | Position: ({selectedDetection.x.toFixed(0)}, {selectedDetection.y.toFixed(0)})
                  </p>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="w-80 border-l border-border bg-background flex flex-col">
          <div className="p-3 border-b border-border">
            <div className="flex items-center gap-2 mb-2">
              <Camera className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-semibold text-muted-foreground uppercase">Camera Feed</span>
              <Badge variant={cameraMode === "IR" ? "default" : "secondary"} className="text-[9px] ml-auto cursor-pointer"
                onClick={() => setCameraMode(prev => prev === "RGB" ? "IR" : "RGB")}
                data-testid="button-camera-mode"
              >
                {cameraMode}
              </Badge>
            </div>
            <canvas
              ref={canvasRef}
              width={300}
              height={160}
              className="w-full rounded border border-border"
            />
          </div>

          <div className="p-3 border-b border-border space-y-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase">Telemetry</h3>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-1.5">
                <Battery className="h-3 w-3" style={{ color: batteryColor }} />
                <div className="flex-1">
                  <div className="flex justify-between">
                    <span className="text-[9px] text-muted-foreground">Battery</span>
                    <span className="text-[9px] font-mono font-bold" style={{ color: batteryColor }} data-testid="text-battery">{battery.toFixed(0)}%</span>
                  </div>
                  <div className="h-1 rounded-full bg-muted mt-0.5">
                    <div className="h-full rounded-full transition-all" style={{ width: `${battery}%`, backgroundColor: batteryColor }} />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Wifi className="h-3 w-3" style={{ color: signalColor }} />
                <div className="flex-1">
                  <div className="flex justify-between">
                    <span className="text-[9px] text-muted-foreground">Signal</span>
                    <span className="text-[9px] font-mono font-bold" style={{ color: signalColor }}>{signal.toFixed(0)}%</span>
                  </div>
                  <div className="h-1 rounded-full bg-muted mt-0.5">
                    <div className="h-full rounded-full transition-all" style={{ width: `${signal}%`, backgroundColor: signalColor }} />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Navigation className="h-3 w-3 text-cyan-400" />
                <div>
                  <span className="text-[9px] text-muted-foreground">Alt</span>
                  <span className="text-[9px] font-mono font-bold text-foreground ml-1">{altitude.toFixed(0)}m</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Wind className="h-3 w-3 text-cyan-400" />
                <div>
                  <span className="text-[9px] text-muted-foreground">Speed</span>
                  <span className="text-[9px] font-mono font-bold text-foreground ml-1">{speed.toFixed(1)}m/s</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3 w-3 text-cyan-400" />
              <span className="text-[9px] font-mono text-muted-foreground">
                {gpsCoords.lat}°N, {gpsCoords.lng}°W
              </span>
            </div>
            <div>
              <div className="flex justify-between mb-0.5">
                <span className="text-[9px] text-muted-foreground">Scan Progress</span>
                <span className="text-[9px] font-mono text-foreground">{scanProgress.toFixed(0)}%</span>
              </div>
              <Progress value={scanProgress} className="h-1.5" />
            </div>
          </div>

          <div className="p-3 border-b border-border space-y-1.5">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase">Controls</h3>
            {missionState === "idle" && (
              <div className="space-y-2">
                <div className="p-2 rounded bg-cyan-500/10 border border-cyan-500/30">
                  <p className="text-xs font-medium text-cyan-400 mb-1">Select a Zone to Deploy</p>
                  <p className="text-[10px] text-muted-foreground">Choose a coastal zone, then launch your drone mission</p>
                </div>
                <div className="space-y-1">
                  {ZONES.map(zone => (
                    <Button
                      key={zone.id}
                      variant="outline"
                      className="w-full h-7 text-[10px] justify-start gap-2"
                      onClick={() => {
                        setSelectedZone(zone.id);
                        const autoWPs = generateWaypoints(zone);
                        setWaypoints(autoWPs);
                        waypointsRef.current = autoWPs;
                        setMissionState("waypoints");
                        addLog(`Zone selected: ${zone.name}`);
                        addLog(`Auto-generated ${autoWPs.length} waypoints for survey pattern`);
                      }}
                      data-testid={`button-select-zone-${zone.id}`}
                    >
                      <MapPin className="h-3 w-3 text-cyan-400" />
                      {zone.name}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {missionState === "waypoints" && (
              <div className="space-y-1.5">
                <div className="p-2 rounded bg-green-500/10 border border-green-500/30">
                  <p className="text-xs font-medium text-green-400">Ready to Launch</p>
                  <p className="text-[10px] text-muted-foreground">{waypoints.length} waypoints set around {selectedZone !== null ? ZONES[selectedZone].name : "zone"}</p>
                </div>
                <Button
                  className="w-full h-10 text-sm font-bold gap-2"
                  onClick={startMission}
                  data-testid="button-start-mission"
                >
                  <Play className="h-4 w-4" /> Start Mission
                </Button>
                <p className="text-[9px] text-muted-foreground text-center">or click the map to add more waypoints ({waypoints.length}/6)</p>
              </div>
            )}
            {(missionState === "flying" || missionState === "scanning") && (
              <>
                <Button
                  variant={scanMode ? "default" : "outline"}
                  className="w-full h-8 text-xs gap-1"
                  onClick={() => {
                    setScanMode(!scanMode);
                    addLog(scanMode ? "Scan mode disabled" : "Scan mode activated - increased detection rate");
                  }}
                  data-testid="button-scan-toggle"
                >
                  <Scan className="h-3 w-3" /> {scanMode ? "Scanning..." : "Enable Scan"}
                </Button>
                <Button variant="outline" className="w-full h-7 text-[10px] gap-1" onClick={() => {
                  addLog("Manual detection marker placed");
                  const det: Detection = {
                    id: genId(),
                    type: ["plastic", "oil", "algae", "ghost_gear", "sewage"][Math.floor(Math.random() * 5)] as Detection["type"],
                    confidence: 60 + Math.floor(Math.random() * 35),
                    x: dronePos.x + (Math.random() * 20 - 10),
                    y: dronePos.y + (Math.random() * 20 - 10),
                    timestamp: missionTime,
                    category: "Manual Detection",
                  };
                  setDetections(prev => [...prev, det]);
                  setDetectionFlash(true);
                  setTimeout(() => setDetectionFlash(false), 800);
                }} data-testid="button-mark-detection">
                  <Target className="h-3 w-3" /> Mark Detection
                </Button>
                <Button variant="destructive" className="w-full h-7 text-[10px] gap-1" onClick={() => doEndMission(missionTime)} data-testid="button-rtb">
                  <CornerDownLeft className="h-3 w-3" /> Return To Base
                </Button>
              </>
            )}
            {missionState === "returning" && (
              <div className="text-center py-2">
                <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full mx-auto mb-1" />
                <p className="text-[10px] text-muted-foreground">Returning to base...</p>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-hidden flex flex-col">
            <div className="p-3 pb-1">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase">Event Log</h3>
                <Badge variant="secondary" className="text-[9px]">{detections.length} detections</Badge>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-3 pb-3">
              <div className="space-y-0.5 font-mono text-[9px] text-muted-foreground">
                {eventLog.map((entry, i) => (
                  <p key={i} className={
                    entry.includes("DETECTION") ? "text-yellow-400" :
                    entry.includes("WARNING") ? "text-red-400" :
                    entry.includes("complete") ? "text-green-400" : ""
                  }>{entry}</p>
                ))}
                {eventLog.length === 0 && <p className="text-muted-foreground/40">Awaiting mission start...</p>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
