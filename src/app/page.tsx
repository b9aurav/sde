"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Zap,
  FileText,
  Receipt,
  Plus,
  Eye,
  Download,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Calendar,
  Building2,
  Trash2,
  Loader2,
} from "lucide-react";
import StatsCards from "@/components/StatsCards";
import PdfViewerModal from "@/components/PdfViewerModal";
import { getDashboardStats, deleteQuotation, deleteInvoice } from "@/lib/db";
import { Quotation, Invoice } from "@/types";
import { formatIndianCurrency, formatDateDDMMYYYY } from "@/lib/calculations";

export default function DashboardPage() {
  const [stats, setStats] = useState({
    quotationsCount: 0,
    invoicesCount: 0,
    totalQuotedKwp: 0,
    totalQuotedAmount: 0,
    totalInvoicedAmount: 0,
    recentQuotations: [] as Quotation[],
    recentInvoices: [] as Invoice[],
  });
  const [loading, setLoading] = useState(true);
  const [deletingQuotationId, setDeletingQuotationId] = useState<string | null>(null);
  const [deletingInvoiceId, setDeletingInvoiceId] = useState<string | null>(null);

  // PDF Preview Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [pdfTitle, setPdfTitle] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [downloadFilename, setDownloadFilename] = useState("");
  const [directPayload, setDirectPayload] = useState<{
    type: "quotation" | "invoice";
    data: Quotation | Invoice;
  } | undefined>(undefined);

  const loadData = async () => {
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openQuotationPdf = (q: Quotation) => {
    setPdfTitle(`Quotation: ${q.quotation_no}`);
    setDirectPayload({ type: "quotation", data: q });
    setPdfUrl(`/api/generate-quotation?id=${encodeURIComponent(q.quotation_no || q.id || "")}`);
    setDownloadFilename(`Quotation_${q.quotation_no}.pdf`);
    setModalOpen(true);
  };

  const openInvoicePdf = (inv: Invoice) => {
    setPdfTitle(`Tax Invoice: ${inv.invoice_number}`);
    setDirectPayload({ type: "invoice", data: inv });
    setPdfUrl(`/api/generate-invoice?id=${encodeURIComponent(inv.invoice_number || inv.id || "")}`);
    setDownloadFilename(`Invoice_${inv.invoice_number}.pdf`);
    setModalOpen(true);
  };

  const handleDeleteQuotation = async (id: string) => {
    if (confirm("Are you sure you want to delete this quotation?")) {
      setDeletingQuotationId(id);
      try {
        await deleteQuotation(id);
        await loadData();
      } finally {
        setDeletingQuotationId(null);
      }
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    if (confirm("Are you sure you want to delete this invoice?")) {
      setDeletingInvoiceId(id);
      try {
        await deleteInvoice(id);
        await loadData();
      } finally {
        setDeletingInvoiceId(null);
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border border-slate-800 p-6 sm:p-10 shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3.5 mb-4">
              <div className="bg-white p-2 rounded-xl shadow-md shrink-0">
                <img
                  src="/logo.png"
                  alt="Shree Dwarkadhish Enterprise"
                  className="h-9 w-auto object-contain"
                />
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Solar Portal & Commercial Invoicing</span>
              </div>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Shree Dwarkadhish Enterprise
            </h1>
            <p className="text-sm sm:text-base text-slate-300 mt-2 font-medium">
              Save Electricity | Save Nature | Save Water. Generate official 4-page Solar ROI Quotations and GST Tax Invoices instantly.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap sm:flex-nowrap gap-3 shrink-0">
            <Link
              href="/quotations/new"
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg hover:shadow-blue-500/25 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create Quotation</span>
            </Link>
            <Link
              href="/invoices/new"
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg hover:shadow-emerald-500/25 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create Invoice</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Stats */}
      <StatsCards stats={stats} loading={loading} />

      {/* Recent Records Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Quotations */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
                <FileText className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white">Recent Solar Quotations</h2>
            </div>
            <Link
              href="/history"
              className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-slate-800">
            {loading ? (
              <div className="space-y-4 py-2 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/40 last:border-0"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <div className="h-4 bg-slate-800 rounded w-36" />
                        <div className="h-4 bg-slate-800 rounded-full w-14" />
                      </div>
                      <div className="h-3 bg-slate-800/60 rounded w-48" />
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="h-8 w-8 bg-slate-800 rounded-lg" />
                      <div className="h-8 w-8 bg-slate-800 rounded-lg" />
                      <div className="h-8 w-8 bg-slate-800 rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            ) : stats.recentQuotations.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No quotations found.</p>
            ) : (
              stats.recentQuotations.map((q) => (
                <div
                  key={q.id || q.quotation_no}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors break-words">
                        {q.customer?.name || "Customer"}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-900/40 text-blue-300 font-semibold border border-blue-700/40 shrink-0">
                        {q.total_kwp} kWp
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-1 flex-wrap">
                      <span className="font-mono text-slate-300">{q.quotation_no}</span>
                      <span className="text-slate-600">•</span>
                      <span>{formatDateDDMMYYYY(q.date)}</span>
                      <span className="hidden sm:inline text-slate-600">•</span>
                      <span className="hidden sm:inline font-semibold text-emerald-400">
                        Net: {formatIndianCurrency(q.grand_total)}
                      </span>
                    </div>
                  </div>

                  {/* Actions & Mobile Price Row */}
                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t border-slate-800/60 sm:border-0">
                    <div className="sm:hidden">
                      <span className="text-xs font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2.5 py-1 rounded-md">
                        Net: {formatIndianCurrency(q.grand_total)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => openQuotationPdf(q)}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 transition-colors"
                        title="Preview 4-Page PDF"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <a
                        href={`/api/generate-quotation?id=${encodeURIComponent(q.id || q.quotation_no)}&download=true`}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                        title="Direct Download PDF"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => handleDeleteQuotation(q.id || q.quotation_no)}
                        disabled={deletingQuotationId === (q.id || q.quotation_no)}
                        className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors disabled:opacity-50"
                        title="Delete Quotation"
                      >
                        {deletingQuotationId === (q.id || q.quotation_no) ? (
                          <Loader2 className="w-4 h-4 animate-spin text-red-400" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Tax Invoices */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                <Receipt className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white">Recent Tax Invoices</h2>
            </div>
            <Link
              href="/history"
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-slate-800">
            {loading ? (
              <div className="space-y-4 py-2 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/40 last:border-0"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <div className="h-4 bg-slate-800 rounded w-36" />
                        <div className="h-4 bg-slate-800 rounded-full w-20" />
                      </div>
                      <div className="h-3 bg-slate-800/60 rounded w-48" />
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="h-8 w-8 bg-slate-800 rounded-lg" />
                      <div className="h-8 w-8 bg-slate-800 rounded-lg" />
                      <div className="h-8 w-8 bg-slate-800 rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            ) : stats.recentInvoices.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No invoices found.</p>
            ) : (
              stats.recentInvoices.map((inv) => (
                <div
                  key={inv.id || inv.invoice_number}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors break-words">
                        {inv.customer?.name || "Customer"}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-900/40 text-emerald-300 font-semibold border border-emerald-700/40 shrink-0">
                        Tax Invoice
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400 mt-1 flex-wrap">
                      <span className="font-mono text-slate-300">{inv.invoice_number}</span>
                      <span className="text-slate-600">•</span>
                      <span>{formatDateDDMMYYYY(inv.date)}</span>
                      <span className="hidden sm:inline text-slate-600">•</span>
                      <span className="hidden sm:inline font-semibold text-white">
                        Total: {formatIndianCurrency(inv.grand_total)}
                      </span>
                    </div>
                  </div>

                  {/* Actions & Mobile Price Row */}
                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t border-slate-800/60 sm:border-0">
                    <div className="sm:hidden">
                      <span className="text-xs font-semibold text-slate-200 bg-slate-800/80 border border-slate-700/40 px-2.5 py-1 rounded-md">
                        Total: {formatIndianCurrency(inv.grand_total)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => openInvoicePdf(inv)}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-300 transition-colors"
                        title="Preview Tax Invoice PDF"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <a
                        href={`/api/generate-invoice?id=${encodeURIComponent(inv.id || inv.invoice_number)}&download=true`}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                        title="Direct Download PDF"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => handleDeleteInvoice(inv.id || inv.invoice_number)}
                        disabled={deletingInvoiceId === (inv.id || inv.invoice_number)}
                        className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors disabled:opacity-50"
                        title="Delete Invoice"
                      >
                        {deletingInvoiceId === (inv.id || inv.invoice_number) ? (
                          <Loader2 className="w-4 h-4 animate-spin text-red-400" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* PDF Preview Modal */}
      <PdfViewerModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={pdfTitle}
        pdfUrl={pdfUrl}
        directPayload={directPayload}
        downloadFilename={downloadFilename}
      />
    </div>
  );
}
