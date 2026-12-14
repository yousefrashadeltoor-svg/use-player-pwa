"use client";

import { create } from "zustand";
import type {
  ActiveTab,
  AIChatMessage,
  AIContextState,
  AppSettings,
  ErrorRecord,
  FolderEntry,
  ImportProgress,
  MediaItem,
  Playlist,
  RepeatMode,
} from "@/lib/types";
import {
  deleteCoverBlob,
  getDB,
  loadCoverBlob,
  permanentlyPurgeItem,
  queryHandlePermission,
  registerObjectUrl,
  requestPersistentStorage,
  saveCoverBlob,
} from "@/lib/storage";
import { createErrorRecord } from "@/lib/errors";
import { assetPath, isStaticMode, uid } from "@/lib/utils";

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "liquid-glass",
  colorMix: "aurora-violet",
  videoSkin: "vidlux-aurora",
  userName: "صديقي",
  autoPauseAudioOnVideo: true,
  vinylModeDefault: false,
  eqEnabled: true,
  eqPreset: "flat",
  eqBands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  gestureSeek: true,
  gestureVolume: true,
  gestureBrightness: true,
  gestureDoubleTap: true,
  gestureSuggestionsSwipe: true,
  doubleTapSeconds: 10,
  suggestionsThresholdSec: 20,
  pdfRenderScale: 2,
  ocrLanguage: "ara+eng",
  ocrAutoCopy: true,
  aiThinkingDefault: true,
  aiBackgroundUrl: assetPath("/images/ai-polar-bg.jpg"),
  showFloatingAI: true,
  reducedMotion: false,
  autoPersistStorage: true,
};

interface PlayerState {
  hydrated: boolean;
  activeTab: ActiveTab;
  searchQuery: string;

  // Library
  items: MediaItem[];
  trash: MediaItem[];
  folders: FolderEntry[];
  playlists: Playlist[];

  // Audio playback
  currentAudioId: string | null;
  audioQueue: string[];
  audioPlaying: boolean;
  audioTime: number;
  audioDuration: number;
  audioVolume: number;
  audioMuted: boolean;
  repeatMode: RepeatMode;
  shuffle: boolean;
  sleepTimerEnd: number | null;
  audioSeekRequest: number | null;

  // Video playback
  currentVideoId: string | null;
  videoFloating: boolean;
  videoPlaying: boolean;

  // Active document / image
  currentDocId: string | null;
  currentImageId: string | null;

  // Modals & overlays
  editingItemId: string | null;
  importProgress: ImportProgress | null;
  latestError: ErrorRecord | null;
  errors: ErrorRecord[];
  floatingAIOpen: boolean;
  pendingAIPrompt: string | null;

  // AI
  chatMessages: AIChatMessage[];
  aiContext: AIContextState;

  // Settings & PWA
  settings: AppSettings;
  isOnline: boolean;
  swReady: boolean;

  // Actions
  hydrate: () => Promise<void>;
  setTab: (tab: ActiveTab) => void;
  setSearchQuery: (q: string) => void;
  addItems: (items: MediaItem[]) => void;
  addFolder: (folder: FolderEntry) => void;
  updateFolderPermission: (id: string, state: "granted" | "prompt" | "denied") => void;
  updateItemMeta: (id: string, patch: Partial<MediaItem>) => Promise<void>;
  applyItemCover: (id: string, blob: Blob) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  softDeleteItem: (id: string) => Promise<void>;
  restoreItem: (id: string) => Promise<void>;
  purgeItem: (id: string) => Promise<void>;
  emptyTrash: () => Promise<void>;

