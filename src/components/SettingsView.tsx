"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Palette,
  Film,
  Volume2,
  Hand,
  FileText,
  Bot,
  AlertOctagon,
  Cpu,
  Check,
  Copy,
  Send,
  Trash2,
  Play,
  Sparkles,
  Award,
} from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import { COLOR_MIXES, THEMES, VIDEO_SKINS, type ColorMixDefinition, type ThemeDefinition, type VideoSkinDefinition } from "@/lib/themes";
import { TechLogo, UsePlayerMark } from "./BrandLogos";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type SettingsTab = "themes" | "video-skins" | "audio" | "gestures" | "pdf-ocr" | "ai" | "errors" | "credits";

/* Mandatory live miniature preview of the Music Player screen for every theme & color mix! */
function MiniMusicPreview({
  theme,
  mix,
}: {
  theme: ThemeDefinition;
  mix: ColorMixDefinition;
}) {
  return (
    <div
      className="w-full h-24 overflow-hidden relative p-2.5 flex items-center justify-center"
      style={{ background: theme.previewBg, borderRadius: theme.radius === "0px" ? "0px" : "12px" }}
    >
      <div
        className="w-full h-full p-2 flex items-center gap-2"
        style={{
          background: theme.previewCard,
          border: `${theme.id === "neo-brutal" ? "2px" : "1px"} solid ${theme.previewBorder}`,
          borderRadius: theme.radius === "0px" ? "0px" : theme.radius === "4px" ? "4px" : "10px",
          boxShadow: theme.id === "neo-brutal" ? `3px 3px 0 ${mix.c1}` : undefined,
        }}
      >
        <div
          className="w-12 h-12 shrink-0 flex items-center justify-center shadow"
          style={{
            background: mix.gradient,
            borderRadius: theme.id === "retro-vinyl" ? "999px" : theme.radius === "0px" ? "0px" : "8px",
          }}
        >
          <div className="w-4 h-4 rounded-full bg-black/35 flex items-center justify-center">
            <Play className="w-2 h-2 text-white" fill="currentColor" />
          </div>
        </div>
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="h-2 w-3/4 rounded-full" style={{ background: theme.isLight ? "rgba(0,0,0,0.65)" : "rgba(255,255,255,0.8)" }} />
          <div className="h-1.5 w-1/2 rounded-full" style={{ background: theme.isLight ? "rgba(0,0,0,0.28)" : "rgba(255,255,255,0.35)" }} />
          <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: theme.isLight ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.18)" }}>
            <div className="h-full w-3/5 rounded-full" style={{ background: mix.gradient }} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* Live miniature preview for each of the 30 repo Video Player Skins */
function MiniVideoSkinPreview({ skin }: { skin: VideoSkinDefinition }) {
  return (
    <div className="w-full h-24 p-2 flex items-center justify-center overflow-hidden rounded-xl" style={{ background: skin.pageBg }}>
      <div
        className="w-full h-full bg-gradient-to-br from-slate-800 via-zinc-900 to-black relative overflow-hidden flex items-center justify-center"
        style={{
          borderRadius: skin.radius === "0px" ? "0px" : "10px",
          border: `1px solid ${skin.line}`,
          boxShadow: skin.isBrutal ? `3px 3px 0 ${skin.accent}` : undefined,
        }}
      >
        <div
          className="w-7 h-7 flex items-center justify-center"
          style={{ background: skin.bigPlayBg, color: skin.bigPlayColor, border: skin.bigPlayBorder, borderRadius: skin.btnRadius }}
        >
          <Play className="w-3 h-3 ml-0.5" fill="currentColor" />
        </div>
        <div
          className={cn("absolute inset-x-1.5 bottom-1.5 px-1.5 py-1", skin.isFloatingBar && "rounded-full")}
          style={{ background: skin.panel }}
        >
          <div className="w-full h-1 rounded-full bg-white/25 overflow-hidden">
            <div className="h-full w-1/2" style={{ background: skin.progBg, boxShadow: skin.glow }} />
          </div>
        </div>
      </div>
    </div>
  );
}

const TECH_STACK = [
  { id: "nextjs", name: "Next.js 16", role: "App Router & Hybrid SSR/Static PWA" },
  { id: "react", name: "React 19", role: "مكتبة الواجهات التفاعلية" },
  { id: "typescript", name: "TypeScript 5", role: "أمان الأنواع والمعمارية الصارمة" },
  { id: "tailwind", name: "Tailwind CSS 4", role: "نظام التصميم والثيمات المتغيرة" },
  { id: "framer", name: "Framer Motion", role: "أنيميشن فيزيائي 60/120fps وDrag & Drop" },
  { id: "zustand", name: "Zustand", role: "إدارة الحالة العالمية فائقة السرعة" },
  { id: "pwa", name: "PWA + Service Worker", role: "العمل أوفلاين 100% (تقنية YouTube)" },
  { id: "opfs", name: "OPFS + File System Access", role: "قراءة مباشرة بدون نسخ وتخزين آمن" },
  { id: "webaudio", name: "Web Audio + Media Session", role: "معادل 10-Band وموجات وتشغيل خلفي" },
  { id: "pdfjs", name: "PDF.js (Mozilla)", role: "عرض PDF بدقة Ultra-HD وطبقة نصوص" },
  { id: "tesseract", name: "Tesseract.js 7", role: "محرك OCR عربي بالتشكيل وإنجليزي" },
  { id: "fuse", name: "Fuse.js + Local NLP", role: "محرك ذكاء اصطناعي محلي >6MB" },
  { id: "postgres", name: "PostgreSQL", role: "قاعدة بيانات للمزامنة السحابية" },
  { id: "drizzle", name: "Drizzle ORM", role: "طبقة استعلامات Type-Safe" },
];

export function SettingsView() {
  const settings = usePlayerStore((s) => s.settings);
  const update = usePlayerStore((s) => s.updateSettings);
  const errors = usePlayerStore((s) => s.errors);
  const clearErrors = usePlayerStore((s) => s.clearErrors);
  const sendErrorToAI = usePlayerStore((s) => s.sendErrorToAI);
  const [tab, setTab] = useState<SettingsTab>("themes");
  const [skinFilter, setSkinFilter] = useState<"ALL" | "Vidlux" | "CineFrame" | "Frame">("ALL");

  const activeTheme = THEMES.find((t) => t.id === settings.theme) || THEMES[0];
  const activeMix = COLOR_MIXES.find((c) => c.id === settings.colorMix) || COLOR_MIXES[0];

  const tabs: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "themes", label: "الثيمات والألوان", icon: Palette },
    { id: "video-skins", label: `أشكال الفيديو (${VIDEO_SKINS.length})`, icon: Film },
    { id: "audio", label: "الصوت", icon: Volume2 },
    { id: "gestures", label: "الفيديو والإيماءات", icon: Hand },
    { id: "pdf-ocr", label: "PDF والـ OCR", icon: FileText },
    { id: "ai", label: "المساعد الذكي", icon: Bot },
    { id: "errors", label: `الأخطاء (${errors.length})`, icon: AlertOctagon },
    { id: "credits", label: "التقنيات والمطور", icon: Cpu },
  ];

  const Toggle = ({ label, desc, checked, onChange }: { label: string; desc?: string; checked: boolean; onChange: (v: boolean) => void }) => (
    <label className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition">
      <div>
        <p className="text-sm font-bold">{label}</p>
        {desc && <p className="text-xs up-muted mt-0.5">{desc}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("w-11 h-6 rounded-full transition relative shrink-0", checked ? "bg-emerald-400" : "bg-white/20")}
      >
        <span className={cn("absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all", checked ? "right-0.5" : "left-0.5")} />
      </button>
    </label>
  );

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold">الإعدادات والتخصيص</h1>
        <p className="text-xs up-muted mt-0.5">تحكم كامل في كل تفصيلة داخل USE PLAYER</p>
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition",
                tab === t.id ? "up-btn-accent" : "up-btn-ghost"
              )}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* THEMES & COLOR MIXES */}
      {tab === "themes" && (
        <div className="space-y-6">
          <div className="up-card p-5 space-y-4">
            <h2 className="font-extrabold text-base">الثيمات الهيكلية الجذرية (8 ثيمات)</h2>
            <p className="text-xs up-muted">كل ثيم يغيّر تصميم الواجهة والحدود والظلال والزجاج والهيكلة بالكامل — مع معاينة حية لشاشة الموسيقى فوق كل ثيم.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {THEMES.map((th) => {
                const active = settings.theme === th.id;
                return (
                  <motion.button
                    key={th.id}
                    type="button"
                    whileHover={{ y: -3 }}
                    onClick={() => {
                      update({ theme: th.id });
                      toast.success(`تم تفعيل ثيم «${th.nameAr}»`);
                    }}
                    className={cn(
                      "p-2.5 rounded-2xl border text-right transition space-y-2 relative",
                      active ? "border-[var(--up-c1)] bg-white/12 ring-2 ring-[var(--up-c1)]/40" : "border-white/10 bg-white/5 hover:bg-white/10"
                    )}
                  >
                    <MiniMusicPreview theme={th} mix={activeMix} />
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-sm">{th.nameAr}</h3>
                        {active && <Check className="w-4 h-4 text-emerald-400" />}
                      </div>
                      <p className="text-[11px] up-muted line-clamp-2 mt-0.5">{th.descriptionAr}</p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className="up-card p-5 space-y-4">
            <h2 className="font-extrabold text-base">ميكسات الألوان المتدرجة (12 ميكس)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {COLOR_MIXES.map((mx) => {
                const active = settings.colorMix === mx.id;
                return (
                  <motion.button
                    key={mx.id}
                    type="button"
                    whileHover={{ y: -3 }}
                    onClick={() => {
                      update({ colorMix: mx.id });
                      toast.success(`تم تفعيل ميكس «${mx.nameAr}»`);
                    }}
                    className={cn(
                      "p-2.5 rounded-2xl border text-right transition space-y-2",
                      active ? "border-white bg-white/15" : "border-white/10 bg-white/5 hover:bg-white/10"
                    )}
                  >
                    <MiniMusicPreview theme={activeTheme} mix={mx} />
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs truncate">{mx.nameAr}</span>
                      <div className="flex -space-x-1">
                        <span className="w-3.5 h-3.5 rounded-full border border-black/30" style={{ background: mx.c1 }} />
                        <span className="w-3.5 h-3.5 rounded-full border border-black/30" style={{ background: mx.c2 }} />
                        <span className="w-3.5 h-3.5 rounded-full border border-black/30" style={{ background: mx.c3 }} />
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 30 VIDEO PLAYER SKINS FROM REPO */}
      {tab === "video-skins" && (
        <div className="up-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-extrabold text-base">أشكال مشغل الفيديو ({VIDEO_SKINS.length} شكل من المستودع)</h2>
              <p className="text-xs up-muted">جميع أشكال Vidlux وCineFrame وFrame — يتم تطبيق الشكل فقط على محركنا الاحترافي الموحد.</p>
            </div>
            <div className="flex gap-1.5">
              {(["ALL", "Vidlux", "CineFrame", "Frame"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSkinFilter(c)}
                  className={cn("px-3 py-1 rounded-full text-xs font-bold", skinFilter === c ? "up-btn-accent" : "bg-white/10")}
                >
                  {c === "ALL" ? "الكل" : c}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {VIDEO_SKINS.filter((s) => skinFilter === "ALL" || s.collection === skinFilter).map((sk) => {
              const active = settings.videoSkin === sk.id;
              return (
                <motion.button
                  key={sk.id}
                  type="button"
                  whileHover={{ y: -2 }}
                  onClick={() => {
                    update({ videoSkin: sk.id });
                    toast.success(`شكل الفيديو: ${sk.nameAr}`);
                  }}
                  className={cn(
                    "p-2 rounded-2xl border text-right space-y-1.5 transition",
                    active ? "border-[var(--up-c1)] bg-white/15 ring-2 ring-[var(--up-c1)]/40" : "border-white/10 bg-white/5 hover:bg-white/10"
                  )}
                >
                  <MiniVideoSkinPreview skin={sk} />
                  <div className="flex items-center justify-between gap-1 px-0.5">
                    <span className="text-xs font-bold truncate">{sk.nameAr}</span>
                    {active && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </div>
                  <p className="text-[10px] up-muted px-0.5">{sk.collection}</p>
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* AUDIO */}
      {tab === "audio" && (
        <div className="up-card p-5 space-y-3">
          <Toggle
            label="إيقاف الصوت تلقائياً عند تشغيل فيديو"
            desc="يتوقف الملف الصوتي بنعومة عند بدء أي فيديو، ويمكنك إعادة تشغيله يدوياً لدمجهما."
            checked={settings.autoPauseAudioOnVideo}
            onChange={(v) => update({ autoPauseAudioOnVideo: v })}
          />
          <Toggle
            label="وضع الأسطوانة الدوارة افتراضياً"
            desc="عرض غلاف الأغنية داخل أسطوانة Vinyl دوارة عند فتح مشغل الموسيقى."
            checked={settings.vinylModeDefault}
            onChange={(v) => update({ vinylModeDefault: v })}
          />
          <Toggle
            label="تفعيل معادل الصوت (10-Band EQ)"
            desc="معالجة صوتية فورية عبر Web Audio API."
            checked={settings.eqEnabled}
            onChange={(v) => update({ eqEnabled: v })}
          />
          <Toggle
            label="تفعيل التخزين الدائم تلقائياً"
            desc="طلب صلاحية Persistent Storage عند فتح التطبيق."
            checked={settings.autoPersistStorage}
            onChange={(v) => update({ autoPersistStorage: v })}
          />
          <Toggle
            label="تقليل الحركة (Reduced Motion)"
            desc="لتوفير البطارية أو لمحبي الواجهة الساكنة."
            checked={settings.reducedMotion}
            onChange={(v) => update({ reducedMotion: v })}
          />
        </div>
      )}

      {/* VIDEO & GESTURES */}
      {tab === "gestures" && (
        <div className="up-card p-5 space-y-3">
          <Toggle label="السحب الأفقي لتمرير الزمن مع معاينة حية" checked={settings.gestureSeek} onChange={(v) => update({ gestureSeek: v })} />
          <Toggle label="السحب العمودي يميناً لصوت الفيديو فقط" checked={settings.gestureVolume} onChange={(v) => update({ gestureVolume: v })} />
          <Toggle label="السحب العمودي يساراً لسطوع الفيديو" checked={settings.gestureBrightness} onChange={(v) => update({ gestureBrightness: v })} />
          <Toggle label="الضغط المزدوج المتتالي التراكمي" checked={settings.gestureDoubleTap} onChange={(v) => update({ gestureDoubleTap: v })} />
          <Toggle label="السحب العمودي بالمنتصف لشريط المقترحات" checked={settings.gestureSuggestionsSwipe} onChange={(v) => update({ gestureSuggestionsSwipe: v })} />
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span>مقدار التقديم/الإرجاع للضغط المزدوج</span>
              <span className="tabular-nums">{settings.doubleTapSeconds} ثانية</span>
            </div>
            <input
              type="range"
              min={5}
              max={30}
              step={5}
              value={settings.doubleTapSeconds}
              onChange={(e) => update({ doubleTapSeconds: Number(e.target.value) })}
              className="w-full accent-[var(--up-c1)]"
            />
          </div>
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span>إظهار شريط المقترحات قبل نهاية الفيديو بـ</span>
              <span className="tabular-nums">{settings.suggestionsThresholdSec} ثانية</span>
            </div>
            <input
              type="range"
              min={5}
              max={60}
              step={5}
              value={settings.suggestionsThresholdSec}
              onChange={(e) => update({ suggestionsThresholdSec: Number(e.target.value) })}
              className="w-full accent-[var(--up-c1)]"
            />
          </div>
        </div>
      )}

      {/* PDF & OCR */}
      {tab === "pdf-ocr" && (
        <div className="up-card p-5 space-y-4">
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span>دقة رسم صفحات PDF (Ultra-HD DPR)</span>
              <span className="tabular-nums">{settings.pdfRenderScale}x</span>
            </div>
            <input
              type="range"
              min={1.5}
              max={3}
              step={0.25}
              value={settings.pdfRenderScale}
              onChange={(e) => update({ pdfRenderScale: Number(e.target.value) })}
              className="w-full accent-[var(--up-c1)]"
            />
          </div>
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <p className="text-xs font-bold">لغة محرك استخراج النصوص (OCR)</p>
            <div className="flex flex-wrap gap-2">
              {([
                ["ara+eng", "العربية (بالتشكيل) + الإنجليزية"],
                ["ara", "العربية فقط"],
                ["eng", "الإنجليزية فقط"],
              ] as const).map(([v, lbl]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => update({ ocrLanguage: v })}
                  className={cn("px-3.5 py-1.5 rounded-full text-xs font-bold", settings.ocrLanguage === v ? "up-btn-accent" : "bg-white/10")}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
          <Toggle label="نسخ تلقائي عند الضغط على نص PDF" checked={settings.ocrAutoCopy} onChange={(v) => update({ ocrAutoCopy: v })} />
        </div>
      )}

      {/* AI */}
      {tab === "ai" && (
        <div className="up-card p-5 space-y-3">
          <label className="block p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
            <span className="text-xs font-bold">اسمك (يناديك به المساعد)</span>
            <input
              value={settings.userName}
              onChange={(e) => update({ userName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-black/25 border border-white/15 text-sm"
            />
          </label>
          <Toggle label="تفعيل وضع التفكير العميق (Thinking Mode) افتراضياً" desc="يعرض خطوات تحليل النية والكيانات والسياق قبل التنفيذ." checked={settings.aiThinkingDefault} onChange={(v) => update({ aiThinkingDefault: v })} />
          <Toggle label="إظهار كرة المساعد الذكي العائمة" desc="زر عائم قابل للسحب في أي مكان بالشاشة." checked={settings.showFloatingAI} onChange={(v) => update({ showFloatingAI: v })} />
        </div>
      )}

      {/* ERROR TELEMETRY */}
      {tab === "errors" && (
        <div className="up-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-extrabold text-base">سجل التشخيص الرقمي للأخطاء</h2>
              <p className="text-xs up-muted">كل خطأ له كود فريد مربوط مباشرة بالمساعد الذكي للشرح والحل الفوري.</p>
            </div>
            {errors.length > 0 && (
              <button type="button" onClick={clearErrors} className="up-btn-ghost px-3 py-1.5 text-xs flex items-center gap-1">
                <Trash2 className="w-3.5 h-3.5" /> مسح السجل
              </button>
            )}
          </div>
          {errors.length === 0 ? (
            <p className="text-xs up-muted text-center py-8">لا توجد أخطاء مسجلة — التطبيق يعمل بسلاسة 100% ✨</p>
          ) : (
            <div className="space-y-2.5">
              {errors.map((e) => (
                <div key={e.id} className="p-3.5 rounded-2xl bg-red-500/10 border border-red-400/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <code className="px-2 py-0.5 rounded bg-red-500/30 text-red-200 text-xs font-mono font-bold">{e.code}</code>
                      <span className="font-bold text-sm">{e.titleAr}</span>
                    </div>
                    {e.detail && <p className="text-xs up-muted truncate">{e.detail}</p>}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => { navigator.clipboard?.writeText(e.code); toast.success(`تم نسخ ${e.code}`); }}
                      className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" /> نسخ الرقم
                    </button>
                    <button
                      type="button"
                      onClick={() => sendErrorToAI(e.code)}
                      className="up-btn-accent px-3 py-1.5 text-xs font-bold flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" /> شرح وحل بالـ AI
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TECH STACK & CREDITS */}
      {tab === "credits" && (
        <div className="space-y-5">
          {/* Official Developer Luxury Showcase */}
          <div className="up-card p-6 sm:p-8 text-center space-y-3 relative overflow-hidden">
            <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ background: "var(--up-grad)" }} />
            <div className="relative z-10 flex flex-col items-center gap-3">
              <UsePlayerMark className="w-16 h-16" />
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-bold">
                <Award className="w-3.5 h-3.5" /> المطور الرسمي للتطبيق
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-clip-text text-transparent" style={{ backgroundImage: "var(--up-grad)" }}>
                Joseph MR
              </h2>
              <p className="text-sm up-muted max-w-lg">
                صُمّم وبُني تطبيق <strong>USE PLAYER</strong> ليكون أقوى مشغل وسائط تقدمي متكامل يعمل أوفلاين 100% بمعايير هندسية عالمية وتجربة بصرية استثنائية.
              </p>
              <div className="flex items-center gap-2 text-xs up-muted pt-1">
                <Sparkles className="w-3.5 h-3.5" /> الإصدار 1.0.0 • PWA Offline-First
              </div>
            </div>
          </div>

          <div className="up-card p-5 space-y-4">
            <h3 className="font-extrabold text-base">التقنيات والمحركات المستخدمة (Tech Stack)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {TECH_STACK.map((t) => (
                <div key={t.id} className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
                  <TechLogo id={t.id} className="w-8 h-8 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-bold text-sm truncate">{t.name}</p>
                    <p className="text-[11px] up-muted truncate">{t.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
