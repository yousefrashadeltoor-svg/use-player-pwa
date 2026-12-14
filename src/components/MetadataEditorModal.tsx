"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Upload, Download, Save, Music2, Film, Image as ImageIcon, FileText } from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import { exportEditedAudio, exportEditedImage, exportEditedVideo } from "@/lib/media-export";
import { toast } from "sonner";

export function MetadataEditorModal() {
  const editingId = usePlayerStore((s) => s.editingItemId);
  const item = usePlayerStore((s) => s.items.find((i) => i.id === editingId));
  const setEditing = usePlayerStore((s) => s.setEditingItem);
  const updateMeta = usePlayerStore((s) => s.updateItemMeta);
  const applyCover = usePlayerStore((s) => s.applyItemCover);
  const reportError = usePlayerStore((s) => s.reportError);

  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [album, setAlbum] = useState("");
  const [genre, setGenre] = useState("");
  const [year, setYear] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (item) {
      setTitle(item.title || "");
      setArtist(item.artist || "");
      setAlbum(item.album || "");
      setGenre(item.genre || "");
      setYear(item.year ? String(item.year) : "");
    }
  }, [item]);

  if (!item) return null;

  const handleSave = async () => {
    await updateMeta(item.id, {
      title: title.trim() || item.title,
      artist: artist.trim() || undefined,
      album: album.trim() || undefined,
      genre: genre.trim() || undefined,
      year: year ? Number(year) || undefined : undefined,
    });
    toast.success("تم حفظ التعديلات بنجاح");
    setEditing(null);
  };

  const handleCoverPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    await applyCover(item.id, f);
    toast.success("تم تحديث الغلاف وحفظه في OPFS");
  };

  const handleExport = async () => {
    await updateMeta(item.id, {
      title: title.trim() || item.title,
      artist: artist.trim() || undefined,
      album: album.trim() || undefined,
      genre: genre.trim() || undefined,
      year: year ? Number(year) || undefined : undefined,
    });
    const fresh = usePlayerStore.getState().items.find((i) => i.id === item.id) || item;
    setExporting(true);
    setExportPct(0);
    try {
      if (fresh.kind === "audio") {
        await exportEditedAudio(fresh);
      } else if (fresh.kind === "image") {
        await exportEditedImage(fresh, fresh.filterId, fresh.customFilter);
      } else if (fresh.kind === "video") {
        await exportEditedVideo(fresh, fresh.filterId, fresh.customFilter, setExportPct);
      }
      toast.success("تم تصدير الملف المعدل بنجاح كملف قياسي سليم!");
    } catch (err) {
      reportError("ERR-8001", err instanceof Error ? err.message : String(err), { itemId: item.id });
    } finally {
      setExporting(false);
    }
  };

  const Icon = item.kind === "audio" ? Music2 : item.kind === "video" ? Film : item.kind === "image" ? ImageIcon : FileText;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
        onClick={() => setEditing(null)}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="up-card w-full max-w-lg p-5 sm:p-6 space-y-4 max-h-[90dvh] overflow-y-auto"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">تعديل البيانات والتصدير</h2>
            <button type="button" onClick={() => setEditing(null)} className="p-2 rounded-full hover:bg-white/10">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-white/10 border border-white/15 shrink-0 flex items-center justify-center">
              {item.coverUrl ? (
                <img src={item.coverUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <Icon className="w-9 h-9 opacity-50" />
              )}
            </div>
            <div className="space-y-2 flex-1 min-w-0">
              <p className="text-xs up-muted truncate">{item.fileName}</p>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="up-btn-ghost px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" /> تغيير الغلاف
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleCoverPick} />
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <label className="block space-y-1">
              <span className="text-xs up-muted">العنوان / الاسم</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/25 border border-white/15 focus:outline-none focus:border-[var(--up-c1)]"
              />
            </label>
            {(item.kind === "audio" || item.kind === "video") && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs up-muted">الفنان</span>
                  <input
                    value={artist}
                    onChange={(e) => setArtist(e.target.value)}
                    placeholder="غير محدد"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/25 border border-white/15 focus:outline-none focus:border-[var(--up-c1)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs up-muted">الألبوم</span>
                  <input
                    value={album}
                    onChange={(e) => setAlbum(e.target.value)}
                    placeholder="غير محدد"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/25 border border-white/15 focus:outline-none focus:border-[var(--up-c1)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs up-muted">النوع</span>
                  <input
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/25 border border-white/15 focus:outline-none focus:border-[var(--up-c1)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs up-muted">السنة</span>
                  <input
                    type="number"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/25 border border-white/15 focus:outline-none focus:border-[var(--up-c1)]"
                  />
                </label>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            {item.source !== "external" && item.kind !== "pdf" && (
              <button
                type="button"
                disabled={exporting}
                onClick={handleExport}
                className="up-btn-ghost px-4 py-2 text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                {exporting ? `تصدير ${exportPct}%` : item.kind === "audio" ? "تصدير مع وسوم ID3" : "تصدير الملف المعدل"}
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="up-btn-accent px-5 py-2 text-xs font-bold flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> حفظ التعديلات
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
