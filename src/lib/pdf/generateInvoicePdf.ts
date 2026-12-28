import PDFDocument from "pdfkit";
import { Invoice } from "@/types";
import { calculateInvoiceTotals, formatDateDDMMYYYY, getTodayISODate } from "../calculations";
import { drawCard, drawSdeLogo, drawCompanySignature } from "./drawings";

function formatPdfCurrency(val: number | string | undefined | null): string {
  const num = Number(val) || 0;
  const isNegative = num < 0;
  const absVal = Math.abs(num);
  const parts = absVal.toFixed(2).split(".");
  let intPart = parts[0];
  const decPart = parts[1];
  const lastThree = intPart.slice(-3);
  const otherNumbers = intPart.slice(0, -3);
  const formatted =
    otherNumbers !== ""
      ? otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree
      : lastThree;
  const prefix = isNegative ? "- " : "";
  return decPart === "00" ? `${prefix}Rs. ${formatted}` : `${prefix}Rs. ${formatted}.${decPart}`;
}

export async function generateInvoicePdf(invoice: Invoice): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 36,
        autoFirstPage: true,
        info: {
          Title: `Tax_Invoice_${invoice.invoice_number}`,
          Author: "Shree Dwarkadhish Enterprise",
          Subject: "Tax Invoice",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", (err: Error) => reject(err));

      const inferredWithGst =
        invoice.with_gst !== undefined
          ? invoice.with_gst
          : !(
              (Number(invoice.cgst) > 0 || Number(invoice.sgst) > 0) &&
              Math.abs(Number(invoice.subtotal) - Number(invoice.taxable_value)) < 0.05 &&
              Math.abs(
                Number(invoice.taxable_value) +
                  Number(invoice.cgst) +
                  Number(invoice.sgst) -
                  Number(invoice.grand_total)
              ) <= 1
            );

      const totals = calculateInvoiceTotals(invoice.line_items || [], inferredWithGst);

      renderInvoicePage(doc, invoice, totals);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

function renderInvoicePage(
  doc: typeof PDFDocument,
  inv: Invoice,
  totals: ReturnType<typeof calculateInvoiceTotals>
) {
  const left = 36;
  const right = 559;
  const width = right - left;

  // Header Logo & Company Info
  drawSdeLogo(doc, left, 26, 0.75);

  doc.font("Helvetica-Bold").fontSize(15).fillColor("#0f172a");
  doc.text("Shree Dwarkadhish", 145, 34);
  doc.text("Enterprise", 145, 50);

  // Top Right Contact Information
  const trX = 330;
  const gstNumber = (process.env.COMPANY_GST_NUMBER || "24JPAPK9921Q1Z6").trim();
  doc.font("Helvetica").fontSize(8.5).fillColor("#334155");
  doc.text("Shop No - 221, Shanti Chember Station", trX, 28, { align: "right", width: right - trX });
  doc.text("Road, Bhuj - 370001", trX, 40, { align: "right", width: right - trX });
  doc.text("shreedwrkadhishenterprise2@gmail.com", trX, 52, { align: "right", width: right - trX });
  if (gstNumber) {
    doc.text(`GSTIN: ${gstNumber}`, trX, 64, { align: "right", width: right - trX });
  }
  doc.text("Mo.8780307052", trX, gstNumber ? 76 : 64, { align: "right", width: right - trX });

  // Accent Line
  doc.strokeColor("#1d4ed8").lineWidth(1.5).moveTo(left, 90).lineTo(right, 90).stroke();

  // TAX INVOICE Pill / Heading
  const titleY = 102;
  doc.font("Helvetica-Bold").fontSize(13).fillColor("#1d4ed8");
  doc.text("TAX INVOICE", 0, titleY, { align: "center", width: 595 });

  // BILL TO & INVOICE DETAILS Section
  const billY = 135;
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f2537");
  doc.text("BILL TO", left, billY);

  doc.font("Helvetica-Bold").fontSize(9.5).fillColor("#0f2537");
  doc.text(inv.customer?.name || "-", left, billY + 14);

  doc.font("Helvetica").fontSize(8.5).fillColor("#475569");
  doc.text(inv.customer?.address || "-", left, billY + 28);
  doc.text(inv.customer?.contact_number || "-", left, billY + 40);

  const customerGst = (inv.gst_number || inv.customer?.gst_number || "").trim();
  if (customerGst) {
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f2537");
    doc.text(`GSTIN: ${customerGst}`, left, billY + 52);
  }

  // Invoice Details on the Right
  const invDetailsX = 380;
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f2537");
  doc.text("INVOICE DETAILS", invDetailsX, billY);

  doc.font("Helvetica").fontSize(8.5).fillColor("#475569");
  doc.text("Invoice:", invDetailsX, billY + 14);
  doc.text("Date:", invDetailsX, billY + 28);

  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f2537");
  doc.text(inv.invoice_number || "-", invDetailsX + 50, billY + 14);
  doc.text(formatDateDDMMYYYY(inv.date || getTodayISODate()), invDetailsX + 50, billY + 28);

  // LINE ITEMS TABLE
  const tableY = customerGst ? 206 : 200;
  const colIndex = 30;
  const colDesc = 175;
  const colHsn = 48;
  const colQty = 28;
  const colUnit = 38;
  const colRate = 68;
  const colGst = 68;
  const colAmount = 68;

  // Header row
  doc.rect(left, tableY, width, 24).fillColor("#0f2537").fill();
  doc.font("Helvetica-Bold").fontSize(8).fillColor("#ffffff");

  let xPos = left;
  doc.text("#", xPos + 10, tableY + 8);
  xPos += colIndex;

  doc.text("Description", xPos + 8, tableY + 8);
  xPos += colDesc;

  doc.text("HSN/SAC", xPos, tableY + 8, { width: colHsn, align: "center" });
  xPos += colHsn;

  doc.text("Qty", xPos, tableY + 8, { width: colQty, align: "center" });
  xPos += colQty;

  doc.text("Unit", xPos, tableY + 8, { width: colUnit, align: "center" });
  xPos += colUnit;

  doc.text("Rate", xPos, tableY + 8, { width: colRate - 5, align: "right" });
  xPos += colRate;

  doc.text("GST", xPos, tableY + 8, { width: colGst - 5, align: "right" });
  xPos += colGst;

  doc.text("Amount", xPos, tableY + 8, { width: colAmount - 10, align: "right" });

  // Rows
  let curY = tableY + 24;
  const rowH = 34;

  totals.line_items.forEach((item, idx) => {
    doc.rect(left, curY, width, rowH).fillColor(idx % 2 === 0 ? "#ffffff" : "#f8fafc").fill();
    doc.rect(left, curY, width, rowH).strokeColor("#cbd5e1").lineWidth(0.5).stroke();

    let cellX = left;
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f2537");
    doc.text(String(idx + 1), cellX + 10, curY + 11);
    cellX += colIndex;

    doc.text(item.description, cellX + 8, curY + 11, { width: colDesc - 12 });
    cellX += colDesc;

    doc.font("Helvetica").fontSize(8).fillColor("#475569");
    doc.text(item.hsn_sac || "-", cellX, curY + 11, { width: colHsn, align: "center" });
    cellX += colHsn;

    doc.text(String(item.qty), cellX, curY + 11, { width: colQty, align: "center" });
    cellX += colQty;

    doc.text(item.unit || "Nos", cellX, curY + 11, { width: colUnit, align: "center" });
    cellX += colUnit;

    doc.font("Helvetica").fontSize(8.5).fillColor("#0f2537");
    doc.text(formatPdfCurrency(item.rate), cellX, curY + 11, { width: colRate - 5, align: "right" });
    cellX += colRate;

    // GST amount + rate percentage
    doc.text(formatPdfCurrency(item.gst_amount || 0), cellX, curY + 6, {
      width: colGst - 5,
      align: "right",
    });
    doc.font("Helvetica").fontSize(7.5).fillColor("#64748b");
    doc.text(`(${item.gst_percent}%)`, cellX, curY + 18, { width: colGst - 5, align: "right" });
    cellX += colGst;

    doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f2537");
    doc.text(formatPdfCurrency(item.amount), cellX, curY + 11, {
      width: colAmount - 10,
      align: "right",
    });

    curY += rowH;
  });

  curY += 25;

  // BOTTOM SECTION: Two columns
  const halfW = 240;
  const leftColX = left;
  const rightColX = 310;

  // LEFT COLUMN: AMOUNT IN WORDS
  drawCard(doc, leftColX, curY, halfW, 24, 4, "#16284f");
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#ffffff");
  doc.text("AMOUNT IN WORDS", leftColX, curY + 7, { align: "center", width: halfW });

  doc.font("Helvetica").fontSize(9).fillColor("#0f2537");
  doc.text(totals.amount_in_words || "Fifteen Thousand Rupees Only", leftColX, curY + 34, {
    width: halfW,
  });

  // RIGHT COLUMN: TOTALS BREAKDOWN
  let summaryY = curY;
  const rowSpacing = 16;
  const rightLabelW = 120;
  const rightValW = 120;

  const renderSummaryRow = (label: string, val: string, isBold: boolean = false) => {
    doc.font(isBold ? "Helvetica-Bold" : "Helvetica").fontSize(8.5).fillColor("#0f2537");
    doc.text(label, rightColX, summaryY);
    doc.text(val, rightColX + rightLabelW, summaryY, { width: rightValW, align: "right" });
    summaryY += rowSpacing;
  };

  renderSummaryRow("Subtotal", formatPdfCurrency(totals.subtotal));
  renderSummaryRow("Taxable value", formatPdfCurrency(totals.taxable_value));
  renderSummaryRow("CGST", formatPdfCurrency(totals.cgst));
  renderSummaryRow("SGST", formatPdfCurrency(totals.sgst));
  renderSummaryRow("Round off adjustment", formatPdfCurrency(totals.round_off));

  // Grand Total Highlight
  summaryY += 4;
  doc.rect(rightColX - 5, summaryY - 4, rightLabelW + rightValW + 10, 24).fillColor("#f1f5f9").fill();
  doc.rect(rightColX - 5, summaryY - 4, rightLabelW + rightValW + 10, 24).strokeColor("#cbd5e1").lineWidth(1).stroke();
  doc.font("Helvetica-Bold").fontSize(10.5).fillColor("#0f2537");
  doc.text("Grand total", rightColX, summaryY + 2);
  doc.text(formatPdfCurrency(totals.grand_total), rightColX + rightLabelW, summaryY + 2, {
    width: rightValW,
    align: "right",
  });

  // TERMS & CONDITIONS (Below Amount in Words)
  const termsY = curY + 68;
  drawCard(doc, leftColX, termsY, halfW, 24, 4, "#16284f");
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#ffffff");
  doc.text("TERMS & CONDITIONS", leftColX, termsY + 7, { align: "center", width: halfW });

  const defaultTerms = [
    "1. Warranty - 1 Year BOS.",
    "2. 5 Years System Warranty.",
    "3. Inverter - 8 Years & Panel 30 Year Warranty As Per Manufacturer Term & Conditions.",
  ];
  const termsToDisplay = inv.terms && inv.terms.length > 0 ? inv.terms : defaultTerms;

  let termItemY = termsY + 32;
  termsToDisplay.forEach((term) => {
    doc.font("Helvetica").fontSize(7.5).fillColor("#334155");
    doc.text(term, leftColX, termItemY, { width: halfW });
    termItemY += 15;
  });

  // SIGNATURE BLOCK (Below Grand Total)
  const sigBlockY = summaryY + 30;
  const sigColW = right - rightColX;
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f172a");
  doc.text("For Shree Dwarkadhish Enterprise", rightColX, sigBlockY, {
    width: sigColW,
    align: "right",
  });

  const sigW = 145;
  const sigH = 64;
  const sigX = right - sigW - 10;
  drawCompanySignature(doc, sigX, sigBlockY + 14, sigW, sigH);

  doc.font("Helvetica-Bold").fontSize(8).fillColor("#475569");
  doc.text("Authorized Signatory", rightColX, sigBlockY + 14 + sigH + 3, {
    width: sigColW,
    align: "right",
  });

  // BOTTOM NOTE
  const noteY = 780;
  const noteText =
    inv.notes ||
    "Only the installation work of the solar pump has been carried out. No materials or equipment of any kind have been provided with the solar pump.";
  doc.font("Helvetica").fontSize(7.5).fillColor("#64748b");
  doc.text(noteText, left, noteY, { align: "center", width });
}

