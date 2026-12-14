import type { DownloadFormatOption, MediaKind, PlatformId, ResolvedLink } from "./types";
import { cleanFileTitle, detectMediaKind, isStaticMode } from "./utils";

export function detectPlatform(urlStr: string): PlatformId {
  try {
    const h = new URL(urlStr).hostname.toLowerCase();
    if (h.includes("youtube.com") || h.includes("youtu.be")) return "youtube";
    if (h.includes("spotify.com")) return "spotify";
    if (h.includes("soundcloud.com")) return "soundcloud";
    if (h.includes("vimeo.com")) return "vimeo";
    if (h.includes("tiktok.com")) return "tiktok";
    if (h.includes("twitch.tv")) return "twitch";
    if (h.includes("music.apple.com")) return "apple_music";
    if (h.includes("anghami.com")) return "anghami";
    if (h.includes("deezer.com")) return "deezer";
    if (h.includes("dailymotion.com") || h.includes("dai.ly")) return "dailymotion";
    return "direct";
  } catch {
    return "direct";
  }
}

export const PLATFORM_LABELS: Record<PlatformId, string> = {
  local: "ملف محلي",
  youtube: "YouTube",
  spotify: "Spotify",
  soundcloud: "SoundCloud",
  vimeo: "Vimeo",
  tiktok: "TikTok",
  twitch: "Twitch",
  apple_music: "Apple Music",
  anghami: "Anghami",
  deezer: "Deezer",
  dailymotion: "Dailymotion",
  direct: "رابط مباشر",
};

export function extractYouTubeId(urlStr: string): { videoId?: string; playlistId?: string } {
  try {
    const u = new URL(urlStr);
    const playlistId = u.searchParams.get("list") || undefined;
    if (u.hostname.includes("youtu.be")) {
      return { videoId: u.pathname.slice(1).split("/")[0] || undefined, playlistId };
    }
    if (u.pathname.startsWith("/shorts/")) {
      return { videoId: u.pathname.split("/")[2], playlistId };
    }
    if (u.pathname.startsWith("/embed/")) {
      return { videoId: u.pathname.split("/")[2], playlistId };
    }
    return { videoId: u.searchParams.get("v") || undefined, playlistId };
  } catch {
    return {};
  }
}

export function buildEmbedUrl(urlStr: string, platform: PlatformId): { embedUrl?: string; isPlaylist: boolean; playlistId?: string } {
  try {
    const u = new URL(urlStr);
    if (platform === "youtube") {
      const { videoId, playlistId } = extractYouTubeId(urlStr);
      if (playlistId && !videoId) {
        return { embedUrl: `https://www.youtube.com/embed/videoseries?list=${playlistId}&autoplay=1`, isPlaylist: true, playlistId };
      }
      if (videoId) {
        const listPart = playlistId ? `&list=${playlistId}` : "";
        return { embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0${listPart}`, isPlaylist: Boolean(playlistId), playlistId };
      }
    }
    if (platform === "spotify") {
      const isPlaylist = u.pathname.includes("/playlist/") || u.pathname.includes("/album/");
      const embedPath = u.pathname.replace(/^\//, "");
      return { embedUrl: `https://open.spotify.com/embed/${embedPath}`, isPlaylist };
    }
    if (platform === "soundcloud") {
      const isPlaylist = u.pathname.includes("/sets/");
      return {
        embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(urlStr)}&auto_play=true&visual=true`,
        isPlaylist,
      };
    }
    if (platform === "vimeo") {
      const id = u.pathname.split("/").filter(Boolean).pop();
      if (id && /^\d+$/.test(id)) return { embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1`, isPlaylist: false };
    }
    if (platform === "tiktok") {
      const m = u.pathname.match(/\/video\/(\d+)/);
      if (m) return { embedUrl: `https://www.tiktok.com/embed/v2/${m[1]}`, isPlaylist: false };
    }
    if (platform === "dailymotion") {
      const id = u.pathname.split("/").filter(Boolean).pop();
      if (id) return { embedUrl: `https://www.dailymotion.com/embed/video/${id}?autoplay=1`, isPlaylist: false };
    }
    if (platform === "apple_music") {
      const isPlaylist = u.pathname.includes("/playlist/") || u.pathname.includes("/album/");
      return { embedUrl: urlStr.replace("music.apple.com", "embed.music.apple.com"), isPlaylist };
    }
    if (platform === "deezer") {
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts.length >= 2) {
        const type = parts[parts.length - 2];
        const id = parts[parts.length - 1];
        return { embedUrl: `https://widget.deezer.com/widget/dark/${type}/${id}`, isPlaylist: type === "playlist" || type === "album" };
      }
    }
    return { isPlaylist: false };
  } catch {
    return { isPlaylist: false };
  }
}

