import type { CustomFilterValues, FilterPreset } from "./types";

export const DEFAULT_CUSTOM_FILTER: CustomFilterValues = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  hue: 0,
  sepia: 0,
  grayscale: 0,
  blur: 0,
  vignette: 0,
};

export const FILTER_CATEGORIES: { id: FilterPreset["category"] | "all"; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "cinematic", label: "سينمائي" },
  { id: "vivid", label: "حيوي" },
  { id: "retro", label: "ريترو وكلاسيك" },
  { id: "bw", label: "أبيض وأسود" },
  { id: "mood", label: "إضاءة ومزاج" },
  { id: "creative", label: "فني وإبداعي" },
];

export const FILTER_PRESETS: FilterPreset[] = [
  { id: "none", nameAr: "أصلي", nameEn: "Original", category: "cinematic", css: "none" },
  // Cinematic
  { id: "cinema-gold", nameAr: "سينما ذهبية", nameEn: "Cinema Gold", category: "cinematic", css: "contrast(1.16) saturate(1.12) sepia(0.18) brightness(0.98)", vignette: 35 },
  { id: "teal-orange", nameAr: "تيل وأورانج", nameEn: "Teal & Orange", category: "cinematic", css: "contrast(1.22) saturate(1.3) hue-rotate(-10deg) brightness(0.96)", vignette: 30 },
  { id: "imax-crisp", nameAr: "آيماكس حاد", nameEn: "IMAX Crisp", category: "cinematic", css: "contrast(1.28) saturate(1.15) brightness(1.02)", vignette: 20 },
  { id: "blade-night", nameAr: "ليل سينمائي", nameEn: "Blade Night", category: "cinematic", css: "contrast(1.24) saturate(1.2) hue-rotate(15deg) brightness(0.88)", vignette: 45 },
  { id: "dune-sand", nameAr: "رمال الصحراء", nameEn: "Dune Sand", category: "cinematic", css: "sepia(0.36) contrast(1.18) saturate(1.08) brightness(1.02)", vignette: 25 },
  { id: "film-matte", nameAr: "فيلم مطفي", nameEn: "Film Matte", category: "cinematic", css: "contrast(0.92) brightness(1.05) saturate(0.88) sepia(0.08)", vignette: 20 },
  // Vivid
  { id: "vivid-pop", nameAr: "حيوي فائق", nameEn: "Vivid Pop", category: "vivid", css: "saturate(1.55) contrast(1.12) brightness(1.04)" },
  { id: "hdr-boost", nameAr: "تعزيز HDR", nameEn: "HDR Boost", category: "vivid", css: "contrast(1.32) saturate(1.35) brightness(1.03)" },
  { id: "crystal-clear", nameAr: "نقاء كريستال", nameEn: "Crystal", category: "vivid", css: "contrast(1.15) brightness(1.08) saturate(1.18)" },
  { id: "emerald-lush", nameAr: "زمرد نضر", nameEn: "Emerald", category: "vivid", css: "saturate(1.4) hue-rotate(8deg) contrast(1.1)" },
  { id: "tropical", nameAr: "استوائي", nameEn: "Tropical", category: "vivid", css: "saturate(1.6) brightness(1.06) hue-rotate(-6deg)" },
  // Retro
  { id: "kodak-90", nameAr: "كوداك 90", nameEn: "Kodak 90", category: "retro", css: "sepia(0.28) contrast(1.12) saturate(1.22) brightness(1.02)", vignette: 30 },
  { id: "vhs-1986", nameAr: "شريط VHS", nameEn: "VHS 1986", category: "retro", css: "sepia(0.22) contrast(1.18) saturate(0.85) hue-rotate(-8deg) brightness(0.95)", vignette: 40 },
  { id: "polaroid", nameAr: "بولارويد", nameEn: "Polaroid", category: "retro", css: "sepia(0.2) contrast(0.95) brightness(1.1) saturate(1.1)", vignette: 25 },
  { id: "vintage-sepia", nameAr: "سيبيا عتيق", nameEn: "Sepia", category: "retro", css: "sepia(0.78) contrast(1.08) brightness(0.98)", vignette: 38 },
  { id: "faded-70s", nameAr: "سبعينيات", nameEn: "Faded 70s", category: "retro", css: "sepia(0.32) saturate(0.72) contrast(0.9) brightness(1.08)" },
  { id: "fuji-warm", nameAr: "فوجي دافئ", nameEn: "Fuji Warm", category: "retro", css: "sepia(0.16) saturate(1.25) contrast(1.06) brightness(1.03)" },
  // B&W
  { id: "noir-classic", nameAr: "نوار كلاسيك", nameEn: "Noir", category: "bw", css: "grayscale(1) contrast(1.42) brightness(0.95)", vignette: 50 },
  { id: "silver-mono", nameAr: "فضي ناعم", nameEn: "Silver", category: "bw", css: "grayscale(1) contrast(1.08) brightness(1.05)" },
  { id: "dramatic-bw", nameAr: "درامي حاد", nameEn: "Dramatic", category: "bw", css: "grayscale(1) contrast(1.65) brightness(0.92)", vignette: 40 },
  { id: "warm-mono", nameAr: "أحادي دافئ", nameEn: "Warm Mono", category: "bw", css: "grayscale(0.9) sepia(0.25) contrast(1.15)" },
  { id: "newspaper", nameAr: "صحافة", nameEn: "Press", category: "bw", css: "grayscale(1) contrast(1.25) brightness(1.1)" },
  // Mood
  { id: "golden-hour", nameAr: "الساعة الذهبية", nameEn: "Golden Hour", category: "mood", css: "sepia(0.25) saturate(1.38) brightness(1.07) hue-rotate(-12deg)" },
  { id: "arctic-cool", nameAr: "جليدي بارد", nameEn: "Arctic", category: "mood", css: "saturate(0.95) hue-rotate(24deg) brightness(1.05) contrast(1.08)" },
  { id: "midnight-blue", nameAr: "أزرق منتصف الليل", nameEn: "Midnight", category: "mood", css: "brightness(0.84) contrast(1.22) saturate(1.15) hue-rotate(30deg)", vignette: 45 },
  { id: "dreamy-soft", nameAr: "حالم ناعم", nameEn: "Dreamy", category: "mood", css: "brightness(1.12) contrast(0.92) saturate(1.12) blur(0.4px)" },
  { id: "sunset-rose", nameAr: "غروب وردي", nameEn: "Sunset Rose", category: "mood", css: "sepia(0.18) hue-rotate(-24deg) saturate(1.35) brightness(1.04)" },
  // Creative
  { id: "cyber-neon", nameAr: "سايبر نيون", nameEn: "Cyber Neon", category: "creative", css: "saturate(1.9) contrast(1.3) hue-rotate(42deg)" },
  { id: "vaporwave", nameAr: "فيبورويف", nameEn: "Vaporwave", category: "creative", css: "saturate(1.75) hue-rotate(-45deg) contrast(1.16) brightness(1.05)" },
  { id: "matrix-code", nameAr: "ماتريكس", nameEn: "Matrix", category: "creative", css: "hue-rotate(85deg) saturate(1.4) contrast(1.28) brightness(0.92)", vignette: 35 },
  { id: "infrared", nameAr: "أشعة تحت حمراء", nameEn: "Infrared", category: "creative", css: "hue-rotate(155deg) saturate(1.6) contrast(1.2)" },
  { id: "invert-art", nameAr: "نيجاتيف فني", nameEn: "Negative", category: "creative", css: "invert(1) hue-rotate(180deg) contrast(1.05)" },
];

