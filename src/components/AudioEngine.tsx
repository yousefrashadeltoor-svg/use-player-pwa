"use client";

import React, { useEffect, useRef } from "react";
import { usePlayerStore } from "@/store/usePlayerStore";
import { getPlaybackUrl, revokeObjectUrl } from "@/lib/storage";
import { EQ_FREQUENCIES } from "@/lib/themes";
import { toast } from "sonner";

// Shared singleton analyser for live visualizer canvas in MusicPlayerView
export const audioGraphRef: {
  ctx: AudioContext | null;
  analyser: AnalyserNode | null;
  filters: BiquadFilterNode[];
  source: MediaElementAudioSourceNode | null;
  connectedEl: HTMLAudioElement | null;
} = {
  ctx: null,
  analyser: null,
  filters: [],
  source: null,
  connectedEl: null,
};

export function AudioEngine() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const loadedIdRef = useRef<string | null>(null);

  const currentAudioId = usePlayerStore((s) => s.currentAudioId);
  const item = usePlayerStore((s) => s.items.find((i) => i.id === currentAudioId));
  const playing = usePlayerStore((s) => s.audioPlaying);
  const volume = usePlayerStore((s) => s.audioVolume);
  const muted = usePlayerStore((s) => s.audioMuted);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const seekReq = usePlayerStore((s) => s.audioSeekRequest);
  const sleepTimerEnd = usePlayerStore((s) => s.sleepTimerEnd);
  const eqEnabled = usePlayerStore((s) => s.settings.eqEnabled);
  const eqBands = usePlayerStore((s) => s.settings.eqBands);

  const setPlaying = usePlayerStore((s) => s.setAudioPlaying);
  const setProgress = usePlayerStore((s) => s.setAudioProgress);
  const clearSeek = usePlayerStore((s) => s.clearAudioSeek);
  const nextAudio = usePlayerStore((s) => s.nextAudio);
  const prevAudio = usePlayerStore((s) => s.prevAudio);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);
  const reportError = usePlayerStore((s) => s.reportError);

  // Initialize Web Audio API graph once (10-band EQ + AnalyserNode)
  const ensureGraph = (el: HTMLAudioElement) => {
    if (audioGraphRef.connectedEl === el) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(el);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;

      const filters = EQ_FREQUENCIES.map((freq, i) => {
        const f = ctx.createBiquadFilter();
        f.type = i === 0 ? "lowshelf" : i === EQ_FREQUENCIES.length - 1 ? "highshelf" : "peaking";
        f.frequency.value = freq;
        f.Q.value = 1.1;
        f.gain.value = 0;
        return f;
      });

      let node: AudioNode = source;
      for (const f of filters) {
        node.connect(f);
        node = f;
      }
      node.connect(analyser);
      analyser.connect(ctx.destination);

      audioGraphRef.ctx = ctx;
      audioGraphRef.analyser = analyser;
      audioGraphRef.filters = filters;
      audioGraphRef.source = source;
      audioGraphRef.connectedEl = el;
    } catch (err) {
      reportError("ERR-3042", err instanceof Error ? err.message : String(err));
    }
  };

  // Apply EQ band gains
  useEffect(() => {
    audioGraphRef.filters.forEach((f, i) => {
      f.gain.value = eqEnabled ? eqBands[i] || 0 : 0;
    });
  }, [eqEnabled, eqBands]);

  // Load new audio track (revoking previous ObjectURL to keep memory flat!)
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (!item || (item.source === "external" && item.embedUrl && item.platform !== "direct")) {
      el.pause();
      el.removeAttribute("src");
      loadedIdRef.current = null;
      return;
    }
    if (loadedIdRef.current === item.id) return;

    const prevId = loadedIdRef.current;
    loadedIdRef.current = item.id;
    let cancelled = false;

    (async () => {
      const url = await getPlaybackUrl(item, "audio");
      if (cancelled) return;
      if (!url) {
        reportError("ERR-1003", `تعذر الوصول للملف الصوتي: ${item.title}`, { itemId: item.id });
        setPlaying(false);
        return;
      }
      if (prevId) revokeObjectUrl(`play:audio:${prevId}`);
      el.crossOrigin = item.source === "external" ? "anonymous" : null;
      el.src = url;
      el.load();
      if (item.source !== "external") ensureGraph(el);
      if (usePlayerStore.getState().audioPlaying) {
        audioGraphRef.ctx?.resume().catch(() => {});
        el.play().catch((e) => {
          if (e?.name !== "AbortError") {
            setPlaying(false);
          }
        });
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id]);

  // Play / Pause sync
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !el.src) return;
    if (playing) {
      audioGraphRef.ctx?.resume().catch(() => {});
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [playing]);

  // Volume sync
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = muted ? 0 : volume;
  }, [volume, muted]);

  // Seek requests
  useEffect(() => {
    const el = audioRef.current;
    if (!el || seekReq === null) return;
    if (Number.isFinite(el.duration)) {
      el.currentTime = Math.max(0, Math.min(el.duration, seekReq));
    }
    clearSeek();
  }, [seekReq, clearSeek]);

  // Media Session API for lock-screen & background persistence
  useEffect(() => {
    if (!("mediaSession" in navigator) || !item) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: item.title,
        artist: item.artist || "USE PLAYER",
        album: item.album || "Joseph MR",
        artwork: item.coverUrl ? [{ src: item.coverUrl, sizes: "512x512", type: "image/webp" }] : [],
      });
      navigator.mediaSession.setActionHandler("play", () => setPlaying(true));
      navigator.mediaSession.setActionHandler("pause", () => setPlaying(false));
      navigator.mediaSession.setActionHandler("previoustrack", () => prevAudio());
      navigator.mediaSession.setActionHandler("nexttrack", () => nextAudio());
      navigator.mediaSession.setActionHandler("seekbackward", (d) => {
        const el = audioRef.current;
        if (el) el.currentTime = Math.max(0, el.currentTime - (d.seekOffset || 10));
      });
      navigator.mediaSession.setActionHandler("seekforward", (d) => {
        const el = audioRef.current;
        if (el) el.currentTime = Math.min(el.duration || 0, el.currentTime + (d.seekOffset || 10));
      });
    } catch {}
  }, [item, setPlaying, nextAudio, prevAudio]);

  useEffect(() => {
    if ("mediaSession" in navigator) {
      navigator.mediaSession.playbackState = playing ? "playing" : "paused";
    }
  }, [playing]);

  // Sleep timer (uses timestamp comparison so it survives background throttling!)
  useEffect(() => {
    if (!sleepTimerEnd) return;
    const id = setInterval(() => {
      if (Date.now() >= sleepTimerEnd) {
        setPlaying(false);
        setSleepTimer(null);
        toast("انتهى مؤقت النوم — تم إيقاف التشغيل 🌙");
      }
    }, 1000);
    return () => clearInterval(id);
  }, [sleepTimerEnd, setPlaying, setSleepTimer]);

  return (
    <audio
      ref={audioRef}
      preload="metadata"
      playsInline
      onTimeUpdate={(e) => {
        const el = e.currentTarget;
        setProgress(el.currentTime, Number.isFinite(el.duration) ? el.duration : 0);
        if ("mediaSession" in navigator && Number.isFinite(el.duration) && el.duration > 0) {
          try {
            navigator.mediaSession.setPositionState({
              duration: el.duration,
              playbackRate: el.playbackRate,
              position: Math.min(el.currentTime, el.duration),
            });
          } catch {}
        }
      }}
      onEnded={() => {
        const el = audioRef.current;
        if (repeatMode === "one" && el) {
          el.currentTime = 0;
          el.play().catch(() => {});
        } else {
          nextAudio();
        }
      }}
      onError={() => {
        if (item) {
          reportError("ERR-3001", `تعذر تشغيل الملف: ${item.fileName}`, { mime: item.mime, ext: item.ext });
          setPlaying(false);
        }
      }}
      className="hidden"
    />
  );
}
