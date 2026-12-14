"use client";

import React, { useState, useMemo, useRef } from "react";
import { Reorder, motion } from "framer-motion";
import {
  ArrowRight,
  Play,
  Plus,
  GripVertical,
  Trash2,
  Copy,
  Pencil,
  Upload,
  Music2,
  Film,
  Image as ImageIcon,
  FileText,
  Check,
  X,
} from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import { FolderCard3D, NewFolderSlot3D } from "./FolderCard3D";
import { PlatformLogo } from "./BrandLogos";
import { formatDateAr, formatTime } from "@/lib/utils";
import type { MediaItem } from "@/lib/types";
import { toast } from "sonner";

export function PlaylistsView() {
  const playlists = usePlayerStore((s) => s.playlists);
  const items = usePlayerStore((s) => s.items);
  const createPlaylist = usePlayerStore((s) => s.createPlaylist);
  const duplicatePlaylist = usePlayerStore((s) => s.duplicatePlaylist);
  const updatePlaylist = usePlayerStore((s) => s.updatePlaylist);
  const applyPlaylistCover = usePlayerStore((s) => s.applyPlaylistCover);
  const deletePlaylist = usePlayerStore((s) => s.deletePlaylist);
  const addToPlaylist = usePlayerStore((s) => s.addToPlaylist);
  const removeFromPlaylist = usePlayerStore((s) => s.removeFromPlaylist);
  const reorderPlaylist = usePlayerStore((s) => s.reorderPlaylist);
  const openMedia = usePlayerStore((s) => s.openMedia);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editing, setEditing] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const coverRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(() => playlists.find((p) => p.id === selectedId) || null, [playlists, selectedId]);
  const selectedItems = useMemo(() => {
    if (!selected) return [];
    const map = new Map(items.map((i) => [i.id, i]));
    return selected.itemIds.map((id) => map.get(id)).filter(Boolean) as MediaItem[];
  }, [selected, items]);

  const handleCreate = () => {
    if (!newName.trim()) return;
    const pl = createPlaylist(newName.trim(), [], newDesc.trim());
    setNewName("");
    setNewDesc("");
    setCreating(false);
    setSelectedId(pl.id);
    toast.success(`تم إنشاء قائمة «${pl.name}»`);
  };

  if (selected) {
    return (
      <div className="space-y-5 max-w-5xl mx-auto">
        <div className="up-card p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <button
            type="button"
            onClick={() => { setSelectedId(null); setEditing(false); }}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 shrink-0"
          >
            <ArrowRight className="w-5 h-5" />
          </button>

          <div
            onClick={() => coverRef.current?.click()}
            className="w-24 h-24 rounded-2xl overflow-hidden bg-white/10 border border-white/15 shrink-0 flex items-center justify-center cursor-pointer relative group"
            title="تغيير الغلاف"
          >
            {selected.coverUrl || selectedItems[0]?.coverUrl ? (
              <img src={selected.coverUrl || selectedItems[0]?.coverUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <Music2 className="w-9 h-9 opacity-45" />
            )}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
              <Upload className="w-5 h-5 text-white" />
            </div>
            <input
              ref={coverRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  applyPlaylistCover(selected.id, f);
                  toast.success("تم تحديث غلاف القائمة");
                }
              }}
            />
          </div>

          <div className="flex-1 min-w-0 space-y-1.5 w-full">
            {editing ? (
              <div className="space-y-2">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-black/30 border border-white/20 font-bold"
                  placeholder="اسم القائمة"
                />
                <input
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-black/30 border border-white/20 text-xs"
                  placeholder="وصف القائمة (اختياري)"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      updatePlaylist(selected.id, { name: newName.trim() || selected.name, description: newDesc.trim() });
                      setEditing(false);
                      toast.success("تم حفظ التعديلات");
                    }}
                    className="up-btn-accent px-3 py-1 text-xs font-bold flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> حفظ
                  </button>
                  <button type="button" onClick={() => setEditing(false)} className="up-btn-ghost px-3 py-1 text-xs">إلغاء</button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-extrabold truncate">{selected.name}</h1>
                  {selected.sourcePlatform && <PlatformLogo platform={selected.sourcePlatform} className="w-5 h-5 shrink-0" />}
                </div>
                {selected.description && <p className="text-xs up-muted">{selected.description}</p>}
                <p className="text-xs up-muted">{selectedItems.length} عنصر • آخر تحديث {formatDateAr(selected.updatedAt)}</p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {selectedItems.length > 0 && (
              <button
                type="button"
                onClick={() => openMedia(selectedItems[0], selectedItems)}
                className="up-btn-accent px-4 py-2 text-xs font-bold flex items-center gap-1.5"
              >
                <Play className="w-4 h-4" fill="currentColor" /> تشغيل الكل
              </button>
            )}
            <button type="button" onClick={() => setShowPicker(true)} className="up-btn-ghost px-3 py-2 text-xs font-semibold flex items-center gap-1">
              <Plus className="w-4 h-4" /> إضافة ملفات
            </button>
            <button
              type="button"
              onClick={() => {
                setNewName(selected.name);
                setNewDesc(selected.description || "");
                setEditing(true);
              }}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20"
              title="تعديل"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const d = duplicatePlaylist(selected.id);
                if (d) toast.success(`تم تكرار القائمة: «${d.name}»`);
              }}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20"
              title="تكرار القائمة"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Drag & Drop Reorderable List */}
        {selectedItems.length === 0 ? (
          <div className="up-card p-10 text-center space-y-3">
            <p className="font-bold text-sm">القائمة فارغة</p>
            <button type="button" onClick={() => setShowPicker(true)} className="up-btn-accent px-4 py-2 text-xs font-bold">
              إضافة ملفات من مكتبتك
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs up-muted px-1">اسحب من المقبض لإعادة ترتيب العناصر بحرية (Drag & Drop):</p>
            <Reorder.Group
              axis="y"
              values={selected.itemIds.filter((id) => items.some((i) => i.id === id))}
              onReorder={(newIds) => reorderPlaylist(selected.id, newIds)}
              className="space-y-2"
            >
              {selectedItems.map((it, idx) => {
                const Icon = it.kind === "audio" ? Music2 : it.kind === "video" ? Film : it.kind === "image" ? ImageIcon : FileText;
                return (
                  <Reorder.Item
                    key={it.id}
                    value={it.id}
                    className="up-card-sm p-3 flex items-center gap-3 cursor-grab active:cursor-grabbing select-none"
                  >
                    <GripVertical className="w-4 h-4 opacity-50 shrink-0" />
                    <span className="text-xs tabular-nums up-muted w-5">{idx + 1}</span>
                    <div
                      onClick={() => openMedia(it, selectedItems)}
                      className="w-11 h-11 rounded-lg overflow-hidden bg-white/10 shrink-0 flex items-center justify-center cursor-pointer"
                    >
                      {it.coverUrl ? <img src={it.coverUrl} alt="" className="w-full h-full object-cover" /> : <Icon className="w-5 h-5 opacity-50" />}
                    </div>
                    <div onClick={() => openMedia(it, selectedItems)} className="flex-1 min-w-0 cursor-pointer">
                      <h4 className="font-semibold text-sm truncate">{it.title}</h4>
                      <p className="text-xs up-muted truncate">{it.artist || it.kind.toUpperCase()}</p>
                    </div>
                    <span className="text-xs tabular-nums up-muted">{formatTime(it.duration)}</span>
                    <button
                      type="button"
                      onClick={() => removeFromPlaylist(selected.id, it.id)}
                      className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400"
                      title="إزالة من القائمة"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </Reorder.Item>
                );
              })}
            </Reorder.Group>
          </div>
        )}

        {/* Add Items Picker Modal */}
        {showPicker && (
          <div className="fixed inset-0 z-[115] bg-black/70 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setShowPicker(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="up-card w-full max-w-lg max-h-[80dvh] flex flex-col p-5 gap-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold">إضافة ملفات إلى «{selected.name}»</h3>
                <button type="button" onClick={() => setShowPicker(false)}><X className="w-5 h-5" /></button>
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-thin space-y-1.5">
                {items.length === 0 ? (
                  <p className="text-xs up-muted text-center py-8">المكتبة فارغة — استورد ملفات أولاً.</p>
                ) : (
                  items.map((it) => {
                    const inside = selected.itemIds.includes(it.id);
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => {
                          if (inside) removeFromPlaylist(selected.id, it.id);
                          else addToPlaylist(selected.id, [it.id]);
                        }}
                        className="w-full flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/5 hover:bg-white/15 transition text-right"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{it.title}</p>
                          <p className="text-[11px] up-muted">{it.artist || it.kind.toUpperCase()}</p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${inside ? "bg-emerald-400 text-black" : "bg-white/15"}`}>
                          {inside ? "مضاف ✓" : "إضافة +"}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold">قوائم التشغيل</h1>
          <p className="text-xs up-muted mt-0.5">إنشاء، تكرار، تخصيص الغلاف، وإعادة الترتيب بالسحب والإفلات</p>
        </div>
      </div>

      {creating && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="up-card p-4 flex flex-col sm:flex-row gap-2.5">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="اسم قائمة التشغيل الجديدة..."
            className="flex-1 px-3.5 py-2 rounded-xl bg-black/25 border border-white/15 text-sm"
            autoFocus
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          />
          <input
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="وصف مختصر (اختياري)"
            className="flex-1 px-3.5 py-2 rounded-xl bg-black/25 border border-white/15 text-sm"
          />
          <div className="flex gap-2">
            <button type="button" onClick={handleCreate} className="up-btn-accent px-4 py-2 text-xs font-bold">إنشاء</button>
            <button type="button" onClick={() => setCreating(false)} className="up-btn-ghost px-3 py-2 text-xs">إلغاء</button>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <NewFolderSlot3D
          title="قائمة تشغيل جديدة"
          subtitle="اجمع ملفاتك المفضلة"
          typingText="أنشئ قائمة جديدة..."
          onClick={() => setCreating(true)}
        />
        {playlists.map((pl) => {
          const plCovers = [
            pl.coverUrl,
            ...pl.itemIds.map((id) => items.find((i) => i.id === id)?.coverUrl),
          ].filter(Boolean);
          return (
            <FolderCard3D
              key={pl.id}
              title={pl.name}
              subtitle={formatDateAr(pl.updatedAt)}
              count={pl.itemIds.length}
              countLabel="ملف"
              images={plCovers}
              accentIcon="music"
              badge={pl.sourcePlatform ? <PlatformLogo platform={pl.sourcePlatform} className="w-4 h-4" /> : undefined}
              onClick={() => setSelectedId(pl.id)}
              onRename={() => {
                setSelectedId(pl.id);
                setNewName(pl.name);
                setNewDesc(pl.description || "");
                setEditing(true);
              }}
              onDuplicate={() => {
                const d = duplicatePlaylist(pl.id);
                if (d) toast.success(`تم تكرار القائمة: «${d.name}»`);
              }}
              onDelete={() => {
                deletePlaylist(pl.id);
                toast("تم حذف قائمة التشغيل");
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
