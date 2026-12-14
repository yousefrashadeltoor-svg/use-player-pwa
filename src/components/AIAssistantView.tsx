"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Image as ImageIcon,
  Brain,
  ChevronDown,
  Trash2,
  Sparkles,
  X,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Info,
  Maximize2,
  Bot,
} from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import {
  executeOptionAction,
  getKnowledgePackStats,
  loadKnowledgePack,
  processAIMessage,
  type AIActionBridge,
} from "@/lib/ai-engine";
import { assetPath, cn, uid } from "@/lib/utils";
import type { AIChatMessage, AIOptionButton } from "@/lib/types";

const SUGGESTIONS = [
  "شغل أي أغنية على ذوقك",
  "عندي كام ملف في المكتبة؟",
  "اعمل قائمة اسمها رايقة",
  "غير الثيم لسايبر",
  "ظبط مؤقت النوم 15 دقيقة",
  "اشرح الخطأ ERR-3042",
];

function useAIBridge(): AIActionBridge {
  const s = usePlayerStore();
  return {
    items: s.items,
    trash: s.trash,
    playlists: s.playlists,
    errors: s.errors,
    currentAudioId: s.currentAudioId,
    playItem: (item, queue) => s.openMedia(item, queue),
    pausePlayback: () => {
      s.setAudioPlaying(false);
      s.setVideoPlaying(false);
    },
    resumePlayback: () => s.setAudioPlaying(true),
    nextTrack: () => s.nextAudio(),
    prevTrack: () => s.prevAudio(),
    seekBy: (delta) => s.requestAudioSeek(Math.max(0, s.audioTime + delta)),
    setVolume: (v) => s.setAudioVolume(v),
    adjustVolume: (d) => s.setAudioVolume(Math.max(0, Math.min(1, s.audioVolume + d))),
    setRepeat: (m) => s.setRepeatMode(m),
    setShuffle: (on) => s.setShuffle(on),
    setSleepTimer: (m) => s.setSleepTimer(m),
    deleteItem: (id) => { void s.softDeleteItem(id); },
    restoreItem: (id) => { void s.restoreItem(id); },
    updateItemMeta: (id, patch) => { void s.updateItemMeta(id, patch); },
    applyItemCover: (id, blob) => s.applyItemCover(id, blob),
    applyPlaylistCover: (id, blob) => s.applyPlaylistCover(id, blob),
    createPlaylist: (name, ids) => s.createPlaylist(name, ids),
    duplicatePlaylist: (id) => s.duplicatePlaylist(id),
    addToPlaylist: (pid, ids) => { void s.addToPlaylist(pid, ids); },
    removeFromPlaylist: (pid, iid) => { void s.removeFromPlaylist(pid, iid); },
    reorderPlaylist: (pid, ids) => { void s.reorderPlaylist(pid, ids); },
    setTheme: (id) => { void s.updateSettings({ theme: id }); },
    setColorMix: (id) => { void s.updateSettings({ colorMix: id }); },
    setVideoSkin: (id) => { void s.updateSettings({ videoSkin: id }); },
    setTab: (tab) => s.setTab(tab),
  };
}

