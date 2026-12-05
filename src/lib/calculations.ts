import { LineItem, ROIMetrics } from "@/types";

/**
 * Calculates Solar System Performance & Financial ROI report metrics.
 * Benchmarked to standard Indian MNRE and Gujarat rooftop solar models.
 */
export function calculateSolarROI(kwp: number, netInvestment: number): ROIMetrics {
  const safeKwp = Math.max(0.1, Number(kwp) || 2.18);
  const safeNet = Math.max(1, Number(netInvestment) || 32709);

  // Generation metrics
  const monthly_gen_kwh = Math.round(safeKwp * 137.615);
  const annual_gen_kwh = Math.round(safeKwp * 1653.67);
  const thirty_year_gen_kwh = Math.round(safeKwp * 46843.12);

  // Savings metrics (average grid tariff ~₹6.00/unit)
  const monthly_savings_inr = Math.round(monthly_gen_kwh * 6.01);
  const annual_savings_inr = Math.round(annual_gen_kwh * 6.00083);
  
  // 30-year savings in Lakhs
  const thirtyYearGross = thirty_year_gen_kwh * 6.0;
  const thirty_year_savings_inr = `INR ${(thirtyYearGross / 100000).toFixed(2)} Lakhs`;

  // Payback & ROI
  const paybackNum = safeNet / annual_savings_inr;
  const payback_period_years = `${paybackNum.toFixed(1)} Years`;

  const roiPercent = (annual_savings_inr / safeNet) * 100;
  const annual_roi_percent = `${roiPercent.toFixed(1)}%`;

  // Environmental impact
  const co2_tonnes = Math.round(thirty_year_gen_kwh * 0.0008226);
  const trees_planted = Math.round(co2_tonnes * 1.595);

  return {
    monthly_gen_kwh,
    annual_gen_kwh,
    thirty_year_gen_kwh,
    monthly_savings_inr,
    annual_savings_inr,
    thirty_year_savings_inr,
    payback_period_years,
    annual_roi_percent,
    co2_tonnes,
    trees_planted,
  };
}

/**
 * Calculate dynamic invoice totals including Taxable Value, CGST, SGST, Round-off, and Grand Total.
 * @param lineItems Array of invoice line items
 * @param withGst If true, the entered amount already includes GST (do not add extra GST to total).
 *                If false, GST is added on top of the taxable amount.
 */
export function calculateInvoiceTotals(lineItems: LineItem[], withGst: boolean = true) {
  let itemsSubtotal = 0;
  let totalTaxable = 0;
  let totalGst = 0;

  const calculatedItems = lineItems.map((item, index) => {
    const qty = Number(item.qty) || 0;
    const rate = Number(item.rate) || 0;
    const gstPercent = Number(item.gst_percent) || 0;
    const baseAmount = Math.round(qty * rate * 100) / 100;

    let lineTaxable = 0;
    let lineGst = 0;
    let lineTotal = 0;

    if (withGst) {
      // With GST: Entered Rate is INCLUSIVE of GST (don't add additional GST to total)
      lineTotal = baseAmount;
      lineTaxable = Math.round((lineTotal / (1 + gstPercent / 100)) * 100) / 100;
      lineGst = Math.round((lineTotal - lineTaxable) * 100) / 100;
    } else {
      // Without GST: Entered Rate is EXCLUSIVE of GST (add GST on top)
      lineTaxable = baseAmount;
      lineGst = Math.round(lineTaxable * (gstPercent / 100) * 100) / 100;
      lineTotal = Math.round((lineTaxable + lineGst) * 100) / 100;
    }

    itemsSubtotal += baseAmount;
    totalTaxable += lineTaxable;
    totalGst += lineGst;

    return {
      ...item,
      sr_no: index + 1,
      taxable_amount: lineTaxable,
      gst_amount: lineGst,
      amount: lineTotal,
    };
  });

  const taxable_value = Math.round(totalTaxable * 100) / 100;
  const cgst = Math.round((totalGst / 2) * 100) / 100;
  const sgst = Math.round((totalGst / 2) * 100) / 100;

  let grand_total: number;
  let round_off = 0;

  if (withGst) {
    // Total is exactly the items total, no extra GST added
    grand_total = Math.round(itemsSubtotal);
    round_off = Math.round((grand_total - (taxable_value + cgst + sgst)) * 100) / 100;
  } else {
    // Additional GST is added on top of total
    const totalBeforeRound = taxable_value + cgst + sgst;
    grand_total = Math.round(totalBeforeRound);
    round_off = Math.round((grand_total - totalBeforeRound) * 100) / 100;
  }

  const amount_in_words = numberToWordsIndian(grand_total);

  return {
    line_items: calculatedItems,
    items_subtotal: itemsSubtotal,
    subtotal: withGst ? itemsSubtotal : taxable_value,
    taxable_value,
    cgst,
    sgst,
    round_off,
    grand_total,
    amount_in_words,
  };
}

/**
 * Format numbers in standard Indian comma notation (e.g. 1,23,809)
 */
