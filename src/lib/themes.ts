import type { ColorMixId, ThemeId, VideoSkinId } from "./types";

export interface ThemeDefinition {
  id: ThemeId;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  radius: string;
  cardStyle: string;
  isLight?: boolean;
  previewBg: string;
  previewCard: string;
  previewBorder: string;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: "liquid-glass",
    nameAr: "زجاج سائل (الأصلي)",
    nameEn: "Liquid Glass",
    descriptionAr: "مطابق 100% لقالب المستودع مع تشويه زجاجي تفاعلي وانعكاسات ضوئية.",
    radius: "24px",
    cardStyle: "glass",
    previewBg: "linear-gradient(135deg, #1b1340 0%, #091326 55%, #0a2a38 100%)",
    previewCard: "rgba(255,255,255,0.14)",
    previewBorder: "rgba(255,255,255,0.38)",
  },
  {
    id: "neumorphism",
    nameAr: "نيومورفيزم ناعم",
    nameEn: "Soft Neumorphism",
    descriptionAr: "أسطح منحوتة بظلال مزدوجة غائرة وبارزة وملمس هادئ مريح للعين.",
    radius: "28px",
    cardStyle: "neuro",
    previewBg: "linear-gradient(145deg, #1e222d, #171a23)",
    previewCard: "#1b1f29",
    previewBorder: "rgba(255,255,255,0.04)",
  },
  {
    id: "cyberpunk",
    nameAr: "سايبر بانك HUD",
    nameEn: "Cyberpunk HUD",
    descriptionAr: "زوايا حادة مقطوعة، خطوط تقنية، توهج نيون وشبكة مستقبلية.",
    radius: "4px",
    cardStyle: "cyber",
    previewBg: "repeating-linear-gradient(0deg, #060911 0 18px, #090e1a 18px 19px)",
    previewCard: "rgba(8, 16, 30, 0.88)",
    previewBorder: "rgba(34, 211, 238, 0.65)",
  },
  {
    id: "minimal-studio",
    nameAr: "استوديو مينيمال",
    nameEn: "Minimalist Studio",
    descriptionAr: "نقاء مطلق فاتح كالأستوديوهات السويسرية بتباين راقٍ ومساحات رحبة.",
    radius: "16px",
    cardStyle: "minimal",
    isLight: true,
    previewBg: "linear-gradient(180deg, #f5f5f7 0%, #e7e7ec 100%)",
    previewCard: "rgba(255,255,255,0.92)",
    previewBorder: "rgba(0,0,0,0.09)",
  },
  {
    id: "retro-vinyl",
    nameAr: "ريترو فينيل",
    nameEn: "Retro Vinyl",
    descriptionAr: "روح أجهزة الهاي فاي الكلاسيكية بلون خشبي دافئ ولمسات نحاسية.",
    radius: "12px",
    cardStyle: "retro",
    previewBg: "radial-gradient(circle at 20% 20%, #3a2415, #140d08 75%)",
    previewCard: "rgba(42, 28, 18, 0.86)",
    previewBorder: "rgba(217, 169, 98, 0.42)",
  },
  {
    id: "oneui-galaxy",
    nameAr: "جالاكسي OneUI",
    nameEn: "OneUI Galaxy",
    descriptionAr: "حواف فائقة الاستدارة، بطاقات سوداء AMOLED عميقة، وتدرج ناعم.",
    radius: "32px",
    cardStyle: "oneui",
    previewBg: "linear-gradient(180deg, #000000 0%, #0b0e17 100%)",
    previewCard: "#12151f",
    previewBorder: "rgba(255,255,255,0.08)",
  },
  {
    id: "obsidian-cinema",
    nameAr: "أوبسيديان سينما",
    nameEn: "Obsidian Cinema",
    descriptionAr: "فخامة دور العرض الملكية بإطارات ذهبية رفيعة وسواد مخملي.",
    radius: "14px",
    cardStyle: "cinema",
    previewBg: "radial-gradient(ellipse at top, #241b0c, #060503 70%)",
    previewCard: "rgba(18, 15, 10, 0.88)",
    previewBorder: "rgba(212, 175, 55, 0.35)",
  },
  {
    id: "neo-brutal",
    nameAr: "نيو بروتال جريء",
    nameEn: "Neo Brutal",
    descriptionAr: "حدود سميكة صريحة، ظلال مسطحة حادة، وهوية بصرية عصرية جريئة.",
    radius: "0px",
    cardStyle: "brutal",
    previewBg: "#111111",
    previewCard: "#1d1d1d",
    previewBorder: "#ffffff",
  },
];

