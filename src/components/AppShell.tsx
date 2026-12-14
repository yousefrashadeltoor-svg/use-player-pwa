"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Toaster, toast } from "sonner";
import {
  Home,
  Music2,
  Film,
  ListMusic,
  Image as ImageIcon,
  FileText,
  Users,
  Disc3,
  FolderOpen,
  Link2,
  Bot,
  HardDrive,
  Settings,
  Search,
  MoreHorizontal,
  Play,
  Pause,
  SkipForward,
  X,
  Copy,
  Send,
  AlertTriangle,
  Download,
  WifiOff,
  Loader2,
} from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import { getColorMix } from "@/lib/themes";
import { ingestRawEntries, pickDirectoryNative, pickFilesNative, scanDirectoryHandle } from "@/lib/media-import";
import { assetPath, cn } from "@/lib/utils";
import type { ActiveTab } from "@/lib/types";
import { AudioEngine } from "./AudioEngine";
import { UsePlayerMark } from "./BrandLogos";
import { HomeView, ArtistsView, AlbumsView, FoldersView } from "./LibraryViews";
import { MusicPlayerView } from "./MusicPlayerView";
import { VideoPlayerView, FloatingVideoMiniPlayer } from "./VideoPlayerView";
import { DocumentViewer } from "./DocumentViewer";
import { GalleryView } from "./GalleryView";
import { PlaylistsView } from "./PlaylistsView";
import { ExternalLinksView } from "./ExternalLinksView";
import { AIAssistantView, FloatingAIOrb } from "./AIAssistantView";
import { StorageView } from "./StorageView";
import { SettingsView } from "./SettingsView";
import { MetadataEditorModal } from "./MetadataEditorModal";

const PRIMARY_NAV: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "home", label: "الرئيسية", icon: Home },
  { id: "music", label: "الموسيقى", icon: Music2 },
  { id: "video", label: "الفيديو", icon: Film },
  { id: "playlists", label: "القوائم", icon: ListMusic },
  { id: "gallery", label: "الصور", icon: ImageIcon },
  { id: "ai", label: "المساعد", icon: Bot },
];

const MORE_NAV: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "documents", label: "المستندات PDF", icon: FileText },
  { id: "artists", label: "الفنانون", icon: Users },
  { id: "albums", label: "الألبومات", icon: Disc3 },
  { id: "folders", label: "المجلدات", icon: FolderOpen },
  { id: "links", label: "الروابط والمنصات", icon: Link2 },
  { id: "storage", label: "التخزين والصلاحيات", icon: HardDrive },
  { id: "settings", label: "الإعدادات", icon: Settings },
];