  // Playlists
  createPlaylist: (name: string, itemIds?: string[], description?: string, sourcePlatform?: Playlist["sourcePlatform"], sourceUrl?: string) => Playlist;
  duplicatePlaylist: (id: string) => Playlist | null;
  updatePlaylist: (id: string, patch: Partial<Playlist>) => Promise<void>;
  applyPlaylistCover: (id: string, blob: Blob) => Promise<void>;
  deletePlaylist: (id: string) => Promise<void>;
  addToPlaylist: (playlistId: string, itemIds: string[]) => Promise<void>;
  removeFromPlaylist: (playlistId: string, itemId: string) => Promise<void>;
  reorderPlaylist: (playlistId: string, orderedIds: string[]) => Promise<void>;

  // Playback routing
  openMedia: (item: MediaItem, queue?: MediaItem[]) => void;
  setAudioPlaying: (p: boolean) => void;
  setAudioProgress: (time: number, duration: number) => void;
  requestAudioSeek: (sec: number) => void;
  clearAudioSeek: () => void;
  setAudioVolume: (v: number) => void;
  toggleAudioMute: () => void;
  nextAudio: () => void;
  prevAudio: () => void;
  cycleRepeat: () => void;
  setRepeatMode: (m: RepeatMode) => void;
  setShuffle: (s: boolean) => void;
  setSleepTimer: (minutes: number | null) => void;
  setVideoFloating: (f: boolean) => void;
  setVideoPlaying: (p: boolean) => void;
  closeVideo: () => void;
  setCurrentDoc: (id: string | null) => void;
  setCurrentImage: (id: string | null) => void;

  // UI / Errors / AI / Settings
  setEditingItem: (id: string | null) => void;
  setImportProgress: (p: ImportProgress | null) => void;
  reportError: (code: string, detail?: string, context?: Record<string, unknown>) => ErrorRecord;
  dismissLatestError: () => void;
  clearErrors: () => Promise<void>;
  sendErrorToAI: (code: string) => void;
  setFloatingAIOpen: (open: boolean) => void;
  setPendingAIPrompt: (p: string | null) => void;
  appendChatMessage: (msg: AIChatMessage) => Promise<void>;
  clearChat: () => Promise<void>;
  setAIContext: (ctx: AIContextState) => void;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  setOnline: (on: boolean) => void;
  setSwReady: (ready: boolean) => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  hydrated: false,
  activeTab: "home",
  searchQuery: "",

  items: [],
  trash: [],
  folders: [],
  playlists: [],

  currentAudioId: null,
  audioQueue: [],
  audioPlaying: false,
  audioTime: 0,
  audioDuration: 0,
  audioVolume: 0.85,
  audioMuted: false,
  repeatMode: "off",
  shuffle: false,
  sleepTimerEnd: null,
  audioSeekRequest: null,

  currentVideoId: null,
  videoFloating: false,
  videoPlaying: false,

  currentDocId: null,
  currentImageId: null,

  editingItemId: null,
  importProgress: null,
  latestError: null,
  errors: [],
  floatingAIOpen: false,
  pendingAIPrompt: null,

  chatMessages: [],
  aiContext: { recentReplies: [] },

  settings: DEFAULT_SETTINGS,
  isOnline: true,
  swReady: false,

