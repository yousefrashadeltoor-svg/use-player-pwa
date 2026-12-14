import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { AIChatMessage, AppSettings, ErrorRecord, FolderEntry, MediaItem, Playlist } from "./types";

/* USE PLAYER — Zero-OOM Local Storage Engine
 * - Stores FileSystemFileHandle / FileSystemDirectoryHandle directly in IndexedDB (NO Base64 copies!)
 * - Stores thumbnails, edited covers, and exports inside OPFS (Origin Private File System) with IDB fallback
 * - Tracks and revokes ObjectURLs strictly to prevent memory leaks & Aw, Snap! crashes
 */

interface UsePlayerDB extends DBSchema {
  media: { key: string; value: MediaItem };
  fileHandles: { key: string; value: FileSystemFileHandle };
  dirHandles: { key: string; value: { id: string; name: string; handle: FileSystemDirectoryHandle } };
  fallbackBlobs: { key: string; value: Blob };
  folders: { key: string; value: FolderEntry };
  playlists: { key: string; value: Playlist };
  trash: { key: string; value: MediaItem };
  settings: { key: string; value: AppSettings };
  chat: { key: string; value: AIChatMessage };
  errors: { key: string; value: ErrorRecord };
  covers: { key: string; value: Blob }; // fallback if OPFS unavailable
}

let dbPromise: Promise<IDBPDatabase<UsePlayerDB>> | null = null;

export function getDB() {
  if (typeof window === "undefined") {
    throw new Error("IndexedDB is client-only");
  }
  if (!dbPromise) {
    dbPromise = openDB<UsePlayerDB>("use-player-db", 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("media")) db.createObjectStore("media", { keyPath: "id" });
        if (!db.objectStoreNames.contains("fileHandles")) db.createObjectStore("fileHandles");
        if (!db.objectStoreNames.contains("dirHandles")) db.createObjectStore("dirHandles", { keyPath: "id" });
        if (!db.objectStoreNames.contains("fallbackBlobs")) db.createObjectStore("fallbackBlobs");
        if (!db.objectStoreNames.contains("folders")) db.createObjectStore("folders", { keyPath: "id" });
        if (!db.objectStoreNames.contains("playlists")) db.createObjectStore("playlists", { keyPath: "id" });
        if (!db.objectStoreNames.contains("trash")) db.createObjectStore("trash", { keyPath: "id" });
        if (!db.objectStoreNames.contains("settings")) db.createObjectStore("settings");
        if (!db.objectStoreNames.contains("chat")) db.createObjectStore("chat", { keyPath: "id" });
        if (!db.objectStoreNames.contains("errors")) db.createObjectStore("errors", { keyPath: "id" });
        if (!db.objectStoreNames.contains("covers")) db.createObjectStore("covers");
      },
    });
  }
  return dbPromise;
}

// === Strict ObjectURL Registry (prevents OOM) ===
const activeObjectUrls = new Map<string, string>();

export function registerObjectUrl(key: string, blob: Blob | File): string {
  const prev = activeObjectUrls.get(key);
  if (prev) URL.revokeObjectURL(prev);
  const url = URL.createObjectURL(blob);
  activeObjectUrls.set(key, url);
  return url;
}

export function revokeObjectUrl(key: string) {
  const prev = activeObjectUrls.get(key);
  if (prev) {
    URL.revokeObjectURL(prev);
    activeObjectUrls.delete(key);
  }
}

export function revokeAllPlaybackUrls() {
  for (const [key, url] of activeObjectUrls.entries()) {
    if (key.startsWith("play:")) {
      URL.revokeObjectURL(url);
      activeObjectUrls.delete(key);
    }
  }
}

export function getActiveUrlCount(): number {
  return activeObjectUrls.size;
}

// === OPFS (Origin Private File System) ===
async function getOpfsDir(sub: "covers" | "exports"): Promise<FileSystemDirectoryHandle | null> {
  try {
    if (!navigator.storage?.getDirectory) return null;
    const root = await navigator.storage.getDirectory();
    return await root.getDirectoryHandle(sub, { create: true });
  } catch {
    return null;
  }
}

export async function saveCoverBlob(key: string, blob: Blob): Promise<string> {
  const safeName = key.replace(/[^a-zA-Z0-9._-]/g, "_");
  const dir = await getOpfsDir("covers");
  if (dir) {
    try {
      const fh = await dir.getFileHandle(safeName, { create: true });
      const writable = await fh.createWritable();
      await writable.write(blob);
      await writable.close();
      return `opfs:${safeName}`;
    } catch {
      // fall through to IDB
    }
  }
  const db = await getDB();
  await db.put("covers", blob, safeName);
  return `idb:${safeName}`;
}

export async function loadCoverBlob(coverKey?: string): Promise<Blob | null> {
  if (!coverKey) return null;
  if (coverKey.startsWith("opfs:")) {
    const name = coverKey.slice(5);
    const dir = await getOpfsDir("covers");
    if (dir) {
      try {
        const fh = await dir.getFileHandle(name);
        return await fh.getFile();
      } catch {
        return null;
      }
    }
  }
  const name = coverKey.replace(/^idb:/, "");
  const db = await getDB();
  return (await db.get("covers", name)) || null;
}

