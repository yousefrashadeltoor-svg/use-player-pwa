"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Sun,
  Maximize,
  Minimize,
  PictureInPicture2,
  Sparkles,
  Camera,
  ChevronUp,
  ChevronDown,
  Upload,
  Film,
  Gauge,
  Pencil,
  Trash2,
  Move,
  X,
  RotateCcw,
  RotateCw,
  Palette,
} from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import { getPlaybackUrl, revokeObjectUrl } from "@/lib/storage";
import { getVideoSkin } from "@/lib/themes";
import { composeFilterCss, DEFAULT_CUSTOM_FILTER, getVignetteAmount } from "@/lib/filters";
import { exportEditedVideo } from "@/lib/media-export";
import { FilterStudioBar } from "./FilterStudioBar";
import { PlatformLogo } from "./BrandLogos";
import { clamp, cn, formatTime, safeDownloadBlob } from "@/lib/utils";
import type { CustomFilterValues, MediaItem } from "@/lib/types";
import { toast } from "sonner";

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export function VideoPlayerView({ onImportFiles }: { onImportFiles: () => void }) {
  const items = usePlayerStore((s) => s.items);
  const currentVideoId = usePlayerStore((s) => s.currentVideoId);
  const settings = usePlayerStore((s) => s.settings);
  const searchQuery = usePlayerStore((s) => s.searchQuery);
  const openMedia = usePlayerStore((s) => s.openMedia);
  const setVideoFloating = usePlayerStore((s) => s.setVideoFloating);
  const setVideoPlaying = usePlayerStore((s) => s.setVideoPlaying);
  const updateItemMeta = usePlayerStore((s) => s.updateItemMeta);
  const setEditingItem = usePlayerStore((s) => s.setEditingItem);
  const softDelete = usePlayerStore((s) => s.softDeleteItem);
  const setTab = usePlayerStore((s) => s.setTab);
  const reportError = usePlayerStore((s) => s.reportError);

  const videos = useMemo(() => {
    let list = items.filter((i) => i.kind === "video");
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((i) => i.title.toLowerCase().includes(q));
    }
    return list;
  }, [items, searchQuery]);

  const currentVideo = useMemo(
    () => items.find((i) => i.id === currentVideoId) || videos[0] || null,
    [items, currentVideoId, videos]
  );

  const otherVideos = useMemo(
    () => videos.filter((v) => v.id !== currentVideo?.id),
    [videos, currentVideo?.id]
  );

  const skin = getVideoSkin(settings.videoSkin);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scrubCanvasRef = useRef<HTMLCanvasElement>(null);
  const loadedIdRef = useRef<string | null>(null);

  const [srcUrl, setSrcUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [videoVolume, setVideoVolume] = useState(0.9); // video-element-only volume!
  const [muted, setMuted] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [rate, setRate] = useState(1);
  const [isFs, setIsFs] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [autoShownForId, setAutoShownForId] = useState<string | null>(null);
  const [filterId, setFilterId] = useState("none");
  const [customFilter, setCustomFilter] = useState<CustomFilterValues>(DEFAULT_CUSTOM_FILTER);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);

  // Gesture HUD states
  const [hud, setHud] = useState<
    | { type: "vol"; value: number }
    | { type: "bri"; value: number }
    | { type: "seek"; target: number; delta: number }
    | null
  >(null);
  const [tapRipple, setTapRipple] = useState<{ side: "left" | "right"; total: number; key: number } | null>(null);

  // Gesture refs (works identically in normal AND fullscreen!)
  const gestureRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    zone: "left" | "mid" | "right";
    mode: "none" | "seek" | "vol" | "bri" | "suggest";
    startTime: number;
    startVol: number;
    startBri: number;
    pointerId: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    zone: "mid",
    mode: "none",
    startTime: 0,
    startVol: 0.9,
    startBri: 100,
    pointerId: -1,
    moved: false,
  });

  const tapRef = useRef<{
    lastTime: number;
    side: "left" | "right" | null;
    count: number;
    timer: ReturnType<typeof setTimeout> | null;
  }>({ lastTime: 0, side: null, count: 0, timer: null });

  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isEmbed = currentVideo?.source === "external" && currentVideo.embedUrl && currentVideo.platform !== "direct";

  // Sync saved filter on video switch
  useEffect(() => {
    if (currentVideo) {
      setFilterId(currentVideo.filterId || "none");
      setCustomFilter(currentVideo.customFilter || DEFAULT_CUSTOM_FILTER);
      setShowSuggestions(false);
      setAutoShownForId(null);
    }
  }, [currentVideo?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load video stream without copying into memory
  useEffect(() => {
    if (!currentVideo || isEmbed) {
      setSrcUrl(null);
      loadedIdRef.current = null;
      return;
    }
    if (loadedIdRef.current === currentVideo.id) return;
    const prev = loadedIdRef.current;
    loadedIdRef.current = currentVideo.id;
    let cancelled = false;

    (async () => {
      const url = await getPlaybackUrl(currentVideo, "video");
      if (cancelled) return;
      if (!url) {
        reportError("ERR-1003", `تعذر فتح الفيديو: ${currentVideo.title}`, { id: currentVideo.id });
        return;
      }
      if (prev) revokeObjectUrl(`play:video:${prev}`);
      setSrcUrl(url);
    })();
    return () => {
      cancelled = true;
    };
  }, [currentVideo, isEmbed, reportError]);

  // Fullscreen listener
  useEffect(() => {
    const onFs = () => setIsFs(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const pokeControls = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setShowControls(false);
    }, 3200);
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
    pokeControls();
  }, [pokeControls]);

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {}
  };

  const captureScrubFrame = () => {
    const v = videoRef.current;
    const c = scrubCanvasRef.current;
    if (!v || !c || !v.videoWidth) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    try {
      ctx.drawImage(v, 0, 0, c.width, c.height);
    } catch {}
  };

  // === COMPLETE GESTURE ENGINE (Pointer Events — Mouse + Touch, Normal + Fullscreen) ===
  const onSurfacePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button, input, [data-no-gesture]")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const zone: "left" | "mid" | "right" = relX < 0.34 ? "left" : relX > 0.66 ? "right" : "mid";
    const v = videoRef.current;
    gestureRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      zone,
      mode: "none",
      startTime: v?.currentTime || 0,
      startVol: v?.volume ?? videoVolume,
      startBri: brightness,
      pointerId: e.pointerId,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    pokeControls();
  };

  const onSurfacePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    const rect = e.currentTarget.getBoundingClientRect();
    const v = videoRef.current;

    if (g.mode === "none") {
      if (Math.hypot(dx, dy) < 12) return;
      g.moved = true;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (settings.gestureSeek) g.mode = "seek";
      } else {
        if (g.zone === "right" && settings.gestureVolume) g.mode = "vol";
        else if (g.zone === "left" && settings.gestureBrightness) g.mode = "bri";
        else if (g.zone === "mid" && settings.gestureSuggestionsSwipe) g.mode = "suggest";
      }
    }

    if (g.mode === "seek" && v && Number.isFinite(v.duration) && v.duration > 0) {
      const span = Math.min(180, Math.max(60, v.duration * 0.4));
      const delta = (dx / Math.max(220, rect.width)) * span;
      const target = clamp(g.startTime + delta, 0, v.duration);
      v.currentTime = target;
      setTime(target);
      setHud({ type: "seek", target, delta: target - g.startTime });
      captureScrubFrame();
    } else if (g.mode === "vol" && v) {
      // Right-half vertical drag -> VIDEO VOLUME ONLY
      const next = clamp(g.startVol - dy / Math.max(140, rect.height * 0.65), 0, 1);
      v.volume = next;
      v.muted = next === 0;
      setVideoVolume(next);
      setMuted(next === 0);
      setHud({ type: "vol", value: Math.round(next * 100) });
    } else if (g.mode === "bri") {
      // Left-half vertical drag -> VIDEO BRIGHTNESS
      const next = clamp(g.startBri - (dy / Math.max(140, rect.height * 0.65)) * 140, 25, 200);
      setBrightness(Math.round(next));
      setHud({ type: "bri", value: Math.round(next) });
    } else if (g.mode === "suggest") {
      // Middle vertical swipe -> pull up / dismiss suggested videos strip
      if (dy < -42 && otherVideos.length > 0) setShowSuggestions(true);
      else if (dy > 42) setShowSuggestions(false);
    }
  };

  const onSurfacePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;
    const wasMoved = g.moved;
    const zone = g.zone;
    g.active = false;
    g.mode = "none";
    setHud(null);

    if (wasMoved) return;

    // Cumulative Double-Tap (2 taps = 10s, 3rd = 20s, 4th = 30s...)
    if (settings.gestureDoubleTap && (zone === "left" || zone === "right")) {
      const now = Date.now();
      const tr = tapRef.current;
      const step = settings.doubleTapSeconds || 10;
      if (tr.side === zone && now - tr.lastTime < 420) {
        tr.count += 1;
        tr.lastTime = now;
        if (tr.timer) clearTimeout(tr.timer);
        const v = videoRef.current;
        const delta = zone === "right" ? step : -step;
        if (v && Number.isFinite(v.duration)) {
          v.currentTime = clamp(v.currentTime + delta, 0, v.duration);
        }
        const total = (tr.count - 1) * step;
        setTapRipple({ side: zone, total, key: now });
        tr.timer = setTimeout(() => {
          tr.count = 0;
          tr.side = null;
          setTapRipple(null);
        }, 650);
        return;
      }
      tr.side = zone;
      tr.count = 1;
      tr.lastTime = now;
      if (tr.timer) clearTimeout(tr.timer);
      tr.timer = setTimeout(() => {
        if (tr.count === 1) togglePlay();
        tr.count = 0;
        tr.side = null;
      }, 280);
      return;
    }

    togglePlay();
  };

  const takeScreenshot = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.filter = composeFilterCss(filterId, customFilter);
    ctx.drawImage(v, 0, 0);
    c.toBlob((b) => {
      if (b) {
        safeDownloadBlob(b, `${currentVideo?.title || "frame"}_${Math.floor(time)}s.png`);
        toast.success("تم حفظ لقطة الشاشة!");
      }
    }, "image/png");
  };

  const handleExport = async () => {
    if (!currentVideo) return;
    setExporting(true);
    setExportPct(0);
    try {
      await updateItemMeta(currentVideo.id, { filterId, customFilter });
      await exportEditedVideo(currentVideo, filterId, customFilter, setExportPct);
      toast.success("تم تصدير الفيديو المعدل بنجاح!");
    } catch (err) {
      reportError("ERR-8001", err instanceof Error ? err.message : String(err));
    } finally {
      setExporting(false);
    }
  };

  const combinedFilter = `${composeFilterCss(filterId, customFilter) === "none" ? "" : composeFilterCss(filterId, customFilter)} brightness(${brightness / 100})`.trim();
  const vignette = getVignetteAmount(filterId, customFilter);
  const progressPct = duration > 0 ? (time / duration) * 100 : 0;

  return (
    <div className="space-y-5 w-full max-w-6xl mx-auto">
      {/* Stage wrapper tinted with active repo Video Skin */}
      <div
        className="p-2 sm:p-5 rounded-3xl transition-all"
        style={{ background: skin.pageBg }}
      >
        {!currentVideo ? (
          <div className="aspect-video w-full rounded-2xl bg-black/50 border border-white/15 flex flex-col items-center justify-center gap-3 text-center p-6 text-white">
            <Film className="w-12 h-12 opacity-50" />
            <h3 className="text-lg font-bold">مشغل الفيديو السينمائي</h3>
            <p className="text-xs opacity-70 max-w-md">
              استورد فيديو من جهازك (تشغيل مباشر بدون نسخ!) أو الصق رابطاً من قسم الروابط. يدعم 30 شكلاً احترافياً ونظام إيماءات كامل.
            </p>
            <button type="button" onClick={onImportFiles} className="up-btn-accent px-5 py-2.5 text-sm font-bold flex items-center gap-2">
              <Upload className="w-4 h-4" /> استيراد فيديو
            </button>
          </div>
        ) : (
          <div
            ref={containerRef}
            dir="ltr"
            onPointerDown={!isEmbed ? onSurfacePointerDown : undefined}
            onPointerMove={!isEmbed ? onSurfacePointerMove : undefined}
            onPointerUp={!isEmbed ? onSurfacePointerUp : undefined}
            onMouseMove={pokeControls}
            className={cn(
              "relative w-full aspect-video bg-black overflow-hidden select-none touch-none",
              isFs && "!rounded-none !w-screen !h-screen"
            )}
            style={{
              borderRadius: isFs ? 0 : skin.radius,
              boxShadow: isFs ? "none" : skin.shadow,
              border: skin.isBrutal ? `3px solid ${skin.accent}` : `1px solid ${skin.line}`,
            }}
          >
            {isEmbed ? (
              <iframe
                src={currentVideo.embedUrl}
                className="w-full h-full border-0"
                allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                allowFullScreen
                title={currentVideo.title}
              />
            ) : (
              <>
                <video
                  ref={videoRef}
                  src={srcUrl || undefined}
                  poster={currentVideo.coverUrl}
                  playsInline
                  autoPlay
                  className="w-full h-full object-contain bg-black"
                  style={{ filter: combinedFilter }}
                  onPlay={() => {
                    setPlaying(true);
                    setVideoPlaying(true);
                    pokeControls();
                  }}
                  onPause={() => {
                    setPlaying(false);
                    setVideoPlaying(false);
                    setShowControls(true);
                  }}
                  onTimeUpdate={(e) => {
                    const v = e.currentTarget;
                    setTime(v.currentTime);
                    const d = Number.isFinite(v.duration) ? v.duration : 0;
                    setDuration(d);
                    // Auto-show suggested videos strip when nearing end
                    if (
                      d > 10 &&
                      d - v.currentTime <= settings.suggestionsThresholdSec &&
                      otherVideos.length > 0 &&
                      autoShownForId !== currentVideo.id
                    ) {
                      setShowSuggestions(true);
                      setAutoShownForId(currentVideo.id);
                    }
                  }}
                  onSeeked={captureScrubFrame}
                  onError={() => {
                    if (srcUrl) reportError("ERR-3001", `كودك فيديو غير مدعوم: ${currentVideo.fileName}`, { ext: currentVideo.ext });
                  }}
                />

                {/* Vignette overlay */}
                {vignette > 0 && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ background: `radial-gradient(circle, transparent 42%, rgba(0,0,0,${vignette / 100}))` }}
                  />
                )}

                {/* Retro VHS scanlines when cf-vhs skin active */}
                {skin.isRetro && (
                  <div
                    className="absolute inset-0 pointer-events-none opacity-20"
                    style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.6) 0 1px, transparent 1px 3px)" }}
                  />
                )}

                {/* Center Big Play Button when paused */}
                {!playing && !hud && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div
                      className="w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center backdrop-blur-md shadow-2xl"
                      style={{
                        background: skin.bigPlayBg,
                        color: skin.bigPlayColor,
                        border: skin.bigPlayBorder,
                        borderRadius: skin.btnRadius,
                      }}
                    >
                      <Play className="w-8 h-8 ml-1" fill="currentColor" />
                    </div>
                  </div>
                )}

                {/* Cumulative Double-Tap Ripple */}
                <AnimatePresence>
                  {tapRipple && (
                    <motion.div
                      key={tapRipple.key}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className={cn(
                        "absolute top-0 bottom-0 w-1/3 flex flex-col items-center justify-center pointer-events-none z-20",
                        tapRipple.side === "right" ? "right-0 bg-white/10 rounded-l-full" : "left-0 bg-white/10 rounded-r-full"
                      )}
                    >
                      <div className="w-20 h-20 rounded-full bg-white/25 animate-ripple-seek absolute" />
                      {tapRipple.side === "right" ? (
                        <RotateCw className="w-8 h-8 text-white drop-shadow" />
                      ) : (
                        <RotateCcw className="w-8 h-8 text-white drop-shadow" />
                      )}
                      <span className="text-white font-extrabold text-sm mt-1 drop-shadow">
                        {tapRipple.side === "right" ? `+${tapRipple.total}s` : `-${tapRipple.total}s`}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Gesture HUD (Volume / Brightness / Live Frame Scrubbing Preview) */}
                <AnimatePresence>
                  {hud && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
                    >
                      {hud.type === "seek" ? (
                        <div className="bg-black/80 backdrop-blur-xl border border-white/20 rounded-2xl p-2.5 flex flex-col items-center gap-2 shadow-2xl">
                          <canvas ref={scrubCanvasRef} width={220} height={124} className="rounded-lg bg-black w-[180px] sm:w-[220px] h-auto" />
                          <div className="flex items-center gap-2 text-white font-bold text-sm tabular-nums">
                            <span>{formatTime(hud.target)}</span>
                            <span className="text-xs px-1.5 py-0.5 rounded bg-white/15" style={{ color: skin.accent }}>
                              {hud.delta >= 0 ? `+${Math.round(hud.delta)}s` : `${Math.round(hud.delta)}s`}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-black/75 backdrop-blur-xl border border-white/20 rounded-2xl px-5 py-3 flex items-center gap-3 text-white shadow-2xl">
                          {hud.type === "vol" ? <Volume2 className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                          <div className="w-28 h-2 bg-white/25 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${hud.type === "vol" ? hud.value : Math.round(((hud.value - 25) / 175) * 100)}%`,
                                background: skin.progBg,
                              }}
                            />
                          </div>
                          <span className="text-xs font-bold tabular-nums w-10">{hud.value}%</span>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Top Bar */}
                <div
                  className={cn(
                    "absolute top-0 inset-x-0 z-20 p-3 sm:p-4 flex items-center justify-between gap-3 bg-gradient-to-b from-black/75 to-transparent transition-opacity duration-300",
                    showControls ? "opacity-100" : "opacity-0 pointer-events-none"
                  )}
                  dir="rtl"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    {currentVideo.platform && currentVideo.platform !== "local" && (
                      <PlatformLogo platform={currentVideo.platform} className="w-5 h-5 shrink-0" />
                    )}
                    <h3 className="text-white font-bold text-xs sm:text-sm truncate drop-shadow">{currentVideo.title}</h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0" data-no-gesture>
                    <button
                      type="button"
                      onClick={() => setTab("settings")}
                      className="px-2.5 py-1 rounded-full bg-black/50 backdrop-blur text-[11px] text-white/90 hover:bg-black/70 flex items-center gap-1"
                      title="تغيير شكل المشغل"
                    >
                      <Palette className="w-3 h-3" /> {skin.nameAr}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowFilters((v) => !v)}
                      className="p-2 rounded-full bg-black/50 backdrop-blur text-white hover:bg-black/70"
                      title="الفلاتر الحية"
                    >
                      <Sparkles className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={takeScreenshot}
                      className="p-2 rounded-full bg-black/50 backdrop-blur text-white hover:bg-black/70"
                      title="لقطة شاشة"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setVideoFloating(true)}
                      className="p-2 rounded-full bg-black/50 backdrop-blur text-white hover:bg-black/70"
                      title="نافذة عائمة قابلة للسحب"
                    >
                      <Move className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Swipeable Suggested Videos Strip (auto-shows near end or on middle swipe up) */}
                <AnimatePresence>
                  {showSuggestions && otherVideos.length > 0 && (
                    <motion.div
                      data-no-gesture
                      initial={{ y: 120, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: 120, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 260, damping: 26 }}
                      className="absolute inset-x-3 bottom-20 z-25 rounded-2xl bg-black/75 backdrop-blur-xl border border-white/15 p-2.5"
                      dir="rtl"
                    >
                      <div className="flex items-center justify-between mb-2 px-1">
                        <span className="text-[11px] font-bold text-white/90">فيديوهات مقترحة من مكتبتك</span>
                        <button type="button" onClick={() => setShowSuggestions(false)} className="text-white/70 hover:text-white">
                          <ChevronDown className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex gap-2.5 overflow-x-auto scrollbar-none">
                        {otherVideos.slice(0, 12).map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => openMedia(v)}
                            className="shrink-0 w-36 text-right group"
                          >
                            <div className="aspect-video rounded-lg overflow-hidden bg-white/10 relative border border-white/10">
                              {v.coverUrl ? (
                                <img src={v.coverUrl} alt={v.title} className="w-full h-full object-cover group-hover:scale-105 transition" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center"><Film className="w-5 h-5 text-white/40" /></div>
                              )}
                              {v.duration ? (
                                <span className="absolute bottom-1 left-1 px-1 py-0.5 rounded bg-black/80 text-[10px] text-white tabular-nums">
                                  {formatTime(v.duration)}
                                </span>
                              ) : null}
                            </div>
                            <p className="text-[11px] text-white/90 truncate mt-1">{v.title}</p>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Bottom Control Bar — styled by active repo skin! */}
                <div
                  data-no-gesture
                  className={cn(
                    "absolute z-20 transition-opacity duration-300",
                    skin.isFloatingBar ? "bottom-3 inset-x-3 rounded-2xl px-3.5 py-2.5 backdrop-blur-xl" : "bottom-0 inset-x-0 px-3 sm:px-4 pb-3 pt-8 bg-gradient-to-t from-black/85 to-transparent",
                    showControls ? "opacity-100" : "opacity-0 pointer-events-none"
                  )}
                  style={
                    skin.isFloatingBar
                      ? { background: skin.panel, border: `1px solid ${skin.line}`, color: skin.isLight ? "#18181b" : "#fff" }
                      : { color: "#fff" }
                  }
                >
                  {/* Progress rail */}
                  <div
                    className="w-full cursor-pointer py-1.5 group relative"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const pct = clamp((e.clientX - rect.left) / rect.width, 0, 1);
                      if (videoRef.current && duration) videoRef.current.currentTime = pct * duration;
                    }}
                  >
                    <div className="w-full rounded-full overflow-hidden bg-white/25" style={{ height: skin.progHeight }}>
                      <div
                        className="h-full transition-[width] duration-100"
                        style={{ width: `${progressPct}%`, background: skin.progBg, boxShadow: skin.glow }}
                      />
                    </div>
                    <div
                      className="absolute top-1/2 w-3.5 h-3.5 -translate-y-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition"
                      style={{ left: `${progressPct}%`, background: skin.knob, borderRadius: skin.knobRadius }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-1">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={togglePlay}
                        className="p-2 hover:bg-white/15 transition"
                        style={{ borderRadius: skin.btnRadius }}
                      >
                        {playing ? <Pause className="w-4 h-4 sm:w-5 sm:h-5" /> : <Play className="w-4 h-4 sm:w-5 sm:h-5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!videoRef.current) return;
                          const next = !muted;
                          videoRef.current.muted = next;
                          setMuted(next);
                        }}
                        className="p-1.5 hover:bg-white/15 transition"
                        style={{ borderRadius: skin.btnRadius }}
                      >
                        {muted || videoVolume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        value={muted ? 0 : videoVolume}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (videoRef.current) {
                            videoRef.current.volume = val;
                            videoRef.current.muted = val === 0;
                          }
                          setVideoVolume(val);
                          setMuted(val === 0);
                        }}
                        className="w-16 sm:w-24 h-1 cursor-pointer hidden sm:block"
                        style={{ accentColor: skin.accent }}
                      />
                      <span className="text-[11px] sm:text-xs font-semibold tabular-nums opacity-90">
                        {formatTime(time)} / {formatTime(duration)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {otherVideos.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowSuggestions((v) => !v)}
                          className="p-1.5 hover:bg-white/15 transition"
                          style={{ borderRadius: skin.btnRadius }}
                          title="الفيديوهات المقترحة"
                        >
                          <ChevronUp className={cn("w-4 h-4 transition", showSuggestions && "rotate-180")} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
                          setRate(next);
                          if (videoRef.current) videoRef.current.playbackRate = next;
                        }}
                        className="px-2 py-1 text-[11px] font-bold hover:bg-white/15 flex items-center gap-1"
                        style={{ borderRadius: skin.btnRadius }}
                        title="سرعة التشغيل"
                      >
                        <Gauge className="w-3.5 h-3.5" /> {rate}x
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const v = videoRef.current;
                          if (v && "requestPictureInPicture" in v) {
                            (v as HTMLVideoElement & { requestPictureInPicture: () => Promise<unknown> }).requestPictureInPicture().catch(() => setVideoFloating(true));
                          } else {
                            setVideoFloating(true);
                          }
                        }}
                        className="p-1.5 hover:bg-white/15 transition"
                        style={{ borderRadius: skin.btnRadius }}
                        title="صورة داخل صورة (PiP)"
                      >
                        <PictureInPicture2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="p-1.5 hover:bg-white/15 transition"
                        style={{ borderRadius: skin.btnRadius }}
                        title="ملء الشاشة"
                      >
                        {isFs ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Gesture hint strip */}
      {currentVideo && !isEmbed && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] up-muted px-1">
          <span>
            الإيماءات (عادي وملء الشاشة): سحب أفقي = تمرير حي • يمين عمودي = صوت الفيديو • يسار عمودي = سطوع • منتصف عمودي = المقترحات • نقرتان = ±{settings.doubleTapSeconds}ث (تراكمي)
          </span>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="up-btn-ghost px-3 py-1 text-xs font-semibold flex items-center gap-1"
          >
            <Sparkles className="w-3.5 h-3.5" /> {showFilters ? "إخفاء الفلاتر" : "استوديو الفلاتر والتصدير"}
          </button>
        </div>
      )}

      {/* Live Filter Studio for Video */}
      {currentVideo && !isEmbed && showFilters && (
        <FilterStudioBar
          previewSrc={currentVideo.coverUrl}
          activeFilterId={filterId}
          custom={customFilter}
          onSelectFilter={(id) => {
            setFilterId(id);
            updateItemMeta(currentVideo.id, { filterId: id });
          }}
          onChangeCustom={(c) => {
            setCustomFilter(c);
            updateItemMeta(currentVideo.id, { customFilter: c });
          }}
          onExport={currentVideo.source !== "external" ? handleExport : undefined}
          exportLabel="تصدير الفيديو بالفلاتر"
          exporting={exporting}
          exportProgress={exportPct}
        />
      )}

      {/* Video Library Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold">مكتبة الفيديوهات ({videos.length})</h2>
          <button type="button" onClick={onImportFiles} className="up-btn-ghost px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5" /> إضافة فيديوهات
          </button>
        </div>

        {videos.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {videos.map((v) => (
              <VideoCard
                key={v.id}
                item={v}
                active={currentVideo?.id === v.id}
                onPlay={() => openMedia(v)}
                onEdit={() => setEditingItem(v.id)}
                onDelete={() => {
                  softDelete(v.id);
                  toast("نُقل الفيديو لسلة المحذوفات");
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function VideoCard({
  item,
  active,
  onPlay,
  onEdit,
  onDelete,
}: {
  item: MediaItem;
  active: boolean;
  onPlay: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      onClick={onPlay}
      className={cn(
        "up-card-sm overflow-hidden cursor-pointer group",
        active && "ring-2 ring-[var(--up-c1)]"
      )}
    >
      <div className="aspect-video bg-black/40 relative overflow-hidden">
        {item.coverUrl ? (
          <img src={item.coverUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center"><Film className="w-8 h-8 opacity-40" /></div>
        )}
        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
          <div className="w-11 h-11 rounded-full bg-white text-black flex items-center justify-center shadow-xl">
            <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
          </div>
        </div>
        {item.duration ? (
          <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded-md bg-black/80 text-white text-[10px] font-bold tabular-nums">
            {formatTime(item.duration)}
          </span>
        ) : null}
        {item.platform && item.platform !== "local" && (
          <div className="absolute top-2 right-2 bg-black/75 rounded-full p-1">
            <PlatformLogo platform={item.platform} className="w-3.5 h-3.5" />
          </div>
        )}
      </div>
      <div className="p-3 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-bold truncate">{item.title}</h4>
          <p className="text-[11px] up-muted truncate mt-0.5">
            {item.width && item.height ? `${item.width}×${item.height} • ` : ""}
            {item.ext.toUpperCase()}
          </p>
        </div>
        <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={onEdit} className="p-1.5 rounded-lg hover:bg-white/10"><Pencil className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={onDelete} className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      </div>
    </motion.div>
  );
}

/* Draggable Floating Video Mini-Player (appears when navigating away or pressing Float button) */
export function FloatingVideoMiniPlayer() {
  const floating = usePlayerStore((s) => s.videoFloating);
  const currentVideoId = usePlayerStore((s) => s.currentVideoId);
  const item = usePlayerStore((s) => s.items.find((i) => i.id === currentVideoId));
  const setFloating = usePlayerStore((s) => s.setVideoFloating);
  const setTab = usePlayerStore((s) => s.setTab);
  const closeVideo = usePlayerStore((s) => s.closeVideo);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!floating || !item || (item.source === "external" && item.embedUrl && item.platform !== "direct")) {
      setUrl(null);
      return;
    }
    let cancelled = false;
    getPlaybackUrl(item, "video").then((u) => {
      if (!cancelled) setUrl(u);
    });
    return () => {
      cancelled = true;
    };
  }, [floating, item]);

  if (!floating || !item) return null;

  return (
    <motion.div
      drag
      dragMomentum={false}
      initial={{ opacity: 0, scale: 0.85, y: 40 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className="fixed bottom-24 left-4 z-[95] w-72 sm:w-80 aspect-video rounded-2xl overflow-hidden bg-black border border-white/25 shadow-2xl cursor-grab active:cursor-grabbing"
    >
      {item.embedUrl && item.platform !== "direct" ? (
        <iframe src={item.embedUrl} className="w-full h-full border-0 pointer-events-none" title={item.title} />
      ) : (
        <video src={url || undefined} autoPlay playsInline controls className="w-full h-full object-contain" />
      )}
      <div className="absolute top-1.5 inset-x-1.5 flex items-center justify-between gap-1 pointer-events-auto">
        <span className="px-2 py-0.5 rounded-full bg-black/70 text-white text-[10px] font-semibold truncate max-w-[160px]">
          {item.title}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => { setFloating(false); setTab("video"); }}
            className="p-1 rounded-full bg-black/70 text-white hover:bg-white hover:text-black transition"
            title="تكبير"
          >
            <Maximize className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={closeVideo}
            className="p-1 rounded-full bg-black/70 text-white hover:bg-red-500 transition"
            title="إغلاق"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
