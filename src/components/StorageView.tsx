"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  HardDrive,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  Trash2,
  RotateCcw,
  CheckCircle2,
  XCircle,
  FolderOpen,
  Cpu,
} from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import {
  ensureHandlePermission,
  getActiveUrlCount,
  getDB,
  getOpfsStats,
  getStorageCapabilities,
  requestPersistentStorage,
  revokeAllPlaybackUrls,
} from "@/lib/storage";
import { formatBytes, formatDateAr } from "@/lib/utils";
import { toast } from "sonner";

type Caps = Awaited<ReturnType<typeof getStorageCapabilities>>;

export function StorageView() {
  const folders = usePlayerStore((s) => s.folders);
  const trash = usePlayerStore((s) => s.trash);
  const items = usePlayerStore((s) => s.items);
  const swReady = usePlayerStore((s) => s.swReady);
  const updateFolderPerm = usePlayerStore((s) => s.updateFolderPermission);
  const restoreItem = usePlayerStore((s) => s.restoreItem);
  const purgeItem = usePlayerStore((s) => s.purgeItem);
  const emptyTrash = usePlayerStore((s) => s.emptyTrash);

  const [caps, setCaps] = useState<Caps | null>(null);
  const [opfs, setOpfs] = useState({ coverCount: 0, coverBytes: 0, exportCount: 0, exportBytes: 0 });
  const [urlCount, setUrlCount] = useState(0);

  const refresh = useCallback(async () => {
    const [c, o] = await Promise.all([getStorageCapabilities(), getOpfsStats()]);
    setCaps(c);
    setOpfs(o);
    setUrlCount(getActiveUrlCount());
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, items.length, trash.length]);

  const handlePersist = async () => {
    const ok = await requestPersistentStorage();
    toast(ok ? "تم تفعيل التخزين الدائم بنجاح!" : "لم يمنح المتصفح التخزين الدائم حالياً (ثبّت التطبيق كـ PWA لتفعيله تلقائياً).");
    refresh();
  };

  const handleRegrant = async (folderId: string) => {
    const db = await getDB();
    const rec = await db.get("dirHandles", folderId);
    if (!rec) return;
    const ok = await ensureHandlePermission(rec.handle, true);
    updateFolderPerm(folderId, ok ? "granted" : "denied");
    toast(ok ? `تم تفعيل الوصول التلقائي لمجلد «${rec.name}»` : "تم رفض الصلاحية");
  };

  const usedPct = caps && caps.quotaBytes > 0 ? Math.min(100, (caps.usageBytes / caps.quotaBytes) * 100) : 0;

  const capRows = caps
    ? [
        ["File System Access API (قراءة مباشرة بدون نسخ)", caps.fileSystemAccess],
        ["اختيار المجلدات الكاملة (Directory Picker)", caps.directoryPicker],
        ["نظام الملفات الخاص OPFS", caps.opfs],
        ["التخزين الدائم (Persistent Storage)", caps.persistentStorage],
        ["Service Worker (عمل أوفلاين 100%)", caps.serviceWorker && swReady],
        ["Media Session API (تشغيل في الخلفية)", caps.mediaSession],
        ["صورة داخل صورة (Picture-in-Picture)", caps.pictureInPicture],
        ["Web Audio API (معادل صوت + موجات)", caps.webAudio],
        ["WebCodecs (ترميز فائق السرعة)", caps.webCodecs],
        ["MediaRecorder (تصدير الفيديو بالفلاتر)", caps.mediaRecorder],
      ]
    : [];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2">
            <HardDrive className="w-6 h-6" style={{ color: "var(--up-c1)" }} />
            إدارة التخزين والصلاحيات
          </h1>
          <p className="text-xs up-muted mt-0.5">شفافية كاملة حول المساحة، الصلاحيات، الذاكرة، OPFS، وسلة المحذوفات</p>
        </div>
        <button type="button" onClick={refresh} className="up-btn-ghost px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> تحديث
        </button>
      </div>

      {/* Quota & Persistent Storage */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="up-card p-5 md:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm">مساحة التخزين المحلية (Origin Quota)</h2>
            <span className="text-xs font-bold tabular-nums">
              {caps ? `${formatBytes(caps.usageBytes)} / ${formatBytes(caps.quotaBytes)}` : "..."}
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-black/30 overflow-hidden">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(1, usedPct)}%`, background: "var(--up-grad)" }} />
          </div>
          <div className="grid grid-cols-3 gap-3 text-center text-xs">
            <div className="p-2.5 rounded-xl bg-white/5">
              <p className="font-extrabold tabular-nums">{opfs.coverCount}</p>
              <p className="text-[10px] up-muted">أغلفة OPFS ({formatBytes(opfs.coverBytes)})</p>
            </div>
            <div className="p-2.5 rounded-xl bg-white/5">
              <p className="font-extrabold tabular-nums">{items.length}</p>
              <p className="text-[10px] up-muted">ملف مفهرس (بدون نسخ)</p>
            </div>
            <div className="p-2.5 rounded-xl bg-white/5">
              <p className="font-extrabold tabular-nums">{urlCount}</p>
              <p className="text-[10px] up-muted">روابط ذاكرة نشطة</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handlePersist} className="up-btn-accent px-4 py-2 text-xs font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              {caps?.persistentStorage ? "التخزين الدائم مفعّل ✓" : "تفعيل التخزين الدائم"}
            </button>
            <button
              type="button"
              onClick={() => {
                revokeAllPlaybackUrls();
                refresh();
                toast.success("تم تحرير روابط الذاكرة غير المستخدمة");
              }}
              className="up-btn-ghost px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5"
            >
              <Cpu className="w-3.5 h-3.5" /> تنظيف الذاكرة (RAM)
            </button>
          </div>
        </div>

        <div className="up-card p-5 space-y-3">
          <h2 className="font-bold text-sm">حالة الوصول التلقائي</h2>
          {folders.length === 0 ? (
            <p className="text-xs up-muted">لا توجد مجلدات مربوطة حالياً. عند ربط مجلد عبر File System Access API سيُحفظ مقبضه هنا للوصول الفوري في كل زيارة.</p>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto scrollbar-thin">
              {folders.map((f) => (
                <div key={f.id} className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <FolderOpen className="w-4 h-4 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{f.name}</p>
                      <p className="text-[10px] up-muted">{f.itemCount} ملف</p>
                    </div>
                  </div>
                  {f.permissionState === "granted" ? (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold shrink-0">ممنوح</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRegrant(f.id)}
                      className="text-[10px] px-2 py-1 rounded-full bg-amber-500/25 text-amber-200 font-bold shrink-0 flex items-center gap-1"
                    >
                      <ShieldAlert className="w-3 h-3" /> منح
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Browser Capabilities Matrix */}
      <div className="up-card p-5 space-y-3">
        <h2 className="font-bold text-sm">الإمكانيات المتاحة على متصفحك وجهازك الحالي</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {capRows.map(([label, ok]) => (
            <div key={String(label)} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs">
              <span>{label}</span>
              {ok ? (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-bold shrink-0">
                  <CheckCircle2 className="w-4 h-4" /> مدعوم
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-400 font-bold shrink-0">
                  <XCircle className="w-4 h-4" /> بديل تلقائي
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recycle Bin (Trash) */}
      <div className="up-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-sm flex items-center gap-1.5">
              <Trash2 className="w-4 h-4 text-rose-400" /> سلة المحذوفات الذكية ({trash.length})
            </h2>
            <p className="text-[11px] up-muted">يمكنك الاسترجاع من هنا أو بقول «رجع ملف [الاسم]» للمساعد الذكي. الحذف النهائي يمسح البيانات والغلاف والمراجع بالكامل.</p>
          </div>
          {trash.length > 0 && (
            <button
              type="button"
              onClick={() => {
                emptyTrash();
                toast.success("تم تفريغ سلة المحذوفات وتنظيف كافة المراجع");
              }}
              className="px-3 py-1.5 rounded-full bg-red-500/20 text-red-300 hover:bg-red-500/35 text-xs font-bold"
            >
              تفريغ السلة
            </button>
          )}
        </div>

        {trash.length === 0 ? (
          <p className="text-xs up-muted text-center py-6">سلة المحذوفات فارغة تماماً.</p>
        ) : (
          <div className="space-y-2">
            {trash.map((t) => (
              <div key={t.id} className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{t.title}</p>
                  <p className="text-[11px] up-muted">
                    {t.kind.toUpperCase()} • {formatBytes(t.size)} • حُذف {formatDateAr(t.deletedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      restoreItem(t.id);
                      toast.success(`تم استرجاع «${t.title}»`);
                    }}
                    className="px-3 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/35 text-xs font-bold flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> استرجاع
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      purgeItem(t.id);
                      toast("تم الحذف النهائي النظيف");
                    }}
                    className="p-1.5 rounded-full bg-red-500/20 text-red-300 hover:bg-red-500/35"
                    title="حذف نهائي"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
