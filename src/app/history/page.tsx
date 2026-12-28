"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  History,
  FileText,
  Receipt,
  Search,
  Eye,
  Download,
  Trash2,
  Plus,
  Zap,
  Loader2,
} from "lucide-react";
import { getQuotations, getInvoices, deleteQuotation, deleteInvoice } from "@/lib/db";
import { Quotation, Invoice } from "@/types";
import { formatIndianCurrency, formatDateDDMMYYYY } from "@/lib/calculations";
import PdfViewerModal from "@/components/PdfViewerModal";

export default function HistoryPage() {
  const [activeTab, setActiveTab] = useState<"quotations" | "invoices">("quotations");
  const [searchTerm, setSearchTerm] = useState("");
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingQuotationId, setDeletingQuotationId] = useState<string | null>(null);
  const [deletingInvoiceId, setDeletingInvoiceId] = useState<string | null>(null);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [pdfTitle, setPdfTitle] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [downloadFilename, setDownloadFilename] = useState("");
  const [directPayload, setDirectPayload] = useState<{
    type: "quotation" | "invoice";
    data: Quotation | Invoice;
  } | undefined>(undefined);

  const loadData = async () => {
    setLoading(true);
    try {
      const [qList, iList] = await Promise.all([getQuotations(), getInvoices()]);
      setQuotations(qList);
      setInvoices(iList);
    } catch (err) {
      console.error("Error loading history data:", err);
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

  const filteredQuotations = quotations.filter((q) => {
    const term = searchTerm.toLowerCase();
    return (
      q.quotation_no?.toLowerCase().includes(term) ||
      q.customer?.name?.toLowerCase().includes(term) ||
      q.customer?.address?.toLowerCase().includes(term) ||
      q.customer?.contact_number?.includes(term) ||
      formatDateDDMMYYYY(q.date).includes(term)
    );
  });

  const filteredInvoices = invoices.filter((i) => {
    const term = searchTerm.toLowerCase();
    return (
      i.invoice_number?.toLowerCase().includes(term) ||
      i.customer?.name?.toLowerCase().includes(term) ||
      i.customer?.address?.toLowerCase().includes(term) ||
      i.customer?.contact_number?.includes(term) ||
      i.gst_number?.toLowerCase().includes(term) ||
      i.customer?.gst_number?.toLowerCase().includes(term) ||
      formatDateDDMMYYYY(i.date).includes(term)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Title & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-3">
            <span className="p-2 rounded-xl bg-slate-800 text-blue-400">
              <History className="w-6 h-6" />
            </span>
            Document History & Archives
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Browse, search, preview, or download all generated quotations and tax invoices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === "quotations" ? (
            <Link
              href="/quotations/new"
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Quotation</span>
            </Link>
          ) : (
            <Link
              href="/invoices/new"
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Invoice</span>
            </Link>
          )}
        </div>
      </div>

      {/* Tabs & Search controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Tab switchers */}
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-slate-900 border border-slate-800 w-fit">
          <button
            onClick={() => setActiveTab("quotations")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "quotations"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Solar Quotations ({quotations.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("invoices")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "invoices"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Tax Invoices ({invoices.length})</span>
          </button>
        </div>

        {/* Search input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by customer, no, phone..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        {activeTab === "quotations" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead className="bg-slate-950 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3.5">Quotation No</th>
                  <th className="px-5 py-3.5">Beneficiary / Customer</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Capacity</th>
                  <th className="px-5 py-3.5">Net Grand Total</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
                        <p className="text-xs font-semibold">Loading solar quotations...</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredQuotations.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                      No matching quotations found.
                    </td>
                  </tr>
                ) : (
                  filteredQuotations.map((q) => (
                    <tr key={q.id || q.quotation_no} className="hover:bg-slate-800/50 transition-colors">
                      <td className="px-5 py-4 font-mono font-bold text-blue-400">
                        {q.quotation_no}
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-bold text-white">{q.customer?.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {q.customer?.address} • {q.customer?.contact_number}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-300">{formatDateDDMMYYYY(q.date)}</td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-900/40 text-blue-300 font-semibold border border-blue-700/40">
                          <Zap className="w-3 h-3" />
                          {q.total_kwp} kWp
                        </span>
                      </td>
                      <td className="px-5 py-4 font-bold text-emerald-400">
                        {formatIndianCurrency(q.grand_total)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openQuotationPdf(q)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 transition-colors"
                            title="Preview 4-Page PDF"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <a
                            href={`/api/generate-quotation?id=${encodeURIComponent(q.id || q.quotation_no)}&download=true`}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                            title="Direct Download"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => handleDeleteQuotation(q.id || q.quotation_no)}
                            disabled={deletingQuotationId === (q.id || q.quotation_no)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors disabled:opacity-50"
                            title="Delete"
                          >
                            {deletingQuotationId === (q.id || q.quotation_no) ? (
                              <Loader2 className="w-4 h-4 animate-spin text-red-400" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead className="bg-slate-950 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3.5">Invoice No</th>
                  <th className="px-5 py-3.5">Billed To</th>
                  <th className="px-5 py-3.5">Invoice Date</th>
                  <th className="px-5 py-3.5">Grand Total</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <Loader2 className="w-7 h-7 animate-spin text-emerald-500" />
                        <p className="text-xs font-semibold">Loading tax invoices...</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                      No matching invoices found.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => (
                    <tr key={inv.id || inv.invoice_number} className="hover:bg-slate-800/50 transition-colors">
                      <td className="px-5 py-4 font-mono font-bold text-emerald-400">
                        {inv.invoice_number}
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-bold text-white">{inv.customer?.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {inv.customer?.address} • {inv.customer?.contact_number}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-300">{formatDateDDMMYYYY(inv.date)}</td>
                      <td className="px-5 py-4 font-black text-white">
                        {formatIndianCurrency(inv.grand_total)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openInvoicePdf(inv)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-300 transition-colors"
                            title="Preview Tax Invoice PDF"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <a
                            href={`/api/generate-invoice?id=${encodeURIComponent(inv.id || inv.invoice_number)}&download=true`}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                            title="Direct Download"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => handleDeleteInvoice(inv.id || inv.invoice_number)}
                            disabled={deletingInvoiceId === (inv.id || inv.invoice_number)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors disabled:opacity-50"
                            title="Delete"
                          >
                            {deletingInvoiceId === (inv.id || inv.invoice_number) ? (
                              <Loader2 className="w-4 h-4 animate-spin text-red-400" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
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

