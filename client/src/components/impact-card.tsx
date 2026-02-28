import { useState, useRef, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Copy, Check, MapPin, Waves, Leaf, Fish, Droplets } from "lucide-react";

interface ImpactStoryCardProps {
  incidentType: string;
  location: string;
  healthBefore: number;
  healthAfter: number;
  wasteRemoved: number;
  wildlifeSaved: number;
  carbonOffset: number;
  score: number;
  isPerfect: boolean;
}

export function ImpactStoryCard({
  incidentType,
  location,
  healthBefore,
  healthAfter,
  wasteRemoved,
  wildlifeSaved,
  carbonOffset,
  score,
  isPerfect,
}: ImpactStoryCardProps) {
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const caption = `I just resolved a ${incidentType} incident near ${location} on OceanGuard! ${wildlifeSaved} marine species protected, ${wasteRemoved}kg waste removed, and ${carbonOffset} tons CO2 offset. Health score: ${healthBefore}% → ${healthAfter}%. ${isPerfect ? "Perfect response! " : ""}Join the mission to protect our oceans.`;

  const copyCaption = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [caption]);

  const downloadCard = useCallback(async () => {
    if (!cardRef.current) return;
    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: "#0a0a0a",
        scale: 2,
        useCORS: true,
      });
      const link = document.createElement("a");
      link.download = `oceanguard-impact-${Date.now()}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch {
      const el = cardRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = el.offsetWidth * 2;
      canvas.height = el.offsetHeight * 2;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(2, 2);
      ctx.fillStyle = "#0c1524";
      ctx.fillRect(0, 0, el.offsetWidth, el.offsetHeight);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText("OceanGuard Impact Report", 20, 35);

      ctx.font = "14px sans-serif";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText(`${incidentType} — ${location}`, 20, 60);

      ctx.fillStyle = "#22c55e";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(`${healthBefore}% → ${healthAfter}%`, 20, 100);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "12px sans-serif";
      ctx.fillText(`${wasteRemoved}kg removed | ${wildlifeSaved} species saved | ${carbonOffset}t CO₂ offset`, 20, 130);

      const link = document.createElement("a");
      link.download = `oceanguard-impact-${Date.now()}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    }
  }, [incidentType, location, healthBefore, healthAfter, wasteRemoved, wildlifeSaved, carbonOffset]);

  return (
    <div className="space-y-2">
      <div
        ref={cardRef}
        className="rounded-md overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #0c1524 0%, #0a1628 50%, #0f172a 100%)",
          padding: "20px",
        }}
      >
        <div className="flex items-center gap-2 mb-3">
          <Waves className="h-4 w-4 text-cyan-400" />
          <span className="text-xs font-bold text-cyan-400 tracking-wider uppercase">OceanGuard Impact Report</span>
          {isPerfect && (
            <Badge className="bg-yellow-500/20 text-yellow-400 text-[9px] border-yellow-500/30" variant="outline">
              PERFECT
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5 mb-3">
          <MapPin className="h-3 w-3 text-slate-400" />
          <span className="text-[11px] text-slate-400">{incidentType} — {location}</span>
        </div>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1">
            <p className="text-[9px] text-slate-500 uppercase tracking-wide mb-1">Health Score</p>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-red-400">{healthBefore}%</span>
              <span className="text-slate-500">→</span>
              <span className="text-lg font-bold text-green-400">{healthAfter}%</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[9px] text-slate-500 uppercase tracking-wide mb-1">Points</p>
            <span className="text-lg font-bold text-cyan-400">+{score}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="p-2 rounded bg-white/5">
            <Droplets className="h-3 w-3 text-amber-400 mb-1" />
            <p className="text-sm font-bold text-white">{wasteRemoved}kg</p>
            <p className="text-[9px] text-slate-500">Waste Removed</p>
          </div>
          <div className="p-2 rounded bg-white/5">
            <Fish className="h-3 w-3 text-green-400 mb-1" />
            <p className="text-sm font-bold text-white">{wildlifeSaved}</p>
            <p className="text-[9px] text-slate-500">Species Saved</p>
          </div>
          <div className="p-2 rounded bg-white/5">
            <Leaf className="h-3 w-3 text-emerald-400 mb-1" />
            <p className="text-sm font-bold text-white">{carbonOffset}t</p>
            <p className="text-[9px] text-slate-500">CO₂ Offset</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          className="flex-1 text-xs gap-1.5"
          onClick={copyCaption}
          data-testid="button-copy-caption"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied!" : "Copy Caption"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="flex-1 text-xs gap-1.5"
          onClick={downloadCard}
          data-testid="button-download-card"
        >
          <Download className="h-3 w-3" />
          Download Card
        </Button>
      </div>
    </div>
  );
}
