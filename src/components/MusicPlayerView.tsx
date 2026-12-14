"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Repeat1,
  Shuffle,
  Star,
  Music2,
  MoreHorizontal,
  Disc3,
  Sliders,
  Timer,
  Volume2,
  VolumeX,
  Upload,
  Pencil,
  Trash2,
  Download,
  ListPlus,
  X,
} from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import { audioGraphRef } from "./AudioEngine";
import { EQ_LABELS, EQ_PRESETS } from "@/lib/themes";
import { assetPath, cn, formatTime } from "@/lib/utils";
import { PlatformLogo } from "./BrandLogos";
import { exportEditedAudio } from "@/lib/media-export";
import { toast } from "sonner";

function LiveVisualizer({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const data = new Uint8Array(64);

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const analyser = audioGraphRef.analyser;
      if (analyser && active) {
        analyser.getByteFrequencyData(data);
      } else {
        for (let i = 0; i < data.length; i++) {
          data[i] = active ? Math.floor(20 + Math.abs(Math.sin(Date.now() / 220 + i * 0.45)) * 75) : 6;
        }
      }
      const bars = 32;
      const gap = 3;
      const bw = (w - gap * (bars - 1)) / bars;
      for (let i = 0; i < bars; i++) {
        const v = data[i] / 255;
        const bh = Math.max(3, v * h * 0.92);
        const x = i * (bw + gap);
        const y = h - bh;
        const grad = ctx.createLinearGradient(0, y, 0, h);
        grad.addColorStop(0, "rgba(255,255,255,0.95)");
        grad.addColorStop(0.5, "rgba(167,139,250,0.85)");
        grad.addColorStop(1, "rgba(34,211,238,0.65)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, bw, bh, 3);
        ctx.fill();
      }
      raf = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(raf);
  }, [active]);

  return <canvas ref={canvasRef} width={300} height={42} className="w-full h-9 opacity-90" />;
}