export function composeFilterCss(presetId?: string, custom?: Partial<CustomFilterValues>): string {
  const preset = FILTER_PRESETS.find((p) => p.id === presetId);
  const parts: string[] = [];
  if (preset && preset.css !== "none") parts.push(preset.css);
  if (custom) {
    const c = { ...DEFAULT_CUSTOM_FILTER, ...custom };
    if (c.brightness !== 100) parts.push(`brightness(${c.brightness / 100})`);
    if (c.contrast !== 100) parts.push(`contrast(${c.contrast / 100})`);
    if (c.saturate !== 100) parts.push(`saturate(${c.saturate / 100})`);
    if (c.hue !== 0) parts.push(`hue-rotate(${c.hue}deg)`);
    if (c.sepia !== 0) parts.push(`sepia(${c.sepia / 100})`);
    if (c.grayscale !== 0) parts.push(`grayscale(${c.grayscale / 100})`);
    if (c.blur !== 0) parts.push(`blur(${c.blur}px)`);
  }
  return parts.length ? parts.join(" ") : "none";
}

export function getVignetteAmount(presetId?: string, custom?: Partial<CustomFilterValues>): number {
  const preset = FILTER_PRESETS.find((p) => p.id === presetId);
  const base = preset?.vignette || 0;
  const extra = custom?.vignette || 0;
  return Math.min(100, Math.max(base, extra));
}