  hydrate: async () => {
    try {
      const db = await getDB();
      const [rawItems, rawTrash, rawFolders, rawPlaylists, savedSettings, rawChat, rawErrors, dirHandles] =
        await Promise.all([
          db.getAll("media"),
          db.getAll("trash"),
          db.getAll("folders"),
          db.getAll("playlists"),
          db.get("settings", "default"),
          db.getAll("chat"),
          db.getAll("errors"),
          db.getAll("dirHandles"),
        ]);

      // Rehydrate cover ObjectURLs from OPFS lazily & safely
      const hydrateCovers = async (list: MediaItem[]) =>
        Promise.all(
          list.map(async (it) => {
            if (it.coverKey) {
              const b = await loadCoverBlob(it.coverKey);
              if (b) return { ...it, coverUrl: registerObjectUrl(`cover:${it.coverKey}`, b) };
            }
            return it;
          })
        );

      const [items, trash] = await Promise.all([hydrateCovers(rawItems), hydrateCovers(rawTrash)]);

      const playlists = await Promise.all(
        rawPlaylists.map(async (pl) => {
          if (pl.coverKey) {
            const b = await loadCoverBlob(pl.coverKey);
            if (b) return { ...pl, coverUrl: registerObjectUrl(`cover:${pl.coverKey}`, b) };
          }
          return pl;
        })
      );

      // Check directory handle permissions
      const permMap = new Map<string, PermissionState>();
      for (const dh of dirHandles) {
        permMap.set(dh.id, await queryHandlePermission(dh.handle));
      }
      const folders = rawFolders.map((f) => ({
        ...f,
        permissionState: (permMap.get(f.id) || f.permissionState || "prompt") as "granted" | "prompt" | "denied",
      }));

      const settings: AppSettings = { ...DEFAULT_SETTINGS, ...(savedSettings || {}) };
      if (settings.autoPersistStorage) {
        requestPersistentStorage().catch(() => {});
      }

      // Check ?tab= shortcut param
      let initialTab: ActiveTab = "home";
      if (typeof window !== "undefined") {
        const t = new URLSearchParams(window.location.search).get("tab") as ActiveTab | null;
        if (t && ["home","music","video","documents","gallery","artists","albums","folders","playlists","links","ai","storage","settings"].includes(t)) {
          initialTab = t;
        }
      }

      set({
        hydrated: true,
        activeTab: initialTab,
        items: items.sort((a, b) => b.addedAt - a.addedAt),
        trash: trash.sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0)),
        folders,
        playlists: playlists.sort((a, b) => b.updatedAt - a.updatedAt),
        settings,
        chatMessages: rawChat.sort((a, b) => a.timestamp - b.timestamp),
        errors: rawErrors.sort((a, b) => b.timestamp - a.timestamp).slice(0, 100),
        isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
      });
    } catch (err) {
      set({ hydrated: true });
      get().reportError("ERR-2002", err instanceof Error ? err.message : String(err));
    }
  },

  setTab: (tab) => set({ activeTab: tab }),
  setSearchQuery: (q) => set({ searchQuery: q }),

  addItems: (newItems) =>
    set((s) => {
      const map = new Map(s.items.map((i) => [i.id, i]));
      for (const n of newItems) map.set(n.id, n);
      return { items: Array.from(map.values()).sort((a, b) => b.addedAt - a.addedAt) };
    }),

  addFolder: (folder) =>
    set((s) => ({
      folders: [folder, ...s.folders.filter((f) => f.id !== folder.id)],
    })),

  updateFolderPermission: (id, state) =>
    set((s) => ({
      folders: s.folders.map((f) => (f.id === id ? { ...f, permissionState: state } : f)),
    })),

  updateItemMeta: async (id, patch) => {
    const cur = get().items.find((i) => i.id === id);
    if (!cur) return;
    const updated = { ...cur, ...patch };
    set((s) => ({ items: s.items.map((i) => (i.id === id ? updated : i)) }));
    const db = await getDB();
    const { coverUrl: _drop, ...persistable } = updated;
    void _drop;
    await db.put("media", persistable);
  },

  applyItemCover: async (id, blob) => {
    const cur = get().items.find((i) => i.id === id);
    if (!cur) return;
    if (cur.coverKey) await deleteCoverBlob(cur.coverKey);
    const coverKey = await saveCoverBlob(`${id}_${Date.now()}.webp`, blob);
    const coverUrl = registerObjectUrl(`cover:${coverKey}`, blob);
    const updated = { ...cur, coverKey, coverUrl };
    set((s) => ({ items: s.items.map((i) => (i.id === id ? updated : i)) }));
    const db = await getDB();
    const { coverUrl: _drop, ...persistable } = updated;
    void _drop;
    await db.put("media", persistable);
  },

  toggleFavorite: async (id) => {
    const cur = get().items.find((i) => i.id === id);
    if (!cur) return;
    await get().updateItemMeta(id, { isFavorite: !cur.isFavorite });
  },

  softDeleteItem: async (id) => {
    const cur = get().items.find((i) => i.id === id);
    if (!cur) return;
    const trashed: MediaItem = { ...cur, deletedAt: Date.now() };
    const db = await getDB();
    const { coverUrl: _drop, ...persistable } = trashed;
    void _drop;
    await db.delete("media", id);
    await db.put("trash", persistable);

    // Clean references from playlists in state & DB
    const updatedPlaylists = get().playlists.map((p) =>
      p.itemIds.includes(id) ? { ...p, itemIds: p.itemIds.filter((x) => x !== id), updatedAt: Date.now() } : p
    );
    for (const p of updatedPlaylists) {
      const { coverUrl: _c, ...pp } = p;
      void _c;
      await db.put("playlists", pp);
    }

    set((s) => ({
      items: s.items.filter((i) => i.id !== id),
      trash: [trashed, ...s.trash],
      playlists: updatedPlaylists,
      currentAudioId: s.currentAudioId === id ? null : s.currentAudioId,
      audioPlaying: s.currentAudioId === id ? false : s.audioPlaying,
      currentVideoId: s.currentVideoId === id ? null : s.currentVideoId,
      currentDocId: s.currentDocId === id ? null : s.currentDocId,
      currentImageId: s.currentImageId === id ? null : s.currentImageId,
      aiContext: { ...s.aiContext, lastDeletedItemId: id },
    }));
  },

  restoreItem: async (id) => {
    const cur = get().trash.find((i) => i.id === id);
    if (!cur) return;
    const restored: MediaItem = { ...cur, deletedAt: undefined };
    const db = await getDB();
    const { coverUrl: _drop, ...persistable } = restored;
    void _drop;
    await db.delete("trash", id);
    await db.put("media", persistable);
    set((s) => ({
      trash: s.trash.filter((i) => i.id !== id),
      items: [restored, ...s.items],
    }));
  },

  purgeItem: async (id) => {
    const cur = get().trash.find((i) => i.id === id) || get().items.find((i) => i.id === id);
    if (!cur) return;
    await permanentlyPurgeItem(cur);
    set((s) => ({
      trash: s.trash.filter((i) => i.id !== id),
      items: s.items.filter((i) => i.id !== id),
    }));
  },

  emptyTrash: async () => {
    const list = get().trash;
    await Promise.allSettled(list.map((i) => permanentlyPurgeItem(i)));
    set({ trash: [] });
  },

  createPlaylist: (name, itemIds = [], description = "", sourcePlatform, sourceUrl) => {
    const now = Date.now();
    const pl: Playlist = {
      id: uid("pl"),
      name: name.trim() || "قائمة جديدة",
      description,
      itemIds,
      sourcePlatform,
      sourceUrl,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({ playlists: [pl, ...s.playlists] }));
    getDB().then((db) => db.put("playlists", pl)).catch(() => {});
    return pl;
  },

  duplicatePlaylist: (id) => {
    const src = get().playlists.find((p) => p.id === id);
    if (!src) return null;
    const now = Date.now();
    const dup: Playlist = {
      ...src,
      id: uid("pl"),
      name: `${src.name} (نسخة)`,
      itemIds: [...src.itemIds],
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({ playlists: [dup, ...s.playlists] }));
    const { coverUrl: _c, ...persistable } = dup;
    void _c;
    getDB().then((db) => db.put("playlists", persistable)).catch(() => {});
    return dup;
  },

  updatePlaylist: async (id, patch) => {
    const cur = get().playlists.find((p) => p.id === id);
    if (!cur) return;
    const updated = { ...cur, ...patch, updatedAt: Date.now() };
    set((s) => ({ playlists: s.playlists.map((p) => (p.id === id ? updated : p)) }));
    const db = await getDB();
    const { coverUrl: _c, ...persistable } = updated;
    void _c;
    await db.put("playlists", persistable);
  },

  applyPlaylistCover: async (id, blob) => {
    const cur = get().playlists.find((p) => p.id === id);
    if (!cur) return;
    if (cur.coverKey) await deleteCoverBlob(cur.coverKey);
    const coverKey = await saveCoverBlob(`pl_${id}_${Date.now()}.webp`, blob);
    const coverUrl = registerObjectUrl(`cover:${coverKey}`, blob);
    await get().updatePlaylist(id, { coverKey, coverUrl });
  },

  deletePlaylist: async (id) => {
    const cur = get().playlists.find((p) => p.id === id);
    if (cur?.coverKey) await deleteCoverBlob(cur.coverKey);
    set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) }));
    const db = await getDB();
    await db.delete("playlists", id);
  },

  addToPlaylist: async (playlistId, itemIds) => {
    const cur = get().playlists.find((p) => p.id === playlistId);
    if (!cur) return;
    const merged = Array.from(new Set([...cur.itemIds, ...itemIds]));
    await get().updatePlaylist(playlistId, { itemIds: merged });
  },

  removeFromPlaylist: async (playlistId, itemId) => {
    const cur = get().playlists.find((p) => p.id === playlistId);
    if (!cur) return;
    await get().updatePlaylist(playlistId, { itemIds: cur.itemIds.filter((x) => x !== itemId) });
  },

  reorderPlaylist: async (playlistId, orderedIds) => {
    await get().updatePlaylist(playlistId, { itemIds: orderedIds });
  },

  openMedia: (item, queue) => {
    // Update playCount & lastPlayedAt asynchronously
    get().updateItemMeta(item.id, { playCount: (item.playCount || 0) + 1, lastPlayedAt: Date.now() }).catch(() => {});
    if (item.kind === "audio") {
      const qIds = queue
        ? queue.filter((x) => x.kind === "audio").map((x) => x.id)
        : get().items.filter((x) => x.kind === "audio").map((x) => x.id);
      if (!qIds.includes(item.id)) qIds.unshift(item.id);
      set({
        currentAudioId: item.id,
        audioQueue: qIds,
        audioPlaying: true,
        audioTime: 0,
        activeTab: "music",
      });
    } else if (item.kind === "video") {
      const autoPause = get().settings.autoPauseAudioOnVideo;
      set((s) => ({
        currentVideoId: item.id,
        videoPlaying: true,
        videoFloating: false,
        audioPlaying: autoPause ? false : s.audioPlaying,
        activeTab: "video",
      }));
    } else if (item.kind === "pdf") {
      set({ currentDocId: item.id, activeTab: "documents" });
    } else if (item.kind === "image") {
      set({ currentImageId: item.id, activeTab: "gallery" });
    }
  },

  setAudioPlaying: (p) => set({ audioPlaying: p }),
  setAudioProgress: (time, duration) => set({ audioTime: time, audioDuration: duration }),
  requestAudioSeek: (sec) => set({ audioSeekRequest: sec }),
  clearAudioSeek: () => set({ audioSeekRequest: null }),
  setAudioVolume: (v) => set({ audioVolume: Math.max(0, Math.min(1, v)), audioMuted: v === 0 }),
  toggleAudioMute: () => set((s) => ({ audioMuted: !s.audioMuted })),

  nextAudio: () => {
    const { audioQueue, currentAudioId, shuffle, repeatMode, items } = get();
    const q = audioQueue.length ? audioQueue : items.filter((i) => i.kind === "audio").map((i) => i.id);
    if (!q.length) return;
    if (shuffle && q.length > 1) {
      const others = q.filter((id) => id !== currentAudioId);
      const next = others[Math.floor(Math.random() * others.length)];
      set({ currentAudioId: next, audioPlaying: true, audioTime: 0 });
      return;
    }
    const idx = currentAudioId ? q.indexOf(currentAudioId) : -1;
    if (idx + 1 < q.length) {
      set({ currentAudioId: q[idx + 1], audioPlaying: true, audioTime: 0 });
    } else if (repeatMode === "all") {
      set({ currentAudioId: q[0], audioPlaying: true, audioTime: 0 });
    } else {
      set({ audioPlaying: false });
    }
  },

  prevAudio: () => {
    const { audioQueue, currentAudioId, audioTime, items } = get();
    if (audioTime > 3) {
      set({ audioSeekRequest: 0 });
      return;
    }
    const q = audioQueue.length ? audioQueue : items.filter((i) => i.kind === "audio").map((i) => i.id);
    if (!q.length) return;
    const idx = currentAudioId ? q.indexOf(currentAudioId) : 0;
    const prevIdx = idx <= 0 ? q.length - 1 : idx - 1;
    set({ currentAudioId: q[prevIdx], audioPlaying: true, audioTime: 0 });
  },

  cycleRepeat: () =>
    set((s) => ({
      repeatMode: s.repeatMode === "off" ? "all" : s.repeatMode === "all" ? "one" : "off",
    })),
  setRepeatMode: (m) => set({ repeatMode: m }),
  setShuffle: (sh) => set({ shuffle: sh }),
  setSleepTimer: (minutes) =>
    set({ sleepTimerEnd: minutes && minutes > 0 ? Date.now() + minutes * 60_000 : null }),

  setVideoFloating: (f) => set({ videoFloating: f }),
  setVideoPlaying: (p) =>
    set((s) => ({
      videoPlaying: p,
      audioPlaying: p && s.settings.autoPauseAudioOnVideo ? false : s.audioPlaying,
    })),
  closeVideo: () => set({ currentVideoId: null, videoFloating: false, videoPlaying: false }),
  setCurrentDoc: (id) => set({ currentDocId: id }),
  setCurrentImage: (id) => set({ currentImageId: id }),

  setEditingItem: (id) => set({ editingItemId: id }),
  setImportProgress: (p) => set({ importProgress: p }),

  reportError: (code, detail, context) => {
    const rec = createErrorRecord(code, detail, context);
    set((s) => ({ latestError: rec, errors: [rec, ...s.errors].slice(0, 100) }));
    getDB().then((db) => db.put("errors", rec)).catch(() => {});
    if (!isStaticMode() && typeof fetch !== "undefined") {
      fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ error: rec }),
      }).catch(() => {});
    }
    return rec;
  },

  dismissLatestError: () => set({ latestError: null }),
  clearErrors: async () => {
    set({ errors: [], latestError: null });
    const db = await getDB();
    await db.clear("errors");
  },

  sendErrorToAI: (code) =>
    set({
      latestError: null,
      activeTab: "ai",
      floatingAIOpen: false,
      pendingAIPrompt: `اشرح الخطأ ${code} وقولي أحله إزاي`,
    }),

  setFloatingAIOpen: (open) => set({ floatingAIOpen: open }),
  setPendingAIPrompt: (p) => set({ pendingAIPrompt: p }),

  appendChatMessage: async (msg) => {
    set((s) => ({ chatMessages: [...s.chatMessages, msg] }));
    const db = await getDB();
    // Don't persist huge blob URLs for chat images
    const clean = msg.imageUrl?.startsWith("blob:") ? { ...msg, imageUrl: undefined } : msg;
    await db.put("chat", clean);
  },

  clearChat: async () => {
    set({ chatMessages: [], aiContext: { recentReplies: [] } });
    const db = await getDB();
    await db.clear("chat");
  },

  setAIContext: (ctx) => set({ aiContext: ctx }),

  updateSettings: async (patch) => {
    const next = { ...get().settings, ...patch };
    set({ settings: next });
    const db = await getDB();
    await db.put("settings", next, "default");
  },

  setOnline: (on) => set({ isOnline: on }),
  setSwReady: (ready) => set({ swReady: ready }),
}));
