"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, Download, ExternalLink, Printer, Loader2, AlertTriangle, RefreshCw } from "lucide-react";
import { Quotation, Invoice } from "@/types";
import PdfCanvasViewer, { useIsMobileViewer } from "./PdfCanvasViewer";

interface PdfViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  pdfUrl?: string;
  directPayload?: {
    type: "quotation" | "invoice";
    data: Quotation | Invoice;
  };
  downloadFilename: string;
}

export default function PdfViewerModal({
  isOpen,
  onClose,
  title,
  pdfUrl,
  directPayload,
  downloadFilename,
}: PdfViewerModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const isMobileViewer = useIsMobileViewer();
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const fetchPdf = async () => {
    setLoading(true);
    setError(null);
    try {
      let response: Response;

      if (directPayload) {
        // Direct POST with full payload - 100% deterministic, no 404 possible
        const endpoint =
          directPayload.type === "quotation"
            ? "/api/generate-quotation"
            : "/api/generate-invoice";

        response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/pdf",
          },
          body: JSON.stringify(
            directPayload.type === "quotation"
              ? { quotation: directPayload.data }
              : { invoice: directPayload.data }
          ),
        });
      } else if (pdfUrl) {
        response = await fetch(pdfUrl, {
          headers: {
            Accept: "application/pdf",
          },
        });
      } else {
        throw new Error("No PDF source provided");
      }

      const contentType = response.headers.get("content-type") || "";

      if (!response.ok || contentType.includes("application/json")) {
        let errorMsg = `Server error ${response.status}`;
        try {
          const errJson = await response.json();
          errorMsg = errJson.details || errJson.error || errorMsg;
        } catch (e) {
          // ignore
        }
        throw new Error(errorMsg);
      }

      const blob = await response.blob();
      if (blob.size === 0) {
        throw new Error("Received empty PDF data from server");
      }

      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
      const url = URL.createObjectURL(blob);
      blobUrlRef.current = url;
      setPdfBytes(bytes);
      setBlobUrl(url);
    } catch (err: any) {
      console.error("PDF Load Error:", err);
      setError(err?.message || "Failed to load PDF document");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchPdf();
    }
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
      setBlobUrl(null);
      setPdfBytes(null);
    };
  }, [isOpen, pdfUrl, directPayload]);

  if (!isOpen) return null;

  const handlePrint = () => {
    if (!blobUrl) return;
    const iframe = document.getElementById("pdf-preview-frame") as HTMLIFrameElement;
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } else {
      window.open(blobUrl, "_blank");
    }
  };

  const handleDownload = () => {
    if (!blobUrl) return;
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = downloadFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-5xl h-[95vh] sm:h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-3.5 py-2.5 sm:px-5 sm:py-3.5 border-b border-slate-800 bg-slate-950 gap-2 sm:gap-4 shrink-0">
          <div className="flex items-center justify-between min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="bg-white px-2 py-1 rounded-lg shrink-0 shadow-sm">
                <img
                  src="/logo.png"
                  alt="Shree Dwarkadhish Enterprise"
                  className="h-5 sm:h-6 w-auto object-contain"
                />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-white truncate max-w-[200px] xs:max-w-xs sm:max-w-md" title={title}>
                  {title}
                </h3>
                <p className="text-[10px] sm:text-xs text-slate-400 truncate hidden xs:block">
                  Generated by Shree Dwarkadhish Enterprise PDF Engine
                </p>
              </div>
            </div>

            {/* Mobile close button */}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors sm:hidden shrink-0 ml-1"
              title="Close Preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {blobUrl && (
              <>
                <button
                  onClick={handlePrint}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
                  title="Print PDF"
                >
                  <Printer className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Print</span>
                </button>

                <a
                  href={blobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
                  title="Open in new tab"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Open Tab</span>
                </a>

                <button
                  onClick={handleDownload}
                  className="flex-[1.4] sm:flex-initial flex items-center justify-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors shadow-sm"
                  title="Download PDF"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Download<span className="hidden sm:inline"> PDF</span></span>
                </button>
              </>
            )}

            {/* Desktop close button */}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors ml-2 hidden sm:block shrink-0"
              title="Close Preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 min-h-0 overflow-hidden bg-slate-950 relative flex items-center justify-center">
          {loading && (
            <div className="flex flex-col items-center gap-3 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
              <p className="text-sm font-medium">Generating PDF document...</p>
            </div>
          )}

          {error && !loading && (
            <div className="max-w-md p-6 bg-slate-900 border border-slate-800 rounded-2xl text-center space-y-4">
              <div className="p-3 bg-red-500/10 text-red-400 rounded-full w-12 h-12 mx-auto flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white">Document Error</h4>
              <p className="text-xs text-slate-400">{error}</p>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  onClick={fetchPdf}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Retry</span>
                </button>
              </div>
            </div>
          )}

          {blobUrl && !loading && !error && (
            isMobileViewer && pdfBytes ? (
              <PdfCanvasViewer pdfBytes={pdfBytes} />
            ) : (
              <iframe
                id="pdf-preview-frame"
                src={blobUrl}
                className="w-full h-full border-none"
                title="PDF Document Preview"
              />
            )
          )}
        </div>
      </div>
    </div>
  );
}
