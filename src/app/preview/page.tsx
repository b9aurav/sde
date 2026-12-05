"use client";

import React, { Suspense, useState, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ArrowLeft, Download, ExternalLink, Printer, Loader2, AlertTriangle, RefreshCw } from "lucide-react";
import PdfCanvasViewer, { useIsMobileViewer } from "@/components/PdfCanvasViewer";

function PreviewContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const type = searchParams.get("type") || "quotation";
  const id = searchParams.get("id") || "";

  const apiUrl =
    type === "invoice"
      ? `/api/generate-invoice?id=${encodeURIComponent(id)}`
      : `/api/generate-quotation?id=${encodeURIComponent(id)}`;

  const filename = `${type === "invoice" ? "Invoice" : "Quotation"}_${id}.pdf`;

  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const isMobileViewer = useIsMobileViewer();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const fetchPdf = async () => {
    if (!id) {
      setError("No document identifier provided");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(apiUrl);
      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}: ${response.statusText}`);
      }
      const blob = await response.blob();
      if (blob.size === 0) {
        throw new Error("Received empty document from server");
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
      console.error("PDF preview error:", err);
      setError(err?.message || "Failed to load document");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPdf();
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [apiUrl, id]);

  const handlePrint = () => {
    if (!blobUrl) return;
    const iframe = document.getElementById("pdf-frame") as HTMLIFrameElement;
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
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 h-[calc(100vh-4rem)] flex flex-col space-y-4">
      {/* Top Toolbar */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div>
            <h2 className="text-sm font-bold text-white capitalize">
              {type} Document Preview
            </h2>
            <p className="text-xs text-slate-400 font-mono">Reference: {id}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {blobUrl && (
            <>
              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span className="hidden sm:inline">Print</span>
              </button>

              <a
                href={blobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span className="hidden sm:inline">Open in Tab</span>
              </a>

              <button
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Embedded View / States */}
      <div className="flex-1 min-h-0 bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative flex items-center justify-center">
        {loading && (
          <div className="flex flex-col items-center gap-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            <p className="text-sm font-medium">Loading document...</p>
          </div>
        )}

        {error && !loading && (
          <div className="max-w-md p-6 bg-slate-900 border border-slate-800 rounded-2xl text-center space-y-4">
            <div className="p-3 bg-red-500/10 text-red-400 rounded-full w-12 h-12 mx-auto flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-white">Failed to Load Document</h4>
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
              id="pdf-frame"
              src={blobUrl}
              className="w-full h-full border-none"
              title="PDF Document"
            />
          )
        )}
      </div>
    </div>
  );
}

export default function PreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-slate-400">
          <div className="w-7 h-7 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
          <span className="text-sm font-semibold">Loading document preview...</span>
        </div>
      }
    >
      <PreviewContent />
    </Suspense>
  );
}
