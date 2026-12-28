"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Zap,
  ListPlus,
  Trash2,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  FileDown,
  Sparkles,
  TreeDeciduous,
  Leaf,
  Clock,
  TrendingUp,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { BillOfMaterialItem, ProjectDetailItem, Quotation } from "@/types";
import {
  calculateSolarROI,
  formatIndianNumber,
  formatIndianCurrency,
  generateQuotationNumber,
  getTodayISODate,
} from "@/lib/calculations";
import { saveQuotation } from "@/lib/db";
import PdfViewerModal from "./PdfViewerModal";
import DateInput from "./DateInput";

const DEFAULT_BOM: BillOfMaterialItem[] = [
  { sr_no: 1, item_name: "Solar Panel", make: "", qty: "" },
  { sr_no: 2, item_name: "Solar Inverter", make: "", qty: "" },
  { sr_no: 3, item_name: "Solar Structure", make: "HDG Galvanized", qty: "As Per Required" },
  { sr_no: 4, item_name: "ACDC Box", make: "", qty: "As Per Required" },
  { sr_no: 5, item_name: "AC Cable", make: "Polycab", qty: "As Per Required" },
  { sr_no: 6, item_name: "DC Cable", make: "Polycab", qty: "As Per Required" },
  { sr_no: 7, item_name: "Earthing Cable", make: "Polycab", qty: "As Per Required" },
  { sr_no: 8, item_name: "Earthing Kit", make: "Standard", qty: "As Per Required" },
  { sr_no: 9, item_name: "Other Accessories", make: "Standard", qty: "As Per Required" },
];