export function inferKind(urlStr: string, platform: PlatformId, contentType = ""): MediaKind {
  if (platform === "spotify" || platform === "soundcloud" || platform === "apple_music" || platform === "anghami" || platform === "deezer") {
    return "audio";
  }
  if (platform === "youtube" || platform === "vimeo" || platform === "tiktok" || platform === "twitch" || platform === "dailymotion") {
    return "video";
  }
  const detected = detectMediaKind(urlStr, contentType);
  return detected || "video";
}

export function buildFormatMatrix(
  kind: MediaKind,
  url: string,
  durationSec = 0,
  exactBytes = 0,
  platform: PlatformId = "direct"
): DownloadFormatOption[] {
  const dur = durationSec > 0 ? durationSec : 210; // default 3:30 for bitrate-based calculation when platform hides duration
  const isDirect = platform === "direct";
  const calc = (kbps: number) => Math.round((kbps * 1000 * dur) / 8);

  if (kind === "pdf" || kind === "image") {
    return [
      {
        id: "orig",
        container: kind === "pdf" ? "PDF" : "ORIG",
        type: "document",
        quality: "الجودة الأصلية الكاملة",
        codec: kind.toUpperCase(),
        bitrateKbps: 0,
        sizeBytes: exactBytes || 0,
        sizeExact: exactBytes > 0,
        url: isDirect ? url : undefined,
      },
    ];
  }

  const videoFormats: DownloadFormatOption[] = [];
  if (kind === "video") {
    const tiers = [
      { q: "2160p 4K UHD", mp4: 16000, mkv: 15200, webm: 12800, fps: 60 },
      { q: "1440p 2K QHD", mp4: 9500, mkv: 9000, webm: 7600, fps: 60 },
      { q: "1080p Full HD", mp4: 5200, mkv: 4950, webm: 4100, fps: 60 },
      { q: "720p HD", mp4: 2600, mkv: 2450, webm: 2050, fps: 30 },
      { q: "480p SD", mp4: 1250, mkv: 1180, webm: 980, fps: 30 },
      { q: "360p موفر", mp4: 680, mkv: 640, webm: 520, fps: 30 },
    ];
    for (const t of tiers) {
      videoFormats.push(
        { id: `mp4-${t.q}`, container: "MP4", type: "video", quality: t.q, codec: "H.264 / AAC", bitrateKbps: t.mp4, sizeBytes: exactBytes && t.q.startsWith("1080p") && isDirect ? exactBytes : calc(t.mp4), sizeExact: Boolean(exactBytes && t.q.startsWith("1080p") && isDirect), fps: t.fps, url: isDirect ? url : undefined },
        { id: `mkv-${t.q}`, container: "MKV", type: "video", quality: t.q, codec: "H.265 / Opus", bitrateKbps: t.mkv, sizeBytes: calc(t.mkv), sizeExact: false, fps: t.fps },
        { id: `webm-${t.q}`, container: "WebM", type: "video", quality: t.q, codec: "VP9 / Opus", bitrateKbps: t.webm, sizeBytes: calc(t.webm), sizeExact: false, fps: t.fps }
      );
    }
  }

  const audioFormats: DownloadFormatOption[] = [
    { id: "mp3-320", container: "MP3", type: "audio", quality: "320 kbps (أعلى جودة)", codec: "MP3 CBR", bitrateKbps: 320, sizeBytes: exactBytes && kind === "audio" && isDirect ? exactBytes : calc(320), sizeExact: Boolean(exactBytes && kind === "audio" && isDirect), url: isDirect && kind === "audio" ? url : undefined },
    { id: "mp3-256", container: "MP3", type: "audio", quality: "256 kbps (عالية)", codec: "MP3 CBR", bitrateKbps: 256, sizeBytes: calc(256), sizeExact: false },
    { id: "mp3-192", container: "MP3", type: "audio", quality: "192 kbps (قياسية)", codec: "MP3 CBR", bitrateKbps: 192, sizeBytes: calc(192), sizeExact: false },
    { id: "mp3-128", container: "MP3", type: "audio", quality: "128 kbps (خفيفة)", codec: "MP3 CBR", bitrateKbps: 128, sizeBytes: calc(128), sizeExact: false },
    { id: "m4a-256", container: "M4A", type: "audio", quality: "256 kbps (AAC-LC)", codec: "AAC", bitrateKbps: 256, sizeBytes: calc(256), sizeExact: false },
    { id: "m4a-128", container: "M4A", type: "audio", quality: "128 kbps (HE-AAC)", codec: "AAC", bitrateKbps: 128, sizeBytes: calc(128), sizeExact: false },
    { id: "flac-lossless", container: "FLAC", type: "audio", quality: "Lossless 16-bit/44.1kHz", codec: "FLAC", bitrateKbps: 920, sizeBytes: calc(920), sizeExact: false },
    { id: "flac-hires", container: "FLAC", type: "audio", quality: "Hi-Res 24-bit/96kHz", codec: "FLAC", bitrateKbps: 2400, sizeBytes: calc(2400), sizeExact: false },
    { id: "wav-pcm", container: "WAV", type: "audio", quality: "PCM غير مضغوط", codec: "PCM 16-bit", bitrateKbps: 1411, sizeBytes: calc(1411), sizeExact: false },
  ];

  return [...videoFormats, ...audioFormats];
}