export async function deleteCoverBlob(coverKey?: string): Promise<void> {
  if (!coverKey) return;
  revokeObjectUrl(`cover:${coverKey}`);
  if (coverKey.startsWith("opfs:")) {
    const name = coverKey.slice(5);
    const dir = await getOpfsDir("covers");
    if (dir) {
      try {
        await dir.removeEntry(name);
      } catch {}
    }
    return;
  }
  const name = coverKey.replace(/^idb:/, "");
  const db = await getDB();
  await db.delete("covers", name);
}

export async function getOpfsStats(): Promise<{ coverCount: number; coverBytes: number; exportCount: number; exportBytes: number }> {
  let coverCount = 0, coverBytes = 0, exportCount = 0, exportBytes = 0;
  try {
    const cDir = await getOpfsDir("covers");
    if (cDir) {
      // @ts-expect-error async iterator on FileSystemDirectoryHandle
      for await (const [, entry] of cDir.entries()) {
        if (entry.kind === "file") {
          const f = await (entry as FileSystemFileHandle).getFile();
          coverCount++;
          coverBytes += f.size;
        }
      }
    }
    const eDir = await getOpfsDir("exports");
    if (eDir) {
      // @ts-expect-error async iterator on FileSystemDirectoryHandle
      for await (const [, entry] of eDir.entries()) {
        if (entry.kind === "file") {
          const f = await (entry as FileSystemFileHandle).getFile();
          exportCount++;
          exportBytes += f.size;
        }
      }
    }
  } catch {}
  return { coverCount, coverBytes, exportCount, exportBytes };
}

// === File System Access Permission Helpers ===
type PermissionHandle = FileSystemHandle & {
  queryPermission?: (opts: { mode: "read" | "readwrite" }) => Promise<PermissionState>;
  requestPermission?: (opts: { mode: "read" | "readwrite" }) => Promise<PermissionState>;
};

export async function queryHandlePermission(handle: FileSystemHandle): Promise<PermissionState> {
  const h = handle as PermissionHandle;
  if (!h.queryPermission) return "granted";
  try {
    return await h.queryPermission({ mode: "read" });
  } catch {
    return "prompt";
  }
}

export async function ensureHandlePermission(handle: FileSystemHandle, interactive = true): Promise<boolean> {
  const h = handle as PermissionHandle;
  if (!h.queryPermission) return true;
  try {
    const cur = await h.queryPermission({ mode: "read" });
    if (cur === "granted") return true;
    if (!interactive || !h.requestPermission) return false;
    const next = await h.requestPermission({ mode: "read" });
    return next === "granted";
  } catch {
    return false;
  }
}

export async function resolveMediaFile(item: MediaItem, interactive = true): Promise<File | Blob | null> {
  if (item.source === "external") return null;
  const db = await getDB();
  if (item.source === "handle") {
    const handle = await db.get("fileHandles", item.id);
    if (!handle) return null;
    const ok = await ensureHandlePermission(handle, interactive);
    if (!ok) return null;
    try {
      return await handle.getFile();
    } catch {
      return null;
    }
  }
  return (await db.get("fallbackBlobs", item.id)) || null;
}

export async function getPlaybackUrl(item: MediaItem, slot: "audio" | "video" | "pdf" | "image" = "audio"): Promise<string | null> {
  if (item.source === "external") {
    return item.externalUrl || null;
  }
  const file = await resolveMediaFile(item, true);
  if (!file) return null;
  return registerObjectUrl(`play:${slot}:${item.id}`, file);
}

// === Persistent Storage & Capabilities ===
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    const already = await navigator.storage.persisted();
    if (already) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function getStorageCapabilities() {
  const w = typeof window !== "undefined" ? (window as unknown as Record<string, unknown>) : {};
  const persisted = navigator.storage?.persisted ? await navigator.storage.persisted().catch(() => false) : false;
  const estimate = navigator.storage?.estimate ? await navigator.storage.estimate().catch(() => ({})) : {};
  let opfsSupported = false;
  try {
    if (navigator.storage?.getDirectory) {
      await navigator.storage.getDirectory();
      opfsSupported = true;
    }
  } catch {}

  return {
    fileSystemAccess: typeof w.showOpenFilePicker === "function",
    directoryPicker: typeof w.showDirectoryPicker === "function",
    opfs: opfsSupported,
    persistentStorage: persisted,
    serviceWorker: "serviceWorker" in navigator,
    mediaSession: "mediaSession" in navigator,
    pictureInPicture: "pictureInPictureEnabled" in document && Boolean(document.pictureInPictureEnabled),
    webAudio: typeof w.AudioContext === "function" || typeof w.webkitAudioContext === "function",
    webCodecs: typeof w.VideoEncoder === "function",
    mediaRecorder: typeof w.MediaRecorder === "function",
    usageBytes: Number((estimate as StorageEstimate).usage || 0),
    quotaBytes: Number((estimate as StorageEstimate).quota || 0),
  };
}

// === Clean Delete (removes metadata, handle, fallback blob, OPFS cover, ObjectURLs) ===
export async function permanentlyPurgeItem(item: MediaItem): Promise<void> {
  const db = await getDB();
  await Promise.allSettled([
    db.delete("media", item.id),
    db.delete("trash", item.id),
    db.delete("fileHandles", item.id),
    db.delete("fallbackBlobs", item.id),
    deleteCoverBlob(item.coverKey),
  ]);
  revokeObjectUrl(`play:audio:${item.id}`);
  revokeObjectUrl(`play:video:${item.id}`);
  revokeObjectUrl(`play:pdf:${item.id}`);
  revokeObjectUrl(`play:image:${item.id}`);
}
