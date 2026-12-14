"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { SlidersHorizontal, RotateCcw, Download, Sparkles } from "lucide-react";
import { DEFAULT_CUSTOM_FILTER, FILTER_CATEGORIES, FILTER_PRESETS } from "@/lib/filters";
import type { CustomFilterValues, FilterPreset } from "@/lib/types";
import { cn } from "@/lib/utils";

interface FilterStudioBarProps {
  previewSrc?: string;
  activeFilterId: string;
  custom: CustomFilterValues;
  onSelectFilter: (id: string) => void;
  onChangeCustom: (next: CustomFilterValues) => void;
  onExport?: () => void;
  exportLabel?: string;
  exporting?: boolean;
  exportProgress?: number;
}

export function FilterStudioBar({
  previewSrc,
  activeFilterId,
  custom,
  onSelectFilter,
  onChangeCustom,
  onExport,
  exportLabel = "تصدير بالتعديلات",
  exporting,
  exportProgress,
}: FilterStudioBarProps) {
  const [cat, setCat] = useState<FilterPreset["category"] | "all">("all");
  const [showSliders, setShowSliders] = useState(false);

  const list = cat === "all" ? FILTER_PRESETS : FILTER_PRESETS.filter((p) => p.category === cat || p.id === "none");

  const sliders: { key: keyof CustomFilterValues; label: string; min: number; max: number; unit: string }[] = [
    { key: "brightness", label: "السطوع", min: 30, max: 180, unit: "%" },
    { key: "contrast", label: "التباين", min: 40, max: 200, unit: "%" },
    { key: "saturate", label: "التشبع", min: 0, max: 240, unit: "%" },
    { key: "hue", label: "درجة اللون", min: -180, max: 180, unit: "°" },
    { key: "sepia", label: "سيبيا", min: 0, max: 100, unit: "%" },
    { key: "grayscale", label: "رمادي", min: 0, max: 100, unit: "%" },
    { key: "blur", label: "نعومة", min: 0, max: 6, unit: "px" },
    { key: "vignette", label: "إطار داكن", min: 0, max: 90, unit: "%" },
  ];

  return (
    <div className="up-card-sm p-3 sm:p-4 space-y-3 w-full overflow-hidden">
      {/* Header & categories */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1 max-w-full">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold shrink-0 ml-1">
            <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--up-c1)" }} />
            استوديو الفلاتر
          </span>
          {FILTER_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={cn(
                "px-2.5 py-1 text-xs rounded-full whitespace-nowrap transition shrink-0",
                cat === c.id ? "up-btn-accent font-semibold" : "bg-white/10 hover:bg-white/15"
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowSliders((v) => !v)}
            className={cn("px-2.5 py-1.5 rounded-full text-xs flex items-center gap-1 transition", showSliders ? "bg-white/25" : "bg-white/10 hover:bg-white/15")}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> تعديل دقيق
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectFilter("none");
              onChangeCustom(DEFAULT_CUSTOM_FILTER);
            }}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/15 transition"
            title="إعادة ضبط"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          {onExport && (
            <button
              type="button"
              disabled={exporting}
              onClick={onExport}
              className="up-btn-accent px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              {exporting ? `جاري التصدير ${exportProgress ?? 0}%` : exportLabel}
            </button>
          )}
        </div>
      </div>

      {/* Horizontal strip of filters with LIVE MINI-THUMBNAIL PREVIEW above every filter name */}
      <div className="flex items-stretch gap-2.5 overflow-x-auto scrollbar-thin pb-1.5">
        {list.map((f) => {
          const active = activeFilterId === f.id;
          return (
            <motion.button
              key={f.id}
              type="button"
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelectFilter(f.id)}
              className={cn(
                "shrink-0 w-[76px] flex flex-col items-center gap-1.5 p-1.5 rounded-xl border transition text-center",
                active ? "border-[var(--up-c1)] bg-white/15 shadow-lg" : "border-white/10 bg-black/20 hover:bg-white/10"
              )}
            >
              <div className="relative w-full h-12 rounded-lg overflow-hidden bg-gradient-to-br from-violet-500 via-amber-400 to-cyan-400">
                {previewSrc ? (
                  <img
                    src={previewSrc}
                    alt={f.nameAr}
                    className="w-full h-full object-cover"
                    style={{ filter: f.css }}
                    draggable={false}
                  />
                ) : (
                  <div
                    className="w-full h-full"
                    style={{
                      filter: f.css,
                      background:
                        "radial-gradient(circle at 30% 30%, #fde047, transparent 45%), linear-gradient(135deg, #7c3aed 0%, #ec4899 45%, #06b6d4 100%)",
                    }}
                  />
                )}
                {f.vignette ? (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ background: `radial-gradient(circle, transparent 40%, rgba(0,0,0,${f.vignette / 100}))` }}
                  />
                ) : null}
              </div>
              <span className="text-[11px] font-medium leading-tight line-clamp-1 w-full">{f.nameAr}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Custom adjustment sliders */}
      {showSliders && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10">
          {sliders.map((s) => (
            <label key={s.key} className="flex flex-col gap-1 text-[11px]">
              <div className="flex justify-between">
                <span className="up-muted">{s.label}</span>
                <span className="tabular-nums font-semibold">
                  {custom[s.key]}
                  {s.unit}
                </span>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.key === "blur" ? 0.2 : 1}
                value={custom[s.key]}
                onChange={(e) => onChangeCustom({ ...custom, [s.key]: Number(e.target.value) })}
                className="w-full accent-[var(--up-c1)] cursor-pointer"
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
