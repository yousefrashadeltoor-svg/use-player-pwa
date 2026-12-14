import type { CustomFilterValues, MediaItem } from "./types";
import { composeFilterCss, getVignetteAmount } from "./filters";
import { loadCoverBlob, resolveMediaFile } from "./storage";
import { safeDownloadBlob } from "./utils";

function drawVignette(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  if (amount <= 0) return;
  const r = Math.max(w, h) * 0.72;
  const grad = ctx.createRadialGradient(w / 2, h / 2, r * 0.25, w / 2, h / 2, r);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, amount / 100)})`);
  ctx.save();
  ctx.filter = "none";
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export async function exportEditedImage(
  item: MediaItem,
  filterId?: string,
  custom?: Partial<CustomFilterValues>,
  format: "image/png" | "image/jpeg" | "image/webp" = "image/png"
): Promise<void> {
  const file = await resolveMediaFile(item, true);
  const src = file ? URL.createObjectURL(file) : item.externalUrl || item.coverUrl;
  if (!src) throw new Error("ERR-8001");
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("ERR-8001"));
      img.src = src;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("ERR-8001");
    ctx.filter = composeFilterCss(filterId, custom);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    drawVignette(ctx, canvas.width, canvas.height, getVignetteAmount(filterId, custom));
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, format, 0.94));
    if (!blob) throw new Error("ERR-8001");
    const ext = format === "image/jpeg" ? "jpg" : format === "image/webp" ? "webp" : "png";
    safeDownloadBlob(blob, `${item.title}_USE.${ext}`);
  } finally {
    if (file && src.startsWith("blob:")) URL.revokeObjectURL(src);
  }
}

export async function exportEditedAudio(item: MediaItem): Promise<void> {
  const file = await resolveMediaFile(item, true);
  if (!file) throw new Error("ERR-8001");

  const isMp3 = item.ext.toLowerCase() === "mp3" || item.mime.includes("mpeg");
  if (!isMp3) {
    // Non-MP3: export exact valid binary with updated filename
    safeDownloadBlob(file, `${item.title}.${item.ext || "audio"}`);
    return;
  }

  try {
    const mod = await import("browser-id3-writer");
    const ID3WriterCtor = (mod as unknown as { ID3Writer?: new (b: ArrayBuffer) => Record<string, unknown>; default?: new (b: ArrayBuffer) => Record<string, unknown> }).ID3Writer || (mod as unknown as { default: new (b: ArrayBuffer) => Record<string, unknown> }).default;
    const buf = await file.arrayBuffer();
    const writer = new ID3WriterCtor(buf) as unknown as {
      setFrame: (frame: string, value: unknown) => unknown;
      addTag: () => void;
      getBlob: () => Blob;
    };
    if (item.title) writer.setFrame("TIT2", item.title);
    if (item.artist) writer.setFrame("TPE1", [item.artist]);
    if (item.album) writer.setFrame("TALB", item.album);
    if (item.year) writer.setFrame("TYER", item.year);
    if (item.genre) writer.setFrame("TCON", [item.genre]);
    if (item.coverKey) {
      const coverBlob = await loadCoverBlob(item.coverKey);
      if (coverBlob) {
        const coverBuf = await coverBlob.arrayBuffer();
        writer.setFrame("APIC", {
          type: 3,
          data: coverBuf,
          description: "Cover",
        });
      }
    }
    writer.addTag();
    const tagged = writer.getBlob();
    safeDownloadBlob(tagged, `${item.title}.mp3`);
  } catch {
    safeDownloadBlob(file, `${item.title}.mp3`);
  }
}

export async function exportEditedVideo(
  item: MediaItem,
  filterId: string | undefined,
  custom: Partial<CustomFilterValues> | undefined,
  onProgress?: (pct: number) => void
): Promise<void> {
  const file = await resolveMediaFile(item, true);
  if (!file) throw new Error("ERR-8001");

  const filterCss = composeFilterCss(filterId, custom);
  const vignette = getVignetteAmount(filterId, custom);

  // If no visual filter applied, download clean original stream immediately
  if (filterCss === "none" && vignette === 0) {
    safeDownloadBlob(file, `${item.title}.${item.ext || "mp4"}`);
    return;
  }

  if (typeof MediaRecorder === "undefined") {
    throw new Error("ERR-8001");
  }

  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.src = url;
  video.crossOrigin = "anonymous";
  video.playsInline = true;
  video.muted = false;
  video.volume = 0.001; // keep audio track alive while silent to user

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("ERR-8001"));
    });

    const w = Math.min(video.videoWidth || 1280, 1280);
    const scale = w / (video.videoWidth || 1280);
    const h = Math.round((video.videoHeight || 720) * scale);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("ERR-8001");

    const canvasStream = canvas.captureStream(30);

    // Attach original audio track via AudioContext
    let audioCtx: AudioContext | null = null;
    try {
      audioCtx = new AudioContext();
      const srcNode = audioCtx.createMediaElementSource(video);
      const dest = audioCtx.createMediaStreamDestination();
      srcNode.connect(dest);
      dest.stream.getAudioTracks().forEach((t) => canvasStream.addTrack(t));
    } catch {}

    const mimeCandidates = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
      "video/mp4",
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
    const recorder = new MediaRecorder(canvasStream, mimeType ? { mimeType, videoBitsPerSecond: 4_500_000 } : undefined);
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    const done = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
    });

    let raf = 0;
    const draw = () => {
      if (video.ended || video.paused) return;
      ctx.filter = filterCss;
      ctx.drawImage(video, 0, 0, w, h);
      drawVignette(ctx, w, h, vignette);
      if (video.duration > 0) {
        onProgress?.(Math.min(99, Math.round((video.currentTime / video.duration) * 100)));
      }
      raf = requestAnimationFrame(draw);
    };

    recorder.start(250);
    await video.play();
    draw();

    await new Promise<void>((resolve) => {
      video.onended = () => resolve();
    });
    cancelAnimationFrame(raf);
    recorder.stop();
    const outBlob = await done;
    await audioCtx?.close().catch(() => {});
    onProgress?.(100);
    const ext = mimeType.includes("mp4") ? "mp4" : "webm";
    safeDownloadBlob(outBlob, `${item.title}_filtered.${ext}`);
  } finally {
    video.pause();
    video.removeAttribute("src");
    URL.revokeObjectURL(url);
  }
}
