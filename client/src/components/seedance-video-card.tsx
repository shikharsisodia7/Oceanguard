import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, Video, Wand2, Download, AlertCircle } from "lucide-react";

type TaskStatus = "idle" | "queued" | "processing" | "succeeded" | "failed";

const PRESETS = [
  "Aerial drone footage flying low over a turquoise California coastline at golden hour, gentle waves with hints of green algae bloom on the surface, cinematic, photoreal, 4K",
  "First-person drone view skimming across San Francisco Bay at dawn, fog rolling over the water, autonomous cleanup vessel collecting plastic debris, cinematic",
  "Slow aerial pan over a coral reef visible through clear blue water, schools of small fish swimming, sunlight rays piercing the surface, documentary style 4K",
  "Top-down drone shot of a kelp forest along the Monterey coast, dappled sunlight, otters floating among the kelp, gentle wave motion, nature documentary",
];

export function SeedanceVideoCard({
  defaultPrompt,
  configured = true,
}: {
  defaultPrompt?: string;
  configured?: boolean;
}) {
  const [prompt, setPrompt] = useState(defaultPrompt || PRESETS[0]);
  const [status, setStatus] = useState<TaskStatus>("idle");
  const [taskId, setTaskId] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const startedAtRef = useRef<number>(0);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tickTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    if (tickTimerRef.current) clearInterval(tickTimerRef.current);
  }, []);

  const stopTimers = () => {
    if (pollTimerRef.current) { clearTimeout(pollTimerRef.current); pollTimerRef.current = null; }
    if (tickTimerRef.current) { clearInterval(tickTimerRef.current); tickTimerRef.current = null; }
  };

  const generate = async () => {
    if (!configured) {
      setError("Seedance API keys not yet saved. Add SEEDANCE_API_KEYS to Secrets.");
      setStatus("failed");
      return;
    }
    stopTimers();
    setStatus("queued");
    setError(null);
    setVideoUrl(null);
    setTaskId(null);
    setElapsed(0);
    startedAtRef.current = Date.now();
    tickTimerRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);

    try {
      const r = await fetch("/api/seedance/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, duration: 5, ratio: "16:9", resolution: "720p" }),
      });
      const data = await r.json();
      if (!r.ok || !data?.id) throw new Error(data?.error || "Failed to start generation");
      setTaskId(data.id);
      setStatus("processing");
      pollOnce(data.id);
    } catch (e: any) {
      stopTimers();
      setStatus("failed");
      setError(e?.message || "Generation failed");
    }
  };

  const pollOnce = async (id: string) => {
    try {
      const r = await fetch(`/api/seedance/task/${id}`);
      const data = await r.json();
      if (!r.ok) throw new Error(data?.error || "Polling failed");
      if (data.status === "succeeded") {
        stopTimers();
        setVideoUrl(data.videoUrl || null);
        setStatus("succeeded");
        if (!data.videoUrl) setError("Video generated but no URL was returned by the provider.");
      } else if (data.status === "failed") {
        stopTimers();
        setStatus("failed");
        setError(data.error || "Generation failed on provider side");
      } else {
        const timeoutMs = 8 * 60 * 1000;
        if (Date.now() - startedAtRef.current > timeoutMs) {
          stopTimers();
          setStatus("failed");
          setError("Timed out after 8 minutes");
          return;
        }
        pollTimerRef.current = setTimeout(() => pollOnce(id), 5000);
      }
    } catch (e: any) {
      pollTimerRef.current = setTimeout(() => pollOnce(id), 6000);
      console.warn("[seedance] poll error, retrying:", e?.message);
    }
  };

  const isBusy = status === "queued" || status === "processing";
  const statusLabel =
    status === "idle" ? "Ready" :
    status === "queued" ? "Queued" :
    status === "processing" ? `Rendering · ${elapsed}s` :
    status === "succeeded" ? "Done" : "Error";
  const statusVariant =
    status === "succeeded" ? "default" :
    status === "failed" ? "destructive" : "secondary";

  return (
    <Card className="p-6" data-testid="card-seedance-video">
      <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="rounded-md p-2 bg-chart-2/10 text-chart-2">
            <Video className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">AI Drone Footage</h3>
            <p className="text-xs text-muted-foreground">
              Describe a scene; Seedance 2.0 renders a 5s cinematic preview
            </p>
          </div>
        </div>
        <Badge variant={statusVariant as any} data-testid="status-seedance">{statusLabel}</Badge>
      </div>

      {!configured && (
        <div className="flex items-start gap-2 p-3 mb-3 rounded-md bg-chart-4/10 text-chart-4 text-xs" data-testid="alert-seedance-not-configured">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>Seedance is not yet configured. Save <code className="font-mono">SEEDANCE_API_KEYS</code> in the Secrets pane to enable video generation.</span>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 mb-2">
        {PRESETS.map((p, i) => (
          <Button
            key={i}
            type="button"
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            disabled={isBusy}
            onClick={() => setPrompt(p)}
            data-testid={`button-seedance-preset-${i}`}
          >
            Preset {i + 1}
          </Button>
        ))}
      </div>

      <Textarea
        data-testid="input-seedance-prompt"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        rows={3}
        className="mb-3 text-sm font-mono"
        disabled={isBusy}
        placeholder="Describe the drone footage you want to render..."
      />

      <div className="flex items-center gap-3 flex-wrap">
        <Button
          onClick={generate}
          disabled={isBusy || !prompt.trim()}
          data-testid="button-seedance-generate"
        >
          {isBusy ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Wand2 className="h-4 w-4 mr-2" />
          )}
          {isBusy ? (status === "queued" ? "Queuing..." : "Rendering...") : "Generate Footage"}
        </Button>
        {taskId && (
          <span
            className="text-xs text-muted-foreground font-mono truncate max-w-[200px]"
            title={taskId}
            data-testid="text-seedance-task-id"
          >
            #{taskId.slice(0, 12)}
          </span>
        )}
        {videoUrl && (
          <a
            href={videoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-primary hover-elevate active-elevate-2 rounded-md px-2 py-1"
            data-testid="link-seedance-download"
          >
            <Download className="h-3 w-3" />
            Download MP4
          </a>
        )}
      </div>

      {error && (
        <p className="text-xs text-destructive mt-3" data-testid="text-seedance-error">
          {error}
        </p>
      )}

      {videoUrl && (
        <div
          className="mt-4 rounded-md overflow-hidden border border-border bg-black"
          data-testid="video-seedance-output"
        >
          <video src={videoUrl} controls autoPlay loop muted playsInline className="w-full" />
        </div>
      )}
    </Card>
  );
}