export interface ColorMixDefinition {
  id: ColorMixId;
  nameAr: string;
  c1: string;
  c2: string;
  c3: string;
  onAccent: string;
  gradient: string;
  glow: string;
}

export const COLOR_MIXES: ColorMixDefinition[] = [
  { id: "aurora-violet", nameAr: "شفق بنفسجي", c1: "#a78bfa", c2: "#ec4899", c3: "#22d3ee", onAccent: "#ffffff", gradient: "linear-gradient(135deg, #a78bfa, #ec4899, #22d3ee)", glow: "rgba(167,139,250,0.45)" },
  { id: "ocean-cyan", nameAr: "محيط فيروزي", c1: "#38bdf8", c2: "#22d3ee", c3: "#2dd4bf", onAccent: "#04131c", gradient: "linear-gradient(135deg, #0284c7, #22d3ee, #2dd4bf)", glow: "rgba(34,211,238,0.45)" },
  { id: "royal-gold", nameAr: "ذهب ملكي", c1: "#d4af37", c2: "#f5d77f", c3: "#b45309", onAccent: "#181104", gradient: "linear-gradient(135deg, #b45309, #d4af37, #f5e6a8)", glow: "rgba(212,175,55,0.45)" },
  { id: "emerald-silk", nameAr: "حرير زمردي", c1: "#10b981", c2: "#34d399", c3: "#d4af37", onAccent: "#031b13", gradient: "linear-gradient(135deg, #059669, #10b981, #a7f3d0)", glow: "rgba(16,185,129,0.45)" },
  { id: "crimson-noir", nameAr: "قرمزي ليلي", c1: "#ef4444", c2: "#f43f5e", c3: "#fb923c", onAccent: "#ffffff", gradient: "linear-gradient(135deg, #b91c1c, #f43f5e, #fb923c)", glow: "rgba(244,63,94,0.45)" },
  { id: "sunset-coral", nameAr: "غروب مرجاني", c1: "#fb7185", c2: "#f97316", c3: "#facc15", onAccent: "#1f0b05", gradient: "linear-gradient(135deg, #f43f5e, #f97316, #facc15)", glow: "rgba(249,115,22,0.45)" },
  { id: "arctic-frost", nameAr: "صقيع قطبي", c1: "#7dd3fc", c2: "#e0f2fe", c3: "#c4b5fd", onAccent: "#0c1824", gradient: "linear-gradient(135deg, #7dd3fc, #bae6fd, #c4b5fd)", glow: "rgba(125,211,252,0.45)" },
  { id: "neon-acid", nameAr: "نيون حمضي", c1: "#a3e635", c2: "#22d3ee", c3: "#e879f9", onAccent: "#0a1203", gradient: "linear-gradient(135deg, #84cc16, #22d3ee, #e879f9)", glow: "rgba(163,230,53,0.45)" },
  { id: "rose-champagne", nameAr: "شامبانيا وردية", c1: "#f9a8d4", c2: "#fbcfe8", c3: "#fde68a", onAccent: "#240a16", gradient: "linear-gradient(135deg, #ec4899, #f9a8d4, #fde68a)", glow: "rgba(249,168,212,0.45)" },
  { id: "midnight-cobalt", nameAr: "كوبالت ليلي", c1: "#6366f1", c2: "#3b82f6", c3: "#06b6d4", onAccent: "#ffffff", gradient: "linear-gradient(135deg, #4f46e5, #3b82f6, #06b6d4)", glow: "rgba(99,102,241,0.45)" },
  { id: "amethyst-flame", nameAr: "لهب الجمشت", c1: "#c084fc", c2: "#9333ea", c3: "#fb7185", onAccent: "#ffffff", gradient: "linear-gradient(135deg, #7e22ce, #c084fc, #fb7185)", glow: "rgba(192,132,252,0.45)" },
  { id: "monochrome-pearl", nameAr: "لؤلؤ أحادي", c1: "#f4f4f5", c2: "#a1a1aa", c3: "#ffffff", onAccent: "#09090b", gradient: "linear-gradient(135deg, #ffffff, #d4d4d8, #71717a)", glow: "rgba(255,255,255,0.35)" },
];

export interface VideoSkinDefinition {
  id: VideoSkinId;
  collection: "Vidlux" | "CineFrame" | "Frame";
  nameAr: string;
  nameEn: string;
  pageBg: string;
  accent: string;
  accent2: string;
  onAccent: string;
  panel: string;
  line: string;
  progBg: string;
  glow: string;
  knob: string;
  knobRadius: string;
  progHeight: string;
  radius: string;
  btnRadius: string;
  bigPlayBg: string;
  bigPlayColor: string;
  bigPlayBorder: string;
  shadow: string;
  isLight?: boolean;
  isFloatingBar?: boolean;
  isRetro?: boolean;
  isBrutal?: boolean;
}

