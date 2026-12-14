"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Link2,
  Play,
  BookmarkPlus,
  Download,
  Loader2,
  ListPlus,
  Trash2,
  X,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import { PLATFORM_LABELS, resolveExternalLink } from "@/lib/links";
import { getDB } from "@/lib/storage";
import { PlatformLogo } from "./BrandLogos";
import { cn, formatBytes, formatTime, isStaticMode, uid } from "@/lib/utils";
import type { DownloadFormatOption, MediaItem, PlatformId, ResolvedLink } from "@/lib/types";
import { toast } from "sonner";

const SUPPORTED: PlatformId[] = [
  "youtube",
  "spotify",
  "soundcloud",
  "vimeo",
  "tiktok",
  "twitch",
  "apple_music",
  "anghami",
  "deezer",
  "dailymotion",
];

export function ExternalLinksView() {
  const items = usePlayerStore((s) => s.items);
  const addItems = usePlayerStore((s) => s.addItems);
  const openMedia = usePlayerStore((s) => s.openMedia);
  const createPlaylist = usePlayerStore((s) => s.createPlaylist);
  const softDelete = usePlayerStore((s) => s.softDeleteItem);
  const reportError = usePlayerStore((s) => s.reportError);

  const savedLinks = useMemo(() => items.filter((i) => i.source === "external"), [items]);

  const [urlInput, setUrlInput] = useState("");
  const [resolving, setResolving] = useState(false);
  const [resolved, setResolved] = useState<ResolvedLink | null>(null);
  const [downloadModal, setDownloadModal] = useState<ResolvedLink | null>(null);
  const [dlTab, setDlTab] = useState<"video" | "audio" | "document">("video");
  const [dlContainer, setDlContainer] = useState<string>("ALL");

  const toMediaItem = (r: ResolvedLink): MediaItem => ({
    id: uid("ext"),
    kind: r.kind,
    title: r.title,
    fileName: r.title,
    ext: r.kind === "pdf" ? "pdf" : r.kind === "audio" ? "mp3" : r.kind === "image" ? "jpg" : "mp4",
    mime: r.contentType || "",
    size: r.contentLength || 0,
    duration: r.duration,
    artist: r.author || PLATFORM_LABELS[r.platform],
    coverUrl: r.thumbnail,
    source: "external",
    platform: r.platform,
    externalUrl: r.url,
    embedUrl: r.embedUrl,
    playCount: 0,
    lastModified: Date.now(),
    addedAt: Date.now(),
  });

  const handleResolveAndPlay = async (raw?: string, autoPlay = true) => {
    const u = (raw ?? urlInput).trim();
    if (!u) return;
    setResolving(true);
    try {
      const r = await resolveExternalLink(u);
      setResolved(r);
      if (autoPlay) {
        const existing = savedLinks.find((s) => s.externalUrl === r.url);
        const item = existing || toMediaItem(r);
        if (!existing) {
          addItems([item]);
          const db = await getDB();
          await db.put("media", item);
        }
        openMedia(item);
        toast.success(`تشغيل فوري من ${PLATFORM_LABELS[r.platform]}`);
      }
    } catch (err) {
      reportError("ERR-4002", err instanceof Error ? err.message : String(err), { url: u });
    } finally {
      setResolving(false);
    }
  };

  const handleSave = async (r: ResolvedLink) => {
    const item = toMediaItem(r);
    addItems([item]);
    const db = await getDB();
    await db.put("media", item);
    if (!isStaticMode()) {
      fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          link: {
            id: item.id,
            url: r.url,
            title: r.title,
            platform: r.platform,
            kind: r.kind,
            thumbnail: r.thumbnail,
            author: r.author,
            duration: r.duration,
            fileSize: r.contentLength,
            embedUrl: r.embedUrl,
            isPlaylist: r.isPlaylist,
          },
        }),
      }).catch(() => {});
    }
    toast.success(`تم حفظ الرابط في المكتبة بلوجو ${PLATFORM_LABELS[r.platform]}`);
  };

  const handleImportPlaylist = async (r: ResolvedLink) => {
    const item = toMediaItem(r);
    addItems([item]);
    const db = await getDB();
    await db.put("media", item);
    createPlaylist(r.title, [item.id], `مستوردة من ${PLATFORM_LABELS[r.platform]}`, r.platform, r.url);
    toast.success(`تم استيراد قائمة التشغيل «${r.title}» بالكامل!`);
  };

  const openDownload = (r: ResolvedLink) => {
    setDownloadModal(r);
    setDlTab(r.kind === "audio" ? "audio" : r.kind === "video" ? "video" : "document");
    setDlContainer("ALL");
  };

  const triggerDownload = (opt: DownloadFormatOption, r: ResolvedLink) => {
    if (opt.url) {
      const a = document.createElement("a");
      a.href = opt.url;
      a.download = `${r.title}.${opt.container.toLowerCase()}`;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success(`بدأ تحميل ${opt.container} • ${opt.quality}`);
    } else {
      navigator.clipboard?.writeText(r.url);
      toast(`تم نسخ الرابط (${opt.container} • ${opt.quality} • ${formatBytes(opt.sizeBytes)}). منصات البث المحمية تفتح في المشغل المدمج مباشرة أو عبر رابط مباشر.`);
    }
  };

  const filteredFormats = useMemo(() => {
    if (!downloadModal) return [];
    return downloadModal.formats.filter(
      (f) => f.type === dlTab && (dlContainer === "ALL" || f.container === dlContainer)
    );
  }, [downloadModal, dlTab, dlContainer]);

  const containers = useMemo(() => {
    if (!downloadModal) return [];
    return Array.from(new Set(downloadModal.formats.filter((f) => f.type === dlTab).map((f) => f.container)));
  }, [downloadModal, dlTab]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Hero Paste-and-Play */}
      <div className="up-card p-5 sm:p-7 space-y-5">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2">
            <Link2 className="w-6 h-6" style={{ color: "var(--up-c1)" }} />
            محرك الروابط والمنصات الخارجية
          </h1>
          <p className="text-xs up-muted">
            الصق أي رابط فيديو، صوت، PDF، أو قائمة تشغيل كاملة — يشتغل في نفس اللحظة داخل المشغل المناسب تلقائياً مع خيارات الصيغ والجودات والأحجام الدقيقة.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleResolveAndPlay(undefined, true);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="url"
            dir="ltr"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onPaste={(e) => {
              const pasted = e.clipboardData.getData("text").trim();
              if (/^https?:\/\//i.test(pasted)) {
                setTimeout(() => handleResolveAndPlay(pasted, false), 50);
              }
            }}
            placeholder="https://www.youtube.com/watch?v=...  |  Spotify  |  SoundCloud  |  Direct MP4/MP3/PDF"
            className="flex-1 px-4 py-3 rounded-2xl bg-black/30 border border-white/15 text-sm focus:outline-none focus:border-[var(--up-c1)]"
          />
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              disabled={resolving || !urlInput.trim()}
              onClick={() => handleResolveAndPlay(undefined, false)}
              className="up-btn-ghost px-4 py-3 text-xs font-bold disabled:opacity-50"
            >
              فحص
            </button>
            <button
              type="submit"
              disabled={resolving || !urlInput.trim()}
              className="up-btn-accent px-5 py-3 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              {resolving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" fill="currentColor" />}
              تشغيل فوري
            </button>
          </div>
        </form>

        {/* Official SVG Platform Strip */}
        <div className="flex items-center gap-3 overflow-x-auto scrollbar-none pt-1">
          <span className="text-[11px] up-muted shrink-0">المنصات المدعومة:</span>
          {SUPPORTED.map((p) => (
            <div key={p} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 shrink-0 text-[11px]">
              <PlatformLogo platform={p} className="w-4 h-4" />
              <span>{PLATFORM_LABELS[p]}</span>
            </div>
          ))}
        </div>

        {/* Resolved Preview Card */}
        {resolved && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-2xl bg-black/30 border border-white/15 flex flex-col sm:flex-row items-start sm:items-center gap-4"
          >
            <div className="w-full sm:w-40 aspect-video rounded-xl overflow-hidden bg-white/10 shrink-0 flex items-center justify-center relative">
              {resolved.thumbnail ? (
                <img src={resolved.thumbnail} alt="" className="w-full h-full object-cover" />
              ) : (
                <PlatformLogo platform={resolved.platform} className="w-10 h-10" />
              )}
              <div className="absolute top-1.5 right-1.5 bg-black/75 rounded-full p-1">
                <PlatformLogo platform={resolved.platform} className="w-4 h-4" />
              </div>
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <h3 className="font-bold text-sm sm:text-base line-clamp-2">{resolved.title}</h3>
              <p className="text-xs up-muted">
                {PLATFORM_LABELS[resolved.platform]} • {resolved.kind.toUpperCase()}
                {resolved.author ? ` • ${resolved.author}` : ""}
                {resolved.duration ? ` • ${formatTime(resolved.duration)}` : ""}
                {resolved.contentLength ? ` • ${formatBytes(resolved.contentLength)}` : ""}
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <button type="button" onClick={() => handleResolveAndPlay(resolved.url, true)} className="up-btn-accent px-3.5 py-1.5 text-xs font-bold flex items-center gap-1">
                  <Play className="w-3.5 h-3.5" fill="currentColor" /> تشغيل
                </button>
                <button type="button" onClick={() => handleSave(resolved)} className="up-btn-ghost px-3 py-1.5 text-xs font-semibold flex items-center gap-1">
                  <BookmarkPlus className="w-3.5 h-3.5" /> حفظ بالمكتبة
                </button>
                {resolved.isPlaylist && (
                  <button type="button" onClick={() => handleImportPlaylist(resolved)} className="up-btn-ghost px-3 py-1.5 text-xs font-semibold flex items-center gap-1">
                    <ListPlus className="w-3.5 h-3.5" /> استيراد كقائمة تشغيل
                  </button>
                )}
                <button type="button" onClick={() => openDownload(resolved)} className="up-btn-ghost px-3 py-1.5 text-xs font-semibold flex items-center gap-1">
                  <Download className="w-3.5 h-3.5" /> الصيغ والجودات والتحميل
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Saved External Links Library */}
      <div className="space-y-3">
        <h2 className="text-base sm:text-lg font-bold">الروابط المحفوظة ({savedLinks.length})</h2>
        {savedLinks.length === 0 ? (
          <div className="up-card-sm p-8 text-center text-xs up-muted">
            لم تحفظ أي روابط بعد. الصق رابطاً أعلاه وسيُحفظ هنا بلوجو المنصة الرسمي لفتحه في أي وقت.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {savedLinks.map((lk) => (
              <motion.div
                key={lk.id}
                whileHover={{ y: -2 }}
                className="up-card-sm p-3 flex items-center gap-3 cursor-pointer group"
                onClick={() => openMedia(lk)}
              >
                <div className="w-16 h-12 rounded-xl overflow-hidden bg-black/40 shrink-0 flex items-center justify-center relative">
                  {lk.coverUrl ? (
                    <img src={lk.coverUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <PlatformLogo platform={lk.platform || "direct"} className="w-6 h-6" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <PlatformLogo platform={lk.platform || "direct"} className="w-4 h-4 shrink-0" />
                    <h4 className="font-bold text-sm truncate">{lk.title}</h4>
                  </div>
                  <p className="text-[11px] up-muted truncate mt-0.5">
                    {PLATFORM_LABELS[lk.platform || "direct"]} • {lk.kind.toUpperCase()}
                  </p>
                </div>
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <a href={lk.externalUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg hover:bg-white/10">
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      softDelete(lk.id);
                      toast("نُقل الرابط للسلة");
                    }}
                    className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Advanced Download & Format Matrix Modal */}
      <AnimatePresence>
        {downloadModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setDownloadModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="up-card w-full max-w-2xl max-h-[85dvh] flex flex-col p-5 gap-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-extrabold text-base truncate">التحميل المتقدم — الصيغ والجودات</h3>
                  <p className="text-xs up-muted truncate">{downloadModal.title}</p>
                </div>
                <button type="button" onClick={() => setDownloadModal(null)} className="p-2 rounded-full hover:bg-white/10">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Type Tabs */}
              <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                {downloadModal.formats.some((f) => f.type === "video") && (
                  <button
                    type="button"
                    onClick={() => { setDlTab("video"); setDlContainer("ALL"); }}
                    className={cn("px-4 py-1.5 rounded-full text-xs font-bold", dlTab === "video" ? "up-btn-accent" : "bg-white/10")}
                  >
                    🎬 فيديو (MP4 / MKV / WebM)
                  </button>
                )}
                {downloadModal.formats.some((f) => f.type === "audio") && (
                  <button
                    type="button"
                    onClick={() => { setDlTab("audio"); setDlContainer("ALL"); }}
                    className={cn("px-4 py-1.5 rounded-full text-xs font-bold", dlTab === "audio" ? "up-btn-accent" : "bg-white/10")}
                  >
                    🎵 صوت (MP3 / M4A / FLAC / WAV)
                  </button>
                )}
                {downloadModal.formats.some((f) => f.type === "document") && (
                  <button
                    type="button"
                    onClick={() => { setDlTab("document"); setDlContainer("ALL"); }}
                    className={cn("px-4 py-1.5 rounded-full text-xs font-bold", dlTab === "document" ? "up-btn-accent" : "bg-white/10")}
                  >
                    📄 مستند أصلي
                  </button>
                )}
              </div>

              {/* Container filter pills */}
              {containers.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDlContainer("ALL")}
                    className={cn("px-3 py-1 rounded-full text-[11px] font-bold", dlContainer === "ALL" ? "bg-white text-black" : "bg-white/10")}
                  >
                    الكل
                  </button>
                  {containers.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setDlContainer(c)}
                      className={cn("px-3 py-1 rounded-full text-[11px] font-bold", dlContainer === c ? "bg-white text-black" : "bg-white/10")}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}

              {/* Format rows with exact/calculated size */}
              <div className="flex-1 overflow-y-auto scrollbar-thin space-y-2">
                {filteredFormats.map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="px-2.5 py-1 rounded-lg bg-white/15 text-xs font-extrabold shrink-0">{f.container}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{f.quality}</p>
                        <p className="text-[11px] up-muted truncate">
                          {f.codec} {f.fps ? `• ${f.fps}fps` : ""} {f.bitrateKbps ? `• ${f.bitrateKbps} kbps` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-left">
                        <p className="text-xs font-extrabold tabular-nums">{f.sizeBytes ? formatBytes(f.sizeBytes) : "—"}</p>
                        <p className="text-[10px] up-muted flex items-center gap-0.5">
                          {f.sizeExact && <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />}
                          {f.sizeExact ? "حجم فعلي" : "محسوب بالبت ريت"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => triggerDownload(f, downloadModal)}
                        className="up-btn-accent px-3 py-1.5 text-xs font-bold flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" /> تحميل
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