export default function QuotationWizard() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // PDF Preview State
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [generatedPdfUrl, setGeneratedPdfUrl] = useState<string>("");
  const [savedQuotationNo, setSavedQuotationNo] = useState<string>("");
  const [directPayload, setDirectPayload] = useState<{
    type: "quotation" | "invoice";
    data: Quotation;
  } | undefined>(undefined);

  // Step 1: Customer Details
  const [customerName, setCustomerName] = useState<string>("");
  const [date, setDate] = useState<string>("");
  const [address, setAddress] = useState<string>("");
  const [contactNumber, setContactNumber] = useState<string>("");
  const [projectType, setProjectType] = useState<string>("Rural ( Residence )");
  const [quotationNo, setQuotationNo] = useState<string>("");
  const [totalKwp, setTotalKwp] = useState<string | number>("");

  // Step 2: Project Details Rows & GST Toggle
  const [withGst, setWithGst] = useState<boolean>(true);
  const [gstPercent, setGstPercent] = useState<string | number>(5);
  const [projectDetails, setProjectDetails] = useState<ProjectDetailItem[]>([
    { sr_no: 1, description: "", price: "", remark: "" },
  ]);

  // Handle toggling With GST
  const handleToggleWithGst = (checked: boolean) => {
    setWithGst(checked);
  };

  // Step 3: Bill of Materials
  const [bomList, setBomList] = useState<BillOfMaterialItem[]>(DEFAULT_BOM);

  const regenerateQuotationNo = () => {
    setQuotationNo(generateQuotationNumber());
  };

  useEffect(() => {
    // Generate fresh unique quotation number and today's date on form mount
    setQuotationNo(generateQuotationNumber());
    setDate(getTodayISODate());
  }, []);

  const handleKwpChange = (val: string | number) => {
    setTotalKwp(val);
  };

  const isNegativeRow = (item: ProjectDetailItem) =>
    (typeof item.price === "string" && item.price.startsWith("-")) ||
    Number(item.price) < 0;

  // Pure sign-based Quotation Summary (+ adds, - subtracts, With GST controls extra GST)
  const summary = useMemo(() => {
    const positiveValues = projectDetails
      .filter((item) => Number(item.price) > 0)
      .map((item) => Number(item.price) || 0);

    const positiveSum = positiveValues.reduce((sum, val) => sum + val, 0);

    const gstPct = Number(gstPercent) || 0;
    const extraGst = withGst ? 0 : Math.round((positiveSum * gstPct) / 100);
    const systemCost = positiveSum + extraGst;

    const deductionValues = projectDetails
      .filter((item) => Number(item.price) < 0)
      .map((item) => Math.abs(Number(item.price) || 0));

    const totalDeductions = deductionValues.reduce((sum, val) => sum + val, 0);
    const grandTotal = Math.max(0, systemCost - totalDeductions);

    // Positive-only formula string (excluding negative deductions)
    const positiveTerms = positiveValues.map((v) => formatIndianCurrency(v));
    if (!withGst && extraGst > 0) {
      positiveTerms.push(`${formatIndianCurrency(extraGst)} (GST ${gstPct}%)`);
    }
    const positiveFormula =
      positiveTerms.length > 0
        ? `${positiveTerms.join(" + ")} = ${formatIndianCurrency(systemCost)}`
        : "Sum of all positive amounts (excluding negative deductions)";

    // Full Net Grand Total calculation formula string
    const netParts: string[] = [];
    positiveValues.forEach((v, idx) => {
      netParts.push(idx === 0 ? formatIndianCurrency(v) : `+ ${formatIndianCurrency(v)}`);
    });
    if (!withGst && extraGst > 0) {
      netParts.push(
        netParts.length === 0
          ? `${formatIndianCurrency(extraGst)} (GST ${gstPct}%)`
          : `+ ${formatIndianCurrency(extraGst)} (GST ${gstPct}%)`
      );
    }
    deductionValues.forEach((v) => {
      netParts.push(`− ${formatIndianCurrency(v)}`);
    });
    const netFormula =
      netParts.length > 0
        ? `${netParts.join(" ")} = ${formatIndianCurrency(grandTotal)}`
        : formatIndianCurrency(0);

    return {
      positiveSum,
      extraGst,
      systemCost,
      deductionValues,
      totalDeductions,
      grandTotal,
      positiveFormula,
      netFormula,
    };
  }, [projectDetails, withGst, gstPercent]);

  const grandTotal = summary.grandTotal;

  // Dynamic ROI calculation based on kwp & net grand total
  const roiMetrics = useMemo(() => {
    const kwpNum = Number(totalKwp) || 1;
    return calculateSolarROI(kwpNum, grandTotal || 1);
  }, [totalKwp, grandTotal]);

  // Project Detail Row modifications
  const updateProjectDetail = (index: number, field: keyof ProjectDetailItem, value: any) => {
    setProjectDetails((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Keyboard friendly price handler that allows negative typing & decimals
  const handlePriceChange = (index: number, val: string) => {
    // Allow empty string, single minus sign, or valid negative/positive numbers
    if (val === "" || val === "-" || /^-?\d*\.?\d*$/.test(val)) {
      updateProjectDetail(index, "price", val);
    }
  };

  // Toggle positive / negative sign
  const toggleSign = (index: number) => {
    const currentVal = projectDetails[index].price;
    if (typeof currentVal === "string" && currentVal === "-") {
      updateProjectDetail(index, "price", "");
      return;
    }
    const num = Number(currentVal);
    if (isNaN(num) || num === 0) {
      updateProjectDetail(index, "price", "-");
    } else {
      updateProjectDetail(index, "price", -num);
    }
  };

  const addProjectDetailRow = () => {
    setProjectDetails((prev) => [
      ...prev,
      {
        sr_no: prev.length + 1,
        description: "",
        price: "",
        remark: "",
      },
    ]);
  };

  const removeProjectDetailRow = (index: number) => {
    if (projectDetails.length <= 1) return;
    setProjectDetails((prev) =>
      prev.filter((_, idx) => idx !== index).map((item, i) => ({ ...item, sr_no: i + 1 }))
    );
  };

  // BOM modifications
  const updateBomItem = (index: number, field: keyof BillOfMaterialItem, value: any) => {
    setBomList((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addBomRow = () => {
    setBomList((prev) => [
      ...prev,
      {
        sr_no: prev.length + 1,
        item_name: "New Accessory",
        make: "Standard",
        qty: "As Per Required",
      },
    ]);
  };

  const removeBomRow = (index: number) => {
    if (bomList.length <= 1) return;
    setBomList((prev) =>
      prev.filter((_, idx) => idx !== index).map((item, i) => ({ ...item, sr_no: i + 1 }))
    );
  };

  // Save Quotation and Trigger PDF
  const handleSaveAndGenerate = async () => {
    setIsSubmitting(true);
    try {
      const totalSystemCost = summary.systemCost || grandTotal;
      const centralSub = summary.deductionValues[0] || 0;
      const stateSub = summary.deductionValues.slice(1).reduce((sum, v) => sum + v, 0);

      const mappedDetails = projectDetails.map((item) => ({
        sr_no: item.sr_no,
        description: item.description,
        price: Number(item.price) || 0,
        remark: item.remark,
      }));

      if (!withGst && summary.extraGst > 0) {
        mappedDetails.push({
          sr_no: mappedDetails.length + 1,
          description: `GST (${Number(gstPercent) || 0}%)`,
          price: summary.extraGst,
          remark: "Plus GST",
        });
      }

      const payload: Quotation = {
        quotation_no: quotationNo,
        date,
        total_kwp: Number(totalKwp) || 0,
        with_gst: withGst,
        customer: {
          name: customerName,
          address,
          contact_number: contactNumber,
          project_type: projectType,
        },
        project_details: mappedDetails,
        bill_of_materials: bomList,
        roi_metrics: roiMetrics,
        total_system_cost: totalSystemCost,
        central_subsidy: centralSub,
        state_subsidy: stateSub,
        grand_total: grandTotal,
      };

      const saved = await saveQuotation(payload);
      setSavedQuotationNo(saved.quotation_no);
      setDirectPayload({ type: "quotation", data: saved });
      setGeneratedPdfUrl(`/api/generate-quotation?id=${encodeURIComponent(saved.quotation_no || saved.id || "")}`);
      setModalOpen(true);
    } catch (err) {
      console.error("Failed to save quotation:", err);
      alert("Failed to save quotation. Please verify input data.");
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
            <span className="p-2 rounded-xl bg-blue-600/20 text-blue-400">
              <Zap className="w-6 h-6" />
            </span>
            Solar Quotation Generator
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Create 4-page official Shree Dwarkadhish Enterprise Solar Quotations with dynamic ROI analysis.
          </p>
        </div>

        {/* Wizard Steps indicator */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { num: 1, label: "Customer" },
            { num: 2, label: "Project & Pricing" },
            { num: 3, label: "Bill of Material" },
          ].map((s) => (
            <button
              key={s.num}
              onClick={() => setCurrentStep(s.num)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${currentStep === s.num
                ? "bg-blue-600 text-white shadow-sm ring-2 ring-blue-500/30"
                : currentStep > s.num
                  ? "bg-emerald-950 border border-emerald-500/40 text-emerald-300"
                  : "bg-slate-800 text-slate-400 hover:text-white"
                }`}
            >
              <span>{s.num}.</span>
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        {/* Main Wizard Form Area (2 columns on large screens) */}
        <div className="lg:col-span-2 space-y-6">
          {/* STEP 1: CUSTOMER DETAILS */}
          {currentStep === 1 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-8 shadow-sm">
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-800">
                <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Step 1: Customer & Site Details</h2>
                  <p className="text-xs text-slate-400">
                    Basic beneficiary information, location, and solar plant capacity
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter customer name"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Date *
                  </label>
                  <DateInput
                    value={date}
                    onChange={setDate}
                    required
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Site / Installation Address *
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Enter site / installation address"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Contact Number *
                  </label>
                  <input
                    type="text"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="Enter contact number"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Project Type *
                  </label>
                  <select
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                  >
                    <option value="Rural ( Residence )">Rural ( Residence )</option>
                    <option value="Urban ( Residence )">Urban ( Residence )</option>
                    <option value="Commercial / Industrial">Commercial / Industrial</option>
                    <option value="Agricultural Solar Pump">Agricultural Solar Pump</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-300">
                      Quotation Number *
                    </label>
                    <button
                      type="button"
                      onClick={regenerateQuotationNo}
                      className="text-[11px] text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
                      title="Generate new unique quotation number"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Auto-Generate</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={quotationNo}
                    onChange={(e) => setQuotationNo(e.target.value)}
                    placeholder="Enter quotation number"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Total System Size (kWp) *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      min="0.1"
                      max="100"
                      value={totalKwp}
                      onChange={(e) => handleKwpChange(e.target.value)}
                      placeholder="Enter system size (kWp)"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-bold text-blue-400"
                    />
                    <span className="absolute right-3.5 top-2.5 text-xs font-bold text-slate-400">
                      kWp
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-all shadow-md"
                >
                  <span>Continue to Pricing & Subsidies</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: PROJECT DETAILS & PRICING */}
          {currentStep === 2 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-8 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Step 2: Project Details & Subsidies</h2>
                    <p className="text-xs text-slate-400">
                      Line items, GST, Central PM Surya Ghar, and Gujarat State Subsidies
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {/* With GST Toggle Checkbox */}
                  <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 cursor-pointer text-xs font-semibold text-slate-200 hover:text-white transition-colors select-none">
                    <input
                      type="checkbox"
                      checked={withGst}
                      onChange={(e) => handleToggleWithGst(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-600 bg-slate-900 text-emerald-500 focus:ring-emerald-400"
                    />
                    <span>With GST</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${withGst ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-800 text-slate-400"}`}>
                      {withGst ? "Included" : "+ Add Extra"}
                    </span>
                  </label>

                  {!withGst && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-amber-500/40 text-xs">
                      <span className="text-amber-300 font-semibold">GST</span>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={gstPercent}
                        onChange={(e) => setGstPercent(e.target.value)}
                        className="w-12 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-white text-xs font-bold text-center focus:outline-none focus:ring-1 focus:ring-amber-400"
                      />
                      <span className="text-slate-400 font-bold">%</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={addProjectDetailRow}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors shrink-0"
                  >
                    <ListPlus className="w-4 h-4 text-emerald-400" />
                    <span>Add Line</span>
                  </button>
                </div>
              </div>

              {/* Table of Pricing items */}
              <div className="space-y-3">
                {projectDetails.map((item, index) => {
                  const isNegative = isNegativeRow(item);
                  return (
                    <div
                      key={index}
                      className={`p-3.5 sm:p-3 rounded-xl border transition-colors ${isNegative
                        ? "bg-emerald-950/20 border-emerald-500/30"
                        : "bg-slate-950 border-slate-800"
                        }`}
                    >
                      {/* Mobile Top Header (hidden on sm+) */}
                      <div className="flex sm:hidden items-center justify-between mb-2.5 pb-2 border-b border-slate-800/80">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center">
                            {item.sr_no}
                          </span>
                          <span className={`text-xs font-semibold ${isNegative ? "text-emerald-400" : "text-slate-300"}`}>
                            {isNegative ? "Deduction" : `Line Item #${item.sr_no}`}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeProjectDetailRow(index)}
                          className="p-1 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-md transition-colors"
                          title="Remove row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Content Layout */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
                        {/* Desktop Serial Number Badge */}
                        <span className="hidden sm:flex w-7 h-7 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold items-center justify-center shrink-0">
                          {item.sr_no}
                        </span>

                        {/* Description */}
                        <div className="w-full sm:flex-1">
                          <label className="block sm:hidden text-[10px] uppercase font-bold text-slate-400 mb-1">
                            Description
                          </label>
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) => updateProjectDetail(index, "description", e.target.value)}
                            placeholder="Enter description"
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-medium focus:ring-1 focus:ring-blue-500"
                          />
                        </div>

                        {/* Price & Remark */}
                        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3 sm:w-auto">
                          {/* Price */}
                          <div className="w-full sm:w-44">
                            <label className="block sm:hidden text-[10px] uppercase font-bold text-slate-400 mb-1">
                              Amount (₹)
                            </label>
                            <div className="relative flex items-center">
                              <button
                                type="button"
                                onClick={() => toggleSign(index)}
                                title={isNegative ? "Negative (subtracted). Click to make positive (+)" : "Positive (added). Click to make negative (−)"}
                                className={`px-2 py-2 rounded-l-lg border border-r-0 text-xs font-black transition-colors select-none ${isNegative
                                  ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/30"
                                  : "bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white"
                                  }`}
                              >
                                {isNegative ? "−" : "+"}
                              </button>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={item.price}
                                onChange={(e) => handlePriceChange(index, e.target.value)}
                                placeholder="0.00"
                                className={`w-full px-2.5 py-2 rounded-r-lg bg-slate-900 border text-xs font-bold focus:ring-1 focus:outline-none ${isNegative
                                  ? "border-emerald-600 text-emerald-400 focus:ring-emerald-500"
                                  : "border-slate-700 text-white focus:ring-blue-500"
                                  }`}
                              />
                            </div>
                          </div>

                          {/* Remark */}
                          <div className="w-full sm:w-40">
                            <label className="block sm:hidden text-[10px] uppercase font-bold text-slate-400 mb-1">
                              Remark
                            </label>
                            <input
                              type="text"
                              value={item.remark}
                              onChange={(e) => updateProjectDetail(index, "remark", e.target.value)}
                              placeholder="Enter remark (optional)"
                              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 text-xs focus:ring-1 focus:ring-blue-500"
                            />
                          </div>
                        </div>

                        {/* Desktop Delete button */}
                        <button
                          type="button"
                          onClick={() => removeProjectDetailRow(index)}
                          className="hidden sm:flex p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors shrink-0"
                          title="Remove row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Total System Cost Paid by Customer (All Positive Amounts Only) */}
              <div className="mt-6 p-4 rounded-xl bg-slate-950 border border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs uppercase font-bold text-emerald-400 tracking-wider block">
                    Total System Cost Paid by Customer
                  </span>
                  <span className="text-xs text-slate-400 block mt-0.5">
                    {summary.positiveFormula}
                  </span>
                </div>
                <div className="text-xl font-extrabold text-white shrink-0">
                  {formatIndianCurrency(summary.systemCost)}
                </div>
              </div>

              {/* Net Grand Total Display (With Full Calculation) */}
              <div className="mt-3 p-4 rounded-xl bg-blue-950/40 border border-blue-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs uppercase font-bold text-blue-300 tracking-wider block">
                    Net Grand Total
                  </span>
                  <span className="text-xs text-slate-300 font-medium block mt-0.5">
                    {summary.netFormula}
                  </span>
                </div>
                <div className="text-2xl font-black text-white shrink-0">
                  {formatIndianCurrency(grandTotal)}
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-all"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-all shadow-md"
                >
                  <span>Continue to Bill of Material</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: BILL OF MATERIAL (BOM) */}
          {currentStep === 3 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400">
                    <ListPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Step 3: Bill of Material (Page 2)</h2>
                    <p className="text-xs text-slate-400">
                      Technical specifications of Solar Panels, Inverter, Structure, and Accessories
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={addBomRow}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors shrink-0"
                >
                  <ListPlus className="w-4 h-4 text-purple-400" />
                  <span>Add Component</span>
                </button>
              </div>

              <div className="space-y-3">
                {bomList.map((item, index) => (
                  <div
                    key={index}
                    className="p-3.5 sm:p-3 rounded-xl bg-slate-950 border border-slate-800 transition-colors"
                  >
                    {/* Mobile Top Header */}
                    <div className="flex sm:hidden items-center justify-between mb-2.5 pb-2 border-b border-slate-800/80">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-md bg-purple-900/60 text-purple-300 text-xs font-bold flex items-center justify-center">
                          {item.sr_no}
                        </span>
                        <span className="text-xs font-semibold text-slate-300">
                          Component #{item.sr_no}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeBomRow(index)}
                        className="p-1 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-md transition-colors"
                        title="Remove row"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Content Layout */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
                      {/* Desktop Serial Number Badge */}
                      <span className="hidden sm:flex w-7 h-7 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold items-center justify-center shrink-0">
                        {item.sr_no}
                      </span>

                      {/* Item Name */}
                      <div className="w-full sm:flex-1">
                        <label className="block sm:hidden text-[10px] uppercase font-bold text-slate-400 mb-1">
                          Item / Component Name
                        </label>
                        <input
                          type="text"
                          value={item.item_name}
                          onChange={(e) => updateBomItem(index, "item_name", e.target.value)}
                          placeholder="Enter component name"
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-bold focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      {/* Make & Quantity */}
                      <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3 sm:w-auto">
                        <div className="w-full sm:w-56">
                          <label className="block sm:hidden text-[10px] uppercase font-bold text-slate-400 mb-1">
                            Make / Spec
                          </label>
                          <input
                            type="text"
                            value={item.make}
                            onChange={(e) => updateBomItem(index, "make", e.target.value)}
                            placeholder="Enter make / specification"
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 text-xs focus:ring-1 focus:ring-blue-500"
                          />
                        </div>

                        <div className="w-full sm:w-36">
                          <label className="block sm:hidden text-[10px] uppercase font-bold text-slate-400 mb-1">
                            Quantity
                          </label>
                          <input
                            type="text"
                            value={item.qty}
                            onChange={(e) => updateBomItem(index, "qty", e.target.value)}
                            placeholder="Enter quantity"
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 text-xs text-center focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      {/* Desktop Delete button */}
                      <button
                        type="button"
                        onClick={() => removeBomRow(index)}
                        className="hidden sm:flex p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors shrink-0"
                        title="Remove row"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-all"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSaveAndGenerate}
                  className="flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg hover:shadow-blue-500/25 transition-all disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <FileDown className="w-5 h-5" />
                  )}
                  <span>{isSubmitting ? "Generating Official PDF..." : "Save & Preview 4-Page Quotation PDF"}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Live Sidebar: SOLAR SYSTEM PERFORMANCE & ROI REPORT (Page 3 preview) */}
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm sticky top-24">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-800">
              <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Live ROI Report (Page 3)
                </h3>
                <p className="text-xs text-slate-400">
                  Calculated for {totalKwp} kWp System
                </p>
              </div>
            </div>

            {/* Generation Metric Cards */}
            <div className="mt-5 space-y-4">
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Electricity Generation
                </p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 border-b-2 border-b-sky-500">
                    <span className="block text-[10px] text-slate-400 font-semibold">MONTHLY</span>
                    <span className="text-xs font-bold text-white mt-1 block">
                      {formatIndianNumber(roiMetrics.monthly_gen_kwh)} kWh
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 border-b-2 border-b-emerald-500">
                    <span className="block text-[10px] text-slate-400 font-semibold">ANNUAL</span>
                    <span className="text-xs font-bold text-white mt-1 block">
                      {formatIndianNumber(roiMetrics.annual_gen_kwh)} kWh
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 border-b-2 border-b-indigo-500">
                    <span className="block text-[10px] text-slate-400 font-semibold">30 YEARS</span>
                    <span className="text-xs font-bold text-white mt-1 block">
                      {formatIndianNumber(roiMetrics.thirty_year_gen_kwh)} kWh
                    </span>
                  </div>
                </div>
              </div>

              {/* Financial Savings Metrics */}
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Financial Savings
                </p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="block text-[10px] text-slate-400 font-semibold">MONTHLY</span>
                    <span className="text-xs font-bold text-sky-400 mt-1 block">
                      INR {formatIndianNumber(roiMetrics.monthly_savings_inr)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="block text-[10px] text-slate-400 font-semibold">ANNUAL</span>
                    <span className="text-xs font-bold text-emerald-400 mt-1 block">
                      INR {formatIndianNumber(roiMetrics.annual_savings_inr)}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="block text-[10px] text-slate-400 font-semibold">30 YEARS</span>
                    <span className="text-xs font-bold text-indigo-400 mt-1 block">
                      {roiMetrics.thirty_year_savings_inr}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payback & ROI */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30">
                  <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Payback</span>
                  </div>
                  <p className="text-lg font-black text-white mt-1">
                    {roiMetrics.payback_period_years}
                  </p>
                  <p className="text-[10px] text-slate-400">Simple Payback</p>
                </div>

                <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-500/30">
                  <div className="flex items-center gap-1.5 text-blue-400 text-xs font-semibold">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Annual ROI</span>
                  </div>
                  <p className="text-lg font-black text-white mt-1">
                    {roiMetrics.annual_roi_percent}
                  </p>
                  <p className="text-[10px] text-slate-400">Annual Return</p>
                </div>
              </div>

              {/* Environmental Impact */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="flex items-center gap-1.5 text-rose-400 text-xs font-semibold">
                    <Leaf className="w-3.5 h-3.5" />
                    <span>CO2 Mitigated</span>
                  </div>
                  <p className="text-base font-black text-white mt-1">
                    {roiMetrics.co2_tonnes} Tonnes
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-semibold">
                    <TreeDeciduous className="w-3.5 h-3.5" />
                    <span>Trees Planted</span>
                  </div>
                  <p className="text-base font-black text-white mt-1">
                    {roiMetrics.trees_planted} Trees
                  </p>
                </div>
              </div>

              {/* Warranties Banner (Page 1) */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <p className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2">
                  Included Warranties
                </p>
                <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                  <div className="p-1.5 rounded-lg bg-blue-900/40 text-blue-200 font-bold">
                    30Y Panel
                  </div>
                  <div className="p-1.5 rounded-lg bg-emerald-900/40 text-emerald-200 font-bold">
                    10Y Inverter
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-800 text-slate-200 font-bold">
                    5Y Service
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PDF Preview Modal */}
      <PdfViewerModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Solar Quotation #${savedQuotationNo}`}
        pdfUrl={generatedPdfUrl}
        directPayload={directPayload}
        downloadFilename={`Quotation_${savedQuotationNo}.pdf`}
      />
    </div>
  );
}
