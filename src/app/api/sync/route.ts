import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { savedLinks, playlists, userSettings, errorLogs } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [links, pls, settingsRow] = await Promise.all([
      db.select().from(savedLinks),
      db.select().from(playlists),
      db.select().from(userSettings).where(eq(userSettings.id, "default")),
    ]);
    return NextResponse.json({
      ok: true,
      links,
      playlists: pls,
      settings: settingsRow[0]?.payload ?? null,
    });
  } catch {
    return NextResponse.json({ ok: false, code: "ERR-7001" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.settings && typeof body.settings === "object") {
      await db
        .insert(userSettings)
        .values({ id: "default", payload: body.settings, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: userSettings.id,
          set: { payload: body.settings, updatedAt: new Date() },
        });
    }
    if (body.link && typeof body.link === "object") {
      const l = body.link;
      await db
        .insert(savedLinks)
        .values({
          id: String(l.id),
          url: String(l.url),
          title: String(l.title || l.url),
          platform: String(l.platform || "direct"),
          kind: String(l.kind || "video"),
          thumbnail: l.thumbnail ? String(l.thumbnail) : null,
          author: l.author ? String(l.author) : null,
          duration: typeof l.duration === "number" ? Math.round(l.duration) : null,
          fileSize: typeof l.fileSize === "number" ? l.fileSize : null,
          embedUrl: l.embedUrl ? String(l.embedUrl) : null,
          isPlaylist: Boolean(l.isPlaylist),
        })
        .onConflictDoNothing();
    }
    if (body.error && typeof body.error === "object") {
      const e = body.error;
      await db
        .insert(errorLogs)
        .values({
          id: String(e.id),
          code: String(e.code),
          category: String(e.category || "general"),
          message: String(e.message || ""),
          detail: e.detail ? String(e.detail) : null,
          context: e.context || null,
        })
        .onConflictDoNothing();
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, code: "ERR-7002" }, { status: 500 });
  }
}
