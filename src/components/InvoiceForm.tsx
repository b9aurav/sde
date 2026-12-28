"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Receipt,
  User,
  Plus,
  Trash2,
  FileDown,
  Sparkles,
  Building2,
  Calendar,
  Phone,
  MapPin,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { Invoice, LineItem } from "@/types";
import {
  calculateInvoiceTotals,
  formatIndianCurrency,
  numberToWordsIndian,
  generateInvoiceNumber,
  getTodayISODate,
} from "@/lib/calculations";
import { saveInvoice } from "@/lib/db";
import PdfViewerModal from "./PdfViewerModal";
import DateInput from "./DateInput";

export default function InvoiceForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [generatedPdfUrl, setGeneratedPdfUrl] = useState("");
  const [savedInvoiceNo, setSavedInvoiceNo] = useState("");
  const [directPayload, setDirectPayload] = useState<{
    type: "quotation" | "invoice";
    data: Invoice;
  } | undefined>(undefined);

  // Customer Details (Blank defaults for new entries)
  const [customerName, setCustomerName] = useState("");
  const [address, setAddress] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [projectType, setProjectType] = useState("");

  // Invoice Details (Auto-generated on mount)
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [date, setDate] = useState("");

  // Line Items
  const [lineItems, setLineItems] = useState<LineItem[]>([
    {
      sr_no: 1,
      description: "",
      hsn_sac: "",
      qty: 1,
      unit: "Nos",
      rate: 0,
      gst_percent: 18,
      gst_amount: 0,
      amount: 0,
    },
  ]);

  // Terms & Notes
  const [terms, setTerms] = useState<string[]>([
    "1. Warranty - 1 Year BOS.",
    "2. 5 Years System Warranty.",
    "3. Inverter - 8 Years & Panel 30 Year Warranty As Per Manufacturer Term & Conditions.",
  ]);

  const [notes, setNotes] = useState("");

  const regenerateInvoiceNo = () => {
    setInvoiceNumber(generateInvoiceNumber());
  };

  useEffect(() => {
    // Generate fresh unique invoice number and date on form mount
    setInvoiceNumber(generateInvoiceNumber());
    setDate(getTodayISODate());
  }, []);

  // Global With GST State for Invoice Summary
  const [withGst, setWithGst] = useState<boolean>(true);

  // Dynamic Totals calculation based on items and withGst toggle
  const totals = useMemo(() => {
    return calculateInvoiceTotals(lineItems, withGst);
  }, [lineItems, withGst]);

  const updateLineItem = (index: number, field: keyof LineItem, value: any) => {
    setLineItems((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      {
        sr_no: prev.length + 1,
        description: "",
        hsn_sac: "",
        qty: 1,
        unit: "Nos",
        rate: 0,
        gst_percent: 18,
        gst_amount: 0,
        amount: 0,
      },
    ]);
  };

  const removeLineItem = (index: number) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) =>
      prev.filter((_, idx) => idx !== index).map((item, i) => ({ ...item, sr_no: i + 1 }))
    );
  };

  const handleSaveAndGenerate = async () => {
    setIsSubmitting(true);
    try {
      const trimmedGst = gstNumber.trim().toUpperCase();
      const payload: Invoice = {
        invoice_number: invoiceNumber,
        date,
        customer: {
          name: customerName,
          address,
          contact_number: contactNumber,
          project_type: projectType,
          ...(trimmedGst ? { gst_number: trimmedGst } : {}),
        },
        line_items: totals.line_items,
        subtotal: totals.subtotal,
        taxable_value: totals.taxable_value,
        cgst: totals.cgst,
        sgst: totals.sgst,
        round_off: totals.round_off,
        grand_total: totals.grand_total,
        amount_in_words: totals.amount_in_words,
        terms,
        notes,
        with_gst: withGst,
        ...(trimmedGst ? { gst_number: trimmedGst } : {}),
      };

      const saved = await saveInvoice(payload);
      setSavedInvoiceNo(saved.invoice_number);
      setDirectPayload({ type: "invoice", data: saved });
      setGeneratedPdfUrl(`/api/generate-invoice?id=${encodeURIComponent(saved.invoice_number || saved.id || "")}`);
      setModalOpen(true);
    } catch (err) {
      console.error("Failed to save invoice:", err);
      alert("Failed to save invoice. Please check the inputs.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-3">
            <span className="p-2 rounded-xl bg-emerald-600/20 text-emerald-400">
              <Receipt className="w-6 h-6" />
            </span>
            Tax Invoice Generator
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Create GST compliant Tax Invoices with automated CGST/SGST splits, round-off, and words conversion.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        {/* Main Invoice Form (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer & Invoice Meta */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-800">
              {/* BILL TO */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-blue-400 font-bold text-xs uppercase tracking-wider">
                  <User className="w-4 h-4" />
                  <span>Bill To (Beneficiary)</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Customer / Business Name *
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter customer / business name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-semibold focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Enter installation / billing address"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="Enter contact phone number"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    GST Number <span className="text-slate-500 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                    placeholder="Enter customer GSTIN (e.g. 24ABCDE1234F1Z5)"
                    maxLength={15}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs uppercase focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* INVOICE DETAILS */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
                  <Receipt className="w-4 h-4" />
                  <span>Invoice Details</span>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-300">
                      Invoice Number *
                    </label>
                    <button
                      type="button"
                      onClick={regenerateInvoiceNo}
                      className="text-[11px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
                      title="Generate new unique invoice number"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Auto-Generate</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="Enter invoice number"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs font-bold focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Invoice Date *
                  </label>
                  <DateInput
                    value={date}
                    onChange={setDate}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Project / Work Category
                  </label>
                  <input
                    type="text"
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    placeholder="Enter project category or type"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-300 text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* DYNAMIC LINE ITEMS TABLE */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Line Items & GST Breakdown
                </h3>
                <button
                  type="button"
                  onClick={addLineItem}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
                >
                  <Plus className="w-4 h-4 text-emerald-400" />
                  <span>Add Line Item</span>
                </button>
              </div>

              <div className="space-y-3">
                {lineItems.map((item, index) => {
                  const qty = Number(item.qty) || 0;
                  const rate = Number(item.rate) || 0;
                  const gstP = Number(item.gst_percent) || 0;
                  const itemTotal = Math.round(qty * rate * 100) / 100;

                  return (
                    <div
                      key={index}
                      className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-300">
                          Item #{index + 1}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeLineItem(index)}
                          className="text-slate-400 hover:text-red-400 p-1 rounded-lg transition-colors"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        {/* Description */}
                        <div className="sm:col-span-5">
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Description *
                          </label>
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) => updateLineItem(index, "description", e.target.value)}
                            placeholder="Enter item description"
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-semibold focus:ring-1 focus:ring-blue-500"
                          />
                        </div>

                        {/* HSN/SAC */}
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            HSN/SAC
                          </label>
                          <input
                            type="text"
                            value={item.hsn_sac}
                            onChange={(e) => updateLineItem(index, "hsn_sac", e.target.value)}
                            placeholder="HSN/SAC (optional)"
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:ring-1 focus:ring-blue-500"
                          />
                        </div>

                        {/* Qty */}
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Qty
                          </label>
                          <input
                            type="number"
                            step="1"
                            value={item.qty}
                            onChange={(e) => updateLineItem(index, "qty", parseFloat(e.target.value) || 0)}
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs text-center font-bold"
                          />
                        </div>

                        {/* Unit */}
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Unit
                          </label>
                          <input
                            type="text"
                            value={item.unit}
                            onChange={(e) => updateLineItem(index, "unit", e.target.value)}
                            placeholder="Unit (e.g. Nos, Sets)"
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs text-center"
                          />
                        </div>

                        {/* Rate */}
                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Rate (₹) *
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={!item.rate ? "" : item.rate}
                            onChange={(e) => updateLineItem(index, "rate", e.target.value === "" ? 0 : parseFloat(e.target.value) || 0)}
                            placeholder="0.00"
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-bold"
                          />
                        </div>

                        {/* GST % */}
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            GST %
                          </label>
                          <select
                            value={item.gst_percent}
                            onChange={(e) => updateLineItem(index, "gst_percent", parseFloat(e.target.value) || 0)}
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-semibold"
                          >
                            <option value={18}>18% (Standard)</option>
                            <option value={12}>12%</option>
                            <option value={5}>5%</option>
                            <option value={0}>0% (Exempt)</option>
                          </select>
                        </div>

                        {/* Live Item Amount */}
                        <div className="sm:col-span-5 flex items-center justify-between bg-slate-900/80 px-3 py-2 rounded-lg border border-slate-800">
                          <div>
                            <span className="block text-[10px] text-slate-400">
                              Item Total ({qty} × {formatIndianCurrency(rate)})
                            </span>
                            <span className="text-xs font-bold text-white">
                              Amount: {formatIndianCurrency(itemTotal)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-900/40 text-blue-300 border border-blue-700/30">
                              GST: {gstP}%
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Terms & Notes Input */}
            <div className="mt-6 pt-6 border-t border-slate-800 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Footer Installation Note
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Enter optional installation note or footer terms..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-300 text-xs focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live Invoice Summary (1 col) */}
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm sticky top-24">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider pb-3 border-b border-slate-800">
              Tax Invoice Summary
            </h3>

            {/* Total Invoice With GST Toggle */}
            <div className="mt-4 p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={withGst}
                    onChange={(e) => setWithGst(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-600 bg-slate-900 text-emerald-500 focus:ring-emerald-400"
                  />
                  <div>
                    <span className="text-xs font-bold text-white block">With GST</span>
                    <span className="text-[10px] text-slate-400 block">
                      {withGst ? "Prices include GST (no extra GST added)" : "Add GST on top of total"}
                    </span>
                  </div>
                </label>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                    withGst
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : "bg-slate-800 text-slate-400 border border-slate-700"
                  }`}
                >
                  {withGst ? "Included" : "+ Extra"}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span className="text-white font-medium">
                  {formatIndianCurrency(totals.subtotal)}
                </span>
              </div>

              <div className="flex justify-between text-slate-400">
                <span>Taxable Value</span>
                <span className="text-white font-medium">
                  {formatIndianCurrency(totals.taxable_value)}
                </span>
              </div>

              <div className="flex justify-between text-slate-400">
                <span>CGST</span>
                <span className="text-white font-medium">
                  {formatIndianCurrency(totals.cgst)}
                </span>
              </div>

              <div className="flex justify-between text-slate-400">
                <span>SGST</span>
                <span className="text-white font-medium">
                  {formatIndianCurrency(totals.sgst)}
                </span>
              </div>

              {totals.round_off !== 0 && (
                <div className="flex justify-between text-slate-400">
                  <span>Round off adjustment</span>
                  <span className="text-white font-medium">
                    {formatIndianCurrency(totals.round_off)}
                  </span>
                </div>
              )}

              {/* Grand Total */}
              <div className="pt-3 border-t border-slate-800 flex justify-between items-center">
                <div>
                  <span className="text-base font-bold text-white block">Grand Total</span>
                  <span className="text-[10px] text-slate-400 block">
                    {withGst ? "(GST Included in Total)" : "(+ GST Added to Total)"}
                  </span>
                </div>
                <span className="text-2xl font-black text-emerald-400">
                  {formatIndianCurrency(totals.grand_total)}
                </span>
              </div>

              {/* Amount in words */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 mt-4">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Amount in Words
                </span>
                <p className="text-xs font-semibold text-white">
                  {totals.amount_in_words}
                </p>
              </div>

              {/* Submit Button */}
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleSaveAndGenerate}
                className="w-full mt-6 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg hover:shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <FileDown className="w-5 h-5" />
                )}
                <span>{isSubmitting ? "Generating Official PDF..." : "Save & Preview Tax Invoice PDF"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* PDF Preview Modal */}
      <PdfViewerModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Tax Invoice #${savedInvoiceNo}`}
        pdfUrl={generatedPdfUrl}
        directPayload={directPayload}
        downloadFilename={`Tax_Invoice_${savedInvoiceNo}.pdf`}
      />
    </div>
  );
}