function ThinkingBlock({ msg }: { msg: AIChatMessage }) {
  const [open, setOpen] = useState(false);
  if (!msg.thinking || msg.thinking.length === 0) return null;
  return (
    <div className="mb-2 rounded-xl bg-black/30 border border-white/10 overflow-hidden text-xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-1.5 text-sky-300 hover:bg-white/5 transition"
      >
        <span className="flex items-center gap-1.5 font-semibold">
          <Brain className="w-3.5 h-3.5" /> خطوات التفكير التحليلي ({msg.thinking.length})
        </span>
        <ChevronDown className={cn("w-3.5 h-3.5 transition", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-3 pb-2.5 pt-1 space-y-1.5 border-t border-white/10"
          >
            {msg.thinking.map((st, i) => (
              <div key={i} className="flex items-start gap-2 text-[11px] text-white/80">
                {st.status === "done" ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                ) : st.status === "warn" ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <span className="font-bold text-white">{st.stageAr}: </span>
                  <span>{st.detail}</span>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FormattedText({ text }: { text: string }) {
  return (
    <div className="whitespace-pre-wrap leading-relaxed text-sm">
      {text.split("\n").map((line, i) => {
        if (line.startsWith("### ")) {
          return <h4 key={i} className="font-extrabold text-sm text-sky-200 mb-1">{line.slice(4)}</h4>;
        }
        const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
        return (
          <p key={i} className={line.trim() === "" ? "h-2" : ""}>
            {parts.map((p, j) => {
              if (p.startsWith("**") && p.endsWith("**")) return <strong key={j} className="font-bold text-white">{p.slice(2, -2)}</strong>;
              if (p.startsWith("`") && p.endsWith("`")) return <code key={j} className="px-1.5 py-0.5 rounded bg-black/40 text-cyan-300 text-xs font-mono">{p.slice(1, -1)}</code>;
              return <React.Fragment key={j}>{p}</React.Fragment>;
            })}
          </p>
        );
      })}
    </div>
  );
}

function ChatCore({ compact = false }: { compact?: boolean }) {
  const messages = usePlayerStore((s) => s.chatMessages);
  const aiContext = usePlayerStore((s) => s.aiContext);
  const settings = usePlayerStore((s) => s.settings);
  const pendingPrompt = usePlayerStore((s) => s.pendingAIPrompt);
  const setPendingPrompt = usePlayerStore((s) => s.setPendingAIPrompt);
  const appendMsg = usePlayerStore((s) => s.appendChatMessage);
  const setAIContext = usePlayerStore((s) => s.setAIContext);
  const clearChat = usePlayerStore((s) => s.clearChat);
  const updateSettings = usePlayerStore((s) => s.updateSettings);

  const bridge = useAIBridge();
  const [input, setInput] = useState("");
  const [thinkingOn, setThinkingOn] = useState(settings.aiThinkingDefault);
  const [busy, setBusy] = useState(false);
  const [attached, setAttached] = useState<{ file: File; url: string } | null>(null);
  const [kbStats, setKbStats] = useState(getKnowledgePackStats());
  const imgRef = useRef<HTMLInputElement>(null);
  const bgRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadKnowledgePack().then((p) => {
      if (p) setKbStats(p.stats);
    });
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, busy]);

  const send = useCallback(
    async (textOverride?: string) => {
      const txt = (textOverride ?? input).trim();
      const img = attached;
      if (!txt && !img) return;
      setInput("");
      setAttached(null);

      await appendMsg({
        id: uid("msg"),
        role: "user",
        text: txt || "📷 [صورة مرفقة]",
        imageUrl: img?.url,
        timestamp: Date.now(),
      });

      setBusy(true);
      if (thinkingOn) await new Promise((r) => setTimeout(r, 320));
      try {
        const res = await processAIMessage(txt, img?.file || null, bridge, usePlayerStore.getState().aiContext);
        setAIContext(res.nextContext);
        await appendMsg({
          id: uid("msg"),
          role: "assistant",
          text: res.reply,
          thinking: thinkingOn ? res.thinking : undefined,
          options: res.options,
          errorCode: res.errorCode,
          timestamp: Date.now(),
        });
      } finally {
        setBusy(false);
      }
    },
    [input, attached, appendMsg, thinkingOn, bridge, setAIContext]
  );

  // Auto-run pending prompt (e.g. "Send error to AI")
  useEffect(() => {
    if (pendingPrompt && !compact) {
      const p = pendingPrompt;
      setPendingPrompt(null);
      send(p);
    }
  }, [pendingPrompt, compact, setPendingPrompt, send]);

  const handleOption = async (opt: AIOptionButton) => {
    await appendMsg({ id: uid("msg"), role: "user", text: opt.label, timestamp: Date.now() });
    const res = await executeOptionAction(opt.payload, bridge, usePlayerStore.getState().aiContext);
    setAIContext(res.nextContext);
    await appendMsg({
      id: uid("msg"),
      role: "assistant",
      text: res.reply,
      thinking: thinkingOn ? res.thinking : undefined,
      timestamp: Date.now(),
    });
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header matching Polar.ai ChatCard */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/15">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-full bg-sky-400/20 border border-sky-300/40 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-sky-300" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-white/75 truncate">أهلاً يا {settings.userName}!</p>
            <p className="text-[10px] text-emerald-300 font-semibold truncate">
              USE AI Local • {kbStats ? `${(kbStats.utterances / 1000).toFixed(0)}K نمط • أوفلاين 100%` : "جاري تحميل المحرك..."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setThinkingOn((v) => !v)}
            className={cn(
              "px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition",
              thinkingOn ? "bg-sky-400 text-black" : "bg-white/10 text-white/80 hover:bg-white/20"
            )}
            title="وضع التفكير التحليلي"
          >
            <Brain className="w-3 h-3" /> Thinking
          </button>
          {messages.length > 0 && (
            <button type="button" onClick={clearChat} className="p-1.5 rounded-full text-white/60 hover:bg-white/10 hover:text-white" title="مسح المحادثة">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto scrollbar-thin py-3 space-y-3 min-h-0">
        {messages.length === 0 ? (
          <div className="py-6 space-y-4">
            <h2 className={cn("font-extrabold text-white", compact ? "text-base" : "text-2xl")}>
              أقدر أساعدك في إيه النهاردة؟
            </h2>
            <p className="text-xs text-white/70 leading-relaxed">
              كلمني بالعامية المصرية، الفصحى، الإنجليزي أو الفرانكو — بشغل ملفاتك، برتب قوائمك، بغير الأغلفة والثيمات، وبشخص أكواد الأخطاء أوفلاين بالكامل.
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs text-white/90 transition"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn("flex flex-col max-w-[92%]", m.role === "user" ? "mr-auto items-end" : "ml-auto items-start")}
            >
              <div
                className={cn(
                  "rounded-2xl px-3.5 py-2.5 text-white shadow",
                  m.role === "user"
                    ? "bg-gradient-to-br from-violet-500/80 to-cyan-500/70 rounded-bl-sm"
                    : "bg-white/12 backdrop-blur-md border border-white/15 rounded-br-sm"
                )}
              >
                {m.role === "assistant" && <ThinkingBlock msg={m} />}
                {m.imageUrl && (
                  <img src={m.imageUrl} alt="مرفق" className="w-36 h-36 object-cover rounded-xl mb-2 border border-white/20" />
                )}
                <FormattedText text={m.text} />
                {m.options && m.options.length > 0 && (
                  <div className="mt-2.5 flex flex-col gap-1.5">
                    {m.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleOption(opt)}
                        className="w-full text-right px-3 py-2 rounded-xl bg-white/15 hover:bg-white hover:text-black transition flex items-center justify-between gap-2 text-xs font-semibold"
                      >
                        <span className="truncate">{opt.label}</span>
                        {opt.sublabel && <span className="text-[10px] opacity-70 shrink-0">{opt.sublabel}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ))
        )}

        {busy && (
          <div className="flex items-center gap-2 text-xs text-sky-200 px-3 py-2 rounded-2xl bg-white/10 w-fit">
            <Brain className="w-3.5 h-3.5 animate-pulse" />
            <span>{thinkingOn ? "جاري التحليل والتفكير خطوة بخطوة..." : "جاري التنفيذ..."}</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Awaiting image banner */}
      {aiContext.awaitingImageFor && (
        <div className="mb-2 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-200 text-xs flex items-center justify-between">
          <span>في انتظار صورة الغلاف لـ «{aiContext.awaitingImageFor.title}»</span>
          <button type="button" onClick={() => setAIContext({ ...aiContext, awaitingImageFor: null })}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* Attached image preview */}
      {attached && (
        <div className="mb-2 flex items-center gap-2 p-1.5 rounded-xl bg-white/10 w-fit">
          <img src={attached.url} alt="" className="w-10 h-10 rounded-lg object-cover" />
          <span className="text-xs text-white/80 max-w-[140px] truncate">{attached.file.name}</span>
          <button type="button" onClick={() => setAttached(null)} className="text-white/70 hover:text-white"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* Polar.ai literal rounded-full input + controls */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="space-y-1.5"
      >
        <div className="flex items-center gap-2 bg-white/12 backdrop-blur-md border border-white/20 rounded-full px-3 py-1.5 focus-within:ring-1 focus-within:ring-white/40">
          <button
            type="button"
            onClick={() => imgRef.current?.click()}
            className="p-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/10"
            title="إرفاق صورة (للغلاف)"
          >
            <ImageIcon className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={aiContext.awaitingImageFor ? "ارفع الصورة أو اكتب تعليقاً..." : "اكتب أي أمر بالعامية أو الفرانكو..."}
            className="flex-1 bg-transparent border-0 text-sm text-white placeholder:text-white/50 focus:outline-none min-w-0"
          />
          <button
            type="submit"
            disabled={busy || (!input.trim() && !attached)}
            className="p-2 rounded-full bg-white text-black disabled:opacity-40 hover:scale-105 transition shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
        <input
          ref={imgRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setAttached({ file: f, url: URL.createObjectURL(f) });
            e.target.value = "";
          }}
        />
        {!compact && (
          <div className="flex items-center justify-between px-3 text-[11px] text-white/60">
            <span>USE NLP Engine 1.0 • Joseph MR</span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => bgRef.current?.click()} className="hover:text-white">تغيير الخلفية</button>
              <button
                type="button"
                onClick={() => updateSettings({ aiBackgroundUrl: assetPath("/images/ai-polar-bg.jpg") })}
                className="hover:text-white inline-flex items-center gap-0.5"
              >
                <RotateCcw className="w-3 h-3" /> افتراضي
              </button>
              <input
                ref={bgRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) updateSettings({ aiBackgroundUrl: URL.createObjectURL(f) });
                }}
              />
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

/* Full-page Polar.ai literal layout */
export function AIAssistantView() {
  const bg = usePlayerStore((s) => s.settings.aiBackgroundUrl) || assetPath("/images/ai-polar-bg.jpg");
  return (
    <div
      className="relative w-full min-h-[calc(100dvh-160px)] rounded-3xl overflow-hidden bg-cover bg-center flex flex-col items-center justify-center p-3 sm:p-6"
      style={{ backgroundImage: `url('${bg}')` }}
    >
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/25 pointer-events-none" />

      <div className="relative z-10 mb-4 px-3.5 py-1 rounded-full border border-white/25 bg-white/10 backdrop-blur-md text-white text-xs font-bold flex items-center gap-2">
        <Sparkles className="w-3.5 h-3.5 text-sky-300" />
        USE PLAYER AI • Local Offline Agent
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="relative z-10 w-full max-w-2xl h-[68dvh] rounded-3xl border border-white/20 bg-white/10 backdrop-blur-xl p-4 sm:p-6 shadow-2xl"
      >
        <ChatCore />
      </motion.div>
    </div>
  );
}

/* Draggable Floating AI Orb & Window */
export function FloatingAIOrb() {
  const show = usePlayerStore((s) => s.settings.showFloatingAI);
  const activeTab = usePlayerStore((s) => s.activeTab);
  const open = usePlayerStore((s) => s.floatingAIOpen);
  const setOpen = usePlayerStore((s) => s.setFloatingAIOpen);
  const setTab = usePlayerStore((s) => s.setTab);

  if (!show || activeTab === "ai") return null;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            drag
            dragMomentum={false}
            initial={{ opacity: 0, scale: 0.85, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 30 }}
            className="fixed bottom-24 right-4 z-[96] w-[92vw] max-w-[360px] h-[480px] rounded-3xl border border-white/25 bg-[#0c101b]/90 backdrop-blur-2xl shadow-2xl p-4 flex flex-col"
          >
            <div className="flex items-center justify-end gap-1 -mt-1 mb-1 cursor-grab active:cursor-grabbing">
              <button
                type="button"
                onClick={() => { setOpen(false); setTab("ai"); }}
                className="p-1 rounded-full text-white/60 hover:text-white hover:bg-white/10"
                title="فتح الشاشة الكاملة"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-full text-white/60 hover:text-white hover:bg-white/10"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <ChatCore compact />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!open && (
        <motion.button
          type="button"
          drag
          dragMomentum={false}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setOpen(true)}
          className="fixed bottom-24 right-4 z-[90] w-13 h-13 rounded-full flex items-center justify-center shadow-2xl border border-white/30 cursor-grab active:cursor-grabbing"
          style={{ background: "var(--up-grad)", boxShadow: "0 10px 30px var(--up-glow)" }}
          title="المساعد الذكي العائم"
        >
          <Bot className="w-6 h-6 text-white" />
        </motion.button>
      )}
    </>
  );
}
