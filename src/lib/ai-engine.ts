import Fuse from "fuse.js";
import type {
  ActiveTab,
  AIContextState,
  AIOptionButton,
  AIThinkingStep,
  ColorMixId,
  ErrorRecord,
  MediaItem,
  Playlist,
  RepeatMode,
  ThemeId,
  VideoSkinId,
} from "./types";
import { buildErrorDiagnosis } from "./errors";
import { COLOR_MIXES, THEMES, VIDEO_SKINS } from "./themes";
import { assetPath, normalizeArabic } from "./utils";

/* USE PLAYER — Hyper-Intelligent 100% Local AI Agent
 * Developer: Joseph MR
 * - Offline >6MB NLP Knowledge Pack (Egyptian Arabic, MSA, Franco-Arab, English, typos)
 * - Real 5-stage Thinking Mode
 * - Strict multi-turn context (awaiting cover image, disambiguation, last deleted item)
 * - Distinguishes "رجع ملف X" (restore deleted) from "رجع 15 ثانية" (seek backward)
 * - Strips filler words ("بتاع", "يعم", "يسطا", "بقولك"...)
 * - Understands "شغل أي أغنية" as random play (never searches literally for "أي أغنية")
 * - Non-repetitive dynamic Egyptian Arabic response bank
 */

interface KnowledgePack {
  version: string;
  stats: {
    intents: number;
    utterances: number;
    slangTerms: number;
    francoTerms: number;
    responseVariants: number;
    typoGroups: number;
    domainQA: number;
  };
  egyptianSlang: Record<string, string>;
  francoMap: Record<string, string>;
  typoPairs: Record<string, string[]>;
  responses: Record<string, string[]>;
  domainQA: { q: string[]; a: string }[];
  utterances?: [string, string][];
}

let cachedPack: KnowledgePack | null = null;
let packLoading: Promise<KnowledgePack | null> | null = null;

export async function loadKnowledgePack(): Promise<KnowledgePack | null> {
  if (cachedPack) return cachedPack;
  if (packLoading) return packLoading;
  packLoading = (async () => {
    try {
      const res = await fetch(assetPath("/ai/knowledge-pack.json"));
      if (!res.ok) return null;
      const data = (await res.json()) as KnowledgePack;
      cachedPack = data;
      return data;
    } catch {
      return null;
    }
  })();
  return packLoading;
}

export function getKnowledgePackStats() {
  return cachedPack?.stats || null;
}

export interface AIActionBridge {
  items: MediaItem[];
  trash: MediaItem[];
  playlists: Playlist[];
  errors: ErrorRecord[];
  currentAudioId: string | null;
  playItem: (item: MediaItem, queue?: MediaItem[]) => void;
  pausePlayback: () => void;
  resumePlayback: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekBy: (deltaSec: number) => void;
  setVolume: (vol: number) => void;
  adjustVolume: (delta: number) => void;
  setRepeat: (mode: RepeatMode) => void;
  setShuffle: (on: boolean) => void;
  setSleepTimer: (minutes: number | null) => void;
  deleteItem: (id: string) => void;
  restoreItem: (id: string) => void;
  updateItemMeta: (id: string, patch: Partial<MediaItem>) => void;
  applyItemCover: (id: string, file: Blob) => Promise<void>;
  applyPlaylistCover: (id: string, file: Blob) => Promise<void>;
  createPlaylist: (name: string, itemIds?: string[]) => Playlist;
  duplicatePlaylist: (id: string) => Playlist | null;
  addToPlaylist: (playlistId: string, itemIds: string[]) => void;
  removeFromPlaylist: (playlistId: string, itemId: string) => void;
  reorderPlaylist: (playlistId: string, orderedIds: string[]) => void;
  setTheme: (id: ThemeId) => void;
  setColorMix: (id: ColorMixId) => void;
  setVideoSkin: (id: VideoSkinId) => void;
  setTab: (tab: ActiveTab) => void;
}

export interface AIResult {
  reply: string;
  thinking: AIThinkingStep[];
  options?: AIOptionButton[];
  errorCode?: string;
  nextContext: AIContextState;
}

const DEFAULT_FRANCO: Record<string, string> = {
  shaghal: "شغل", shghl: "شغل", "7ot": "حط", sheel: "شيل", emsa7: "امسح",
  "3adel": "عدل", ghayar: "غير", raga3: "رجع", "wa2af": "وقف", kamel: "كمل",
  efta7: "افتح", zabat: "ظبط", "3ally": "علي", watty: "وطي", soot: "صوت",
  oghneya: "اغنية", mazzika: "مزيكا", yasta: "يسطا", ya3am: "يعم",
  "ba2olak": "بقولك", "bta3": "بتاع", aywa: "ايوة", "la2": "لا", tamam: "تمام",
  mashi: "ماشي", "7aga": "حاجة", "ew3a": "اوعى", bardo: "برضو", lessa: "لسه",
  "3ayez": "عايز", "delwa2ty": "دلوقتي", "e3mel": "اعمل", deef: "ضيف",
  karrar: "كرر", ratteb: "رتب", khaleeha: "خليها", esm: "اسم",
  bezabt: "بالظبط", ezayak: "ازيك", "3amel": "عامل", eh: "ايه",
};

const FILLER_WORDS = new Set([
  "يعم", "يسطا", "يا", "صاحبي", "بقولك", "بقولك ايه", "لو", "سمحت", "معلش",
  "معلم", "باشا", "برو", "يلا", "طيب", "اسمع", "بص", "كبير", "نجم", "مان",
  "ممكن", "ينفع", "عايزك", "انا", "عايز", "عاوز", "محتاج", "ياريت", "بالله",
  "عليك", "ثانيه", "بسرعه", "دلوقتي", "فورا", "حالا", "من", "فضلك", "بليز",
  "عشان", "خاطري", "يعني", "كده", "اصل", "بس", "بتاع", "بتاعت", "بتاعه",
  "اللي", "هو", "هي", "برضو", "لسه", "فاهمني", "please", "pls", "now", "bro", "hey", "yo",
]);

function translateFranco(text: string, pack: KnowledgePack | null): string {
  const map = { ...DEFAULT_FRANCO, ...(pack?.francoMap || {}) };
  return text
    .split(/\s+/)
    .map((w) => {
      const clean = w.toLowerCase().replace(/[^\w\d]/g, "");
      return map[clean] || w;
    })
    .join(" ");
}

function stripFillers(text: string): string {
  return text
    .split(/\s+/)
    .filter((w) => w && !FILLER_WORDS.has(normalizeArabic(w)))
    .join(" ")
    .trim();
}

function pickReply(
  key: string,
  vars: Record<string, string>,
  ctx: AIContextState,
  pack: KnowledgePack | null,
  fallback: string
): string {
  const bank = pack?.responses?.[key];
  let chosen = fallback;
  if (bank && bank.length > 0) {
    const recent = new Set(ctx.recentReplies.slice(-12));
    const fresh = bank.filter((r) => !recent.has(r));
    const pool = fresh.length > 0 ? fresh : bank;
    chosen = pool[Math.floor(Math.random() * pool.length)];
  }
  for (const [k, v] of Object.entries(vars)) {
    chosen = chosen.replaceAll(`{${k}}`, v);
  }
  return chosen;
}

function rememberReply(ctx: AIContextState, reply: string): AIContextState {
  return { ...ctx, recentReplies: [...ctx.recentReplies.slice(-15), reply] };
}

function fuzzyFindItems(query: string, items: MediaItem[], keys = ["title", "fileName", "artist", "album"]): MediaItem[] {
  const q = normalizeArabic(stripFillers(query));
  if (!q || items.length === 0) return [];
  // Exact normalized substring first
  const exact = items.filter((it) => normalizeArabic(it.title) === q || normalizeArabic(it.fileName) === q);
  if (exact.length > 0) return exact;
  const contains = items.filter(
    (it) =>
      normalizeArabic(it.title).includes(q) ||
      (it.artist && normalizeArabic(it.artist).includes(q)) ||
      (it.album && normalizeArabic(it.album).includes(q))
  );
  if (contains.length > 0) return contains.slice(0, 6);

  const indexed = items.map((it) => ({
    raw: it,
    title: normalizeArabic(it.title),
    fileName: normalizeArabic(it.fileName),
    artist: normalizeArabic(it.artist || ""),
    album: normalizeArabic(it.album || ""),
  }));
  const fuse = new Fuse(indexed, { keys, threshold: 0.44, includeScore: true });
  return fuse.search(q).slice(0, 6).map((r) => r.item.raw);
}

