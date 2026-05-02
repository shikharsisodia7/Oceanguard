import { useState, useRef, useCallback } from "react";
import { getApiKeyHeaders } from "@/lib/apiKey";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Volume2, VolumeX, Mic } from "lucide-react";

interface VoiceBriefingProps {
  text: string;
  label?: string;
  showAdvisory?: boolean;
  compact?: boolean;
}

const clientAudioCache = new Map<string, string>();

function getHash(text: string, mode: string): string {
  let h = 0;
  const s = `${mode}:${text}`;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return h.toString(36);
}

export function VoiceBriefing({ text, label, showAdvisory = false, compact = false }: VoiceBriefingProps) {
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeMode, setActiveMode] = useState<string | null>(null);
  const [usedFallback, setUsedFallback] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthRef = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (synthRef.current) {
      window.speechSynthesis.cancel();
      synthRef.current = null;
    }
    setPlaying(false);
    setActiveMode(null);
  }, []);

  const fallbackSpeak = useCallback((spText: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(spText);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    utterance.onend = () => { setPlaying(false); setActiveMode(null); };
    utterance.onerror = () => { setPlaying(false); setActiveMode(null); };
    synthRef.current = utterance;
    setUsedFallback(true);
    setPlaying(true);
    window.speechSynthesis.speak(utterance);
  }, []);

  const play = useCallback(async (mode: "standard" | "advisory") => {
    if (playing) {
      stop();
      return;
    }
    if (!text) return;

    const hash = getHash(text, mode);
    setLoading(true);
    setActiveMode(mode);
    setUsedFallback(false);

    const cachedUrl = clientAudioCache.get(hash);
    if (cachedUrl) {
      try {
        if (audioRef.current) audioRef.current.pause();
        const audio = new Audio(cachedUrl);
        audioRef.current = audio;
        audio.onended = () => { setPlaying(false); setActiveMode(null); };
        audio.onerror = () => { setPlaying(false); setActiveMode(null); };
        setPlaying(true);
        setLoading(false);
        await audio.play();
        return;
      } catch {
        clientAudioCache.delete(hash);
      }
    }

    try {
      const resp = await fetch("/api/voice/briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await getApiKeyHeaders()) },
        body: JSON.stringify({ text, mode }),
      });

      if (resp.ok) {
        const data = await resp.json();
        if (data.audio) {
          const byteChars = atob(data.audio);
          const byteArray = new Uint8Array(byteChars.length);
          for (let i = 0; i < byteChars.length; i++) byteArray[i] = byteChars.charCodeAt(i);
          const blob = new Blob([byteArray], { type: "audio/mpeg" });
          const url = URL.createObjectURL(blob);
          clientAudioCache.set(hash, url);

          if (audioRef.current) audioRef.current.pause();
          const audio = new Audio(url);
          audioRef.current = audio;
          audio.onended = () => { setPlaying(false); setActiveMode(null); };
          audio.onerror = () => { setPlaying(false); setActiveMode(null); fallbackSpeak(text); };
          setPlaying(true);
          setLoading(false);
          await audio.play();
          return;
        }
      }

      setLoading(false);
      fallbackSpeak(text);
    } catch {
      setLoading(false);
      fallbackSpeak(text);
    }
  }, [text, playing, stop, fallbackSpeak]);

  if (compact) {
    return (
      <div className="flex items-center gap-1">
        <Button
          size="icon"
          variant="ghost"
          onClick={() => play("standard")}
          disabled={loading || !text}
          data-testid="button-voice-play"
        >
          {loading ? (
            <div className="animate-spin h-3.5 w-3.5 border-2 border-primary border-t-transparent rounded-full" />
          ) : playing ? (
            <VolumeX className="h-3.5 w-3.5" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" />
          )}
        </Button>
        {usedFallback && <Badge variant="outline" className="text-[9px] px-1 py-0">Browser TTS</Badge>}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <Button
        size="sm"
        variant={activeMode === "standard" && playing ? "default" : "outline"}
        onClick={() => play("standard")}
        disabled={loading || !text}
        data-testid="button-voice-briefing"
      >
        {loading && activeMode === "standard" ? (
          <div className="animate-spin h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full mr-1.5" />
        ) : playing && activeMode === "standard" ? (
          <VolumeX className="h-3.5 w-3.5 mr-1.5" />
        ) : (
          <Volume2 className="h-3.5 w-3.5 mr-1.5" />
        )}
        {label || "Play Briefing"}
      </Button>
      {showAdvisory && (
        <Button
          size="sm"
          variant={activeMode === "advisory" && playing ? "default" : "outline"}
          onClick={() => play("advisory")}
          disabled={loading || !text}
          data-testid="button-voice-advisory"
        >
          {loading && activeMode === "advisory" ? (
            <div className="animate-spin h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full mr-1.5" />
          ) : playing && activeMode === "advisory" ? (
            <VolumeX className="h-3.5 w-3.5 mr-1.5" />
          ) : (
            <Mic className="h-3.5 w-3.5 mr-1.5" />
          )}
          Public Advisory
        </Button>
      )}
      {usedFallback && <Badge variant="outline" className="text-[9px] px-1 py-0">Browser TTS</Badge>}
    </div>
  );
}
