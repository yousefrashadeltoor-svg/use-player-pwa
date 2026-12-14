import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function isSafePublicUrl(raw: string): URL | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^169\.254\./.test(host)
    ) {
      return null;
    }
    return u;
  } catch {
    return null;
  }
}

async function fetchJsonWithTimeout(url: string, ms = 5000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "USE-PLAYER/1.0 (+https://github.com)" },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawUrl = typeof body.url === "string" ? body.url.trim() : "";
    const parsed = isSafePublicUrl(rawUrl);
    if (!parsed) {
      return NextResponse.json({ ok: false, code: "ERR-4002", message: "رابط غير صالح أو غير مسموح" }, { status: 400 });
    }

    const host = parsed.hostname.toLowerCase();
    let title = "";
    let author = "";
    let thumbnail = "";
    let contentType = "";
    let contentLength = 0;
    let duration = 0;

    // Platform oEmbed lookups
    if (host.includes("youtube.com") || host.includes("youtu.be")) {
      const data = await fetchJsonWithTimeout(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(rawUrl)}&format=json`
      );
      if (data) {
        title = data.title || "";
        author = data.author_name || "";
        thumbnail = data.thumbnail_url || "";
      }
    } else if (host.includes("vimeo.com")) {
      const data = await fetchJsonWithTimeout(
        `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(rawUrl)}`
      );
      if (data) {
        title = data.title || "";
        author = data.author_name || "";
        thumbnail = data.thumbnail_url || "";
        duration = Number(data.duration) || 0;
      }
    } else if (host.includes("soundcloud.com")) {
      const data = await fetchJsonWithTimeout(
        `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(rawUrl)}`
      );
      if (data) {
        title = data.title || "";
        author = data.author_name || "";
        thumbnail = data.thumbnail_url || "";
      }
    } else if (host.includes("spotify.com")) {
      const data = await fetchJsonWithTimeout(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(rawUrl)}`
      );
      if (data) {
        title = data.title || "";
        thumbnail = data.thumbnail_url || "";
      }
    } else if (host.includes("tiktok.com")) {
      const data = await fetchJsonWithTimeout(
        `https://www.tiktok.com/oembed?url=${encodeURIComponent(rawUrl)}`
      );
      if (data) {
        title = data.title || "";
        author = data.author_name || "";
        thumbnail = data.thumbnail_url || "";
      }
    } else {
      // Direct file probe with HEAD for exact Content-Length & Content-Type
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5000);
      try {
        const head = await fetch(rawUrl, {
          method: "HEAD",
          signal: ctrl.signal,
          redirect: "follow",
        });
        contentType = head.headers.get("content-type") || "";
        const len = head.headers.get("content-length");
        if (len) contentLength = Number(len) || 0;
      } catch {
        // Ignore HEAD blocks
      } finally {
        clearTimeout(t);
      }
    }

    // If YouTube/Vimeo/etc. and no title yet, try lightweight OG scrape
    if (!title && !contentType.startsWith("video/") && !contentType.startsWith("audio/") && contentType !== "application/pdf") {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4500);
      try {
        const res = await fetch(rawUrl, {
          signal: ctrl.signal,
          headers: { "User-Agent": "Mozilla/5.0 (compatible; USEPlayer/1.0)" },
        });
        const ct = res.headers.get("content-type") || "";
        if (!contentType) contentType = ct;
        const cl = res.headers.get("content-length");
        if (cl && !contentLength) contentLength = Number(cl) || 0;
        if (ct.includes("text/html")) {
          const text = (await res.text()).slice(0, 60000);
          const ogTitle = text.match(/property=["']og:title["'][^>]*content=["']([^"']+)["']/i)?.[1];
          const htmlTitle = text.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];
          const ogImg = text.match(/property=["']og:image["'][^>]*content=["']([^"']+)["']/i)?.[1];
          title = (ogTitle || htmlTitle || "").trim();
          if (!thumbnail && ogImg) thumbnail = ogImg;
        }
      } catch {
        // Ignore
      } finally {
        clearTimeout(t);
      }
    }

    return NextResponse.json({
      ok: true,
      url: rawUrl,
      title,
      author,
      thumbnail,
      contentType,
      contentLength,
      duration,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, code: "ERR-4005", message: err instanceof Error ? err.message : "Resolve failed" },
      { status: 500 }
    );
  }
}
