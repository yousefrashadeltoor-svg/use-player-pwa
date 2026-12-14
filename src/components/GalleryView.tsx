"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Image as ImageIcon,
  Upload,
  LayoutGrid,
  Sparkles,
  Layers,
  X,
  ZoomIn,
  ZoomOut,
  ScanText,
  Copy,
  Loader2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Minimize2,
  Maximize2,
} from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import { getPlaybackUrl } from "@/lib/storage";
import { composeFilterCss, DEFAULT_CUSTOM_FILTER, getVignetteAmount } from "@/lib/filters";
import { exportEditedImage } from "@/lib/media-export";
import { FilterStudioBar } from "./FilterStudioBar";
import { assetPath, clamp, cn } from "@/lib/utils";
import type { CustomFilterValues, MediaItem } from "@/lib/types";
import { toast } from "sonner";

type GalleryMode = "memories" | "timemachine" | "grid";
type MemoriesGroup = "years" | "months" | "days" | "all";

/* Literal adaptation of repo's Infinite Scrolling Images (TimeMachine) with real user photos */
function TimeMachineStage({ photos, onOpen }: { photos: MediaItem[]; onOpen: (m: MediaItem) => void }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const accRef = useRef(0);
  const lastRef = useRef(0);
  const touchY = useRef(0);

  const FRAME_OFFSET = -28;
  const VISIBLE = 3;
  const BUFFER = 6;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || photos.length === 0) return;
    const step = (delta: number) => {
      accRef.current += delta;
      const now = Date.now();
      if (Math.abs(accRef.current) >= 38 && now - lastRef.current >= 75) {
        setCurrentIndex((p) => p + (accRef.current > 0 ? 1 : -1));
        accRef.current = 0;
        lastRef.current = now;
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      step(e.deltaY);
    };
    const onTS = (e: TouchEvent) => {
      touchY.current = e.touches[0].clientY;
    };
    const onTM = (e: TouchEvent) => {
      e.preventDefault();
      const y = e.touches[0].clientY;
      step(touchY.current - y);
      touchY.current = y;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTS, { passive: false });
    el.addEventListener("touchmove", onTM, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTS);
      el.removeEventListener("touchmove", onTM);
    };
  }, [photos.length]);

  const cards = useMemo(() => {
    const out = [];
    for (let i = currentIndex - BUFFER; i <= currentIndex + VISIBLE + BUFFER; i++) {
      const idx = ((i % photos.length) + photos.length) % photos.length;
      out.push({ index: i, photo: photos[idx] });
    }
    return out;
  }, [currentIndex, photos]);

  return (
    <div ref={containerRef} className="relative w-full h-[62dvh] flex items-center justify-center overflow-hidden rounded-3xl bg-black/50 border border-white/10">
      {cards.map((c) => {
        const off = c.index - currentIndex;
        const blur = currentIndex > c.index ? 2 : 0;
        const opacity = currentIndex > c.index ? 0 : 1;
        const scale = clamp(1 - off * 0.08, 0.08, 2);
        const y = clamp(off * FRAME_OFFSET, FRAME_OFFSET * VISIBLE, 9999);
        return (
          <motion.div
            key={c.index}
            onClick={() => off === 0 && onOpen(c.photo)}
            className="absolute w-[86%] max-w-[740px] aspect-[16/10] bg-black rounded-2xl overflow-hidden shadow-2xl border border-white/15 cursor-pointer"
            initial={false}
            animate={{ y, scale }}
            transition={{ type: "spring", stiffness: 250, damping: 22, mass: 0.5 }}
            style={{
              filter: `blur(${blur}px)`,
              opacity,
              zIndex: 1000 - c.index,
              transition: "opacity 200ms ease, filter 200ms ease",
            }}
          >
            {c.photo.coverUrl && <img src={c.photo.coverUrl} alt={c.photo.title} className="w-full h-full object-cover" draggable={false} />}
            {off === 0 && (
              <div className="absolute bottom-3 inset-x-3 flex items-center justify-between px-3 py-1.5 rounded-full bg-black/60 backdrop-blur text-white text-xs">
                <span className="truncate font-semibold">{c.photo.title}</span>
                <span className="opacity-70 shrink-0">مرر أو اضغط للفتح</span>
              </div>
            )}
          </motion.div>
        );
      })}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1200] flex items-center gap-2">
        <button type="button" onClick={() => setCurrentIndex((p) => p - 1)} className="p-2 rounded-full bg-black/60 text-white hover:bg-white hover:text-black transition">
          <ChevronRight className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => setCurrentIndex((p) => p + 1)} className="p-2 rounded-full bg-black/60 text-white hover:bg-white hover:text-black transition">
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function GalleryView({ onImportFiles }: { onImportFiles: () => void }) {
  const items = usePlayerStore((s) => s.items);
  const currentImageId = usePlayerStore((s) => s.currentImageId);
  const setCurrentImage = usePlayerStore((s) => s.setCurrentImage);
  const updateItemMeta = usePlayerStore((s) => s.updateItemMeta);
  const softDelete = usePlayerStore((s) => s.softDeleteItem);
  const settings = usePlayerStore((s) => s.settings);
  const reportError = usePlayerStore((s) => s.reportError);

  const photos = useMemo(() => items.filter((i) => i.kind === "image"), [items]);
  const [mode, setMode] = useState<GalleryMode>("memories");
  const [memGroup, setMemGroup] = useState<MemoriesGroup>("all");
  const [compact, setCompact] = useState(false);

  const activePhoto = useMemo(() => photos.find((p) => p.id === currentImageId) || null, [photos, currentImageId]);
  const [fullUrl, setFullUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [filterId, setFilterId] = useState("none");
  const [customFilter, setCustomFilter] = useState<CustomFilterValues>(DEFAULT_CUSTOM_FILTER);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrText, setOcrText] = useState("");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!activePhoto) {
      setFullUrl(null);
      setOcrText("");
      setZoom(1);
      return;
    }
    setFilterId(activePhoto.filterId || "none");
    setCustomFilter(activePhoto.customFilter || DEFAULT_CUSTOM_FILTER);
    setOcrText("");
    let cancelled = false;
    getPlaybackUrl(activePhoto, "image").then((u) => {
      if (!cancelled) setFullUrl(u || activePhoto.coverUrl || null);
    });
    return () => {
      cancelled = true;
    };
  }, [activePhoto]);

  // Dynamic Memories grouping from real user photo dates (matches repo code.zip)
  const memoryCells = useMemo(() => {
    const labelFor = (p: MediaItem) => {
      const d = new Date(p.lastModified || p.addedAt);
      if (memGroup === "years") return String(d.getFullYear());
      if (memGroup === "months") return d.toLocaleDateString("ar-EG", { month: "short" });
      if (memGroup === "days") return d.toLocaleDateString("ar-EG", { weekday: "short" });
      return d.toLocaleDateString("ar-EG", { day: "numeric", month: "numeric", year: "2-digit" });
    };
    const cols = memGroup === "years" ? 3 : memGroup === "months" ? 4 : memGroup === "days" ? 5 : 6;
    return { cols, items: photos.map((p) => ({ photo: p, label: labelFor(p) })) };
  }, [photos, memGroup]);

  const runOcr = useCallback(async () => {
    if (!fullUrl) return;
    setOcrRunning(true);
    setOcrProgress(0);
    try {
      const Tesseract = await import("tesseract.js");
      const res = await Tesseract.recognize(fullUrl, settings.ocrLanguage, {
        logger: (m) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });
      setOcrText(res.data.text || "");
      toast.success("تم استخراج النص من الصورة! اضغط على أي سطر لنسخه.");
    } catch (err) {
      reportError("ERR-6001", err instanceof Error ? err.message : String(err));
    } finally {
      setOcrRunning(false);
    }
  }, [fullUrl, settings.ocrLanguage, reportError]);

  const handleExport = async () => {
    if (!activePhoto) return;
    setExporting(true);
    try {
      await updateItemMeta(activePhoto.id, { filterId, customFilter });
      await exportEditedImage(activePhoto, filterId, customFilter, "image/png");
      toast.success("تم تصدير الصورة بالفلاتر بدقة كاملة!");
    } catch (err) {
      reportError("ERR-8001", err instanceof Error ? err.message : String(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold">الصور ومعرض الذكريات</h1>
          <p className="text-xs up-muted mt-0.5">وضع الذكريات المكاني • آلة الزمن 3D • فلاتر حية • OCR عربي وإنجليزي</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-black/25 border border-white/10 p-1 rounded-full text-xs">
            {([
              ["memories", "الذكريات", Sparkles],
              ["timemachine", "آلة الزمن", Layers],
              ["grid", "شبكة", LayoutGrid],
            ] as const).map(([id, lbl, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={cn("px-3 py-1 rounded-full flex items-center gap-1 transition font-semibold", mode === id ? "up-btn-accent" : "hover:bg-white/10")}
              >
                <Icon className="w-3.5 h-3.5" /> {lbl}
              </button>
            ))}
          </div>
          <button type="button" onClick={onImportFiles} className="up-btn-accent px-4 py-2 text-xs font-bold flex items-center gap-1.5">
            <Upload className="w-4 h-4" /> إضافة صور
          </button>
        </div>
      </div>

      {photos.length === 0 ? (
        <div className="up-card p-12 flex flex-col items-center justify-center text-center gap-3">
          <ImageIcon className="w-12 h-12 opacity-40" />
          <h3 className="font-bold text-base">المعرض فارغ حالياً</h3>
          <p className="text-xs up-muted max-w-md">استورد صورك لتراها داخل معرض الذكريات الزجاجي وآلة الزمن ثلاثية الأبعاد مع استوديو الفلاتر وOCR.</p>
          <button type="button" onClick={onImportFiles} className="up-btn-accent px-5 py-2.5 text-xs font-bold">استيراد صور</button>
        </div>
      ) : mode === "timemachine" ? (
        <TimeMachineStage photos={photos} onOpen={(p) => setCurrentImage(p.id)} />
      ) : mode === "memories" ? (
        /* Literal VisionOS Spatial Memories Gallery from repo code.zip */
        <div
          className="relative w-full min-h-[62dvh] rounded-3xl overflow-hidden bg-cover bg-center p-4 sm:p-8 flex flex-col items-center justify-center"
          style={{ backgroundImage: `url('${assetPath("/images/gallery-room-bg.jpg")}')` }}
        >
          <div className={cn("absolute inset-0 transition-all duration-700", compact ? "bg-black/10 backdrop-blur-0" : "bg-black/35 backdrop-blur-[2px]")} />

          <motion.div
            layout
            className={cn(
              "memories-shell relative z-10 w-full transition-all duration-500 p-4 sm:p-6",
              compact ? "max-w-md ml-auto mt-auto" : "max-w-5xl"
            )}
          >
            <div
              className="grid gap-2.5 sm:gap-3.5 max-h-[50dvh] overflow-y-auto scrollbar-thin"
              style={{ gridTemplateColumns: `repeat(${compact ? 4 : Math.min(memoryCells.cols, 6)}, minmax(0, 1fr))` }}
            >
              {memoryCells.items.map(({ photo, label }) => (
                <motion.article
                  key={photo.id}
                  whileHover={{ scale: 1.05, zIndex: 5 }}
                  onClick={() => setCurrentImage(photo.id)}
                  className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-black/50 cursor-pointer shadow-lg"
                >
                  {photo.coverUrl && <img src={photo.coverUrl} alt={photo.title} className="w-full h-full object-cover" />}
                  {!compact && (
                    <span className="absolute top-2 right-2 text-[10px] sm:text-xs font-bold text-white/95 drop-shadow bg-black/35 px-1.5 py-0.5 rounded-full">
                      {label}
                    </span>
                  )}
                </motion.article>
              ))}
            </div>
          </motion.div>

          {/* Floating pill taskbar from repo code.zip */}
          <nav className="memories-taskbar relative z-20 -mt-5 flex items-center gap-1 p-1.5">
            {([
              ["years", "السنوات"],
              ["months", "الشهور"],
              ["days", "الأيام"],
              ["all", "كل الصور"],
            ] as const).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => { setCompact(false); setMemGroup(id); }}
                className={cn(
                  "px-3 sm:px-4 py-1.5 rounded-full text-xs font-semibold text-white transition whitespace-nowrap",
                  memGroup === id && !compact ? "bg-white/30" : "hover:bg-white/15"
                )}
              >
                {lbl}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCompact((c) => !c)}
              className="p-1.5 rounded-full text-white/85 hover:bg-white/20"
              title={compact ? "توسيع" : "تصغير"}
            >
              {compact ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            </button>
          </nav>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {photos.map((p) => (
            <motion.div
              key={p.id}
              whileHover={{ scale: 1.03, y: -2 }}
              onClick={() => setCurrentImage(p.id)}
              className="aspect-square rounded-2xl overflow-hidden bg-white/5 border border-white/10 cursor-pointer relative group"
            >
              {p.coverUrl && <img src={p.coverUrl} alt={p.title} className="w-full h-full object-cover" />}
              <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/75 to-transparent opacity-0 group-hover:opacity-100 transition text-white text-[11px] truncate">
                {p.title}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Fullscreen Image Inspector + Live Filter Studio + OCR */}
      <AnimatePresence>
        {activePhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-black/92 backdrop-blur-xl flex flex-col p-3 sm:p-5 gap-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-white">
              <div className="flex items-center gap-2 min-w-0">
                <button type="button" onClick={() => setCurrentImage(null)} className="p-2 rounded-full bg-white/10 hover:bg-white/20">
                  <X className="w-5 h-5" />
                </button>
                <span className="font-bold text-sm truncate max-w-[200px] sm:max-w-md">{activePhoto.title}</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button type="button" onClick={() => setZoom((z) => clamp(z - 0.25, 0.5, 4))} className="p-2 rounded-full bg-white/10 hover:bg-white/20"><ZoomOut className="w-4 h-4" /></button>
                <span className="text-xs tabular-nums w-10 text-center">{Math.round(zoom * 100)}%</span>
                <button type="button" onClick={() => setZoom((z) => clamp(z + 0.25, 0.5, 4))} className="p-2 rounded-full bg-white/10 hover:bg-white/20"><ZoomIn className="w-4 h-4" /></button>
                <button
                  type="button"
                  onClick={() => setShowFilters((v) => !v)}
                  className={cn("px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1", showFilters ? "bg-white text-black" : "bg-white/15")}
                >
                  <Sparkles className="w-3.5 h-3.5" /> فلاتر وتصدير
                </button>
                <button
                  type="button"
                  disabled={ocrRunning}
                  onClick={runOcr}
                  className="up-btn-accent px-3 py-1.5 text-xs font-bold flex items-center gap-1"
                >
                  {ocrRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanText className="w-3.5 h-3.5" />}
                  {ocrRunning ? `OCR ${ocrProgress}%` : "نسخ نص OCR"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    softDelete(activePhoto.id);
                    setCurrentImage(null);
                    toast("نُقلت الصورة للسلة");
                  }}
                  className="p-2 rounded-full bg-red-500/20 text-red-300 hover:bg-red-500/40"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 overflow-hidden">
              <div className="flex-1 overflow-auto flex items-center justify-center relative rounded-2xl bg-black/50">
                {fullUrl && (
                  <div className="relative inline-block transition-transform duration-200" style={{ transform: `scale(${zoom})` }}>
                    <img
                      src={fullUrl}
                      alt={activePhoto.title}
                      className="max-h-[70dvh] max-w-full object-contain rounded-lg"
                      style={{ filter: composeFilterCss(filterId, customFilter) }}
                    />
                    {getVignetteAmount(filterId, customFilter) > 0 && (
                      <div
                        className="absolute inset-0 pointer-events-none rounded-lg"
                        style={{ background: `radial-gradient(circle, transparent 42%, rgba(0,0,0,${getVignetteAmount(filterId, customFilter) / 100}))` }}
                      />
                    )}
                  </div>
                )}
              </div>

              {ocrText && (
                <div className="w-full lg:w-80 bg-white/10 backdrop-blur-xl border border-white/15 rounded-2xl p-4 text-white flex flex-col gap-2 max-h-60 lg:max-h-full">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">النص المستخرج (اضغط للنسخ)</span>
                    <button
                      type="button"
                      onClick={() => { navigator.clipboard?.writeText(ocrText); toast.success("تم النسخ!"); }}
                      className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto scrollbar-thin space-y-1.5 text-sm">
                    {ocrText.split("\n").filter((l) => l.trim()).map((line, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => { navigator.clipboard?.writeText(line); toast.success("تم نسخ السطر!"); }}
                        className="w-full text-right p-2 rounded-lg bg-black/30 hover:bg-white/20 transition"
                      >
                        {line}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {showFilters && (
              <FilterStudioBar
                previewSrc={activePhoto.coverUrl || fullUrl || undefined}
                activeFilterId={filterId}
                custom={customFilter}
                onSelectFilter={(id) => {
                  setFilterId(id);
                  updateItemMeta(activePhoto.id, { filterId: id });
                }}
                onChangeCustom={(c) => {
                  setCustomFilter(c);
                  updateItemMeta(activePhoto.id, { customFilter: c });
                }}
                onExport={handleExport}
                exportLabel="تصدير الصورة PNG"
                exporting={exporting}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