export async function resolveExternalLink(rawUrl: string): Promise<ResolvedLink> {
  const url = rawUrl.trim();
  const parsed = new URL(url); // throws if invalid
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("ERR-4002");
  }

  const platform = detectPlatform(url);
  const { embedUrl, isPlaylist, playlistId } = buildEmbedUrl(url, platform);

  let title = "";
  let author = "";
  let thumbnail = "";
  let contentType = "";
  let contentLength = 0;
  let duration = 0;

  // Try server resolver when not in static GitHub Pages mode
  if (!isStaticMode() && typeof window !== "undefined") {
    try {
      const res = await fetch("/api/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.ok) {
          title = data.title || "";
          author = data.author || "";
          thumbnail = data.thumbnail || "";
          contentType = data.contentType || "";
          contentLength = Number(data.contentLength) || 0;
          duration = Number(data.duration) || 0;
        }
      }
    } catch {
      // Fall through to client-side oEmbed
    }
  }

  // Client-side noembed/YouTube thumbnail fallback (works on static GitHub Pages!)
  if (!title && platform !== "direct") {
    try {
      const res = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(url)}`);
      if (res.ok) {
        const d = await res.json();
        title = d.title || title;
        author = d.author_name || author;
        thumbnail = d.thumbnail_url || thumbnail;
      }
    } catch {}
  }

  if (!thumbnail && platform === "youtube") {
    const { videoId } = extractYouTubeId(url);
    if (videoId) thumbnail = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  }

  if (!title) {
    const lastSeg = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() || parsed.hostname);
    title = cleanFileTitle(lastSeg) || `${PLATFORM_LABELS[platform]} Media`;
  }

  const kind = inferKind(url, platform, contentType);
  const formats = buildFormatMatrix(kind, url, duration, contentLength, platform);

  return {
    url,
    platform,
    kind,
    title,
    author,
    thumbnail,
    duration,
    contentLength,
    contentType,
    embedUrl,
    isPlaylist,
    playlistId,
    formats,
  };
}