export function AppShell() {
  const hydrated = usePlayerStore((s) => s.hydrated);
  const hydrate = usePlayerStore((s) => s.hydrate);
  const activeTab = usePlayerStore((s) => s.activeTab);
  const setTab = usePlayerStore((s) => s.setTab);
  const searchQuery = usePlayerStore((s) => s.searchQuery);
  const setSearchQuery = usePlayerStore((s) => s.setSearchQuery);
  const settings = usePlayerStore((s) => s.settings);
  const items = usePlayerStore((s) => s.items);
  const addItems = usePlayerStore((s) => s.addItems);
  const addFolder = usePlayerStore((s) => s.addFolder);
  const importProgress = usePlayerStore((s) => s.importProgress);
  const setImportProgress = usePlayerStore((s) => s.setImportProgress);
  const latestError = usePlayerStore((s) => s.latestError);
  const dismissError = usePlayerStore((s) => s.dismissLatestError);
  const sendErrorToAI = usePlayerStore((s) => s.sendErrorToAI);
  const reportError = usePlayerStore((s) => s.reportError);
  const isOnline = usePlayerStore((s) => s.isOnline);
  const setOnline = usePlayerStore((s) => s.setOnline);
  const setSwReady = usePlayerStore((s) => s.setSwReady);

  const currentAudioId = usePlayerStore((s) => s.currentAudioId);
  const currentAudio = usePlayerStore((s) => s.items.find((i) => i.id === currentAudioId));
  const audioPlaying = usePlayerStore((s) => s.audioPlaying);
  const setAudioPlaying = usePlayerStore((s) => s.setAudioPlaying);
  const nextAudio = usePlayerStore((s) => s.nextAudio);

  const [moreOpen, setMoreOpen] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  // Hydrate IndexedDB + OPFS on boot
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Apply theme & color mix CSS variables to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", settings.theme);
    root.setAttribute("data-reduced-motion", settings.reducedMotion ? "true" : "false");
    const mix = getColorMix(settings.colorMix);
    root.style.setProperty("--up-c1", mix.c1);
    root.style.setProperty("--up-c2", mix.c2);
    root.style.setProperty("--up-c3", mix.c3);
    root.style.setProperty("--up-on-accent", mix.onAccent);
    root.style.setProperty("--up-grad", mix.gradient);
    root.style.setProperty("--up-glow", mix.glow);
  }, [settings.theme, settings.colorMix, settings.reducedMotion]);

  // Register YouTube-grade Offline Service Worker & cache loaded Next.js bundles
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onOn = () => setOnline(true);
    const onOff = () => setOnline(false);
    window.addEventListener("online", onOn);
    window.addEventListener("offline", onOff);

    const onBIP = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", onBIP);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register(assetPath("/sw.js"), { scope: assetPath("/") || "/" })
        .then((reg) => {
          setSwReady(true);
          // Tell SW to cache all currently loaded JS/CSS chunks for instant offline boot
          const urls = Array.from(document.querySelectorAll("script[src], link[rel='stylesheet'][href]"))
            .map((el) => (el as HTMLScriptElement).src || (el as HTMLLinkElement).href)
            .filter((u) => u && u.startsWith(window.location.origin));
          const sw = reg.active || reg.installing || reg.waiting;
          sw?.postMessage({ type: "CACHE_URLS", urls });
        })
        .catch((err) => {
          reportError("ERR-9001", err instanceof Error ? err.message : String(err));
        });
    }

    return () => {
      window.removeEventListener("online", onOn);
      window.removeEventListener("offline", onOff);
      window.removeEventListener("beforeinstallprompt", onBIP);
    };
  }, [setOnline, setSwReady, reportError]);

  // Import handlers (File System Access API first, <input> fallback!)
  const handleImportFiles = useCallback(async () => {
    try {
      const native = await pickFilesNative();
      if (native === null) {
        fileInputRef.current?.click();
        return;
      }
      const existing = new Set(usePlayerStore.getState().items.map((i) => i.id));
      const { added, skipped } = await ingestRawEntries(native, existing, setImportProgress);
      addItems(added);
      toast.success(`تمت إضافة ${added.length} ملف بنجاح${skipped ? ` (تخطي ${skipped})` : ""}`);
      setTimeout(() => setImportProgress(null), 1600);
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      reportError("ERR-1001", err instanceof Error ? err.message : String(err));
    }
  }, [addItems, setImportProgress, reportError]);

  const handleImportFolder = useCallback(async () => {
    try {
      const dir = await pickDirectoryNative();
      if (dir === null) {
        reportError("ERR-1002", "استخدام منتقي المجلدات البديل.");
        folderInputRef.current?.click();
        return;
      }
      setImportProgress({
        active: true,
        phase: "scanning",
        current: 0,
        total: 1,
        currentFile: `فحص مجلد ${dir.name}...`,
        added: 0,
        skipped: 0,
        startedAt: Date.now(),
      });
      const { entries, folder } = await scanDirectoryHandle(dir, (name, count) => {
        setImportProgress({
          active: true,
          phase: "scanning",
          current: count,
          total: count + 1,
          currentFile: name,
          added: 0,
          skipped: 0,
          startedAt: Date.now(),
        });
      });
      addFolder(folder);
      const existing = new Set(usePlayerStore.getState().items.map((i) => i.id));
      const { added, skipped } = await ingestRawEntries(entries, existing, setImportProgress);
      addItems(added);
      toast.success(`تم ربط مجلد «${folder.name}» وإضافة ${added.length} ملف${skipped ? ` (تخطي ${skipped})` : ""}`);
      setTimeout(() => setImportProgress(null), 1800);
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      reportError("ERR-1001", err instanceof Error ? err.message : String(err));
    }
  }, [addFolder, addItems, setImportProgress, reportError]);

  const onFallbackFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    const raw = files.map((f) => ({
      file: f,
      folderPath: (f as File & { webkitRelativePath?: string }).webkitRelativePath?.split("/").slice(0, -1).join("/") || "ملفات مختارة",
    }));
    const existing = new Set(usePlayerStore.getState().items.map((i) => i.id));
    const { added } = await ingestRawEntries(raw, existing, setImportProgress);
    addItems(added);
    toast.success(`تمت إضافة ${added.length} ملف`);
    setTimeout(() => setImportProgress(null), 1500);
  };

  if (!hydrated) {
    return (
      <div className="min-h-dvh w-full flex flex-col items-center justify-center gap-4 bg-[#07080d] text-white">
        <motion.div
          animate={{ scale: [0.95, 1.06, 0.95], rotate: [0, 6, 0] }}
          transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
        >
          <UsePlayerMark className="w-16 h-16" />
        </motion.div>
        <div className="text-center">
          <h1 className="text-2xl font-extrabold tracking-tight">USE PLAYER</h1>
          <p className="text-xs text-white/60 mt-1">by Joseph MR • جاري تهيئة المحركات المحلية...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh w-full max-w-full overflow-x-hidden flex flex-col">
      {/* Ambient background layer */}
      {settings.theme === "liquid-glass" && (
        <div
          className="fixed inset-0 -z-10 bg-cover bg-center opacity-55 pointer-events-none"
          style={{ backgroundImage: `url('${assetPath("/images/ambient-glass-bg.jpg")}')` }}
        />
      )}
      {settings.theme === "cyberpunk" && (
        <div
          className="fixed inset-0 -z-10 opacity-25 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(rgba(34,211,238,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.16) 1px, transparent 1px)",
            backgroundSize: "38px 38px",
          }}
        />
      )}

      <Toaster position="top-center" richColors theme={settings.theme === "minimal-studio" ? "light" : "dark"} />
      <AudioEngine />

      {/* Hidden fallback inputs for browsers without File System Access API */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="audio/*,video/*,image/*,application/pdf"
        className="hidden"
        onChange={onFallbackFiles}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        // @ts-expect-error webkitdirectory is supported in browsers
        webkitdirectory=""
        className="hidden"
        onChange={onFallbackFiles}
      />

      {/* Top Header */}
      <header className="sticky top-0 z-40 px-3 sm:px-6 py-2.5 backdrop-blur-xl border-b border-white/10" style={{ background: "var(--up-surface-strong)" }}>
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <button type="button" onClick={() => setTab("home")} className="flex items-center gap-2 shrink-0">
            <UsePlayerMark className="w-8 h-8" />
            <div className="hidden sm:block text-right leading-tight">
              <p className="font-extrabold text-sm tracking-tight">USE PLAYER</p>
              <p className="text-[10px] up-muted">Joseph MR</p>
            </div>
          </button>

          {/* Global Search */}
          <div className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`ابحث في ${items.length} ملف...`}
              className="w-full pr-9 pl-3 py-2 rounded-full bg-black/20 border border-white/12 text-xs sm:text-sm focus:outline-none focus:border-[var(--up-c1)]"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isOnline && (
              <span className="p-2 rounded-full bg-amber-500/20 text-amber-300" title="أوفلاين">
                <WifiOff className="w-4 h-4" />
              </span>
            )}
            {installPrompt && (
              <button
                type="button"
                onClick={async () => {
                  installPrompt.prompt();
                  await installPrompt.userChoice;
                  setInstallPrompt(null);
                }}
                className="up-btn-accent px-3 py-1.5 text-xs font-bold flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> تثبيت
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab("settings")}
              className={cn("p-2 rounded-full transition", activeTab === "settings" ? "bg-white/25" : "hover:bg-white/10")}
              title="الإعدادات"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full px-3 sm:px-6 pt-4 pb-32">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="w-full"
          >
            {activeTab === "home" && <HomeView onImportFiles={handleImportFiles} onImportFolder={handleImportFolder} />}
            {activeTab === "music" && <MusicPlayerView onImportFiles={handleImportFiles} />}
            {activeTab === "video" && <VideoPlayerView onImportFiles={handleImportFiles} />}
            {activeTab === "documents" && <DocumentViewer onImportFiles={handleImportFiles} />}
            {activeTab === "gallery" && <GalleryView onImportFiles={handleImportFiles} />}
            {activeTab === "artists" && <ArtistsView />}
            {activeTab === "albums" && <AlbumsView />}
            {activeTab === "folders" && <FoldersView onImportFolder={handleImportFolder} />}
            {activeTab === "playlists" && <PlaylistsView />}
            {activeTab === "links" && <ExternalLinksView />}
            {activeTab === "ai" && <AIAssistantView />}
            {activeTab === "storage" && <StorageView />}
            {activeTab === "settings" && <SettingsView />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Real-time Import Progress Bar Overlay */}
      <AnimatePresence>
        {importProgress && importProgress.active && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[105] w-[92vw] max-w-md up-card p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" style={{ color: "var(--up-c1)" }} />
                {importProgress.phase === "scanning" ? "جاري فحص المجلد..." : "جاري فهرسة الملفات..."}
              </span>
              <span className="tabular-nums">
                {importProgress.total > 0 ? Math.round((importProgress.current / importProgress.total) * 100) : 0}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-black/30 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${importProgress.total > 0 ? Math.min(100, (importProgress.current / importProgress.total) * 100) : 10}%`,
                  background: "var(--up-grad)",
                }}
              />
            </div>
            <p className="text-[11px] up-muted truncate">
              {importProgress.currentFile} ({importProgress.current}/{importProgress.total})
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Numeric Error Telemetry Banner (Copy Code + Send to AI) */}
      <AnimatePresence>
        {latestError && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-[130] w-[94vw] max-w-lg rounded-2xl bg-[#1f0d12]/95 border border-red-400/40 backdrop-blur-xl p-4 shadow-2xl text-white space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <code className="px-2 py-0.5 rounded bg-red-500/35 text-red-100 text-xs font-mono font-extrabold">
                      {latestError.code}
                    </code>
                    <span className="font-bold text-sm">{latestError.titleAr}</span>
                  </div>
                  {latestError.detail && <p className="text-xs text-white/70 mt-1 truncate">{latestError.detail}</p>}
                </div>
              </div>
              <button type="button" onClick={dismissError} className="p-1 rounded-full hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(latestError.code);
                  toast.success(`تم نسخ كود الخطأ ${latestError.code}`);
                }}
                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" /> نسخ رقم الخطأ
              </button>
              <button
                type="button"
                onClick={() => sendErrorToAI(latestError.code)}
                className="up-btn-accent px-3.5 py-1.5 text-xs font-bold flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" /> إرسال للمساعد الذكي لشرح وحل الخطأ
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Mini Audio Bar when listening outside Music tab */}
      {currentAudio && activeTab !== "music" && (
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed bottom-[76px] left-1/2 -translate-x-1/2 z-40 w-[92vw] max-w-md rounded-2xl bg-black/75 backdrop-blur-2xl border border-white/20 px-3 py-2 flex items-center gap-3 text-white shadow-2xl"
        >
          <button type="button" onClick={() => setTab("music")} className="w-9 h-9 rounded-xl overflow-hidden bg-white/10 shrink-0 flex items-center justify-center">
            {currentAudio.coverUrl ? <img src={currentAudio.coverUrl} alt="" className="w-full h-full object-cover" /> : <Music2 className="w-4 h-4" />}
          </button>
          <button type="button" onClick={() => setTab("music")} className="flex-1 min-w-0 text-right">
            <p className="text-xs font-bold truncate">{currentAudio.title}</p>
            <p className="text-[10px] text-white/60 truncate">{currentAudio.artist || "قيد التشغيل"}</p>
          </button>
          <button type="button" onClick={() => setAudioPlaying(!audioPlaying)} className="p-2 rounded-full bg-white text-black shrink-0">
            {audioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
          </button>
          <button type="button" onClick={nextAudio} className="p-1.5 rounded-full hover:bg-white/15 shrink-0">
            <SkipForward className="w-4 h-4" />
          </button>
        </motion.div>
      )}

      {/* Draggable Floating Video & AI */}
      <FloatingVideoMiniPlayer />
      <FloatingAIOrb />
      <MetadataEditorModal />

      {/* Expandable "More" Sections Drawer */}
      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.96 }}
              className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] w-[94vw] max-w-lg up-card p-4"
            >
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {MORE_NAV.map((n) => {
                  const Icon = n.icon;
                  const active = activeTab === n.id;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => { setTab(n.id); setMoreOpen(false); }}
                      className={cn(
                        "flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl text-xs font-bold transition",
                        active ? "up-btn-accent" : "bg-white/8 hover:bg-white/15"
                      )}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-[11px] text-center leading-tight">{n.label}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Sleek Bottom Taskbar / Navigation Bar */}
      <nav
        aria-label="التنقل الرئيسي"
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 w-[95vw] max-w-2xl rounded-full px-2 py-1.5 backdrop-blur-2xl border border-white/20 shadow-2xl flex items-center justify-between gap-0.5"
        style={{ background: "var(--up-surface-strong)" }}
      >
        {PRIMARY_NAV.map((n) => {
          const Icon = n.icon;
          const active = activeTab === n.id;
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => { setTab(n.id); setMoreOpen(false); }}
              className={cn(
                "relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-full transition",
                active ? "text-white font-bold" : "up-muted hover:text-[var(--up-text)]"
              )}
            >
              {active && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-full -z-10"
                  style={{ background: "var(--up-grad)", boxShadow: "0 4px 16px var(--up-glow)" }}
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-[9px] sm:text-[11px] truncate max-w-full">{n.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className={cn(
            "relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-full transition",
            moreOpen || MORE_NAV.some((m) => m.id === activeTab) ? "text-[var(--up-c1)] font-bold" : "up-muted hover:text-[var(--up-text)]"
          )}
        >
          <MoreHorizontal className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="text-[9px] sm:text-[11px]">المزيد</span>
        </button>
      </nav>
    </div>
  );
}
