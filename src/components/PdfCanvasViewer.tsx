"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

interface PdfCanvasViewerProps {
  pdfBytes: Uint8Array;
}

/**
 * Detects mobile/tablet browsers or narrow viewports where native iframe PDF
 * plugins are unsupported (e.g. Android Chrome/PWA) or fail multi-page scroll (iOS).
 */
export function useIsMobileViewer(): boolean {
  const [isMobileViewer, setIsMobileViewer] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const mobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
      setIsMobileViewer(mobileUA || window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return isMobileViewer;
}

export default function PdfCanvasViewer({ pdfBytes }: PdfCanvasViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pagesHostRef = useRef<HTMLDivElement | null>(null);
  const [rendering, setRendering] = useState(true);
  const [pageCount, setPageCount] = useState(0);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: { destroy: () => Promise<void> } | null = null;

    const renderPdf = async () => {
      setRendering(true);
      setRenderError(null);

      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        // Always pass a fresh copy because PDF.js transfers the ArrayBuffer to the worker
        const task = pdfjsLib.getDocument({ data: pdfBytes.slice() });
        loadingTask = task;

        const pdf = await task.promise;
        if (cancelled) return;

        setPageCount(pdf.numPages);

        const host = pagesHostRef.current;
        const container = containerRef.current;
        if (!host || !container) return;

        host.innerHTML = "";

        const availableWidth = Math.max(260, (container.clientWidth || window.innerWidth) - 24);
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (cancelled) return;

          const page = await pdf.getPage(pageNum);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const cssScale = availableWidth / baseViewport.width;
          const renderViewport = page.getViewport({ scale: cssScale * dpr });

          const pageWrapper = document.createElement("div");
          pageWrapper.className = "flex flex-col items-center gap-1.5";

          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(renderViewport.width);
          canvas.height = Math.floor(renderViewport.height);
          canvas.style.width = `${Math.floor(baseViewport.width * cssScale)}px`;
          canvas.style.height = `${Math.floor(baseViewport.height * cssScale)}px`;
          canvas.className = "rounded-lg shadow-xl bg-white block";

          const ctx = canvas.getContext("2d");
          if (ctx) {
            await page.render({
              canvas,
              canvasContext: ctx,
              viewport: renderViewport,
            }).promise;
          }

          if (cancelled) return;

          pageWrapper.appendChild(canvas);

          if (pdf.numPages > 1) {
            const label = document.createElement("span");
            label.className = "text-[11px] font-medium text-slate-400";
            label.textContent = `Page ${pageNum} of ${pdf.numPages}`;
            pageWrapper.appendChild(label);
          }

          host.appendChild(pageWrapper);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          console.error("Mobile PDF render error:", err);
          setRenderError(err instanceof Error ? err.message : "Failed to render PDF preview");
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    };

    renderPdf();

    return () => {
      cancelled = true;
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [pdfBytes]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-y-auto overflow-x-hidden bg-slate-900/90 px-3 py-4 relative"
    >
      {rendering && (
        <div className="flex flex-col items-center justify-center gap-2.5 py-10 text-slate-400">
          <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
          <p className="text-xs font-medium">
            {pageCount > 0 ? `Rendering ${pageCount} pages...` : "Preparing PDF pages..."}
          </p>
        </div>
      )}

      {renderError && !rendering && (
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-red-400 my-4">
          {renderError}
        </div>
      )}

      <div ref={pagesHostRef} className="flex flex-col items-center gap-4 pb-4" />
    </div>
  );
}