export function formatIndianCurrency(num: number | string): string {
  if (num === null || num === undefined || isNaN(Number(num))) return "0";
  const parts = Number(num).toFixed(2).split(".");
  let intPart = parts[0];
  const decPart = parts[1];

  const isNegative = intPart.startsWith("-");
  if (isNegative) intPart = intPart.substring(1);

  const lastThree = intPart.slice(-3);
  const otherNumbers = intPart.slice(0, -3);
  const formatted =
    otherNumbers !== ""
      ? otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree
      : lastThree;

  const prefix = isNegative ? "- " : "";
  return decPart === "00" ? `${prefix}₹${formatted}` : `${prefix}₹${formatted}.${decPart}`;
}

export function formatIndianNumber(num: number | string): string {
  if (num === null || num === undefined || isNaN(Number(num))) return "0";
  const numStr = Math.round(Number(num)).toString();
  const lastThree = numStr.slice(-3);
  const otherNumbers = numStr.slice(0, -3);
  return otherNumbers !== ""
    ? otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree
    : lastThree;
}

/**
 * Auto-generate a clean, professional Quotation Number
 * Format: QN-YYMMDD-XXXX (e.g., QN-261114-5821)
 */
export function generateQuotationNumber(): string {
  const now = new Date();
  const yy = now.getFullYear().toString().slice(2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `QN-${yy}${mm}${dd}-${rand}`;
}

/**
 * Auto-generate a clean, professional Tax Invoice Number
 * Format: INV-YYMM-XXX (e.g., INV-2611-382)
 */
export function generateInvoiceNumber(): string {
  const now = new Date();
  const yy = now.getFullYear().toString().slice(2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const rand = Math.floor(100 + Math.random() * 900);
  return `INV-${yy}${mm}-${rand}`;
}

/**
 * Convert numeric amount to words in Indian English format
 * E.g., 15000 -> "Fifteen Thousand Rupees Only"
 */
export function numberToWordsIndian(amount: number): string {
  if (isNaN(amount) || amount === 0) return "Zero Rupees Only";

  const isNegative = amount < 0;
  const absAmount = Math.abs(Math.round(amount));

  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];

  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  function convertTwoDigits(n: number): string {
    if (n < 20) return ones[n];
    const unit = n % 10;
    return tens[Math.floor(n / 10)] + (unit ? " " + ones[unit] : "");
  }

  function convertThreeDigits(n: number): string {
    const hundred = Math.floor(n / 100);
    const rest = n % 100;
    let res = "";
    if (hundred > 0) {
      res += ones[hundred] + " Hundred";
      if (rest > 0) res += " ";
    }
    if (rest > 0) {
      res += convertTwoDigits(rest);
    }
    return res;
  }

  let crore = Math.floor(absAmount / 10000000);
  let remainder = absAmount % 10000000;

  let lakh = Math.floor(remainder / 100000);
  remainder = remainder % 100000;

  let thousand = Math.floor(remainder / 1000);
  remainder = remainder % 1000;

  let hundreds = remainder;

  let words = "";

  if (crore > 0) {
    words += convertThreeDigits(crore) + " Crore ";
  }
  if (lakh > 0) {
    words += convertThreeDigits(lakh) + " Lakh ";
  }
  if (thousand > 0) {
    words += convertThreeDigits(thousand) + " Thousand ";
  }
  if (hundreds > 0) {
    words += convertThreeDigits(hundreds) + " ";
  }

  words = words.trim();
  if (!words) words = "Zero";

  return `${isNegative ? "Minus " : ""}${words} Rupees Only`;
}

/**
 * Get today's local date in ISO YYYY-MM-DD format (avoids UTC day-shift)
 */
export function getTodayISODate(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Format any stored date string (YYYY-MM-DD, ISO timestamp, or dd/mm/yyyy)
 * into strict dd/mm/yyyy format for display and PDFs.
 */
export function formatDateDDMMYYYY(dateStr?: string | null): string {
  if (!dateStr) return "";
  const trimmed = String(dateStr).trim();
  if (!trimmed) return "";

  // Match ISO YYYY-MM-DD or YYYY-MM-DDTHH:mm...
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const [, yyyy, mm, dd] = isoMatch;
    return `${dd.padStart(2, "0")}/${mm.padStart(2, "0")}/${yyyy}`;
  }

  // Match already DD/MM/YYYY or D-M-YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const [, dd, mm, yyyy] = dmyMatch;
    return `${dd.padStart(2, "0")}/${mm.padStart(2, "0")}/${yyyy}`;
  }

  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    const dd = String(parsed.getDate()).padStart(2, "0");
    const mm = String(parsed.getMonth() + 1).padStart(2, "0");
    const yyyy = parsed.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }

  return trimmed;
}

/**
 * Parse a user-entered dd/mm/yyyy (or dd-mm-yyyy or ddmmyyyy) string
 * into ISO YYYY-MM-DD if valid, otherwise return null.
 */
export function parseDDMMYYYYToISO(input: string): string | null {
  const trimmed = input.trim();
  let ddStr: string;
  let mmStr: string;
  let yyyyStr: string;

  const sepMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const compactMatch = trimmed.match(/^(\d{2})(\d{2})(\d{4})$/);

  if (sepMatch) {
    [, ddStr, mmStr, yyyyStr] = sepMatch;
  } else if (compactMatch) {
    [, ddStr, mmStr, yyyyStr] = compactMatch;
  } else {
    return null;
  }

  const day = Number(ddStr);
  const month = Number(mmStr);
  const year = Number(yyyyStr);

  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const check = new Date(year, month - 1, day);
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    return null;
  }

  return `${yyyyStr}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