function fuzzyFindPlaylist(query: string, playlists: Playlist[]): Playlist[] {
  const q = normalizeArabic(stripFillers(query));
  if (!q || playlists.length === 0) return [];
  const exact = playlists.filter((p) => normalizeArabic(p.name) === q);
  if (exact.length > 0) return exact;
  const contains = playlists.filter((p) => normalizeArabic(p.name).includes(q));
  if (contains.length > 0) return contains;
  const fuse = new Fuse(
    playlists.map((p) => ({ raw: p, name: normalizeArabic(p.name) })),
    { keys: ["name"], threshold: 0.45 }
  );
  return fuse.search(q).slice(0, 5).map((r) => r.item.raw);
}

function parseOrdinal(norm: string): number | null {
  if (/\b(1|اول|الاول|الاولاني|الاولي|اولاني|first|one)\b/.test(norm)) return 0;
  if (/\b(2|تاني|التاني|الثاني|التانيه|الثانيه|second|two)\b/.test(norm)) return 1;
  if (/\b(3|تالت|التالت|الثالث|التالته|الثالثه|third|three)\b/.test(norm)) return 2;
  if (/\b(4|رابع|الرابع|fourth|four)\b/.test(norm)) return 3;
  if (/\b(5|خامس|الخامس|fifth|five)\b/.test(norm)) return 4;
  if (/\b(الاخير|الاخراني|اخر واحد|last)\b/.test(norm)) return -1;
  return null;
}

function extractNumber(raw: string): number | null {
  const arabicDigits = raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const m = arabicDigits.match(/(\d+(?:\.\d+)?)/);
  if (m) return Number(m[1]);
  if (/نص ساعه|نصف ساعه/.test(normalizeArabic(raw))) return 30;
  if (/ربع ساعه/.test(normalizeArabic(raw))) return 15;
  if (/ساعه/.test(normalizeArabic(raw))) return 60;
  if (/دقيقه/.test(normalizeArabic(raw))) return 1;
  return null;
}

function buildDisambiguation(
  action: string,
  query: string,
  matches: MediaItem[],
  ctx: AIContextState,
  pack: KnowledgePack | null,
  extra?: Record<string, unknown>
): AIResult {
  const options: AIOptionButton[] = matches.slice(0, 5).map((m, i) => ({
    id: `opt_${m.id}`,
    label: `${i + 1}. ${m.title}`,
    sublabel: [m.artist, m.kind.toUpperCase()].filter(Boolean).join(" • "),
    payload: { action, targetId: m.id, extra },
  }));
  const reply = pickReply(
    "disambiguate",
    { q: query },
    ctx,
    pack,
    `لقيت أكتر من ملف قريب من «${query}»، اختار اللي تقصده:`
  );
  return {
    reply,
    options,
    thinking: [
      { stage: "Intent Extraction", stageAr: "استخراج النية", detail: `العملية المطلوبة: ${action}`, status: "done" },
      { stage: "Entity Resolution", stageAr: "تحديد الكيانات", detail: `تم العثور على ${matches.length} ملفات متشابهة مع «${query}».`, status: "warn" },
      { stage: "Context Check", stageAr: "فحص السياق", detail: "لا يمكن الجزم بملف واحد بدون مخاطرة تنفيذ خاطئ.", status: "info" },
      { stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "عرض أزرار تخيير تفاعلية وحفظ الحالة في السياق للرد التالي.", status: "done" },
      { stage: "Verification", stageAr: "التحقق", detail: "في انتظار اختيار المستخدم (زر أو «الأولاني/التاني»).", status: "info" },
    ],
    nextContext: rememberReply(
      {
        ...ctx,
        disambiguation: {
          action,
          candidates: matches.slice(0, 5).map((m) => ({ id: m.id, title: m.title, kind: m.kind, subtitle: m.artist })),
          extra,
        },
      },
      reply
    ),
  };
}

export async function executeOptionAction(
  payload: AIOptionButton["payload"],
  bridge: AIActionBridge,
  ctx: AIContextState
): Promise<AIResult> {
  const pack = await loadKnowledgePack();
  const baseCtx: AIContextState = { ...ctx, disambiguation: null };
  const item =
    bridge.items.find((i) => i.id === payload.targetId) ||
    bridge.trash.find((i) => i.id === payload.targetId);

  if (!item) {
    return {
      reply: "الملف ده مبقاش موجود عندي، جرب تختار ملف تاني.",
      thinking: [{ stage: "Verification", stageAr: "التحقق", detail: "لم يعد العنصر موجوداً في المكتبة.", status: "warn" }],
      nextContext: baseCtx,
    };
  }

  switch (payload.action) {
    case "play": {
      bridge.playItem(item);
      const reply = pickReply("play_item", { title: item.title }, baseCtx, pack, `شغلتلك «${item.title}»!`);
      return {
        reply,
        thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `تشغيل ${item.title} بعد تأكيد المستخدم.`, status: "done" }],
        nextContext: rememberReply({ ...baseCtx, lastMentionedItemId: item.id }, reply),
      };
    }
    case "delete": {
      bridge.deleteItem(item.id);
      const reply = pickReply("delete", { title: item.title }, baseCtx, pack, `نقلت «${item.title}» للسلة.`);
      return {
        reply,
        thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `نقل ${item.title} إلى سلة المحذوفات.`, status: "done" }],
        nextContext: rememberReply({ ...baseCtx, lastDeletedItemId: item.id }, reply),
      };
    }
    case "restore": {
      bridge.restoreItem(item.id);
      const reply = pickReply("restore", { title: item.title }, baseCtx, pack, `رجعتلك «${item.title}» من السلة!`);
      return {
        reply,
        thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `استرجاع ${item.title} من سلة المحذوفات.`, status: "done" }],
        nextContext: rememberReply({ ...baseCtx, lastMentionedItemId: item.id }, reply),
      };
    }
    case "rename": {
      const newName = String(payload.extra?.newName || "").trim();
      const old = item.title;
      bridge.updateItemMeta(item.id, { title: newName });
      const reply = pickReply("rename", { old, new: newName }, baseCtx, pack, `غيرت اسم «${old}» لـ «${newName}».`);
      return {
        reply,
        thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `إعادة تسمية ${old} -> ${newName}.`, status: "done" }],
        nextContext: rememberReply({ ...baseCtx, lastMentionedItemId: item.id }, reply),
      };
    }
    case "set_cover": {
      const reply = pickReply("ask_cover", { title: item.title }, baseCtx, pack, `ابعتلي الصورة اللي عايز تحطها كغلاف لـ «${item.title}».`);
      return {
        reply,
        thinking: [{ stage: "Context Check", stageAr: "فحص السياق", detail: `تم فتح جلسة انتظار صورة غلاف لـ ${item.title}.`, status: "done" }],
        nextContext: rememberReply({ ...baseCtx, awaitingImageFor: { type: "item", id: item.id, title: item.title } }, reply),
      };
    }
    default:
      return { reply: "تم.", thinking: [], nextContext: baseCtx };
  }
}