export function MusicPlayerView({ onImportFiles }: { onImportFiles: () => void }) {
  const items = usePlayerStore((s) => s.items);
  const playlists = usePlayerStore((s) => s.playlists);
  const currentId = usePlayerStore((s) => s.currentAudioId);
  const audioQueue = usePlayerStore((s) => s.audioQueue);
  const isPlaying = usePlayerStore((s) => s.audioPlaying);
  const audioTime = usePlayerStore((s) => s.audioTime);
  const audioDuration = usePlayerStore((s) => s.audioDuration);
  const volume = usePlayerStore((s) => s.audioVolume);
  const muted = usePlayerStore((s) => s.audioMuted);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const sleepTimerEnd = usePlayerStore((s) => s.sleepTimerEnd);
  const settings = usePlayerStore((s) => s.settings);
  const searchQuery = usePlayerStore((s) => s.searchQuery);

  const openMedia = usePlayerStore((s) => s.openMedia);
  const setPlaying = usePlayerStore((s) => s.setAudioPlaying);
  const requestSeek = usePlayerStore((s) => s.requestAudioSeek);
  const nextAudio = usePlayerStore((s) => s.nextAudio);
  const prevAudio = usePlayerStore((s) => s.prevAudio);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const setShuffle = usePlayerStore((s) => s.setShuffle);
  const setVolume = usePlayerStore((s) => s.setAudioVolume);
  const toggleMute = usePlayerStore((s) => s.toggleAudioMute);
  const toggleFavorite = usePlayerStore((s) => s.toggleFavorite);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);
  const updateSettings = usePlayerStore((s) => s.updateSettings);
  const setEditingItem = usePlayerStore((s) => s.setEditingItem);
  const softDelete = usePlayerStore((s) => s.softDeleteItem);
  const addToPlaylist = usePlayerStore((s) => s.addToPlaylist);
  const reportError = usePlayerStore((s) => s.reportError);

  const [vinylMode, setVinylMode] = useState(settings.vinylModeDefault);
  const [showEQ, setShowEQ] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [filterTab, setFilterTab] = useState<"all" | "queue" | "fav">("all");
  const [addMenuId, setAddMenuId] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 200, y: 150 });
  const [isDragging, setIsDragging] = useState(false);
  const [sleepLeft, setSleepLeft] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const barProgressRef = useRef<HTMLDivElement>(null);

  const audioItems = useMemo(() => {
    let list = items.filter((i) => i.kind === "audio");
    if (filterTab === "fav") list = list.filter((i) => i.isFavorite);
    if (filterTab === "queue" && audioQueue.length > 0) {
      const map = new Map(list.map((i) => [i.id, i]));
      list = audioQueue.map((id) => map.get(id)).filter(Boolean) as typeof list;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          (i.artist && i.artist.toLowerCase().includes(q)) ||
          (i.album && i.album.toLowerCase().includes(q))
      );
    }
    return list;
  }, [items, filterTab, audioQueue, searchQuery]);

  const currentTrack = useMemo(
    () => items.find((i) => i.id === currentId) || audioItems[0] || null,
    [items, currentId, audioItems]
  );

  const dur = audioDuration || currentTrack?.duration || 0;
  const progress = dur > 0 ? Math.min(100, (audioTime / dur) * 100) : 0;
  const remaining = dur > 0 ? `-${formatTime(Math.max(0, dur - audioTime))}` : "0:00";

  // Sleep timer countdown label
  useEffect(() => {
    if (!sleepTimerEnd) {
      setSleepLeft(null);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, Math.floor((sleepTimerEnd - Date.now()) / 1000));
      setSleepLeft(formatTime(diff));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [sleepTimerEnd]);

  // Literal mouse-reactive SVG glass distortion from repo template!
  useEffect(() => {
    const modal = modalRef.current;
    if (!modal) return;
    const handleMouseMove = (e: MouseEvent) => {
      const rect = modal.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setMousePos({ x, y });
      const filter = document.querySelector("#glass-distortion feDisplacementMap");
      if (filter) {
        const scaleX = (x / Math.max(1, rect.width)) * 60;
        const scaleY = (y / Math.max(1, rect.height)) * 60;
        filter.setAttribute("scale", String(Math.min(scaleX, scaleY) + 18));
      }
    };
    const handleMouseLeave = () => {
      const filter = document.querySelector("#glass-distortion feDisplacementMap");
      if (filter) filter.setAttribute("scale", "48");
    };
    modal.addEventListener("mousemove", handleMouseMove);
    modal.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      modal.removeEventListener("mousemove", handleMouseMove);
      modal.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  const seekFromRef = (ref: React.RefObject<HTMLDivElement | null>, clientX: number) => {
    if (!ref.current || !dur) return;
    const rect = ref.current.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    requestSeek(pct * dur);
  };

  const handleTogglePlay = () => {
    if (!currentTrack) return;
    if (currentId !== currentTrack.id) {
      openMedia(currentTrack, audioItems);
    } else {
      setPlaying(!isPlaying);
    }
  };

  const isEmbeddedStream = currentTrack?.source === "external" && currentTrack.embedUrl && currentTrack.platform !== "direct";

  return (
    <div
      className="relative w-full min-h-[calc(100dvh-160px)] flex flex-col items-center justify-center p-2 sm:p-4 rounded-3xl overflow-hidden bg-cover bg-center"
      style={{
        backgroundImage: `url('${currentTrack?.coverUrl || assetPath("/images/ambient-glass-bg.jpg")}')`,
      }}
    >
      {/* Atmospheric backdrop dim + blur so liquid glass pops faithfully */}
      <div className="absolute inset-0 bg-black/45 backdrop-blur-2xl pointer-events-none" />

      {/* Literal SVG Filter for Glass Distortion from repo */}
      <svg style={{ display: "none" }} aria-hidden="true">
        <filter id="glass-distortion">
          <feTurbulence type="turbulence" baseFrequency="0.008" numOctaves="2" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="48" />
        </filter>
      </svg>

      {/* Literal Glass Card from repo (صفحة التشغيل music) */}
      <motion.div
        ref={modalRef}
        className="glass-card relative w-full max-w-5xl rounded-3xl overflow-hidden shadow-2xl"
        initial={{ opacity: 0, scale: 0.94, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 110, damping: 16 }}
      >
        <div className="glass-filter" />
        <div className="glass-distortion-overlay" />
        <div className="glass-overlay" />
        <div
          className="glass-specular"
          style={{
            background: `radial-gradient(circle at ${mousePos.x}px ${mousePos.y}px, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.06) 30%, rgba(255,255,255,0) 60%)`,
          }}
        />

        <div className="glass-content relative z-[4] p-4 sm:p-7 flex flex-col gap-5">
          {/* Top Bar — matches MusicBox header position, branded USE PLAYER */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Music2 className="w-7 h-7 text-white" />
              <span className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">USE PLAYER</span>
              {sleepLeft && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold tabular-nums">
                  🌙 {sleepLeft}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setVinylMode((v) => !v)}
                className={cn("px-2.5 py-1.5 rounded-full text-xs flex items-center gap-1.5 transition", vinylMode ? "bg-white text-black font-bold" : "bg-white/15 text-white hover:bg-white/25")}
                title="تبديل الأسطوانة الدوارة"
              >
                <Disc3 className="w-3.5 h-3.5" /> {vinylMode ? "أسطوانة" : "غلاف"}
              </button>
              <button
                type="button"
                onClick={() => { setShowEQ((v) => !v); setShowTimer(false); }}
                className={cn("px-2.5 py-1.5 rounded-full text-xs flex items-center gap-1.5 transition", showEQ ? "bg-white text-black font-bold" : "bg-white/15 text-white hover:bg-white/25")}
              >
                <Sliders className="w-3.5 h-3.5" /> معادل الصوت
              </button>
              <button
                type="button"
                onClick={() => { setShowTimer((v) => !v); setShowEQ(false); }}
                className={cn("px-2.5 py-1.5 rounded-full text-xs flex items-center gap-1.5 transition", showTimer || sleepTimerEnd ? "bg-white text-black font-bold" : "bg-white/15 text-white hover:bg-white/25")}
              >
                <Timer className="w-3.5 h-3.5" /> مؤقت النوم
              </button>
              <button
                type="button"
                onClick={onImportFiles}
                className="px-3 py-1.5 rounded-full text-xs bg-white/20 hover:bg-white/30 text-white font-semibold flex items-center gap-1.5 transition"
              >
                <Upload className="w-3.5 h-3.5" /> إضافة صوت
              </button>
            </div>
          </div>

          {/* Collapsible 10-Band Equalizer */}
          <AnimatePresence>
            {showEQ && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-black/35 backdrop-blur-xl border border-white/15 rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold">معادل الصوت الاحترافي (10-Band EQ)</span>
                      <button
                        type="button"
                        onClick={() => updateSettings({ eqEnabled: !settings.eqEnabled })}
                        className={cn("px-2 py-0.5 rounded-full text-[11px] font-bold", settings.eqEnabled ? "bg-emerald-400 text-black" : "bg-white/15")}
                      >
                        {settings.eqEnabled ? "مفعّل" : "موقف"}
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none max-w-full">
                      {Object.entries(EQ_PRESETS).map(([k, p]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => updateSettings({ eqPreset: k, eqBands: [...p.bands], eqEnabled: true })}
                          className={cn("px-2 py-1 rounded-full text-[11px] whitespace-nowrap", settings.eqPreset === k ? "bg-white text-black font-bold" : "bg-white/10 hover:bg-white/20")}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 pt-1" dir="ltr">
                    {EQ_LABELS.map((lbl, idx) => (
                      <div key={lbl} className="flex flex-col items-center gap-1">
                        <span className="text-[10px] tabular-nums text-white/70">
                          {settings.eqBands[idx] > 0 ? `+${settings.eqBands[idx]}` : settings.eqBands[idx]}
                        </span>
                        <input
                          type="range"
                          min={-12}
                          max={12}
                          step={1}
                          value={settings.eqBands[idx]}
                          onChange={(e) => {
                            const next = [...settings.eqBands];
                            next[idx] = Number(e.target.value);
                            updateSettings({ eqBands: next, eqPreset: "custom", eqEnabled: true });
                          }}
                          className="h-20 w-2 accent-white cursor-pointer"
                          style={{ writingMode: "vertical-lr", direction: "rtl" }}
                        />
                        <span className="text-[10px] text-white/60">{lbl}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Collapsible Sleep Timer */}
          <AnimatePresence>
            {showTimer && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-black/35 backdrop-blur-xl border border-white/15 rounded-2xl p-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold ml-2">إيقاف تلقائي بعد:</span>
                  {[5, 10, 15, 30, 45, 60, 90].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setSleepTimer(m);
                        toast.success(`تم ضبط مؤقت النوم على ${m} دقيقة`);
                        setShowTimer(false);
                      }}
                      className="px-3 py-1 rounded-full text-xs bg-white/15 hover:bg-white hover:text-black transition font-semibold"
                    >
                      {m} د
                    </button>
                  ))}
                  {sleepTimerEnd && (
                    <button
                      type="button"
                      onClick={() => {
                        setSleepTimer(null);
                        toast("تم إلغاء مؤقت النوم");
                      }}
                      className="px-3 py-1 rounded-full text-xs bg-red-500/30 text-red-200 hover:bg-red-500/50 transition"
                    >
                      إلغاء
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main 2-Column Layout — literal match to repo MusicPlayerUI */}
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-stretch">
            {/* Left Side — Album Art / Rotating Vinyl + Controls */}
            <div className="flex flex-col justify-between w-full lg:w-[340px] shrink-0">
              {isEmbeddedStream ? (
                <div className="bg-black/50 rounded-2xl overflow-hidden aspect-square w-full max-w-[300px] mx-auto border border-white/15">
                  <iframe
                    src={currentTrack.embedUrl}
                    className="w-full h-full border-0"
                    allow="autoplay; encrypted-media; clipboard-write"
                    title={currentTrack.title}
                  />
                </div>
              ) : (
                <motion.div
                  className="bg-black/40 rounded-2xl p-3.5 backdrop-blur-sm w-full max-w-[290px] mx-auto relative"
                  initial={{ opacity: 0, scale: 0.88, rotateY: -12 }}
                  animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                  transition={{ type: "spring", stiffness: 120, damping: 14 }}
                >
                  {vinylMode ? (
                    <div className="relative w-full aspect-square flex items-center justify-center">
                      <div
                        className={cn(
                          "w-full h-full rounded-full p-6 shadow-2xl border border-white/15 flex items-center justify-center",
                          isPlaying && currentId === currentTrack?.id ? "animate-vinyl" : "animate-vinyl-paused"
                        )}
                        style={{
                          background:
                            "repeating-radial-gradient(circle, #18181b 0px, #18181b 3px, #09090b 4px, #09090b 7px)",
                        }}
                      >
                        <div className="w-[54%] h-[54%] rounded-full overflow-hidden border-4 border-white/20 shadow-inner relative flex items-center justify-center bg-gradient-to-br from-violet-500/40 to-cyan-500/40">
                          {currentTrack?.coverUrl ? (
                            <img src={currentTrack.coverUrl} alt={currentTrack.title} className="w-full h-full object-cover" />
                          ) : (
                            <Music2 className="w-8 h-8 text-white/70" />
                          )}
                          <div className="absolute w-3.5 h-3.5 rounded-full bg-black border border-white/40" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full aspect-square rounded-xl overflow-hidden bg-gradient-to-br from-white/10 to-white/5 flex items-center justify-center">
                      {currentTrack?.coverUrl ? (
                        <motion.img
                          key={currentTrack.id}
                          src={currentTrack.coverUrl}
                          alt={currentTrack.title}
                          className="w-full h-full object-cover"
                          initial={{ opacity: 0, scale: 1.05 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.4 }}
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-white/60">
                          <Music2 className="w-14 h-14" />
                          <span className="text-xs">{currentTrack ? "لا يوجد غلاف مدمج" : "اختر ملفاً صوتياً"}</span>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}

              {/* Live Web Audio Visualizer */}
              <div className="mt-3 px-2">
                <LiveVisualizer active={isPlaying && !isEmbeddedStream} />
              </div>

              {/* Literal Frosted Controls Card from repo */}
              <motion.div
                className="bg-white/12 backdrop-blur-xl rounded-2xl p-4 mt-2 ring-1 ring-white/20 shadow-xl"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-sm text-white truncate">
                      {currentTrack ? currentTrack.title : "لا يوجد ملف قيد التشغيل"}
                    </h3>
                    <p className="text-xs text-white/70 truncate">
                      {currentTrack ? currentTrack.artist || currentTrack.album || "ملف محلي" : "استورد ملفاتك الصوتية للبدء"}
                    </p>
                  </div>
                  {currentTrack && currentTrack.platform && currentTrack.platform !== "local" && (
                    <PlatformLogo platform={currentTrack.platform} className="w-5 h-5 shrink-0" />
                  )}
                </div>

                {/* Progress Bar (LTR for standard audio scrub) */}
                <div className="flex items-center gap-2 mb-3.5" dir="ltr">
                  <span className="text-white text-[11px] font-medium tabular-nums w-9">{formatTime(audioTime)}</span>
                  <div
                    ref={progressRef}
                    className="flex-1 h-1.5 bg-white/30 rounded-full cursor-pointer relative group"
                    onClick={(e) => seekFromRef(progressRef, e.clientX)}
                    onMouseDown={() => setIsDragging(true)}
                    onMouseUp={() => setIsDragging(false)}
                    onMouseLeave={() => setIsDragging(false)}
                    onMouseMove={(e) => isDragging && seekFromRef(progressRef, e.clientX)}
                  >
                    <div className="h-full bg-white rounded-full transition-[width] duration-100" style={{ width: `${progress}%` }} />
                    <div
                      className="absolute top-1/2 w-3 h-3 bg-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow"
                      style={{ left: `${progress}%`, transform: "translate(-50%, -50%)" }}
                    />
                  </div>
                  <span className="text-white text-[11px] font-medium tabular-nums w-10 text-right">{remaining}</span>
                </div>

                {/* Control Buttons — exact spring micro-interactions from repo */}
                <div className="flex items-center justify-between" dir="ltr">
                  <motion.button
                    type="button"
                    onClick={() => currentTrack && toggleFavorite(currentTrack.id)}
                    className={cn("text-white/85 hover:text-white", currentTrack?.isFavorite && "text-amber-300")}
                    whileHover={{ scale: 1.12, rotate: 15 }}
                    whileTap={{ scale: 0.9 }}
                    title="مفضلة"
                  >
                    <Star className="w-4 h-4" fill={currentTrack?.isFavorite ? "currentColor" : "none"} />
                  </motion.button>
                  <motion.button
                    type="button"
                    onClick={() => setShuffle(!shuffle)}
                    className={cn("transition", shuffle ? "text-cyan-300" : "text-white/70 hover:text-white")}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    title="عشوائي"
                  >
                    <Shuffle className="w-4 h-4" />
                  </motion.button>
                  <motion.button
                    type="button"
                    onClick={prevAudio}
                    className="text-white"
                    whileHover={{ scale: 1.12, x: -2 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    <SkipBack className="w-5 h-5" />
                  </motion.button>
                  <motion.button
                    type="button"
                    onClick={handleTogglePlay}
                    className="bg-white text-black rounded-full p-2.5 shadow-lg"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    <motion.div animate={{ rotate: isPlaying ? 360 : 0 }} transition={{ duration: 0.3 }}>
                      {isPlaying && currentId === currentTrack?.id ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                    </motion.div>
                  </motion.button>
                  <motion.button
                    type="button"
                    onClick={nextAudio}
                    className="text-white"
                    whileHover={{ scale: 1.12, x: 2 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    <SkipForward className="w-5 h-5" />
                  </motion.button>
                  <motion.button
                    type="button"
                    onClick={cycleRepeat}
                    className={cn("transition", repeatMode !== "off" ? "text-cyan-300" : "text-white/70 hover:text-white")}
                    whileHover={{ scale: 1.1, rotate: -12 }}
                    whileTap={{ scale: 0.9 }}
                    title={repeatMode === "one" ? "تكرار مقطع" : repeatMode === "all" ? "تكرار الكل" : "بدون تكرار"}
                  >
                    {repeatMode === "one" ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
                  </motion.button>
                  <button
                    type="button"
                    onClick={() => currentTrack && setEditingItem(currentTrack.id)}
                    className="text-white/80 hover:text-white"
                    title="تعديل وتصدير ID3"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>

                {/* Volume row */}
                <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-white/10" dir="ltr">
                  <button type="button" onClick={toggleMute} className="text-white/80 hover:text-white">
                    {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={muted ? 0 : volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    className="flex-1 h-1 accent-white cursor-pointer"
                  />
                  <span className="text-[10px] tabular-nums text-white/70 w-7 text-right">
                    {Math.round((muted ? 0 : volume) * 100)}%
                  </span>
                </div>
              </motion.div>
            </div>

            {/* Right Side — Playlist (literal match to repo with dynamic real user tracks) */}
            <div className="flex-1 min-w-0 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5 bg-black/25 p-1 rounded-full">
                  {([
                    ["all", `الكل (${items.filter((i) => i.kind === "audio").length})`],
                    ["queue", "قائمة الانتظار"],
                    ["fav", "المفضلة"],
                  ] as const).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setFilterTab(k)}
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-semibold transition",
                        filterTab === k ? "bg-white text-black" : "text-white/80 hover:text-white"
                      )}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 max-h-[420px] overflow-y-auto pl-1 scrollbar-thin space-y-1.5">
                {audioItems.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-center gap-3 bg-black/20 rounded-2xl border border-white/10 p-6">
                    <Music2 className="w-10 h-10 text-white/40" />
                    <div>
                      <p className="font-bold text-white text-sm">لا توجد ملفات صوتية بعد</p>
                      <p className="text-xs text-white/60 mt-1">
                        جميع البيانات هنا حقيقية 100% من جهازك — بدون أي بيانات تجريبية.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onImportFiles}
                      className="px-4 py-2 rounded-full bg-white text-black text-xs font-bold hover:scale-105 transition"
                    >
                      استيراد ملفات موسيقية
                    </button>
                  </div>
                ) : (
                  audioItems.map((song, index) => {
                    const active = currentTrack?.id === song.id;
                    return (
                      <motion.div
                        key={song.id}
                        onClick={() => openMedia(song, audioItems)}
                        className={cn(
                          "flex items-center gap-3 p-2.5 rounded-xl transition-colors cursor-pointer group relative",
                          active ? "bg-white/22 ring-1 ring-white/30" : "hover:bg-white/10"
                        )}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ type: "spring", stiffness: 120, damping: 16, delay: Math.min(index * 0.03, 0.25) }}
                        whileHover={{ scale: 1.01, x: -3 }}
                      >
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-black/35 shrink-0 flex items-center justify-center relative">
                          {song.coverUrl ? (
                            <img src={song.coverUrl} alt={song.title} className="w-full h-full object-cover" />
                          ) : (
                            <Music2 className="w-5 h-5 text-white/60" />
                          )}
                          {song.platform && song.platform !== "local" && (
                            <div className="absolute bottom-0.5 right-0.5 bg-black/70 rounded-full p-0.5">
                              <PlatformLogo platform={song.platform} className="w-3 h-3" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-white font-semibold text-sm truncate">{song.title}</h4>
                          <p className="text-white/65 text-xs truncate">
                            {song.artist || song.album || song.ext.toUpperCase()}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setAddMenuId(addMenuId === song.id ? null : song.id)}
                            className="p-1.5 rounded-lg hover:bg-white/15"
                            title="إضافة لقائمة"
                          >
                            <ListPlus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingItem(song.id)}
                            className="p-1.5 rounded-lg hover:bg-white/15"
                            title="تعديل"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {song.source !== "external" && (
                            <button
                              type="button"
                              onClick={() =>
                                exportEditedAudio(song)
                                  .then(() => toast.success("تم تصدير الملف"))
                                  .catch((e) => reportError("ERR-8001", String(e)))
                              }
                              className="p-1.5 rounded-lg hover:bg-white/15"
                              title="تصدير"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              softDelete(song.id);
                              toast("نُقل لسلة المحذوفات");
                            }}
                            className="p-1.5 rounded-lg hover:bg-red-500/25 text-red-200"
                            title="حذف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-white/75 text-xs font-medium tabular-nums shrink-0">
                          {formatTime(song.duration)}
                        </span>

                        {addMenuId === song.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute left-12 top-10 z-40 w-44 rounded-xl bg-[#14141c]/95 border border-white/20 p-1.5 shadow-2xl text-xs"
                          >
                            <div className="flex items-center justify-between px-2 py-1 text-white/60">
                              <span>إضافة إلى قائمة</span>
                              <button type="button" onClick={() => setAddMenuId(null)}><X className="w-3 h-3" /></button>
                            </div>
                            {playlists.length === 0 ? (
                              <p className="px-2 py-2 text-white/50">لا توجد قوائم بعد</p>
                            ) : (
                              playlists.map((pl) => (
                                <button
                                  key={pl.id}
                                  type="button"
                                  onClick={() => {
                                    addToPlaylist(pl.id, [song.id]);
                                    toast.success(`أُضيف إلى «${pl.name}»`);
                                    setAddMenuId(null);
                                  }}
                                  className="w-full text-right px-2.5 py-1.5 rounded-lg hover:bg-white/15 truncate"
                                >
                                  {pl.name}
                                </button>
                              ))
                            )}
                          </div>
                        )}
                      </motion.div>
                    );
                  })
                )}
              </div>

              {/* Hidden ref-synced subtle floating mini-bar pill (echoing repo's floating music bar cleanly without overlapping controls) */}
              {currentTrack && (
                <div className="mt-3 rounded-2xl bg-white/10 backdrop-blur-xl ring-1 ring-white/20 p-2.5 flex items-center gap-3">
                  <div className="text-xs font-semibold text-white truncate flex-1">
                    {currentTrack.title} {currentTrack.artist ? `— ${currentTrack.artist}` : ""}
                  </div>
                  <div
                    ref={barProgressRef}
                    dir="ltr"
                    onClick={(e) => seekFromRef(barProgressRef, e.clientX)}
                    className="w-28 sm:w-40 h-1 bg-white/30 rounded-full cursor-pointer overflow-hidden shrink-0"
                  >
                    <div className="h-full bg-white rounded-full" style={{ width: `${progress}%` }} />
                  </div>
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="bg-white text-black rounded-full p-1.5 shrink-0"
                  >
                    {isPlaying && currentId === currentTrack.id ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