export const VIDEO_SKINS: VideoSkinDefinition[] = [
  // === VIDLUX (8) — literal tokens from repo ===
  {
    id: "vidlux-aurora", collection: "Vidlux", nameAr: "أورورا", nameEn: "Aurora",
    pageBg: "radial-gradient(60% 60% at 20% 20%,#3b0764 0%,transparent 60%),radial-gradient(50% 50% at 80% 80%,#0e7490 0%,transparent 60%),#05030f",
    accent: "#a78bfa", accent2: "#22d3ee", onAccent: "#fff",
    panel: "rgba(10,10,18,.62)", line: "rgba(255,255,255,.12)",
    progBg: "linear-gradient(90deg,#a78bfa,#ec4899,#22d3ee)", glow: "0 0 12px rgba(167,139,250,.7)",
    knob: "#fff", knobRadius: "50%", progHeight: "5px", radius: "22px", btnRadius: "50%",
    bigPlayBg: "linear-gradient(135deg,rgba(167,139,250,.55),rgba(34,211,238,.45))", bigPlayColor: "#fff",
    bigPlayBorder: "1px solid rgba(255,255,255,.25)", shadow: "0 30px 80px rgba(0,0,0,.6)",
  },
  {
    id: "vidlux-cinema", collection: "Vidlux", nameAr: "سينما ذهبية", nameEn: "Golden Cinema",
    pageBg: "radial-gradient(ellipse at top,#2a1f0a,#050402 70%)",
    accent: "#d4af37", accent2: "#f5e6a8", onAccent: "#1a1405",
    panel: "rgba(18,14,6,.82)", line: "rgba(212,175,55,.25)",
    progBg: "linear-gradient(90deg,#8a6d1f,#d4af37,#f5e6a8)", glow: "0 0 10px rgba(212,175,55,.6)",
    knob: "#f5e6a8", knobRadius: "2px", progHeight: "3px", radius: "4px", btnRadius: "4px",
    bigPlayBg: "rgba(0,0,0,.5)", bigPlayColor: "#f5e6a8",
    bigPlayBorder: "1px solid #d4af37", shadow: "0 0 0 1px #8a6d1f,0 0 0 5px #0b0905,0 0 0 6px rgba(212,175,55,.4),0 30px 80px rgba(0,0,0,.8)",
  },
  {
    id: "vidlux-emerald", collection: "Vidlux", nameAr: "ملكي زمردي", nameEn: "Royal Emerald",
    pageBg: "radial-gradient(circle at 50% 0%,#064e3b,#011510 70%)",
    accent: "#10b981", accent2: "#d4af37", onAccent: "#fff",
    panel: "rgba(2,30,24,.82)", line: "rgba(212,175,55,.25)",
    progBg: "linear-gradient(90deg,#059669,#10b981,#d4af37)", glow: "0 0 10px rgba(16,185,129,.6)",
    knob: "#d4af37", knobRadius: "50%", progHeight: "4px", radius: "18px", btnRadius: "50%",
    bigPlayBg: "radial-gradient(circle,rgba(16,185,129,.55),rgba(2,44,34,.75))", bigPlayColor: "#fcefc0",
    bigPlayBorder: "2px solid #d4af37", shadow: "0 0 0 1px rgba(212,175,55,.5),0 0 0 6px rgba(2,44,34,.9),0 30px 80px rgba(0,0,0,.7)",
  },
  {
    id: "vidlux-gaming", collection: "Vidlux", nameAr: "جيمينج RGB", nameEn: "Gaming RGB",
    pageBg: "repeating-linear-gradient(45deg,#07090c 0 12px,#0a0d12 12px 24px)",
    accent: "#39ff14", accent2: "#00e1ff", onAccent: "#000",
    panel: "rgba(5,10,5,.86)", line: "rgba(57,255,20,.35)",
    progBg: "linear-gradient(90deg,#ff2bd6,#00e1ff,#39ff14,#ffe600,#ff2bd6)", glow: "0 0 12px rgba(57,255,20,.6)",
    knob: "#39ff14", knobRadius: "0px", progHeight: "6px", radius: "0px", btnRadius: "0px",
    bigPlayBg: "rgba(57,255,20,.15)", bigPlayColor: "#39ff14",
    bigPlayBorder: "2px solid #39ff14", shadow: "0 0 0 2px #39ff14,0 0 36px rgba(57,255,20,.25)",
  },
  {
    id: "vidlux-glass", collection: "Vidlux", nameAr: "زجاجي فاخر", nameEn: "Luxury Glass",
    pageBg: "linear-gradient(135deg,#1e3a8a,#0f172a 50%,#164e63)",
    accent: "#ffffff", accent2: "#a5f3fc", onAccent: "#0f172a",
    panel: "rgba(255,255,255,.14)", line: "rgba(255,255,255,.24)",
    progBg: "linear-gradient(90deg,#fff,#a5f3fc)", glow: "0 0 14px rgba(255,255,255,.5)",
    knob: "#fff", knobRadius: "50%", progHeight: "6px", radius: "28px", btnRadius: "50%",
    bigPlayBg: "rgba(255,255,255,.18)", bigPlayColor: "#fff",
    bigPlayBorder: "1px solid rgba(255,255,255,.3)", shadow: "0 30px 80px rgba(0,0,0,.6)", isFloatingBar: true,
  },
  {
    id: "vidlux-minimal", collection: "Vidlux", nameAr: "مينيمال ناعم", nameEn: "Soft Minimal",
    pageBg: "linear-gradient(#f5f5f7,#e5e5ea)",
    accent: "#ffffff", accent2: "#e4e4e7", onAccent: "#1c1c1e",
    panel: "rgba(40,40,44,.72)", line: "rgba(255,255,255,.12)",
    progBg: "#ffffff", glow: "none",
    knob: "#fff", knobRadius: "50%", progHeight: "7px", radius: "24px", btnRadius: "50%",
    bigPlayBg: "rgba(255,255,255,.22)", bigPlayColor: "#fff",
    bigPlayBorder: "1px solid rgba(255,255,255,.25)", shadow: "0 24px 60px rgba(0,0,0,.28)", isFloatingBar: true,
  },
  {
    id: "vidlux-stream", collection: "Vidlux", nameAr: "بث سينمائي", nameEn: "Stream Red",
    pageBg: "#141414",
    accent: "#e50914", accent2: "#ff4d4d", onAccent: "#fff",
    panel: "rgba(18,18,28,.75)", line: "rgba(255,255,255,.12)",
    progBg: "#e50914", glow: "none",
    knob: "#e50914", knobRadius: "50%", progHeight: "5px", radius: "6px", btnRadius: "50%",
    bigPlayBg: "rgba(229,9,20,.92)", bigPlayColor: "#fff",
    bigPlayBorder: "0", shadow: "0 30px 80px rgba(0,0,0,.6)",
  },
  {
    id: "vidlux-tube", collection: "Vidlux", nameAr: "كلاسيكي عصري", nameEn: "Modern Tube",
    pageBg: "#0f0f0f",
    accent: "#ff0033", accent2: "#ff4e45", onAccent: "#fff",
    panel: "rgba(28,28,28,.8)", line: "rgba(255,255,255,.12)",
    progBg: "#ff0033", glow: "none",
    knob: "#ff0033", knobRadius: "50%", progHeight: "3px", radius: "12px", btnRadius: "50%",
    bigPlayBg: "rgba(255,0,51,.92)", bigPlayColor: "#fff",
    bigPlayBorder: "0", shadow: "0 30px 80px rgba(0,0,0,.6)",
  },
  // === CINEFRAME (12) — literal tokens from repo ===
  {
    id: "cf-obsidian", collection: "CineFrame", nameAr: "أوبسيديان سينما", nameEn: "Obsidian Cinema",
    pageBg: "#0b0c0f", accent: "#E2B86B", accent2: "#f5d79b", onAccent: "#0B0C0F",
    panel: "rgba(14,15,19,.8)", line: "rgba(226,184,107,.24)", progBg: "#E2B86B", glow: "0 0 12px rgba(226,184,107,.45)",
    knob: "#E2B86B", knobRadius: "50%", progHeight: "4px", radius: "18px", btnRadius: "10px",
    bigPlayBg: "rgba(226,184,107,.22)", bigPlayColor: "#E2B86B", bigPlayBorder: "1px solid rgba(226,184,107,.6)", shadow: "0 28px 70px rgba(0,0,0,.65)",
  },
  {
    id: "cf-vision", collection: "CineFrame", nameAr: "زجاج فيجن", nameEn: "Vision Glass",
    pageBg: "linear-gradient(135deg,#0f172a,#1e293b)", accent: "#7DD3FC", accent2: "#bae6fd", onAccent: "#0B0C0F",
    panel: "rgba(255,255,255,.16)", line: "rgba(255,255,255,.28)", progBg: "linear-gradient(90deg,#7DD3FC,#e0f2fe)", glow: "0 0 14px rgba(125,211,252,.45)",
    knob: "#fff", knobRadius: "50%", progHeight: "5px", radius: "28px", btnRadius: "999px",
    bigPlayBg: "rgba(125,211,252,.22)", bigPlayColor: "#fff", bigPlayBorder: "1px solid rgba(255,255,255,.35)", shadow: "0 30px 80px rgba(0,0,0,.5)", isFloatingBar: true,
  },
  {
    id: "cf-aurum", collection: "CineFrame", nameAr: "أوروم الملكي", nameEn: "Royal Aurum",
    pageBg: "#120f08", accent: "#D4AF37", accent2: "#FAF3E3", onAccent: "#0B0C0F",
    panel: "rgba(20,16,8,.85)", line: "rgba(212,175,55,.35)", progBg: "linear-gradient(90deg,#9e7d19,#D4AF37,#FAF3E3)", glow: "0 0 14px rgba(212,175,55,.45)",
    knob: "#FAF3E3", knobRadius: "3px", progHeight: "4px", radius: "10px", btnRadius: "6px",
    bigPlayBg: "rgba(212,175,55,.25)", bigPlayColor: "#FAF3E3", bigPlayBorder: "1px solid #D4AF37", shadow: "0 0 0 1px rgba(212,175,55,.4),0 30px 80px rgba(0,0,0,.7)",
  },
  {
    id: "cf-studio", collection: "CineFrame", nameAr: "استوديو المونتاج", nameEn: "Studio Pro",
    pageBg: "#101318", accent: "#F97316", accent2: "#fdba74", onAccent: "#fff",
    panel: "rgba(16,19,24,.9)", line: "rgba(249,115,22,.28)", progBg: "#F97316", glow: "0 0 10px rgba(249,115,22,.45)",
    knob: "#F97316", knobRadius: "2px", progHeight: "6px", radius: "12px", btnRadius: "8px",
    bigPlayBg: "rgba(249,115,22,.9)", bigPlayColor: "#fff", bigPlayBorder: "0", shadow: "0 24px 64px rgba(0,0,0,.6)",
  },
  {
    id: "cf-island", collection: "CineFrame", nameAr: "الجزيرة العائمة", nameEn: "Island Pill",
    pageBg: "#07130f", accent: "#34D399", accent2: "#a7f3d0", onAccent: "#0B0C0F",
    panel: "rgba(8,22,18,.82)", line: "rgba(52,211,153,.28)", progBg: "#34D399", glow: "0 0 14px rgba(52,211,153,.45)",
    knob: "#34D399", knobRadius: "50%", progHeight: "5px", radius: "24px", btnRadius: "999px",
    bigPlayBg: "rgba(52,211,153,.25)", bigPlayColor: "#34D399", bigPlayBorder: "1px solid #34D399", shadow: "0 28px 70px rgba(0,0,0,.6)", isFloatingBar: true,
  },
  {
    id: "cf-pure", collection: "CineFrame", nameAr: "النقاء المطلق", nameEn: "Pure Minimal",
    pageBg: "#09090b", accent: "#FFFFFF", accent2: "#d4d4d8", onAccent: "#0B0C0F",
    panel: "rgba(0,0,0,.45)", line: "rgba(255,255,255,.16)", progBg: "#FFFFFF", glow: "none",
    knob: "#fff", knobRadius: "50%", progHeight: "2px", radius: "14px", btnRadius: "50%",
    bigPlayBg: "rgba(255,255,255,.15)", bigPlayColor: "#fff", bigPlayBorder: "1px solid rgba(255,255,255,.4)", shadow: "0 20px 60px rgba(0,0,0,.5)",
  },
  {
    id: "cf-alabaster", collection: "CineFrame", nameAr: "مرمر نهاري", nameEn: "Alabaster Light",
    pageBg: "#f4f4f5", accent: "#2563EB", accent2: "#60a5fa", onAccent: "#fff",
    panel: "rgba(255,255,255,.85)", line: "rgba(24,24,27,.14)", progBg: "#2563EB", glow: "0 0 10px rgba(37,99,235,.4)",
    knob: "#2563EB", knobRadius: "50%", progHeight: "5px", radius: "22px", btnRadius: "12px",
    bigPlayBg: "rgba(37,99,235,.9)", bigPlayColor: "#fff", bigPlayBorder: "0", shadow: "0 24px 60px rgba(0,0,0,.22)", isLight: true, isFloatingBar: true,
  },
  {
    id: "cf-brutal", collection: "CineFrame", nameAr: "نيو بروتال", nameEn: "Neo Brutal",
    pageBg: "#0b0c0f", accent: "#C6FF00", accent2: "#ffffff", onAccent: "#0B0C0F",
    panel: "rgba(11,12,15,.95)", line: "#C6FF00", progBg: "#C6FF00", glow: "none",
    knob: "#C6FF00", knobRadius: "0px", progHeight: "8px", radius: "0px", btnRadius: "0px",
    bigPlayBg: "#C6FF00", bigPlayColor: "#0B0C0F", bigPlayBorder: "3px solid #fff", shadow: "6px 6px 0 #C6FF00", isBrutal: true,
  },
  {
    id: "cf-cyber", collection: "CineFrame", nameAr: "سايبر هود", nameEn: "Cyber HUD",
    pageBg: "#041016", accent: "#22D3EE", accent2: "#67e8f9", onAccent: "#0B0C0F",
    panel: "rgba(4,16,22,.85)", line: "rgba(34,211,238,.42)", progBg: "linear-gradient(90deg,#0891b2,#22D3EE)", glow: "0 0 14px rgba(34,211,238,.55)",
    knob: "#22D3EE", knobRadius: "1px", progHeight: "4px", radius: "4px", btnRadius: "4px",
    bigPlayBg: "rgba(34,211,238,.18)", bigPlayColor: "#22D3EE", bigPlayBorder: "1px solid #22D3EE", shadow: "0 0 0 1px #22D3EE,0 0 32px rgba(34,211,238,.2)",
  },
  {
    id: "cf-broadcast", collection: "CineFrame", nameAr: "بث مباشر", nameEn: "Broadcast Live",
    pageBg: "#0f1115", accent: "#EF4444", accent2: "#fca5a5", onAccent: "#fff",
    panel: "rgba(15,17,21,.88)", line: "rgba(239,68,68,.35)", progBg: "#EF4444", glow: "0 0 12px rgba(239,68,68,.5)",
    knob: "#EF4444", knobRadius: "50%", progHeight: "5px", radius: "10px", btnRadius: "8px",
    bigPlayBg: "rgba(239,68,68,.9)", bigPlayColor: "#fff", bigPlayBorder: "0", shadow: "0 24px 64px rgba(0,0,0,.65)",
  },
  {
    id: "cf-reels", collection: "CineFrame", nameAr: "ريلز عمودي", nameEn: "Reels Rose",
    pageBg: "#160a10", accent: "#FB7185", accent2: "#fda4af", onAccent: "#0B0C0F",
    panel: "rgba(22,10,16,.72)", line: "rgba(251,113,133,.28)", progBg: "linear-gradient(90deg,#f43f5e,#FB7185)", glow: "0 0 12px rgba(251,113,133,.45)",
    knob: "#FB7185", knobRadius: "50%", progHeight: "4px", radius: "26px", btnRadius: "50%",
    bigPlayBg: "rgba(251,113,133,.28)", bigPlayColor: "#fff", bigPlayBorder: "1px solid #FB7185", shadow: "0 28px 70px rgba(0,0,0,.6)", isFloatingBar: true,
  },
  {
    id: "cf-vhs", collection: "CineFrame", nameAr: "كلاسيك أنالوج", nameEn: "Retro VHS",
    pageBg: "#141008", accent: "#FBBF24", accent2: "#FDE68A", onAccent: "#0B0C0F",
    panel: "rgba(20,16,8,.82)", line: "rgba(251,191,36,.3)", progBg: "#FBBF24", glow: "0 0 10px rgba(251,191,36,.45)",
    knob: "#FDE68A", knobRadius: "2px", progHeight: "5px", radius: "14px", btnRadius: "6px",
    bigPlayBg: "rgba(251,191,36,.22)", bigPlayColor: "#FDE68A", bigPlayBorder: "2px solid #FBBF24", shadow: "0 28px 70px rgba(0,0,0,.7)", isRetro: true,
  },
  // === FRAME (10) — literal tokens from repo ===
  {
    id: "fr-cinema", collection: "Frame", nameAr: "فريم سينما", nameEn: "Frame Cinema",
    pageBg: "#111716", accent: "#deefad", accent2: "#ffffff", onAccent: "#111716",
    panel: "rgba(17,23,22,.82)", line: "rgba(222,239,173,.25)", progBg: "#deefad", glow: "0 0 10px rgba(222,239,173,.35)",
    knob: "#deefad", knobRadius: "50%", progHeight: "4px", radius: "18px", btnRadius: "12px",
    bigPlayBg: "rgba(222,239,173,.22)", bigPlayColor: "#deefad", bigPlayBorder: "1px solid rgba(222,239,173,.5)", shadow: "0 26px 70px rgba(0,0,0,.6)",
  },
  {
    id: "fr-glass", collection: "Frame", nameAr: "فريم بلّور", nameEn: "Frame Crystal",
    pageBg: "#0d1f1e", accent: "#c9f4f0", accent2: "#ffffff", onAccent: "#0d1f1e",
    panel: "rgba(201,244,240,.14)", line: "rgba(201,244,240,.3)", progBg: "#c9f4f0", glow: "0 0 12px rgba(201,244,240,.4)",
    knob: "#fff", knobRadius: "50%", progHeight: "5px", radius: "26px", btnRadius: "999px",
    bigPlayBg: "rgba(201,244,240,.2)", bigPlayColor: "#fff", bigPlayBorder: "1px solid rgba(201,244,240,.4)", shadow: "0 26px 70px rgba(0,0,0,.55)", isFloatingBar: true,
  },
  {
    id: "fr-minimal", collection: "Frame", nameAr: "فريم صامت", nameEn: "Frame Silent",
    pageBg: "#1b1b19", accent: "#ffffff", accent2: "#ecece8", onAccent: "#111",
    panel: "rgba(25,25,23,.72)", line: "rgba(255,255,255,.15)", progBg: "#ecece8", glow: "none",
    knob: "#fff", knobRadius: "50%", progHeight: "3px", radius: "16px", btnRadius: "50%",
    bigPlayBg: "rgba(255,255,255,.18)", bigPlayColor: "#fff", bigPlayBorder: "1px solid rgba(255,255,255,.3)", shadow: "0 24px 60px rgba(0,0,0,.5)",
  },
  {
    id: "fr-neon", collection: "Frame", nameAr: "فريم نبض", nameEn: "Frame Pulse",
    pageBg: "#15112b", accent: "#6cf5e9", accent2: "#a78bfa", onAccent: "#15112b",
    panel: "rgba(21,17,43,.84)", line: "rgba(108,245,233,.32)", progBg: "linear-gradient(90deg,#6cf5e9,#a78bfa)", glow: "0 0 14px rgba(108,245,233,.5)",
    knob: "#6cf5e9", knobRadius: "50%", progHeight: "5px", radius: "20px", btnRadius: "14px",
    bigPlayBg: "rgba(108,245,233,.2)", bigPlayColor: "#6cf5e9", bigPlayBorder: "1px solid #6cf5e9", shadow: "0 0 36px rgba(108,245,233,.18)",
  },
  {
    id: "fr-classic", collection: "Frame", nameAr: "فريم كلاسيك", nameEn: "Frame Classic",
    pageBg: "#171615", accent: "#e5b783", accent2: "#f5dcc0", onAccent: "#171615",
    panel: "rgba(23,22,21,.85)", line: "rgba(229,183,131,.25)", progBg: "#e5b783", glow: "none",
    knob: "#e5b783", knobRadius: "50%", progHeight: "4px", radius: "12px", btnRadius: "8px",
    bigPlayBg: "rgba(229,183,131,.22)", bigPlayColor: "#e5b783", bigPlayBorder: "1px solid #e5b783", shadow: "0 26px 70px rgba(0,0,0,.6)",
  },
  {
    id: "fr-aurora", collection: "Frame", nameAr: "فريم شفق", nameEn: "Frame Aurora",
    pageBg: "#102b28", accent: "#a5f9bd", accent2: "#6ee7b7", onAccent: "#102b28",
    panel: "rgba(16,43,40,.82)", line: "rgba(165,249,189,.25)", progBg: "linear-gradient(90deg,#34d399,#a5f9bd)", glow: "0 0 12px rgba(165,249,189,.45)",
    knob: "#a5f9bd", knobRadius: "50%", progHeight: "4px", radius: "22px", btnRadius: "999px",
    bigPlayBg: "rgba(165,249,189,.2)", bigPlayColor: "#a5f9bd", bigPlayBorder: "1px solid #a5f9bd", shadow: "0 28px 70px rgba(0,0,0,.6)",
  },
  {
    id: "fr-editorial", collection: "Frame", nameAr: "فريم مجلة", nameEn: "Frame Editorial",
    pageBg: "#f6f1e9", accent: "#252420", accent2: "#efdfc8", onAccent: "#f6f1e9",
    panel: "rgba(246,241,233,.9)", line: "rgba(37,36,32,.2)", progBg: "#252420", glow: "none",
    knob: "#252420", knobRadius: "2px", progHeight: "4px", radius: "8px", btnRadius: "6px",
    bigPlayBg: "rgba(37,36,32,.88)", bigPlayColor: "#f6f1e9", bigPlayBorder: "0", shadow: "0 24px 60px rgba(0,0,0,.25)", isLight: true,
  },
  {
    id: "fr-brutal", collection: "Frame", nameAr: "فريم خام", nameEn: "Frame Raw",
    pageBg: "#111111", accent: "#f4e641", accent2: "#ffffff", onAccent: "#111111",
    panel: "rgba(17,17,17,.94)", line: "#f4e641", progBg: "#f4e641", glow: "none",
    knob: "#f4e641", knobRadius: "0px", progHeight: "7px", radius: "0px", btnRadius: "0px",
    bigPlayBg: "#f4e641", bigPlayColor: "#111", bigPlayBorder: "3px solid #111", shadow: "6px 6px 0 #f4e641", isBrutal: true,
  },
  {
    id: "fr-sunset", collection: "Frame", nameAr: "فريم غروب", nameEn: "Frame Sunset",
    pageBg: "#412824", accent: "#ffb49b", accent2: "#fed7aa", onAccent: "#2b1613",
    panel: "rgba(65,40,36,.8)", line: "rgba(255,180,155,.3)", progBg: "linear-gradient(90deg,#fb923c,#ffb49b)", glow: "0 0 12px rgba(255,180,155,.45)",
    knob: "#ffb49b", knobRadius: "50%", progHeight: "5px", radius: "20px", btnRadius: "50%",
    bigPlayBg: "rgba(255,180,155,.25)", bigPlayColor: "#fff", bigPlayBorder: "1px solid #ffb49b", shadow: "0 28px 70px rgba(0,0,0,.6)",
  },
  {
    id: "fr-orbit", collection: "Frame", nameAr: "فريم مدار", nameEn: "Frame Orbit",
    pageBg: "#152b28", accent: "#c6f5dd", accent2: "#99f6e4", onAccent: "#152b28",
    panel: "rgba(21,43,40,.82)", line: "rgba(198,245,221,.28)", progBg: "#c6f5dd", glow: "0 0 12px rgba(198,245,221,.4)",
    knob: "#c6f5dd", knobRadius: "50%", progHeight: "4px", radius: "28px", btnRadius: "999px",
    bigPlayBg: "rgba(198,245,221,.2)", bigPlayColor: "#c6f5dd", bigPlayBorder: "1px solid #c6f5dd", shadow: "0 28px 70px rgba(0,0,0,.6)", isFloatingBar: true,
  },
];