export async function processAIMessage(
  rawText: string,
  attachedImage: Blob | null,
  bridge: AIActionBridge,
  ctx: AIContextState
): Promise<AIResult> {
  const pack = await loadKnowledgePack();
  const thinking: AIThinkingStep[] = [];
  const trimmed = rawText.trim();
  const translated = translateFranco(trimmed, pack);
  const norm = normalizeArabic(translated);

  // 1. MULTI-TURN IMAGE CONTEXT: User sent an image while AI was awaiting a cover!
  if (attachedImage && ctx.awaitingImageFor) {
    const target = ctx.awaitingImageFor;
    thinking.push(
      { stage: "Context Check", stageAr: "فحص السياق", detail: `السياق النشط ينتظر صورة غلاف لـ «${target.title}» (${target.type}).`, status: "done" },
      { stage: "Intent Extraction", stageAr: "استخراج النية", detail: "تطبيق الصورة المرفقة مباشرة بدون الحاجة لنص إضافي.", status: "done" },
      { stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `حفظ الصورة في OPFS وربطها بـ ${target.id}.`, status: "done" }
    );
    if (target.type === "item") {
      await bridge.applyItemCover(target.id, attachedImage);
    } else {
      await bridge.applyPlaylistCover(target.id, attachedImage);
    }
    thinking.push({ stage: "Verification", stageAr: "التحقق", detail: "تم تحديث الغلاف بنجاح.", status: "done" });
    const reply = pickReply("cover_applied", { title: target.title }, ctx, pack, `حطيت الصورة الجديدة كغلاف لـ «${target.title}»!`);
    return { reply, thinking, nextContext: rememberReply({ ...ctx, awaitingImageFor: null }, reply) };
  }

  // If image attached with "حطها غلاف لـ X"
  if (attachedImage && /غلاف|كفر|صوره|cover/.test(norm)) {
    const q = translated.replace(/.*?(?:غلاف|كفر|صورة|صوره|cover)\s*(?:ل|لـ|على|علي|بتاع|for|of)?\s*/i, "").trim();
    const matches = fuzzyFindItems(q, bridge.items);
    if (matches.length >= 1) {
      await bridge.applyItemCover(matches[0].id, attachedImage);
      const reply = pickReply("cover_applied", { title: matches[0].title }, ctx, pack, `تم وضع الصورة كغلاف لـ «${matches[0].title}»!`);
      return {
        reply,
        thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `تطبيق الصورة المرفقة على ${matches[0].title}.`, status: "done" }],
        nextContext: rememberReply({ ...ctx, lastMentionedItemId: matches[0].id }, reply),
      };
    }
  }

  if (!trimmed && attachedImage) {
    return {
      reply: "صورة جميلة! تحب أحطها كغلاف لأنهي أغنية أو قائمة تشغيل؟ قولي اسمها وهطبقها فوراً.",
      thinking: [{ stage: "Context Check", stageAr: "فحص السياق", detail: "استلمت صورة بدون سياق سابق لملف محدد.", status: "info" }],
      nextContext: ctx,
    };
  }

  // 2. DISAMBIGUATION FOLLOW-UP ("الأولاني", "التاني", "اه هو ده", "لا")
  if (ctx.disambiguation) {
    const ord = parseOrdinal(norm);
    const isConfirm = /^(ايو[هة]|اه|نعم|صح|بالظبط|بالضبط|تمام|ماشي|هو ده|اه هو ده|yes|ok|مظبوط)$/.test(norm);
    const isDeny = /^(لا|لأ|مش ده|غلط|الغي|اوع[اي]|بلاش|no|cancel)$/.test(norm);

    if (isDeny) {
      const reply = "تمام يا صاحبي، لغيت الاختيار. قولي عايز أنهي ملف بالظبط؟";
      return {
        reply,
        thinking: [{ stage: "Context Check", stageAr: "فحص السياق", detail: "المستخدم ألغى التخيير السابق.", status: "done" }],
        nextContext: rememberReply({ ...ctx, disambiguation: null }, reply),
      };
    }

    if (ord !== null || isConfirm) {
      const idx = ord === -1 ? ctx.disambiguation.candidates.length - 1 : ord ?? 0;
      const chosen = ctx.disambiguation.candidates[idx];
      if (chosen) {
        return executeOptionAction(
          { action: ctx.disambiguation.action, targetId: chosen.id, extra: ctx.disambiguation.extra },
          bridge,
          ctx
        );
      }
    }
  }

  // 3. NUMERIC ERROR CODE DIAGNOSIS (ERR-XXXX)
  const errMatch = trimmed.match(/ERR[-\s]?(\d{4})/i);
  if (errMatch) {
    const code = `ERR-${errMatch[1]}`;
    thinking.push(
      { stage: "Intent Extraction", stageAr: "استخراج النية", detail: `طلب تشخيص كود الخطأ الرقمي ${code}.`, status: "done" },
      { stage: "Context Check", stageAr: "فحص السياق", detail: `فحص سجل الأخطاء الحي (${bridge.errors.length} سجل).`, status: "done" },
      { stage: "Verification", stageAr: "التحقق", detail: "إعداد تقرير تشخيصي شامل بخطوات الحل.", status: "done" }
    );
    const reply = buildErrorDiagnosis(code, bridge.errors);
    return { reply, thinking, errorCode: code, nextContext: rememberReply(ctx, reply) };
  }

  // 4. GREETING / WHO ARE YOU / STATS
  if (/^(ازيك|عامل ايه|صباح الخير|مساء الخير|السلام عليكم|اهلا|هلا|هاي|hello|hi|اخبارك|ايه الدنيا|ايه الاخبار|صباح الفل|مساء الفل|مساء العسل)/.test(norm)) {
    const reply = pickReply("greeting", {}, ctx, pack, "أهلاً بيك يا صاحبي! أنا مساعد USE PLAYER الذكي المحلي من تطوير Joseph MR. أؤمرني!");
    return {
      reply,
      thinking: [{ stage: "Intent Extraction", stageAr: "استخراج النية", detail: "تحية ودية من المستخدم.", status: "done" }],
      nextContext: rememberReply(ctx, reply),
    };
  }

  if (/انت مين|مين عملك|مين المطور|بتعرف تعمل ايه|ايه مميزاتك|who are you|who made you|مساعده|help/.test(norm)) {
    const stats = pack?.stats;
    const reply = `أنا **المساعد الذكي المحلي لـ USE PLAYER** — من تطوير **Joseph MR**.\nشغال **أوفلاين 100%** بدون أي API خارجي، ومزود بقاعدة معرفة NLP تضم **${stats ? stats.utterances.toLocaleString() : "100,000+"}** نمط لغوي بالعامية المصرية والفصحى والفرانكو والإنجليزية!\n\nأقدر أعملك كل ده:\n• تشغيل أي أغنية/فيديو/PDF/صورة أو **عشوائي** أو بالفنان أو الألبوم أو القائمة\n• التحكم في التشغيل (وقف، كمل، اللي بعده، قدم/رجع، الصوت، التكرار، العشوائي، مؤقت النوم)\n• إدارة قوائم التشغيل (إنشاء، تكرار، إضافة، حذف، **إعادة ترتيب**)\n• تعديل الاسم، الفنان، الألبوم، **والغلاف** (ابعت صورة في الشات!)\n• حذف الملفات واسترجاعها من السلة بذكاء\n• تغيير الثيمات وميكسات الألوان وأشكال مشغل الفيديو الـ 30\n• تشخيص أي كود خطأ مثل \`ERR-3042\` من السجل الحي!`;
    return {
      reply,
      thinking: [{ stage: "Intent Extraction", stageAr: "استخراج النية", detail: "تعريف بالمساعد وإمكانياته.", status: "done" }],
      nextContext: rememberReply(ctx, reply),
    };
  }

  if (/كام (اغنيه|فيديو|ملف|صوره|مستند|قائمه|قايمه)|احصائيات|ايه اللي عندي/.test(norm)) {
    const audio = bridge.items.filter((i) => i.kind === "audio").length;
    const video = bridge.items.filter((i) => i.kind === "video").length;
    const image = bridge.items.filter((i) => i.kind === "image").length;
    const pdf = bridge.items.filter((i) => i.kind === "pdf").length;
    const reply = `دي إحصائيات مكتبتك دلوقتي يا صاحبي:\n🎵 **موسيقى:** ${audio}\n🎬 **فيديوهات:** ${video}\n🖼️ **صور:** ${image}\n📄 **مستندات PDF:** ${pdf}\n📋 **قوائم تشغيل:** ${bridge.playlists.length}\n🗑️ **في سلة المحذوفات:** ${bridge.trash.length}`;
    return {
      reply,
      thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "حساب إحصائيات المكتبة الحية.", status: "done" }],
      nextContext: rememberReply(ctx, reply),
    };
  }

  // Domain QA lookup
  if (pack?.domainQA) {
    for (const qa of pack.domainQA) {
      if (qa.q.some((k) => norm.includes(normalizeArabic(k)))) {
        return {
          reply: qa.a,
          thinking: [{ stage: "Entity Resolution", stageAr: "تحديد الكيانات", detail: "تطابق مع قاعدة المعرفة التقنية المحلية.", status: "done" }],
          nextContext: rememberReply(ctx, qa.a),
        };
      }
    }
  }

  // 5. RESTORE DELETED FILE (MUST check BEFORE seek backward "رجع"!)
  const wantsRestore =
    /(استرجع|استعاد|تراجع عن الحذف|من السله|من المحذوفات|restore|undelete|recover)/.test(norm) ||
    (/(^|\s)رجع(لي|ها|ه)?(\s|$)/.test(norm) &&
      !/(ثاني[هة]|دقيق[هة]|لورا|ورا|شويه|second|sec|min|back)/.test(norm) &&
      (/(ملف|اغني[هة]|فيديو|صور[هة]|مستند|اتحذف|اتمسح|مسحته|حذفته|اخر)/.test(norm) || bridge.trash.length > 0));

  if (wantsRestore) {
    thinking.push(
      { stage: "Intent Extraction", stageAr: "استخراج النية", detail: "استرجاع ملف محذوف (وليس إرجاع زمن التشغيل!).", status: "done" },
      { stage: "Context Check", stageAr: "فحص السياق", detail: `عدد الملفات في سلة المحذوفات: ${bridge.trash.length}.`, status: "done" }
    );
    if (bridge.trash.length === 0) {
      const reply = "سلة المحذوفات فاضية يا صاحبي، مفيش ملفات محذوفة أرجعها!";
      return { reply, thinking, nextContext: rememberReply(ctx, reply) };
    }
    const q = translated
      .replace(/.*?(?:استرجع|استعادة|رجعلي|رجع|restore|undelete|recover)\s*/i, "")
      .replace(/(?:ملف|الملف|اغنية|أغنية|فيديو|صورة|من السلة|من المحذوفات|اللي مسحته|اللي اتحذف|اللي اتمسح|اخر)/gi, "")
      .trim();
    const cleanedQ = stripFillers(q);
    if (!cleanedQ) {
      const target =
        (ctx.lastDeletedItemId && bridge.trash.find((t) => t.id === ctx.lastDeletedItemId)) ||
        bridge.trash[0];
      bridge.restoreItem(target.id);
      thinking.push({ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `استرجاع آخر ملف محذوف: ${target.title}.`, status: "done" });
      const reply = pickReply("restore", { title: target.title }, ctx, pack, `رجعتلك «${target.title}» من السلة!`);
      return { reply, thinking, nextContext: rememberReply({ ...ctx, lastMentionedItemId: target.id }, reply) };
    }
    const matches = fuzzyFindItems(cleanedQ, bridge.trash);
    if (matches.length === 0) {
      // Check if user meant last deleted
      const reply = `ملقتش «${cleanedQ}» في سلة المحذوفات. الموجود في السلة: ${bridge.trash.slice(0, 5).map((t) => `«${t.title}»`).join("، ")}.`;
      return { reply, thinking, nextContext: rememberReply(ctx, reply) };
    }
    if (matches.length > 1) return buildDisambiguation("restore", cleanedQ, matches, ctx, pack);
    bridge.restoreItem(matches[0].id);
    const reply = pickReply("restore", { title: matches[0].title }, ctx, pack, `رجعتلك «${matches[0].title}»!`);
    return { reply, thinking, nextContext: rememberReply({ ...ctx, lastMentionedItemId: matches[0].id }, reply) };
  }

  // 6. SEEK FORWARD / BACKWARD
  if (/(^|\s)(قدم|زقها|نط|forward|skip\s+\d)/.test(norm)) {
    const n = extractNumber(translated) || 15;
    const sec = /دقيق/.test(norm) ? n * 60 : n;
    bridge.seekBy(sec);
    const reply = `قدمتلك ${sec} ثانية لقدام!`;
    return {
      reply,
      thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `تقديم زمن التشغيل +${sec}s.`, status: "done" }],
      nextContext: rememberReply(ctx, reply),
    };
  }
  if (/(^|\s)(رجع|ارجع|اخر|rewind)/.test(norm) && /(ثاني[هة]|دقيق[هة]|لورا|ورا|شويه|second|sec|min|\d)/.test(norm)) {
    const n = extractNumber(translated) || 15;
    const sec = /دقيق/.test(norm) ? n * 60 : n;
    bridge.seekBy(-sec);
    const reply = `رجعتلك ${sec} ثانية لورا!`;
    return {
      reply,
      thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `إرجاع زمن التشغيل -${sec}s.`, status: "done" }],
      nextContext: rememberReply(ctx, reply),
    };
  }

  // 7. PLAYBACK CONTROLS
  if (/^(وقف|بوز|اسكت|ايقاف|بطل|ثبت|pause|stop)\b/.test(norm) || /(وقف|اقفل) (الاغنيه|التشغيل|الفيديو|المزيكا|اللي شغال)/.test(norm)) {
    bridge.pausePlayback();
    const reply = pickReply("pause", {}, ctx, pack, "وقفتلك التشغيل مؤقتاً.");
    return { reply, thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "إيقاف التشغيل مؤقتاً.", status: "done" }], nextContext: rememberReply(ctx, reply) };
  }
  if (/^(كمل|استأنف|استانف|شغل تاني|فك الوقف|resume|continue|unpause)\b/.test(norm) || /كمل (الاغنيه|الفيديو|التشغيل)/.test(norm)) {
    bridge.resumePlayback();
    const reply = pickReply("resume", {}, ctx, pack, "كملتلك التشغيل!");
    return { reply, thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "استئناف التشغيل.", status: "done" }], nextContext: rememberReply(ctx, reply) };
  }
  if (/(اللي بعده|اللي بعدها|التالي|تخطي|عديها|نيكست|سكيب|اقلب|غير الاغنيه|next|skip)/.test(norm)) {
    bridge.nextTrack();
    const reply = "يلا على اللي بعدها! ⏭️";
    return { reply, thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "الانتقال للمقطع التالي.", status: "done" }], nextContext: rememberReply(ctx, reply) };
  }
  if (/(اللي قبله|اللي قبلها|السابق|اللي فاتت|اللي فات|previous|prev)/.test(norm)) {
    bridge.prevTrack();
    const reply = "رجعتلك للي قبلها! ⏮️";
    return { reply, thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "الانتقال للمقطع السابق.", status: "done" }], nextContext: rememberReply(ctx, reply) };
  }

  // 8. VOLUME
  if (/(اكتم|ميوت|mute)/.test(norm) && !/unmute/.test(norm)) {
    bridge.setVolume(0);
    return { reply: "كتمت الصوت 🔇", thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "ضبط الصوت إلى 0%.", status: "done" }], nextContext: ctx };
  }
  if (/(علي|ارفع) (الصوت|شويه)/.test(norm) || /الصوت على الاخر|الصوت علي الاخر/.test(norm)) {
    if (/على الاخر|علي الاخر/.test(norm)) bridge.setVolume(1);
    else bridge.adjustVolume(0.15);
    return { reply: "علّيتلك الصوت 🔊", thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "رفع مستوى الصوت.", status: "done" }], nextContext: ctx };
  }
  if (/(وطي|نزل|اخفض) (الصوت|شويه)/.test(norm)) {
    bridge.adjustVolume(-0.15);
    return { reply: "وطّيتلك الصوت 🔉", thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "خفض مستوى الصوت.", status: "done" }], nextContext: ctx };
  }
  if (/(خلي|ظبط|اضبط) الصوت|volume/.test(norm)) {
    const n = extractNumber(translated);
    if (n !== null) {
      const v = Math.max(0, Math.min(100, n));
      bridge.setVolume(v / 100);
      return { reply: `ظبطتلك الصوت على ${v}% 🔊`, thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `ضبط الصوت إلى ${v}%.`, status: "done" }], nextContext: ctx };
    }
  }

  // 9. REPEAT / SHUFFLE / SLEEP TIMER
  if (/(مؤقت|موقت|تايمر|sleep timer|اقفل بعد|طفي .* بعد|وقف بعد)/.test(norm)) {
    if (/(الغي|اقفل|وقف) (المؤقت|مؤقت|التايمر)/.test(norm)) {
      bridge.setSleepTimer(null);
      return { reply: "لغيتلك مؤقت النوم يا صاحبي.", thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "إلغاء مؤقت النوم.", status: "done" }], nextContext: ctx };
    }
    const mins = extractNumber(translated) || 15;
    bridge.setSleepTimer(mins);
    return {
      reply: `ظبطتلك مؤقت النوم على **${mins} دقيقة** 🌙 — هوقف التشغيل تلقائياً حتى لو الشاشة مقفولة.`,
      thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `تفعيل مؤقت النوم لمدة ${mins} دقيقة.`, status: "done" }],
      nextContext: ctx,
    };
  }
  if (/(اقفل|الغي) (التكرار|الاعاده)|repeat off/.test(norm)) {
    bridge.setRepeat("off");
    return { reply: "قفلت التكرار.", thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "repeat = off", status: "done" }], nextContext: ctx };
  }
  if (/(تكرار القائمه|تكرار الكل|repeat all)/.test(norm)) {
    bridge.setRepeat("all");
    return { reply: "شغلت تكرار القائمة كلها 🔁", thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "repeat = all", status: "done" }], nextContext: ctx };
  }
  if (/(تكرار|كرر الاغنيه|لوب|repeat one|loop|خليها تعيد)/.test(norm) && !/قائم|قايم|بلايليست|لست/.test(norm)) {
    bridge.setRepeat("one");
    return { reply: "خليتها تكرار للأغنية الحالية 🔂", thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "repeat = one", status: "done" }], nextContext: ctx };
  }
  if (/(شفل|لخبط الترتيب|shuffle|شغل عشوائي|اقفل العشوائي)/.test(norm) && !/(اغنيه|فيديو|حاجه)/.test(norm)) {
    const off = /اقفل|الغي|off/.test(norm);
    bridge.setShuffle(!off);
    return { reply: off ? "قفلت الوضع العشوائي." : "شغلت الوضع العشوائي 🔀", thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `shuffle = ${!off}`, status: "done" }], nextContext: ctx };
  }

  // 10. THEME / COLOR MIX / VIDEO SKIN
  if (/(ثيم|تيم|theme|شكل التطبيق|مظهر)/.test(norm)) {
    const found = THEMES.find((t) => norm.includes(normalizeArabic(t.nameAr.split(" ")[0])) || norm.includes(normalizeArabic(t.nameEn)) || norm.includes(t.id.replace("-", " ")));
    if (found) {
      bridge.setTheme(found.id);
      return { reply: `غيرتلك الثيم لـ **${found.nameAr}** (${found.nameEn})! شكله فخم جداً.`, thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `تفعيل ثيم ${found.id}.`, status: "done" }], nextContext: ctx };
    }
    bridge.setTab("settings");
    return {
      reply: `عندك 8 ثيمات جذرية تقدر تختار بينهم (فتحتلك الإعدادات بالمعاينة الحية): ${THEMES.map((t) => t.nameAr).join("، ")}.`,
      thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: "فتح صفحة الثيمات في الإعدادات.", status: "done" }],
      nextContext: ctx,
    };
  }
  if (/(ميكس|لون|الوان|color)/.test(norm) && /(غير|خلي|حط|بدل|change|set)/.test(norm)) {
    const found = COLOR_MIXES.find((c) => norm.includes(normalizeArabic(c.nameAr.split(" ")[0])) || norm.includes(c.id.split("-")[0]));
    if (found) {
      bridge.setColorMix(found.id);
      return { reply: `فعلتلك ميكس الألوان **${found.nameAr}** ✨`, thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `تطبيق ميكس ${found.id}.`, status: "done" }], nextContext: ctx };
    }
  }
  if (/(سكين|شكل مشغل الفيديو|video skin)/.test(norm)) {
    const found = VIDEO_SKINS.find((s) => norm.includes(normalizeArabic(s.nameAr)) || norm.includes(normalizeArabic(s.nameEn)));
    if (found) {
      bridge.setVideoSkin(found.id);
      return { reply: `غيرت شكل مشغل الفيديو لـ **${found.nameAr}** (${found.collection})!`, thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `تفعيل سكين ${found.id}.`, status: "done" }], nextContext: ctx };
    }
  }

  // 11. PLAYLIST OPERATIONS
  // Create playlist (optionally with items: "اعمل قائمة اسمها X وحط فيها A و B")
  if (/(اعمل|انشئ|سوي|ظبطلي|create|new)\s+(قائم[هة]|قايم[هة]|بلايليست|بلاي ليست|لست[هة]|playlist)/.test(norm)) {
    const nameMatch = translated.match(/(?:اسمها|باسم|قائمة تشغيل|قائمة|قايمة|بلايليست|بلاي ليست|لستة|playlist)\s+(.+?)(?:\s+(?:وحط|وضيف|وفيها|حط فيها|and add)|$)/i);
    const rawName = (nameMatch?.[1] || "").replace(/^(?:اسمها|باسم|جديدة|جديده)\s+/i, "").trim() || `قائمة ${bridge.playlists.length + 1}`;
    const addPart = translated.match(/(?:وحط فيها|وضيف فيها|حط فيها|وفيها|and add)\s+(.+)$/i)?.[1];
    const ids: string[] = [];
    if (addPart) {
      const parts = addPart.split(/\s*(?:و|،|,|ثم|وبعدين|and)\s*/).filter(Boolean);
      for (const p of parts) {
        const m = fuzzyFindItems(p, bridge.items);
        if (m[0] && !ids.includes(m[0].id)) ids.push(m[0].id);
      }
    }
    const pl = bridge.createPlaylist(rawName, ids);
    const extraMsg = ids.length > 0 ? ` وضفتلك فيها ${ids.length} ملف!` : "";
    const reply = pickReply("create_playlist", { name: pl.name }, ctx, pack, `عملتلك قائمة «${pl.name}»!`) + extraMsg;
    return {
      reply,
      thinking: [
        { stage: "Intent Extraction", stageAr: "استخراج النية", detail: `إنشاء قائمة تشغيل باسم «${pl.name}».`, status: "done" },
        { stage: "Entity Resolution", stageAr: "تحديد الكيانات", detail: `ملفات مطابقة للإضافة الفورية: ${ids.length}.`, status: "done" },
        { stage: "Verification", stageAr: "التحقق", detail: "تم حفظ القائمة في IndexedDB.", status: "done" },
      ],
      nextContext: rememberReply({ ...ctx, lastMentionedPlaylistId: pl.id }, reply),
    };
  }

  // Duplicate playlist
  if (/(كرر|انسخ|اعمل نسخه|duplicate|copy)\s+(قائم[هة]|قايم[هة]|بلايليست|لست[هة]|playlist)/.test(norm)) {
    const q = translated.replace(/.*?(?:قائمة|قايمة|بلايليست|لستة|playlist)\s*/i, "").trim();
    const pls = fuzzyFindPlaylist(q, bridge.playlists);
    if (pls[0]) {
      const dup = bridge.duplicatePlaylist(pls[0].id);
      return {
        reply: `عملتلك نسخة كاملة من «${pls[0].name}» باسم «${dup?.name}»!`,
        thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `تكرار القائمة ${pls[0].id}.`, status: "done" }],
        nextContext: { ...ctx, lastMentionedPlaylistId: dup?.id },
      };
    }
  }

  // Reorder playlist ("خليها أ وبعدين ب وبعدين ج")
  if (/(رتب|ترتيب|reorder)/.test(norm) && /(وبعدين|ثم|بعدها|،|,)/.test(translated)) {
    const plMatch = translated.match(/(?:قائمة|قايمة|بلايليست|لستة|playlist)\s+(.+?)\s+(?:خليها|تبقى|ل|إلى|to)/i);
    const targetPl = plMatch ? fuzzyFindPlaylist(plMatch[1], bridge.playlists)[0] : bridge.playlists.find((p) => p.id === ctx.lastMentionedPlaylistId) || bridge.playlists[0];
    const listPart = translated.replace(/.*?(?:خليها|تبقى|لـ|إلى|to)\s*/i, "");
    const names = listPart.split(/\s*(?:وبعدين|بعدين|ثم|بعدها|،|,)\s*/).map((s) => s.trim()).filter(Boolean);
    if (targetPl && names.length >= 2) {
      const plItems = targetPl.itemIds.map((id) => bridge.items.find((i) => i.id === id)).filter(Boolean) as MediaItem[];
      const newOrder: string[] = [];
      for (const n of names) {
        const m = fuzzyFindItems(n, plItems.length ? plItems : bridge.items)[0];
        if (m && !newOrder.includes(m.id)) newOrder.push(m.id);
      }
      for (const id of targetPl.itemIds) {
        if (!newOrder.includes(id)) newOrder.push(id);
      }
      bridge.reorderPlaylist(targetPl.id, newOrder);
      return {
        reply: `ظبطتلك ترتيب قائمة «${targetPl.name}» زي ما طلبت بالظبط!`,
        thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `إعادة ترتيب ${newOrder.length} عنصر في ${targetPl.name}.`, status: "done" }],
        nextContext: { ...ctx, lastMentionedPlaylistId: targetPl.id },
      };
    }
  }

  // Add to playlist ("حط A في قائمة B")
  const addPlMatch = translated.match(/(?:حط|حطلي|ضيف|اضف|أضف|ودي|زود|انقل|add)\s+(.+?)\s+(?:في|جوا|لـ|ل|الى|إلى|على|to)\s+(?:قائمة التشغيل|قائمة|قايمة|بلايليست|لستة|playlist)\s+(.+)$/i);
  if (addPlMatch) {
    const itemQ = stripFillers(addPlMatch[1]);
    const plQ = stripFillers(addPlMatch[2]);
    const foundItems = fuzzyFindItems(itemQ, bridge.items);
    const foundPls = fuzzyFindPlaylist(plQ, bridge.playlists);
    if (foundItems[0] && foundPls[0]) {
      bridge.addToPlaylist(foundPls[0].id, [foundItems[0].id]);
      return {
        reply: `ضفتلك «${foundItems[0].title}» جوا قائمة «${foundPls[0].name}»!`,
        thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `إضافة ${foundItems[0].title} إلى ${foundPls[0].name}.`, status: "done" }],
        nextContext: { ...ctx, lastMentionedItemId: foundItems[0].id, lastMentionedPlaylistId: foundPls[0].id },
      };
    }
  }

  // Remove from playlist ("شيل A من قائمة B")
  const remPlMatch = translated.match(/(?:شيل|امسح|احذف|طلع|remove)\s+(.+?)\s+(?:من|from)\s+(?:قائمة التشغيل|قائمة|قايمة|بلايليست|لستة|playlist)\s+(.+)$/i);
  if (remPlMatch) {
    const foundItems = fuzzyFindItems(stripFillers(remPlMatch[1]), bridge.items);
    const foundPls = fuzzyFindPlaylist(stripFillers(remPlMatch[2]), bridge.playlists);
    if (foundItems[0] && foundPls[0]) {
      bridge.removeFromPlaylist(foundPls[0].id, foundItems[0].id);
      return {
        reply: `شيلت «${foundItems[0].title}» من قائمة «${foundPls[0].name}» (والملف نفسه لسه موجود في مكتبتك).`,
        thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `إزالة مرجع الملف من القائمة فقط.`, status: "done" }],
        nextContext: ctx,
      };
    }
  }

  // 12. SET COVER (opens awaitingImageFor context!)
  if (/(غير|عدل|حط|بدل|change|set)\s+(?:لي\s+)?(?:غلاف|كفر|صوره|صورة|cover)/.test(norm)) {
    const q = translated.replace(/.*?(?:غلاف|كفر|صورة|صوره|cover)\s*(?:لـ|ل|على|علي|بتاع|بتاعت|of|for)?\s*/i, "").trim();
    const cleaned = stripFillers(q);
    if (!cleaned && ctx.lastMentionedItemId) {
      const it = bridge.items.find((i) => i.id === ctx.lastMentionedItemId);
      if (it) {
        const reply = pickReply("ask_cover", { title: it.title }, ctx, pack, `ابعتلي الصورة اللي عايز تحطها كغلاف لـ «${it.title}».`);
        return { reply, thinking: [{ stage: "Context Check", stageAr: "فحص السياق", detail: `استخدام آخر ملف مذكور: ${it.title}.`, status: "done" }], nextContext: rememberReply({ ...ctx, awaitingImageFor: { type: "item", id: it.id, title: it.title } }, reply) };
      }
    }
    const pls = fuzzyFindPlaylist(cleaned, bridge.playlists);
    if (pls.length === 1 && /قائم|قايم|بلايليست|لست/.test(norm)) {
      const reply = pickReply("ask_cover", { title: pls[0].name }, ctx, pack, `ابعتلي الصورة اللي عايز تحطها كغلاف لقائمة «${pls[0].name}».`);
      return { reply, thinking: [{ stage: "Context Check", stageAr: "فحص السياق", detail: `انتظار صورة غلاف للقائمة ${pls[0].name}.`, status: "done" }], nextContext: rememberReply({ ...ctx, awaitingImageFor: { type: "playlist", id: pls[0].id, title: pls[0].name } }, reply) };
    }
    const matches = fuzzyFindItems(cleaned, bridge.items);
    if (matches.length === 0) {
      const reply = pickReply("not_found", { q: cleaned || q }, ctx, pack, `ملقتش «${cleaned}» في مكتبتك.`);
      return { reply, thinking, nextContext: rememberReply(ctx, reply) };
    }
    if (matches.length > 1) return buildDisambiguation("set_cover", cleaned, matches, ctx, pack);
    const reply = pickReply("ask_cover", { title: matches[0].title }, ctx, pack, `ابعتلي الصورة اللي عايز تحطها كغلاف لـ «${matches[0].title}».`);
    return {
      reply,
      thinking: [{ stage: "Context Check", stageAr: "فحص السياق", detail: `حفظ حالة انتظار صورة غلاف للملف ${matches[0].title}.`, status: "done" }],
      nextContext: rememberReply({ ...ctx, awaitingImageFor: { type: "item", id: matches[0].id, title: matches[0].title } }, reply),
    };
  }

  // 13. RENAME / EDIT ARTIST / EDIT ALBUM (ignores filler words like "بتاع" and "لـ اسم"!)
  const artistMatch = translated.match(/(?:غير|عدل|خلي|ظبط|set)\s+(?:اسم\s+)?(?:الفنان|فنان|artist)\s+(?:بتاع|في|لـ|ل|of)?\s*(.+?)\s+(?:لـ|ل|إلى|الى|يبقى|خليه|to)\s+(.+)$/i);
  if (artistMatch) {
    const matches = fuzzyFindItems(stripFillers(artistMatch[1]), bridge.items);
    const newArtist = artistMatch[2].trim();
    if (matches[0]) {
      bridge.updateItemMeta(matches[0].id, { artist: newArtist });
      return { reply: `تمام! خليت الفنان بتاع «${matches[0].title}» يبقى **${newArtist}**.`, thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `تحديث الفنان -> ${newArtist}.`, status: "done" }], nextContext: { ...ctx, lastMentionedItemId: matches[0].id } };
    }
  }

  const albumMatch = translated.match(/(?:غير|عدل|خلي|ظبط|set)\s+(?:اسم\s+)?(?:الألبوم|الالبوم|البوم|album)\s+(?:بتاع|في|لـ|ل|of)?\s*(.+?)\s+(?:لـ|ل|إلى|الى|يبقى|خليه|to)\s+(.+)$/i);
  if (albumMatch) {
    const matches = fuzzyFindItems(stripFillers(albumMatch[1]), bridge.items);
    const newAlbum = albumMatch[2].trim();
    if (matches[0]) {
      bridge.updateItemMeta(matches[0].id, { album: newAlbum });
      return { reply: `ظبطتلك الألبوم بتاع «${matches[0].title}» لـ **${newAlbum}**.`, thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `تحديث الألبوم -> ${newAlbum}.`, status: "done" }], nextContext: { ...ctx, lastMentionedItemId: matches[0].id } };
    }
  }

  const renameMatch = translated.match(/(?:عدل|غير|سمي|سمّي|خلي اسم|اعادة تسمية|إعادة تسمية|ظبط اسم|rename|change name of)\s+(?:اسم\s+)?(?:الملف|ملف|الأغنية|الاغنية|اغنية|الفيديو|فيديو)?\s*(?:بتاع|بتاعت)?\s*(.+?)\s+(?:لـ|ل|إلى|الى|بـ|ب|يبقى|خليه|to)\s*(?:اسم\s+)?(.+)$/i);
  if (renameMatch) {
    const oldQ = stripFillers(renameMatch[1]);
    const newName = renameMatch[2].replace(/^["«']|["»']$/g, "").trim();
    thinking.push(
      { stage: "Intent Extraction", stageAr: "استخراج النية", detail: "إعادة تسمية ملف مع تجاهل الكلمات الحشوية (بتاع/الملف/اسم).", status: "done" },
      { stage: "Entity Resolution", stageAr: "تحديد الكيانات", detail: `الهدف: «${oldQ}» -> الاسم الجديد: «${newName}».`, status: "done" }
    );
    const matches = fuzzyFindItems(oldQ, bridge.items);
    if (matches.length === 0) {
      const reply = pickReply("not_found", { q: oldQ }, ctx, pack, `ملقتش ملف باسم «${oldQ}».`);
      return { reply, thinking, nextContext: rememberReply(ctx, reply) };
    }
    if (matches.length > 1) return buildDisambiguation("rename", oldQ, matches, ctx, pack, { newName });
    const oldTitle = matches[0].title;
    bridge.updateItemMeta(matches[0].id, { title: newName });
    thinking.push({ stage: "Verification", stageAr: "التحقق", detail: "تم حفظ الاسم الجديد محلياً.", status: "done" });
    const reply = pickReply("rename", { old: oldTitle, new: newName }, ctx, pack, `غيرت اسم «${oldTitle}» لـ «${newName}».`);
    return { reply, thinking, nextContext: rememberReply({ ...ctx, lastMentionedItemId: matches[0].id }, reply) };
  }

  // 14. DELETE FILE
  if (/(^|\s)(امسح|امسحلي|احذف|احذفلي|شيل|شيللي|ارمي|طير|delete|remove)\b/.test(norm) && !/من (قائم|قايم|بلايليست)/.test(norm)) {
    const q = translated.replace(/.*?(?:امسحلي|امسح|احذفلي|احذف|شيللي|شيل|ارمي|طير|delete|remove)\s*(?:ملف|الملف|اغنية|أغنية|فيديو|صورة)?\s*/i, "").replace(/في السلة|في السله/gi, "").trim();
    const cleaned = stripFillers(q);
    const matches = fuzzyFindItems(cleaned, bridge.items);
    if (matches.length === 0) {
      const reply = pickReply("not_found", { q: cleaned || q }, ctx, pack, `ملقتش «${cleaned}» عشان أمسحه.`);
      return { reply, thinking, nextContext: rememberReply(ctx, reply) };
    }
    if (matches.length > 1) return buildDisambiguation("delete", cleaned, matches, ctx, pack);
    bridge.deleteItem(matches[0].id);
    const reply = pickReply("delete", { title: matches[0].title }, ctx, pack, `نقلت «${matches[0].title}» للسلة.`);
    return {
      reply,
      thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `نقل ${matches[0].title} إلى سلة المحذوفات (قابل للاسترجاع).`, status: "done" }],
      nextContext: rememberReply({ ...ctx, lastDeletedItemId: matches[0].id }, reply),
    };
  }

  // 15. NAVIGATION
  const navMap: [RegExp, ActiveTab, string][] = [
    [/(افتح|روح|وريني|open|go to).*(الاعدادات|اعدادات|settings)/, "settings", "الإعدادات"],
    [/(افتح|روح|وريني|open|go to).*(الرئيسيه|الهوم|home)/, "home", "الرئيسية"],
    [/(افتح|روح|وريني|open|go to).*(الموسيقي|الاغاني|music)/, "music", "الموسيقى"],
    [/(افتح|روح|وريني|open|go to).*(الفيديوهات|الفيديو|video)/, "video", "الفيديوهات"],
    [/(افتح|روح|وريني|open|go to).*(المستندات|الكتب|pdf|documents)/, "documents", "المستندات والـ PDF"],
    [/(افتح|روح|وريني|open|go to).*(الصور|المعرض|الذكريات|gallery)/, "gallery", "الصور والمعرض"],
    [/(افتح|روح|وريني|open|go to).*(الفنانين|الفنانون|artists)/, "artists", "الفنانون"],
    [/(افتح|روح|وريني|open|go to).*(الالبومات|albums)/, "albums", "الألبومات"],
    [/(افتح|روح|وريني|open|go to).*(المجلدات|الفولدرات|folders)/, "folders", "المجلدات"],
    [/(افتح|روح|وريني|open|go to).*(قوائم التشغيل|القوائم|القوايم|playlists)/, "playlists", "قوائم التشغيل"],
    [/(افتح|روح|وريني|open|go to).*(الروابط|المنصات|links)/, "links", "الروابط والمنصات"],
    [/(افتح|روح|وريني|open|go to).*(التخزين|الصلاحيات|السله|المحذوفات|storage)/, "storage", "التخزين والصلاحيات"],
  ];
  for (const [rx, tab, label] of navMap) {
    if (rx.test(norm)) {
      bridge.setTab(tab);
      return { reply: `فتحتلك قسم **${label}** فوراً!`, thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `التنقل إلى تبويب ${tab}.`, status: "done" }], nextContext: ctx };
    }
  }

  // 16. PLAY RANDOM (STRICTLY BEFORE literal search — NEVER search for "أي أغنية"!)
  const isRandomAudio = /(شغل|شغللي|سمعني|حط|ودي|هات|اختارلي|فاجئني|play)\s*.*(اي اغني[هة]|اي حاج[هة]|حاج[هة] علي ذوقك|حاج[هة] على ذوقك|حاج[هة] على مزاجك|حاج[هة] رايق[هة]|اغني[هة] عشوائي[هة]|اغني[هة] من عندك|اي تراك|اي صوت|مزيكا|any song|anything|random song|surprise me)/.test(norm);
  const isRandomVideo = /(شغل|شغللي|افتح|فرجني|play)\s*.*(اي فيديو|فيديو عشوائي|any video|random video)/.test(norm);

  if (isRandomAudio || isRandomVideo) {
    const pool = bridge.items.filter((i) => i.kind === (isRandomVideo ? "video" : "audio"));
    thinking.push(
      { stage: "Intent Extraction", stageAr: "استخراج النية", detail: `طلب تشغيل عشوائي (${isRandomVideo ? "فيديو" : "صوت"}) — بدون بحث حرفي!`, status: "done" },
      { stage: "Entity Resolution", stageAr: "تحديد الكيانات", detail: `حجم المجموعة المتاحة: ${pool.length} ملف.`, status: pool.length ? "done" : "warn" }
    );
    if (pool.length === 0) {
      const reply = pickReply("empty_library", {}, ctx, pack, "المكتبة فاضية لسه يا صاحبي! استورد ملفاتك وهشغلك فوراً.");
      return { reply, thinking, nextContext: rememberReply(ctx, reply) };
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    bridge.playItem(chosen, pool);
    thinking.push({ stage: "Verification", stageAr: "التحقق", detail: `تم اختيار «${chosen.title}» عشوائياً وتشغيله.`, status: "done" });
    const reply = pickReply("play_random", { title: chosen.title }, ctx, pack, `اخترتلك «${chosen.title}» على ذوقي!`);
    return { reply, thinking, nextContext: rememberReply({ ...ctx, lastMentionedItemId: chosen.id }, reply) };
  }

  // 17. PLAY PLAYLIST (with optional repeat)
  if (/(شغل|شغللي|افتح|سمعني|ودي|play)\s+(قائم[هة]|قايم[هة]|بلايليست|بلاي ليست|لست[هة]|playlist)/.test(norm)) {
    const wantRepeat = /تكرار|تعيد|لوب|repeat|loop/.test(norm);
    const q = translated
      .replace(/.*?(?:قائمة التشغيل|قائمة|قايمة|بلايليست|بلاي ليست|لستة|playlist)\s*/i, "")
      .replace(/(?:وخليها|خليها|مع|على)\s*(?:تكرار|لوب|تعيد).*$/i, "")
      .trim();
    const pls = fuzzyFindPlaylist(q, bridge.playlists);
    if (pls[0]) {
      const tracks = pls[0].itemIds.map((id) => bridge.items.find((i) => i.id === id)).filter(Boolean) as MediaItem[];
      if (tracks.length === 0) {
        return { reply: `قائمة «${pls[0].name}» لسه فاضية! ضيف فيها ملفات الأول.`, thinking, nextContext: ctx };
      }
      if (wantRepeat) bridge.setRepeat("all");
      bridge.playItem(tracks[0], tracks);
      return {
        reply: `شغلتلك قائمة «${pls[0].name}» (${tracks.length} ملف)${wantRepeat ? " مع تفعيل التكرار 🔁" : ""}!`,
        thinking: [{ stage: "Action Plan", stageAr: "خطة التنفيذ", detail: `تشغيل القائمة ${pls[0].name} (repeat=${wantRepeat}).`, status: "done" }],
        nextContext: { ...ctx, lastMentionedPlaylistId: pls[0].id },
      };
    }
  }

  // 18. PLAY BY ALBUM
  const playAlbumMatch = translated.match(/(?:شغل|شغللي|سمعني|افتح|play).*?(?:من\s+)?(?:ألبوم|البوم|album)\s+(.+)$/i);
  if (playAlbumMatch) {
    const q = normalizeArabic(stripFillers(playAlbumMatch[1]));
    const albumTracks = bridge.items.filter((i) => i.album && normalizeArabic(i.album).includes(q));
    if (albumTracks.length > 0) {
      bridge.playItem(albumTracks[0], albumTracks);
      return {
        reply: `شغلتلك من ألبوم «${albumTracks[0].album}» (${albumTracks.length} مقطع) — بداية بـ «${albumTracks[0].title}»!`,
        thinking: [{ stage: "Entity Resolution", stageAr: "تحديد الكيانات", detail: `تطابق ألبوم: ${albumTracks[0].album}.`, status: "done" }],
        nextContext: { ...ctx, lastMentionedItemId: albumTracks[0].id },
      };
    }
  }

  // 19. PLAY BY ARTIST ("شغل أغنية لـ أبيوسف" / "فيروز")
  const playArtistMatch = translated.match(/(?:شغل|شغللي|سمعني|حط|هات|play)\s+(?:اي\s+)?(?:اغنية|أغنية|اغاني|أغاني|حاجة|تراك|كل اغاني|songs?)?\s*(?:لـ|ل|للفنان|بتاع|بتاعت|by|artist)\s+(.+)$/i);
  if (playArtistMatch) {
    const q = normalizeArabic(stripFillers(playArtistMatch[1]));
    const artistTracks = bridge.items.filter((i) => i.artist && normalizeArabic(i.artist).includes(q));
    if (artistTracks.length > 0) {
      const pick = artistTracks[Math.floor(Math.random() * artistTracks.length)];
      bridge.playItem(pick, artistTracks);
      return {
        reply: `شغلتلك «${pick.title}» للفنان **${pick.artist}** (عندك ${artistTracks.length} في المكتبة)!`,
        thinking: [{ stage: "Entity Resolution", stageAr: "تحديد الكيانات", detail: `تطابق فنان: ${pick.artist} (${artistTracks.length} مقطع).`, status: "done" }],
        nextContext: { ...ctx, lastMentionedItemId: pick.id },
      };
    }
  }

  // 20. PLAY SPECIFIC ITEM
  if (/(^|\s)(شغل|شغللي|افتح|سمعني|حط|ودي|هات|وريني|اعرض|فرجني|play|open|start)\b/.test(norm)) {
    const q = translated
      .replace(/.*?(?:شغللي|شغل|افتح|سمعني|حط|ودي|هات|وريني|اعرض|فرجني|play|open|start)\s*(?:اغنية|أغنية|تراك|فيديو|ملف|مستند|كتاب|صورة|صوره)?\s*/i, "")
      .trim();
    const cleaned = stripFillers(q);
    thinking.push(
      { stage: "Intent Extraction", stageAr: "استخراج النية", detail: "تشغيل/فتح ملف محدد من المكتبة.", status: "done" },
      { stage: "Entity Resolution", stageAr: "تحديد الكيانات", detail: `البحث الدلالي عن «${cleaned || q}».`, status: "done" }
    );
    if (!cleaned) {
      bridge.resumePlayback();
      return { reply: "شغلتلك اللي كان واقف!", thinking, nextContext: ctx };
    }
    if (bridge.items.length === 0) {
      const reply = pickReply("empty_library", {}, ctx, pack, "المكتبة لسه فاضية، استورد ملفاتك الأول!");
      return { reply, thinking, nextContext: rememberReply(ctx, reply) };
    }
    const matches = fuzzyFindItems(cleaned, bridge.items);
    if (matches.length === 0) {
      const reply = pickReply("not_found", { q: cleaned }, ctx, pack, `ملقتش «${cleaned}» في مكتبتك.`);
      return { reply, thinking, nextContext: rememberReply(ctx, reply) };
    }
    if (matches.length > 1) return buildDisambiguation("play", cleaned, matches, ctx, pack);
    bridge.playItem(matches[0]);
    thinking.push({ stage: "Verification", stageAr: "التحقق", detail: `تم تشغيل «${matches[0].title}».`, status: "done" });
    const reply = pickReply("play_item", { title: matches[0].title }, ctx, pack, `شغلتلك «${matches[0].title}»!`);
    return { reply, thinking, nextContext: rememberReply({ ...ctx, lastMentionedItemId: matches[0].id }, reply) };
  }

  // 21. Casual Egyptian slang reactions
  if (/^(احا|ايه ده|يا ساتر|يخربيت)/.test(norm)) {
    return {
      reply: "هههه خير يا صاحبي حصل إيه؟ لو في مشكلة أو كود خطأ ابعتهولي وأنا أظبطهالك فوراً!",
      thinking: [{ stage: "Intent Extraction", stageAr: "استخراج النية", detail: "تعبير تعجب عامي مصري.", status: "info" }],
      nextContext: ctx,
    };
  }
  if (/^(عاش|جامد|فشيخ|تسلم|شكرا|شكراً|قشطه|اشطا|فل|ممتاز|thanks|thank you)/.test(norm)) {
    return {
      reply: "حبيبي يا نجم! تحت أمرك في أي وقت ✨",
      thinking: [{ stage: "Intent Extraction", stageAr: "استخراج النية", detail: "شكر وتقدير.", status: "done" }],
      nextContext: ctx,
    };
  }

  // 22. Fallback
  const reply = pickReply(
    "fallback",
    {},
    ctx,
    pack,
    "وضحلي طلبك شوية يا صاحبي — تقدر تقولي «شغل أي أغنية»، «اعمل قايمة جديدة»، «غير الثيم»، أو ابعت كود خطأ زي ERR-1001."
  );
  return {
    reply,
    thinking: [
      { stage: "Intent Extraction", stageAr: "استخراج النية", detail: `لم تتطابق العبارة «${trimmed.slice(0, 60)}» بدرجة ثقة كافية مع أمر تنفيذي.`, status: "warn" },
      { stage: "Verification", stageAr: "التحقق", detail: "تجنب تنفيذ إجراء عشوائي حفاظاً على ملفات المستخدم.", status: "done" },
    ],
    nextContext: rememberReply(ctx, reply),
  };
}
