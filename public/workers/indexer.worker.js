/* USE PLAYER — Non-blocking File Classification & Hash Web Worker
 * Developer: Joseph MR
 */

const AUDIO_EXT = new Set(["mp3", "m4a", "aac", "wav", "flac", "ogg", "oga", "opus", "wma", "weba", "aiff", "alac"]);
const VIDEO_EXT = new Set(["mp4", "m4v", "mkv", "webm", "mov", "avi", "wmv", "flv", "3gp", "ts", "mpeg", "mpg", "ogv"]);
const IMAGE_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif", "bmp", "svg", "avif", "heic", "heif", "tiff"]);
const PDF_EXT = new Set(["pdf"]);

function classify(name, mime) {
  const m = (mime || "").toLowerCase();
  if (m.startsWith("audio/")) return "audio";
  if (m.startsWith("video/")) return "video";
  if (m.startsWith("image/")) return "image";
  if (m === "application/pdf") return "pdf";
  const ext = (name.split(".").pop() || "").toLowerCase();
  if (AUDIO_EXT.has(ext)) return "audio";
  if (VIDEO_EXT.has(ext)) return "video";
  if (IMAGE_EXT.has(ext)) return "image";
  if (PDF_EXT.has(ext)) return "pdf";
  return null;
}

function fastKey(name, size, lastModified, folderPath) {
  const raw = `${folderPath || ""}|${name}|${size}|${lastModified}`;
  let h1 = 0xdeadbeef ^ raw.length;
  let h2 = 0x41c6ce57 ^ raw.length;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `m_${(h2 >>> 0).toString(16)}${(h1 >>> 0).toString(16)}`;
}

function cleanTitle(filename) {
  return filename.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
}

self.onmessage = (event) => {
  const { type, entries } = event.data || {};
  if (type !== "CLASSIFY_BATCH" || !Array.isArray(entries)) return;

  const accepted = [];
  let skipped = 0;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const kind = classify(e.name, e.mime);
    if (!kind) {
      skipped++;
      continue;
    }
    accepted.push({
      idx: e.idx,
      id: fastKey(e.name, e.size, e.lastModified, e.folderPath),
      kind,
      title: cleanTitle(e.name),
      ext: (e.name.split(".").pop() || "").toLowerCase(),
    });
    if (i % 100 === 0) {
      self.postMessage({ type: "PROGRESS", processed: i + 1, total: entries.length });
    }
  }
  self.postMessage({ type: "DONE", accepted, skipped });
};
