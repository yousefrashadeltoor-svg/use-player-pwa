"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Music2,
  Film,
  Image as ImageIcon,
  FileText,
  FolderOpen,
  ListMusic,
  Link2,
  Bot,
  HardDrive,
  Settings,
  Upload,
  FolderPlus,
  Play,
  Users,
  Disc3,
  ArrowRight,
  Clock,
  ShieldCheck,
  WifiOff,
  Sparkles,
} from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import { FolderCard3D, NewFolderSlot3D } from "./FolderCard3D";
import { UsePlayerMark } from "./BrandLogos";
import { formatBytes, formatDateAr, formatTime } from "@/lib/utils";
import type { ActiveTab, MediaItem } from "@/lib/types";

export function HomeView({
  onImportFiles,
  onImportFolder,
}: {
  onImportFiles: () => void;
  onImportFolder: () => void;
}) {
  const items = usePlayerStore((s) => s.items);
  const playlists = usePlayerStore((s) => s.playlists);
  const folders = usePlayerStore((s) => s.folders);
  const setTab = usePlayerStore((s) => s.setTab);
  const openMedia = usePlayerStore((s) => s.openMedia);
  const swReady = usePlayerStore((s) => s.swReady);
  const isOnline = usePlayerStore((s) => s.isOnline);
  const settings = usePlayerStore((s) => s.settings);

  const counts = useMemo(() => ({
    audio: items.filter((i) => i.kind === "audio").length,
    video: items.filter((i) => i.kind === "video").length,
    image: items.filter((i) => i.kind === "image").length,
    pdf: items.filter((i) => i.kind === "pdf").length,
    totalBytes: items.reduce((a, b) => a + (b.size || 0), 0),
  }), [items]);

  const recent = useMemo(
    () => [...items].filter((i) => i.lastPlayedAt).sort((a, b) => (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0)).slice(0, 8),
    [items]
  );

  const shortcuts: { tab: ActiveTab; label: string; count?: number; icon: React.ComponentType<{ className?: string }>; grad: string }[] = [
    { tab: "music", label: "الموسيقى", count: counts.audio, icon: Music2, grad: "from-violet-500/30 to-fuchsia-500/20" },
    { tab: "video", label: "الفيديوهات", count: counts.video, icon: Film, grad: "from-cyan-500/30 to-blue-500/20" },
    { tab: "gallery", label: "الصور والذكريات", count: counts.image, icon: ImageIcon, grad: "from-amber-500/30 to-rose-500/20" },
    { tab: "documents", label: "المستندات PDF", count: counts.pdf, icon: FileText, grad: "from-rose-500/30 to-orange-500/20" },
    { tab: "artists", label: "الفنانون", icon: Users, grad: "from-emerald-500/30 to-teal-500/20" },
    { tab: "albums", label: "الألبومات", icon: Disc3, grad: "from-indigo-500/30 to-violet-500/20" },
    { tab: "folders", label: "المجلدات", count: folders.length, icon: FolderOpen, grad: "from-sky-500/30 to-cyan-500/20" },
    { tab: "playlists", label: "قوائم التشغيل", count: playlists.length, icon: ListMusic, grad: "from-pink-500/30 to-purple-500/20" },
    { tab: "links", label: "الروابط والمنصات", icon: Link2, grad: "from-red-500/30 to-amber-500/20" },
    { tab: "ai", label: "المساعد الذكي", icon: Bot, grad: "from-sky-400/30 to-violet-500/20" },
    { tab: "storage", label: "التخزين والصلاحيات", icon: HardDrive, grad: "from-lime-500/30 to-emerald-500/20" },
    { tab: "settings", label: "الإعدادات والثيمات", icon: Settings, grad: "from-zinc-400/30 to-slate-500/20" },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Flagship Hero */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="up-card p-6 sm:p-8 relative overflow-hidden"
      >
        <div
          className="absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl opacity-30 pointer-events-none"
          style={{ background: "var(--up-grad)" }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <UsePlayerMark className="w-9 h-9" />
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15">
                by Joseph MR
              </span>
              {swReady && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> جاهز للعمل أوفلاين 100%
                </span>
              )}
              {!isOnline && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 inline-flex items-center gap-1">
                  <WifiOff className="w-3 h-3" /> وضع الأوفلاين
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              مرحباً يا {settings.userName} في{" "}
              <span className="bg-clip-text text-transparent" style={{ backgroundImage: "var(--up-grad)" }}>
                USE PLAYER
              </span>
            </h1>
            <p className="text-xs sm:text-sm up-muted leading-relaxed">
              منظومة وسائط شاملة تقرأ ملفات جهازك في مكانها الأصلي مباشرة بدون نسخ وبدون استنزاف للذاكرة — موسيقى بزجاج سائل، فيديو بـ 30 شكلاً وإيماءات كاملة، PDF وOCR عربي بالتشكيل، معرض ذكريات، روابط عالمية، ووكيل ذكي محلي بالعامية المصرية.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button type="button" onClick={onImportFiles} className="up-btn-accent px-5 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-2">
                <Upload className="w-4 h-4" /> استيراد ملفات
              </button>
              <button type="button" onClick={onImportFolder} className="up-btn-ghost px-5 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-2">
                <FolderPlus className="w-4 h-4" /> ربط مجلد كامل
              </button>
              <button type="button" onClick={() => setTab("links")} className="up-btn-ghost px-4 py-2.5 text-xs sm:text-sm font-semibold flex items-center gap-2">
                <Link2 className="w-4 h-4" /> لصق رابط
              </button>
              <button type="button" onClick={() => setTab("ai")} className="up-btn-ghost px-4 py-2.5 text-xs sm:text-sm font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4" /> المساعد الذكي
              </button>
            </div>
          </div>

          {/* Live Library Stats */}
          <div className="grid grid-cols-2 gap-3 shrink-0 w-full lg:w-64">
            {[
              ["إجمالي الملفات", String(items.length)],
              ["حجم مفهرس", formatBytes(counts.totalBytes)],
              ["قوائم التشغيل", String(playlists.length)],
              ["مجلدات مربوطة", String(folders.length)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-black/25 border border-white/10 p-3.5 text-center">
                <p className="text-lg sm:text-xl font-extrabold tabular-nums">{v}</p>
                <p className="text-[11px] up-muted mt-0.5">{k}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Recently Played */}
      {recent.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Clock className="w-4 h-4" style={{ color: "var(--up-c1)" }} /> شُغّل مؤخراً
          </h2>
          <div className="flex gap-3 overflow-x-auto scrollbar-none pb-1">
            {recent.map((it) => (
              <motion.button
                key={it.id}
                type="button"
                whileHover={{ y: -3, scale: 1.02 }}
                onClick={() => openMedia(it)}
                className="up-card-sm shrink-0 w-40 p-2.5 text-right group"
              >
                <div className="aspect-square rounded-xl overflow-hidden bg-black/30 relative flex items-center justify-center mb-2">
                  {it.coverUrl ? (
                    <img src={it.coverUrl} alt="" className="w-full h-full object-cover" />
                  ) : it.kind === "audio" ? (
                    <Music2 className="w-7 h-7 opacity-40" />
                  ) : it.kind === "video" ? (
                    <Film className="w-7 h-7 opacity-40" />
                  ) : it.kind === "pdf" ? (
                    <FileText className="w-7 h-7 opacity-40" />
                  ) : (
                    <ImageIcon className="w-7 h-7 opacity-40" />
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                    <Play className="w-7 h-7 text-white" fill="currentColor" />
                  </div>
                </div>
                <p className="text-xs font-bold truncate">{it.title}</p>
                <p className="text-[10px] up-muted truncate">{it.artist || formatTime(it.duration) || it.kind.toUpperCase()}</p>
              </motion.button>
            ))}
          </div>
        </section>
      )}

      {/* All Sections Hub */}
      <section className="space-y-3">
        <h2 className="text-base font-bold">جميع الأقسام</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {shortcuts.map((sc, i) => {
            const Icon = sc.icon;
            return (
              <motion.button
                key={sc.tab}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.025 }}
                whileHover={{ y: -4, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setTab(sc.tab)}
                className="up-card-sm p-4 text-right flex flex-col gap-3 group relative overflow-hidden"
              >
                <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${sc.grad} border border-white/10 flex items-center justify-center group-hover:scale-110 transition`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">{sc.label}</h3>
                  {typeof sc.count === "number" && (
                    <p className="text-[11px] up-muted tabular-nums mt-0.5">{sc.count} عنصر</p>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function GroupDetail({
  title,
  tracks,
  onBack,
}: {
  title: string;
  tracks: MediaItem[];
  onBack: () => void;
}) {
  const openMedia = usePlayerStore((s) => s.openMedia);
  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" onClick={onBack} className="p-2 rounded-full bg-white/10 hover:bg-white/20">
            <ArrowRight className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold truncate">{title}</h1>
            <p className="text-xs up-muted">{tracks.length} ملف</p>
          </div>
        </div>
        {tracks.length > 0 && (
          <button type="button" onClick={() => openMedia(tracks[0], tracks)} className="up-btn-accent px-4 py-2 text-xs font-bold flex items-center gap-1.5">
            <Play className="w-4 h-4" fill="currentColor" /> تشغيل الكل
          </button>
        )}
      </div>
      <div className="space-y-2">
        {tracks.map((t) => (
          <div
            key={t.id}
            onClick={() => openMedia(t, tracks)}
            className="up-card-sm p-3 flex items-center gap-3 cursor-pointer hover:brightness-110 transition"
          >
            <div className="w-11 h-11 rounded-lg overflow-hidden bg-white/10 shrink-0 flex items-center justify-center">
              {t.coverUrl ? <img src={t.coverUrl} alt="" className="w-full h-full object-cover" /> : <Music2 className="w-5 h-5 opacity-40" />}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-bold text-sm truncate">{t.title}</h4>
              <p className="text-xs up-muted truncate">{t.artist || t.album || t.kind.toUpperCase()}</p>
            </div>
            <span className="text-xs tabular-nums up-muted">{formatTime(t.duration)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ArtistsView() {
  const items = usePlayerStore((s) => s.items);
  const [selected, setSelected] = useState<string | null>(null);

  const groups = useMemo(() => {
    const map = new Map<string, MediaItem[]>();
    for (const it of items) {
      if (it.kind !== "audio" && it.kind !== "video") continue;
      const key = it.artist?.trim() || "فنان غير معروف";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(it);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [items]);

  if (selected) {
    const found = groups.find(([k]) => k === selected);
    return <GroupDetail title={selected} tracks={found?.[1] || []} onBack={() => setSelected(null)} />;
  }

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <h1 className="text-xl sm:text-2xl font-extrabold">الفنانون ({groups.length})</h1>
      {groups.length === 0 ? (
        <div className="up-card p-10 text-center text-xs up-muted">استورد ملفات صوتية لعرض الفنانين المستخرجين تلقائياً من وسوم ID3.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups.map(([name, list]) => (
            <FolderCard3D
              key={name}
              title={name}
              subtitle="فنان"
              count={list.length}
              countLabel="مقطع"
              images={list.map((x) => x.coverUrl)}
              accentIcon="music"
              onClick={() => setSelected(name)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function AlbumsView() {
  const items = usePlayerStore((s) => s.items);
  const [selected, setSelected] = useState<string | null>(null);

  const groups = useMemo(() => {
    const map = new Map<string, MediaItem[]>();
    for (const it of items) {
      if (it.kind !== "audio") continue;
      const key = it.album?.trim() || "ألبوم غير محدد";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(it);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [items]);

  if (selected) {
    const found = groups.find(([k]) => k === selected);
    return <GroupDetail title={selected} tracks={found?.[1] || []} onBack={() => setSelected(null)} />;
  }

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <h1 className="text-xl sm:text-2xl font-extrabold">الألبومات ({groups.length})</h1>
      {groups.length === 0 ? (
        <div className="up-card p-10 text-center text-xs up-muted">استورد ملفات صوتية لعرض الألبومات تلقائياً بأغلفتها الحقيقية.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups.map(([name, list]) => (
            <FolderCard3D
              key={name}
              title={name}
              subtitle={list[0]?.artist || "ألبوم"}
              count={list.length}
              countLabel="أغنية"
              images={list.map((x) => x.coverUrl)}
              accentIcon="music"
              onClick={() => setSelected(name)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function FoldersView({ onImportFolder }: { onImportFolder: () => void }) {
  const items = usePlayerStore((s) => s.items);
  const folders = usePlayerStore((s) => s.folders);
  const [selected, setSelected] = useState<string | null>(null);

  const groups = useMemo(() => {
    const map = new Map<string, MediaItem[]>();
    for (const it of items) {
      const key = it.folderPath || "ملفات مختارة";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(it);
    }
    return Array.from(map.entries());
  }, [items]);

  if (selected) {
    const found = groups.find(([k]) => k === selected);
    return <GroupDetail title={selected} tracks={found?.[1] || []} onBack={() => setSelected(null)} />;
  }

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold">المجلدات ({groups.length})</h1>
        <p className="text-xs up-muted mt-0.5">بطاقات ثلاثية الأبعاد تفاعلية مطابقة لقالب المستودع — قراءة مباشرة بدون نسخ</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <NewFolderSlot3D
          title="ربط مجلد من الجهاز"
          subtitle="File System Access API"
          typingText="اختر مجلد الوسائط..."
          onClick={onImportFolder}
        />
        {groups.map(([path, list]) => {
          const meta = folders.find((f) => path.startsWith(f.path));
          return (
            <FolderCard3D
              key={path}
              title={path.split("/").pop() || path}
              subtitle={meta ? formatDateAr(meta.addedAt) : path}
              count={list.length}
              countLabel="ملف"
              images={list.map((x) => x.coverUrl)}
              accentIcon="folder"
              onClick={() => setSelected(path)}
            />
          );
        })}
      </div>
    </div>
  );
}
