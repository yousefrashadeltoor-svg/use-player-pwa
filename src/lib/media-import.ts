import type { FolderEntry, ImportProgress, MediaItem, MediaKind } from "./types";
import { getDB, registerObjectUrl, saveCoverBlob } from "./storage";
import { assetPath, cleanFileTitle, detectMediaKind, uid } from "./utils";

interface RawEntry {
  file: File;
  handle?: FileSystemFileHandle;
  folderPath: string;
  folderId?: string;
}

function yieldToMain(): Promise<void> {
  return new Promise((r) => setTimeout(r, 0));
}

async function createImageThumbnail(blob: Blob, maxDim = 420): Promise<{ thumb?: Blob; width?: number; height?: number }> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("img"));
      img.src = url;
    });
    const w = img.naturalWidth || 0;
    const h = img.naturalHeight || 0;
    if (!w || !h) return {};
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * scale));
    const ch = Math.max(1, Math.round(h * scale));
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { width: w, height: h };
    ctx.drawImage(img, 0, 0, cw, ch);
    const thumb = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", 0.78));
    return { thumb: thumb || undefined, width: w, height: h };
  } catch {
    return {};
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function createVideoMeta(file: File): Promise<{ thumb?: Blob; duration?: number; width?: number; height?: number }> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "metadata";
  video.muted = true;
  video.playsInline = true;
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("timeout")), 4500);
      video.onloadedmetadata = () => {
        clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timer);
        reject(new Error("err"));
      };
      video.src = url;
    });
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const width = video.videoWidth || 0;
    const height = video.videoHeight || 0;
    let thumb: Blob | undefined;
    if (width && height) {
      const seekTo = duration > 2 ? Math.min(duration * 0.15, 6) : 0;
      if (seekTo > 0) {
        await new Promise<void>((resolve) => {
          const t = setTimeout(resolve, 2500);
          video.onseeked = () => {
            clearTimeout(t);
            resolve();
          };
          try {
            video.currentTime = seekTo;
          } catch {
            clearTimeout(t);
            resolve();
          }
        });
      }
      const scale = Math.min(1, 480 / Math.max(width, height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const b = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", 0.76));
        if (b) thumb = b;
      }
    }
    return { thumb, duration, width, height };
  } catch {
    return {};
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

async function extractAudioMeta(file: File): Promise<{
  title?: string;
  artist?: string;
  album?: string;
  genre?: string;
  year?: number;
  duration?: number;
  cover?: Blob;
}> {
  try {
    const mm = await import("music-metadata");
    const meta = await mm.parseBlob(file, { duration: true, skipPostHeaders: true });
    let cover: Blob | undefined;
    const pic = meta.common.picture?.[0];
    if (pic && pic.data) {
      const bytes = new Uint8Array(pic.data.byteLength);
      bytes.set(pic.data);
      const raw = new Blob([bytes.buffer], { type: pic.format || "image/jpeg" });
      const resized = await createImageThumbnail(raw, 512);
      cover = resized.thumb || raw;
    }
    return {
      title: meta.common.title?.trim() || undefined,
      artist: meta.common.artist?.trim() || undefined,
      album: meta.common.album?.trim() || undefined,
      genre: (meta.common.genres?.[0] || "").trim() || undefined,
      year: meta.common.year || undefined,
      duration: meta.format.duration || undefined,
      cover,
    };
  } catch {
    // Fallback quick duration check
    const url = URL.createObjectURL(file);
    try {
      const audio = new Audio();
      audio.preload = "metadata";
      await new Promise<void>((res) => {
        const t = setTimeout(res, 2000);
        audio.onloadedmetadata = () => {
          clearTimeout(t);
          res();
        };
        audio.onerror = () => {
          clearTimeout(t);
          res();
        };
        audio.src = url;
      });
      return { duration: Number.isFinite(audio.duration) ? audio.duration : undefined };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

async function classifyWithWorker(entries: RawEntry[]): Promise<{ idx: number; id: string; kind: MediaKind; title: string; ext: string }[]> {
  try {
    const worker = new Worker(assetPath("/workers/indexer.worker.js"));
    return await new Promise((resolve, reject) => {
      worker.onmessage = (ev) => {
        if (ev.data?.type === "DONE") {
          worker.terminate();
          resolve(ev.data.accepted);
        }
      };
      worker.onerror = (e) => {
        worker.terminate();
        reject(e);
      };
      worker.postMessage({
        type: "CLASSIFY_BATCH",
        entries: entries.map((e, idx) => ({
          idx,
          name: e.file.name,
          mime: e.file.type,
          size: e.file.size,
          lastModified: e.file.lastModified,
          folderPath: e.folderPath,
        })),
      });
    });
  } catch {
    // Fallback inline classification
    const out: { idx: number; id: string; kind: MediaKind; title: string; ext: string }[] = [];
    entries.forEach((e, idx) => {
      const kind = detectMediaKind(e.file.name, e.file.type);
      if (!kind) return;
      out.push({
        idx,
        id: uid("m"),
        kind,
        title: cleanFileTitle(e.file.name),
        ext: (e.file.name.split(".").pop() || "").toLowerCase(),
      });
    });
    return out;
  }
}

export async function ingestRawEntries(
  entries: RawEntry[],
  existingIds: Set<string>,
  onProgress: (p: ImportProgress) => void
): Promise<{ added: MediaItem[]; skipped: number }> {
  const startedAt = Date.now();
  onProgress({
    active: true,
    phase: "classifying",
    current: 0,
    total: entries.length,
    currentFile: "جاري فهرسة الملفات...",
    added: 0,
    skipped: 0,
    startedAt,
  });

  const classified = await classifyWithWorker(entries);
  const db = await getDB();
  const added: MediaItem[] = [];
  let skipped = entries.length - classified.length;

  for (let i = 0; i < classified.length; i++) {
    const c = classified[i];
    const raw = entries[c.idx];
    if (existingIds.has(c.id)) {
      skipped++;
      continue;
    }

    onProgress({
      active: true,
      phase: "metadata",
      current: i + 1,
      total: classified.length,
      currentFile: raw.file.name,
      added: added.length,
      skipped,
      startedAt,
    });

    let title = c.title;
    let artist: string | undefined;
    let album: string | undefined;
    let genre: string | undefined;
    let year: number | undefined;
    let duration: number | undefined;
    let width: number | undefined;
    let height: number | undefined;
    let coverKey: string | undefined;
    let coverUrl: string | undefined;

    if (c.kind === "audio") {
      const m = await extractAudioMeta(raw.file);
      if (m.title) title = m.title;
      artist = m.artist;
      album = m.album;
      genre = m.genre;
      year = m.year;
      duration = m.duration;
      if (m.cover) {
        coverKey = await saveCoverBlob(`${c.id}.webp`, m.cover);
        coverUrl = registerObjectUrl(`cover:${coverKey}`, m.cover);
      }
    } else if (c.kind === "video") {
      const m = await createVideoMeta(raw.file);
      duration = m.duration;
      width = m.width;
      height = m.height;
      if (m.thumb) {
        coverKey = await saveCoverBlob(`${c.id}.webp`, m.thumb);
        coverUrl = registerObjectUrl(`cover:${coverKey}`, m.thumb);
      }
    } else if (c.kind === "image") {
      const m = await createImageThumbnail(raw.file, 480);
      width = m.width;
      height = m.height;
      if (m.thumb) {
        coverKey = await saveCoverBlob(`${c.id}.webp`, m.thumb);
        coverUrl = registerObjectUrl(`cover:${coverKey}`, m.thumb);
      }
    }

    // Store handle directly (zero copy!) or fallback blob ONLY when browser lacks FSA and file is <= 120MB
    let source: MediaItem["source"] = "handle";
    if (raw.handle) {
      await db.put("fileHandles", raw.handle, c.id);
    } else {
      source = "blob";
      // Prevent OOM on huge files in browsers without File System Access API
      if (raw.file.size <= 120 * 1024 * 1024) {
        await db.put("fallbackBlobs", raw.file, c.id);
      } else {
        // Keep in-memory session ObjectURL only without duplicating into IDB
        registerObjectUrl(`play:${c.kind}:${c.id}`, raw.file);
      }
    }

    const item: MediaItem = {
      id: c.id,
      kind: c.kind,
      title,
      fileName: raw.file.name,
      ext: c.ext,
      mime: raw.file.type || "",
      size: raw.file.size,
      duration,
      width,
      height,
      artist,
      album,
      genre,
      year,
      folderPath: raw.folderPath,
      folderId: raw.folderId,
      coverKey,
      coverUrl,
      source,
      platform: "local",
      isFavorite: false,
      playCount: 0,
      lastModified: raw.file.lastModified || Date.now(),
      addedAt: Date.now(),
    };

    // Persist metadata (without transient blob URL)
    const { coverUrl: _drop, ...persistable } = item;
    void _drop;
    await db.put("media", persistable);
    added.push(item);

    if (i % 4 === 0) await yieldToMain();
  }

  onProgress({
    active: false,
    phase: "done",
    current: classified.length,
    total: classified.length,
    currentFile: "اكتمل الاستيراد بنجاح",
    added: added.length,
    skipped,
    startedAt,
  });

  return { added, skipped };
}

export async function scanDirectoryHandle(
  dirHandle: FileSystemDirectoryHandle,
  onScanFile: (name: string, count: number) => void
): Promise<{ entries: RawEntry[]; folder: FolderEntry }> {
  const folderId = uid("fld");
  const entries: RawEntry[] = [];
  const rootName = dirHandle.name;

  async function walk(handle: FileSystemDirectoryHandle, relPath: string) {
    // @ts-expect-error async iterator on FileSystemDirectoryHandle
    for await (const [name, entry] of handle.entries()) {
      if (name.startsWith(".")) continue;
      if (entry.kind === "directory") {
        await walk(entry as FileSystemDirectoryHandle, `${relPath}/${name}`);
      } else if (entry.kind === "file") {
        const kind = detectMediaKind(name);
        if (!kind) continue;
        try {
          const fh = entry as FileSystemFileHandle;
          const file = await fh.getFile();
          entries.push({ file, handle: fh, folderPath: relPath, folderId });
          if (entries.length % 10 === 0) {
            onScanFile(name, entries.length);
            await yieldToMain();
          }
        } catch {}
      }
    }
  }

  await walk(dirHandle, rootName);

  const db = await getDB();
  await db.put("dirHandles", { id: folderId, name: rootName, handle: dirHandle });
  const folder: FolderEntry = {
    id: folderId,
    name: rootName,
    path: rootName,
    itemCount: entries.length,
    addedAt: Date.now(),
    hasHandle: true,
    permissionState: "granted",
  };
  await db.put("folders", folder);
  return { entries, folder };
}

export async function pickFilesNative(): Promise<RawEntry[] | null> {
  const w = window as unknown as {
    showOpenFilePicker?: (opts: Record<string, unknown>) => Promise<FileSystemFileHandle[]>;
  };
  if (typeof w.showOpenFilePicker !== "function") return null;
  const handles = await w.showOpenFilePicker({
    multiple: true,
    types: [
      {
        description: "جميع الوسائط المدعومة",
        accept: {
          "audio/*": [".mp3", ".m4a", ".aac", ".wav", ".flac", ".ogg", ".opus"],
          "video/*": [".mp4", ".mkv", ".webm", ".mov", ".avi", ".m4v", ".3gp"],
          "image/*": [".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".avif"],
          "application/pdf": [".pdf"],
        },
      },
    ],
  });
  const out: RawEntry[] = [];
  for (const h of handles) {
    const file = await h.getFile();
    out.push({ file, handle: h, folderPath: "ملفات مختارة" });
  }
  return out;
}

export async function pickDirectoryNative(): Promise<FileSystemDirectoryHandle | null> {
  const w = window as unknown as {
    showDirectoryPicker?: (opts?: Record<string, unknown>) => Promise<FileSystemDirectoryHandle>;
  };
  if (typeof w.showDirectoryPicker !== "function") return null;
  return await w.showDirectoryPicker({ mode: "read" });
}