export function getVideoSkin(id: VideoSkinId): VideoSkinDefinition {
  return VIDEO_SKINS.find((s) => s.id === id) || VIDEO_SKINS[0];
}

export function getColorMix(id: ColorMixId): ColorMixDefinition {
  return COLOR_MIXES.find((c) => c.id === id) || COLOR_MIXES[0];
}

export function getTheme(id: ThemeId): ThemeDefinition {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

export const EQ_FREQUENCIES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
export const EQ_LABELS = ["32", "64", "125", "250", "500", "1K", "2K", "4K", "8K", "16K"];

export const EQ_PRESETS: Record<string, { label: string; bands: number[] }> = {
  flat: { label: "متوازن (Flat)", bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  bass: { label: "تعزيز الباص", bands: [7, 6, 4, 2, 0, 0, 0, 1, 2, 2] },
  vocal: { label: "نقاء الصوت", bands: [-2, -1, 0, 3, 5, 5, 4, 2, 0, -1] },
  pop: { label: "بوب", bands: [-1, 1, 3, 4, 2, 0, -1, 1, 3, 4] },
  rock: { label: "روك", bands: [5, 4, 2, -1, -2, 0, 2, 4, 5, 5] },
  electronic: { label: "إلكترونيك", bands: [6, 5, 2, 0, -2, 1, 2, 4, 5, 6] },
  classical: { label: "كلاسيكي", bands: [3, 2, 1, 0, 0, 0, 0, 2, 3, 4] },
  jazz: { label: "جاز", bands: [3, 2, 1, 2, -1, -1, 0, 1, 3, 4] },
  cinema: { label: "سينمائي", bands: [5, 4, 1, 0, 2, 3, 2, 2, 4, 3] },
};
