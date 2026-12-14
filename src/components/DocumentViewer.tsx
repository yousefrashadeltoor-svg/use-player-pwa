"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  ScanText,
  Copy,
  Upload,
  RotateCw,
  Trash2,
  Check,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { usePlayerStore } from "@/store/usePlayerStore";
import { resolveMediaFile } from "@/lib/storage";
import { assetPath, clamp, formatBytes } from "@/lib/utils";
import { toast } from "sonner";

interface OcrLine {
  text: string;
  bbox?: { x0: number; y0: number; x1: number; y1: number };
}

export function DocumentViewer({ onImportFiles }: { onImportFiles: () => void }) {
  const items = usePlayerStore((s) => s.items);
  const currentDocId = usePlayerStore((s) => s.currentDocId);
  const setCurrentDoc = usePlayerStore((s) => s.setCurrentDoc);
  const settings = usePlayerStore((s) => s.settings);
  const softDelete = usePlayerStore((s) => s.softDeleteItem);
  const reportError = usePlayerStore((s) => s.reportError);
  const searchQuery = usePlayerStore((s) => s.searchQuery);

  const docs = useMemo(() => {
    let list = items.filter((i) => i.kind === "pdf");
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((i) => i.title.toLowerCase().includes(q));
    }
    return list;
  }, [items, searchQuery]);

  const activeDoc = useMemo(() => items.find((i) => i.id === currentDocId) || null, [items, currentDocId]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderTaskRef = useRef<any>(null);

  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [zoom, setZoom] = useState(1.15);
  const [rotation, setRotation] = useState(0);
  const [loading, setLoading] = useState(false);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrText, setOcrText] = useState<string>("");
  const [ocrLines, setOcrLines] = useState<OcrLine[]>([]);
  const [copied, setCopied] = useState(false);

  // Load PDF document
  useEffect(() => {
    if (!activeDoc) {
      pdfDocRef.current = null;
      setNumPages(0);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setOcrText("");
    setOcrLines([]);
    setPageNum(1);
    setPageInput("1");

    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = assetPath("/workers/pdf.worker.min.mjs");

        let source: Record<string, unknown>;
        if (activeDoc.source === "external" && activeDoc.externalUrl) {
          source = { url: activeDoc.externalUrl };
        } else {
          const file = await resolveMediaFile(activeDoc, true);
          if (!file) throw new Error("ERR-1003");
          const buf = await file.arrayBuffer();
          source = { data: new Uint8Array(buf) };
        }

        const task = pdfjs.getDocument(source);
        const pdf = await task.promise;
        if (cancelled) return;
        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages);
      } catch (err) {
        if (!cancelled) {
          reportError("ERR-5001", err instanceof Error ? err.message : String(err), { doc: activeDoc.title });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeDoc, reportError]);

  // Render active page at Ultra-HD DPR + selectable TextLayer
  const renderPage = useCallback(async () => {
    const pdf = pdfDocRef.current;
    const canvas = canvasRef.current;
    const textLayer = textLayerRef.current;
    if (!pdf || !canvas || !textLayer) return;

    if (renderTaskRef.current) {
      try {
        renderTaskRef.current.cancel();
      } catch {}
    }

    try {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: zoom, rotation });
      const dpr = Math.min(3, Math.max(window.devicePixelRatio || 1, settings.pdfRenderScale || 2));

      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const renderTask = page.render({ canvasContext: ctx, viewport });
      renderTaskRef.current = renderTask;
      await renderTask.promise;

      // Build crisp clickable/selectable native TextLayer (preserves Arabic & English layout!)
      textLayer.innerHTML = "";
      textLayer.style.width = `${Math.floor(viewport.width)}px`;
      textLayer.style.height = `${Math.floor(viewport.height)}px`;
      const textContent = await page.getTextContent();
      for (const item of textContent.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        const tx = item.transform;
        const fontHeight = Math.hypot(tx[2], tx[3]) * zoom;
        const [x, y] = viewport.convertToViewportPoint(tx[4], tx[5]);
        const span = document.createElement("span");
        span.textContent = item.str;
        span.style.left = `${x}px`;
        span.style.top = `${y - fontHeight}px`;
        span.style.fontSize = `${fontHeight}px`;
        span.style.fontFamily = "sans-serif";
        span.title = "اضغط للنسخ السريع";
        span.onclick = () => {
          if (settings.ocrAutoCopy) {
            navigator.clipboard?.writeText(item.str).then(() => toast.success(`تم نسخ: «${item.str.slice(0, 40)}»`));
          }
        };
        textLayer.appendChild(span);
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== "RenderingCancelledException") {
        // ignore benign cancellation
      }
    }
  }, [pageNum, zoom, rotation, settings.pdfRenderScale, settings.ocrAutoCopy]);

  useEffect(() => {
    if (numPages > 0) renderPage();
  }, [numPages, renderPage]);

  const jumpToPage = (n: number) => {
    const target = clamp(Math.round(n), 1, Math.max(1, numPages));
    setPageNum(target);
    setPageInput(String(target));
    setOcrText("");
    setOcrLines([]);
  };

  const runOcrOnPage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setOcrRunning(true);
    setOcrProgress(0);
    try {
      const Tesseract = await import("tesseract.js");
      const result = await Tesseract.recognize(canvas, settings.ocrLanguage, {
        logger: (m) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });
      const text = result.data.text || "";
      setOcrText(text);
      const rawLines = (result.data as unknown as { blocks?: { paragraphs?: { lines?: OcrLine[] }[] }[] }).blocks
        ?.flatMap((b) => b.paragraphs || [])
        ?.flatMap((p) => p.lines || []) || [];
      setOcrLines(rawLines.length ? rawLines : text.split("\n").filter(Boolean).map((t) => ({ text: t })));
      toast.success("تم استخراج النص بنجاح! اضغط على أي سطر لنسخه.");
    } catch (err) {
      reportError("ERR-6001", err instanceof Error ? err.message : String(err));
    } finally {
      setOcrRunning(false);
    }
  };

  const copyAll = (txt: string) => {
    navigator.clipboard?.writeText(txt);
    setCopied(true);
    toast.success("تم نسخ النص بالكامل");
    setTimeout(() => setCopied(false), 1800);
  };

  if (!activeDoc) {
    return (
      <div className="space-y-5 max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold">المستندات وملفات PDF</h1>
            <p className="text-xs up-muted mt-0.5">عرض فائق الدقة (Ultra-HD) + طبقة نصوص أصلية + استخراج OCR عربي بالتشكيل وإنجليزي</p>
          </div>
          <button type="button" onClick={onImportFiles} className="up-btn-accent px-4 py-2 text-xs font-bold flex items-center gap-1.5">
            <Upload className="w-4 h-4" /> استيراد PDF
          </button>
        </div>

        {docs.length === 0 ? (
          <div className="up-card p-12 flex flex-col items-center justify-center text-center gap-3">
            <FileText className="w-12 h-12 opacity-40" />
            <h3 className="font-bold text-base">لا توجد مستندات PDF بعد</h3>
            <p className="text-xs up-muted max-w-md">استورد كتبك ومستنداتك لقراءتها بأعلى دقة ممكنة مع إمكانية النسخ بالضغط المباشر وOCR للصور الممسوحة ضوئياً.</p>
            <button type="button" onClick={onImportFiles} className="up-btn-accent px-5 py-2.5 text-xs font-bold mt-1">اختيار ملفات PDF</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {docs.map((d) => (
              <motion.div
                key={d.id}
                whileHover={{ y: -4, scale: 1.01 }}
                onClick={() => setCurrentDoc(d.id)}
                className="up-card-sm p-4 cursor-pointer flex flex-col gap-3 group"
              >
                <div className="h-36 rounded-xl bg-gradient-to-br from-rose-500/20 to-amber-500/10 border border-white/10 flex items-center justify-center">
                  <FileText className="w-12 h-12 text-rose-400 group-hover:scale-110 transition" />
                </div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-sm truncate">{d.title}</h4>
                    <p className="text-[11px] up-muted mt-0.5">{formatBytes(d.size)} • PDF</p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      softDelete(d.id);
                      toast("نُقل للسلة");
                    }}
                    className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3 max-w-6xl mx-auto">
      {/* Toolbar */}
      <div className="up-card-sm p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2 sticky top-2 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <button type="button" onClick={() => setCurrentDoc(null)} className="p-2 rounded-xl hover:bg-white/10">
            <ArrowRight className="w-4 h-4" />
          </button>
          <span className="font-bold text-xs sm:text-sm truncate max-w-[180px] sm:max-w-xs">{activeDoc.title}</span>
        </div>

        {/* Page Jump */}
        <div className="flex items-center gap-1.5" dir="ltr">
          <button type="button" onClick={() => jumpToPage(pageNum - 1)} disabled={pageNum <= 1} className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              jumpToPage(Number(pageInput) || 1);
            }}
            className="flex items-center gap-1 text-xs"
          >
            <input
              type="number"
              min={1}
              max={numPages || 1}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              className="w-12 text-center py-1 rounded-lg bg-black/30 border border-white/15 tabular-nums"
            />
            <span className="up-muted">/ {numPages || "—"}</span>
          </form>
          <button type="button" onClick={() => jumpToPage(pageNum + 1)} disabled={pageNum >= numPages} className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Zoom + Rotate + OCR */}
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setZoom((z) => clamp(z - 0.2, 0.5, 4))} className="p-1.5 rounded-lg hover:bg-white/10" title="تصغير">
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold tabular-nums w-11 text-center">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((z) => clamp(z + 0.2, 0.5, 4))} className="p-1.5 rounded-lg hover:bg-white/10" title="تكبير">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)} className="p-1.5 rounded-lg hover:bg-white/10" title="تدوير">
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={ocrRunning || loading}
            onClick={runOcrOnPage}
            className="up-btn-accent px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
          >
            {ocrRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanText className="w-3.5 h-3.5" />}
            {ocrRunning ? `OCR ${ocrProgress}%` : "استخراج نص OCR"}
          </button>
        </div>
      </div>

      {/* Fast page scrubber */}
      {numPages > 1 && (
        <div className="flex items-center gap-3 px-2" dir="ltr">
          <span className="text-[11px] up-muted tabular-nums">1</span>
          <input
            type="range"
            min={1}
            max={numPages}
            value={pageNum}
            onChange={(e) => jumpToPage(Number(e.target.value))}
            className="flex-1 accent-[var(--up-c1)] cursor-pointer"
          />
          <span className="text-[11px] up-muted tabular-nums">{numPages}</span>
        </div>
      )}

      {/* Canvas + Native Selectable/Clickable TextLayer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className={`${ocrText ? "lg:col-span-8" : "lg:col-span-12"} up-card p-3 sm:p-5 overflow-auto max-h-[72dvh] flex justify-center bg-black/30`}>
          {loading ? (
            <div className="h-96 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin" />
              <span className="text-xs up-muted">جاري تحميل المستند بدقة فائقة...</span>
            </div>
          ) : (
            <div className="relative shadow-2xl bg-white inline-block">
              <canvas ref={canvasRef} className="block" />
              <div ref={textLayerRef} className="pdf-text-layer" />
            </div>
          )}
        </div>

        {/* Extracted OCR Panel (Click-to-Copy line by line!) */}
        {ocrText && (
          <div className="lg:col-span-4 up-card p-4 flex flex-col gap-3 max-h-[72dvh]">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-1.5">
                <ScanText className="w-4 h-4" /> النص المستخرج ({settings.ocrLanguage})
              </h3>
              <button type="button" onClick={() => copyAll(ocrText)} className="up-btn-ghost px-2.5 py-1 text-xs flex items-center gap-1">
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                نسخ الكل
              </button>
            </div>
            <p className="text-[11px] up-muted">اضغط على أي سطر لنسخه فوراً مع التشكيل:</p>
            <div className="flex-1 overflow-y-auto scrollbar-thin space-y-1.5 text-sm leading-relaxed">
              {ocrLines.map((ln, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(ln.text);
                    toast.success("تم نسخ السطر!");
                  }}
                  className="w-full text-right p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/5 transition select-text"
                >
                  {ln.text}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
