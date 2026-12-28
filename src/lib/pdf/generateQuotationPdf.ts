import PDFDocument from "pdfkit";
import { Quotation } from "@/types";
import {
  calculateSolarROI,
  formatIndianNumber,
  formatDateDDMMYYYY,
  getTodayISODate,
} from "../calculations";
import {
  drawCard,
  drawCompanyLogo,
  drawCompanySignature,
  drawLogoPlaceholder,
  drawSignaturePlaceholder,
} from "./drawings";

export async function generateQuotationPdf(quotation: Quotation): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margin: 36,
        autoFirstPage: true,
        info: {
          Title: `Quotation_${quotation.quotation_no}`,
          Author: "Shree Dwarkadhish Enterprise",
          Subject: "Solar Rooftop System Quotation",
        },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", (err: Error) => reject(err));

      const roi =
        quotation.roi_metrics ||
        calculateSolarROI(quotation.total_kwp, quotation.grand_total);

      // ==========================================
      // PAGE 1: Header, Project Details, Warranty
      // ==========================================
      renderPage1(doc, quotation);

      // ==========================================
      // PAGE 2: Bill of Materials
      // ==========================================
      doc.addPage();
      renderPage2(doc, quotation);

      // ==========================================
      // PAGE 3: ROI Report & Required Documents
      // ==========================================
      doc.addPage();
      renderPage3(doc, quotation, roi);

      // ==========================================
      // PAGE 4: Terms & Conditions, Payment, Footer
      // ==========================================
      doc.addPage();
      renderPage4(doc, quotation);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

// -------------------------------------------------------------
// HELPER: Renders crisp vector checkmark badge
// -------------------------------------------------------------
function drawCheckmark(doc: typeof PDFDocument, x: number, y: number) {
  doc.save();
  doc.roundedRect(x, y, 10, 10, 2).fillColor("#ecfdf5").strokeColor("#10b981").lineWidth(0.8).fillAndStroke();
  doc.moveTo(x + 2.5, y + 5).lineTo(x + 4.5, y + 7.5).lineTo(x + 8, y + 2.5).strokeColor("#059669").lineWidth(1.2).stroke();
  doc.restore();
}

// -------------------------------------------------------------
// HELPER: Renders universal page footer without page overflows
// -------------------------------------------------------------
function renderPageFooter(doc: typeof PDFDocument, q: Quotation, pageNum: number) {
  const left = 36;
  const right = 559;
  const footerY = 782;

  doc.strokeColor("#e2e8f0").lineWidth(0.6).moveTo(left, footerY).lineTo(right, footerY).stroke();

  doc.font("Helvetica").fontSize(7.5).fillColor("#64748b");
  doc.text(
    `Shree Dwarkadhish Enterprise • Solar Quotation: ${q.quotation_no || "QN-OFFICIAL"}`,
    left,
    footerY + 5,
    { lineBreak: false }
  );

  doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#64748b");
  doc.text(`Page ${pageNum} of 4`, left, footerY + 5, {
    width: right - left,
    align: "right",
    lineBreak: false,
  });
}

// -------------------------------------------------------------
// PAGE 1: HEADER, CUSTOMER DETAILS, PRICING, WARRANTIES
// -------------------------------------------------------------
function renderPage1(doc: typeof PDFDocument, q: Quotation) {
  const left = 36;
  const right = 559;
  const width = right - left;

  // Top Accent Bar (Duo-tone Blue / Emerald)
  doc.rect(left, 24, width * 0.65, 3.5).fillColor("#1d4ed8").fill();
  doc.rect(left + width * 0.65, 24, width * 0.35, 3.5).fillColor("#059669").fill();

  // Header Logo
  drawCompanyLogo(doc, left, 32, 130, 48, false);

  // Company Name & Tagline on the right
  const textLeft = left + 145;
  doc.font("Helvetica-Bold").fontSize(17).fillColor("#0f172a");
  doc.text("SHREE DWARKADHISH ENTERPRISE", textLeft, 36);

  doc.font("Helvetica-Bold").fontSize(8).fillColor("#2563eb");
  doc.text("SOLAR ROOFTOP EPC CONTRACTOR & SYSTEM INTEGRATOR", textLeft, 56);

  doc.font("Helvetica-Bold").fontSize(8).fillColor("#059669");
  doc.text("Save Electricity | Save Nature | Save Water", textLeft, 68);

  // Metadata Strip (Contact, Email, GSTIN, Branch)
  const gstNumber = (process.env.COMPANY_GST_NUMBER || "24JPAPK9921Q1Z6").trim();
  const metaY = 86;
  const metaH = gstNumber ? 32 : 24;
  doc.rect(left, metaY, width, metaH).fillColor("#f8fafc").strokeColor("#e2e8f0").lineWidth(0.75).fillAndStroke();

  if (gstNumber) {
    const midX = left + width / 2;
    // Row 1: Contact & Email
    doc.font("Helvetica-Bold").fontSize(7).fillColor("#64748b");
    doc.text("CONTACT:", left + 12, metaY + 6);
    doc.font("Helvetica").fontSize(7.5).fillColor("#0f172a");
    doc.text("+91 8780307052", left + 56, metaY + 6);

    doc.font("Helvetica-Bold").fontSize(7).fillColor("#64748b");
    doc.text("EMAIL:", midX + 12, metaY + 6);
    doc.font("Helvetica").fontSize(7.5).fillColor("#0f172a");
    doc.text("shreedwrkadhishenterprise2@gmail.com", midX + 46, metaY + 6);

    // Row 2: GSTIN & Branch
    doc.font("Helvetica-Bold").fontSize(7).fillColor("#64748b");
    doc.text("GSTIN:", left + 12, metaY + 19);
    doc.font("Helvetica").fontSize(7.5).fillColor("#0f172a");
    doc.text(gstNumber, left + 56, metaY + 19);

    doc.font("Helvetica-Bold").fontSize(7).fillColor("#64748b");
    doc.text("BRANCH:", midX + 12, metaY + 19);
    doc.font("Helvetica").fontSize(7.5).fillColor("#0f172a");
    doc.text("Bhuj (Gujarat)", midX + 54, metaY + 19);
  } else {
    const colW = width / 3;
    // Contact
    doc.font("Helvetica-Bold").fontSize(7).fillColor("#64748b");
    doc.text("CONTACT:", left + 10, metaY + 8);
    doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#0f172a");
    doc.text("+91 8780307052", left + 54, metaY + 8);

    // Email
    doc.font("Helvetica-Bold").fontSize(7).fillColor("#64748b");
    doc.text("EMAIL:", left + colW + 6, metaY + 8);
    doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#0f172a");
    doc.text("shreedwrkadhishenterprise2@gmail.com", left + colW + 38, metaY + 8);

    // Branch
    doc.font("Helvetica-Bold").fontSize(7).fillColor("#64748b");
    doc.text("BRANCH:", left + colW * 2 + 10, metaY + 8);
    doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#0f172a");
    doc.text("Bhuj (Gujarat)", left + colW * 2 + 54, metaY + 8);
  }

  // Section Header: "PROJECT QUOTATION DETAILS"
  const titleY = gstNumber ? 128 : 122;
  doc.font("Helvetica-Bold").fontSize(13).fillColor("#0f172a");
  doc.text("PROJECT QUOTATION DETAILS", 0, titleY, { align: "center", width: 595 });
  doc.rect(240, titleY + 16, 115, 2).fillColor("#1d4ed8").fill();

  // Customer Information Card (2-Columns)
  const infoCardY = gstNumber ? 152 : 146;
  const infoCardH = 68;
  drawCard(doc, left, infoCardY, width, infoCardH, 6, "#f8fafc", "#e2e8f0", 0.75);

  const halfW = width / 2;
  const leftX = left + 14;
  const rightX = left + halfW + 14;

  // Row 1
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#64748b");
  doc.text("Customer Name:", leftX, infoCardY + 11);
  doc.font("Helvetica-Bold").fontSize(9).fillColor("#0f172a");
  doc.text(q.customer?.name || "-", leftX + 90, infoCardY + 11);

  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#64748b");
  doc.text("Quotation Date:", rightX, infoCardY + 11);
  doc.font("Helvetica-Bold").fontSize(9).fillColor("#0f172a");
  doc.text(formatDateDDMMYYYY(q.date || getTodayISODate()), rightX + 85, infoCardY + 11);

  // Row 2
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#64748b");
  doc.text("Site Address:", leftX, infoCardY + 29);
  doc.font("Helvetica-Bold").fontSize(9).fillColor("#0f172a");
  doc.text(q.customer?.address || "-", leftX + 90, infoCardY + 29, { width: halfW - 105 });

  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#64748b");
  doc.text("Contact No:", rightX, infoCardY + 29);
  doc.font("Helvetica-Bold").fontSize(9).fillColor("#0f172a");
  doc.text(q.customer?.contact_number || "-", rightX + 85, infoCardY + 29);

  // Row 3
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#64748b");
  doc.text("Project Type:", leftX, infoCardY + 47);
  doc.font("Helvetica-Bold").fontSize(9).fillColor("#0f172a");
  doc.text(q.customer?.project_type || "-", leftX + 90, infoCardY + 47);

  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#64748b");
  doc.text("Quotation No:", rightX, infoCardY + 47);
  doc.font("Helvetica-Bold").fontSize(9).fillColor("#1d4ed8");
  doc.text(q.quotation_no || "-", rightX + 85, infoCardY + 47);

  // PRICING TABLE
  const tableY = gstNumber ? 228 : 224;
  const colSr = 40;
  const colDesc = 232;
  const colPrice = 118;
  const colRemark = 133;

  // Header row
  doc.rect(left, tableY, width, 26).fillColor("#0f172a").fill();
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#ffffff");
  doc.text("Sr.", left + 12, tableY + 9);
  doc.text("Description", left + colSr + 12, tableY + 9);
  doc.text("Amount (INR)", left + colSr + colDesc + 10, tableY + 9, {
    width: colPrice - 20,
    align: "right",
  });
  doc.text("Remark / Credit", left + colSr + colDesc + colPrice + 14, tableY + 9);

  // Rows
  const items = q.project_details && q.project_details.length > 0
    ? q.project_details
    : [
      { sr_no: 1, description: `${q.total_kwp} KW Solar Rooftop System`, price: 123809, remark: "" },
      { sr_no: 2, description: "GST", price: 6190, remark: "With GST" },
      { sr_no: 3, description: "Total System Cost Paid by Customer", price: 129999, remark: "" },
      { sr_no: 4, description: "Central Government Subsidy", price: -63240, remark: "Credit to Bank" },
      { sr_no: 5, description: "Gujarat Government Subsidy", price: -34050, remark: "Credit to Bank" },
    ];

  let currentY = tableY + 26;
  const rowHeight = 24;

  items.forEach((item, index) => {
    const isSubsidy =
      item.role === "deduction" ||
      (typeof item.price === "string" && item.price.startsWith("-")) ||
      Number(item.price) < 0 ||
      (!item.role && item.description.toLowerCase().includes("subsidy"));

    // Row Background
    if (isSubsidy) {
      doc.rect(left, currentY, width, rowHeight).fillColor("#f0fdf4").fill();
    } else {
      doc.rect(left, currentY, width, rowHeight).fillColor(index % 2 === 0 ? "#ffffff" : "#f8fafc").fill();
    }
    doc.rect(left, currentY, width, rowHeight).strokeColor("#e2e8f0").lineWidth(0.5).stroke();

    // Column dividers
    doc.moveTo(left + colSr, currentY).lineTo(left + colSr, currentY + rowHeight).strokeColor("#e2e8f0").stroke();
    doc.moveTo(left + colSr + colDesc, currentY).lineTo(left + colSr + colDesc, currentY + rowHeight).strokeColor("#e2e8f0").stroke();
    doc.moveTo(left + colSr + colDesc + colPrice, currentY).lineTo(left + colSr + colDesc + colPrice, currentY + rowHeight).strokeColor("#e2e8f0").stroke();

    // Sr No
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(isSubsidy ? "#047857" : "#64748b");
    doc.text(String(item.sr_no || index + 1), left + 14, currentY + 7);

    // Description
    doc.font(isSubsidy ? "Helvetica-Bold" : "Helvetica").fontSize(8.5).fillColor(isSubsidy ? "#047857" : "#0f172a");
    doc.text(item.description, left + colSr + 12, currentY + 7, { width: colDesc - 20 });

    // Price
    const priceVal = Number(item.price) || 0;
    const showNegative = priceVal < 0 || (isSubsidy && priceVal > 0);
    const priceFormatted = (showNegative ? "- " : "") + formatIndianNumber(Math.abs(priceVal)) + "/-";
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(isSubsidy ? "#047857" : "#0f172a");
    doc.text(priceFormatted, left + colSr + colDesc + 10, currentY + 7, {
      width: colPrice - 20,
      align: "right",
    });

    // Remark
    doc.font("Helvetica").fontSize(8).fillColor(isSubsidy ? "#047857" : "#475569");
    doc.text(item.remark || "", left + colSr + colDesc + colPrice + 14, currentY + 7, {
      width: colRemark - 20,
    });

    currentY += rowHeight;
  });

  // Reconcile deductions & positive system cost
  const isItemDeduction = (item: typeof items[number]) =>
    item.role === "deduction" ||
    (typeof item.price === "string" && item.price.startsWith("-")) ||
    Number(item.price) < 0 ||
    (!item.role && item.description.toLowerCase().includes("subsidy"));

  const positiveValues = items
    .filter((item) => !isItemDeduction(item) && Number(item.price) > 0)
    .map((item) => Number(item.price) || 0);
  const deductionValues = items
    .filter((item) => isItemDeduction(item) && Number(item.price) !== 0)
    .map((item) => Math.abs(Number(item.price) || 0));

  const positiveItemsSum = positiveValues.reduce((sum, v) => sum + v, 0);
  const totalDeductionsSum = deductionValues.reduce((sum, v) => sum + v, 0);

  const positiveSubsidySum = items
    .filter(
      (item) =>
        (item.role === "deduction" || (!item.role && item.description.toLowerCase().includes("subsidy"))) &&
        Number(item.price) > 0
    )
    .reduce((sum, item) => sum + Number(item.price), 0);
  const netGrandTotal =
    positiveSubsidySum > 0 && Number(q.grand_total) === Number(q.total_system_cost)
      ? Math.max(0, Number(q.grand_total) - positiveSubsidySum)
      : Number(q.grand_total) || Math.max(0, positiveItemsSum - totalDeductionsSum);

  // If items sum directly matches netGrandTotal, use item-by-item positive sum; else fall back to saved total_system_cost
  const isDirectSignModel = Math.max(0, positiveItemsSum - totalDeductionsSum) === netGrandTotal;
  const totalPaidByCustomer = isDirectSignModel
    ? positiveItemsSum
    : Number(q.total_system_cost) || positiveItemsSum;

  // Separate Card: Total System Cost Paid by Customer (All Positive Amounts Only)
  currentY += 6;
  doc.rect(left, currentY, width, 26).fillColor("#f8fafc").strokeColor("#cbd5e1").lineWidth(0.75).fillAndStroke();
  doc.font("Helvetica-Bold").fontSize(9).fillColor("#0f172a");
  doc.text("Total System Cost Paid by Customer", left + 14, currentY + 8.5);
  doc.font("Helvetica-Bold").fontSize(10).fillColor("#0f172a");
  doc.text(`${formatIndianNumber(totalPaidByCustomer)}/-`, left + colSr + colDesc + 10, currentY + 8, {
    width: colPrice - 20,
    align: "right",
  });
  currentY += 30;

  // Net Grand Total Row
  doc.rect(left, currentY, width, 28).fillColor("#0f172a").fill();
  doc.font("Helvetica-Bold").fontSize(9.5).fillColor("#ffffff");
  doc.text("Net Grand Total", left + 14, currentY + 9);

  doc.font("Helvetica-Bold").fontSize(11).fillColor("#38bdf8");
  doc.text(`${formatIndianNumber(netGrandTotal)}/-`, left + colSr + colDesc + 10, currentY + 8, {
    width: colPrice - 20,
    align: "right",
  });
  currentY += 36;

  // WARRANTIES SECTION
  const wSectionY = currentY + 4;

  // Title: "WARRANTY & SYSTEM LIFE"
  doc.font("Helvetica-Bold").fontSize(11).fillColor("#0f172a");
  doc.text("WARRANTY & PERFORMANCE ASSURANCE", 0, wSectionY, { align: "center", width: 595 });
  doc.rect(255, wSectionY + 14, 85, 1.5).fillColor("#059669").fill();

  // 3 Distinct Clean Warranty Cards
  const cardW = 163;
  const cardH = 90;
  const cardY = wSectionY + 22;
  const gap = 17;
  const startX = left;

  // Card 1: Solar Modules (Royal Blue)
  drawCard(doc, startX, cardY, cardW, cardH, 6, "#1e40af");
  doc.font("Helvetica-Bold").fontSize(20).fillColor("#ffffff");
  doc.text("30 Years", startX, cardY + 16, { align: "center", width: cardW });
  doc.font("Helvetica-Bold").fontSize(11).fillColor("#ffffff");
  doc.text("Solar Modules", startX, cardY + 42, { align: "center", width: cardW });
  doc.font("Helvetica").fontSize(8).fillColor("#bfdbfe");
  doc.text("Linear Performance Warranty", startX, cardY + 60, { align: "center", width: cardW });

  // Card 2: Inverter (Deep Emerald)
  drawCard(doc, startX + cardW + gap, cardY, cardW, cardH, 6, "#047857");
  doc.font("Helvetica-Bold").fontSize(20).fillColor("#ffffff");
  doc.text("10 Years", startX + cardW + gap, cardY + 16, { align: "center", width: cardW });
  doc.font("Helvetica-Bold").fontSize(11).fillColor("#ffffff");
  doc.text("Solar Inverter", startX + cardW + gap, cardY + 42, { align: "center", width: cardW });
  doc.font("Helvetica").fontSize(8).fillColor("#a7f3d0");
  doc.text("Standard Product Warranty", startX + cardW + gap, cardY + 60, { align: "center", width: cardW });

  // Card 3: Company Service (Slate Navy)
  drawCard(doc, startX + (cardW + gap) * 2, cardY, cardW, cardH, 6, "#1e293b");
  doc.font("Helvetica-Bold").fontSize(20).fillColor("#ffffff");
  doc.text("5 Years", startX + (cardW + gap) * 2, cardY + 16, { align: "center", width: cardW });
  doc.font("Helvetica-Bold").fontSize(11).fillColor("#ffffff");
  doc.text("Company Service", startX + (cardW + gap) * 2, cardY + 42, { align: "center", width: cardW });
  doc.font("Helvetica").fontSize(8).fillColor("#cbd5e1");
  doc.text("Maintenance & AMC Support", startX + (cardW + gap) * 2, cardY + 60, { align: "center", width: cardW });

  // Important Note Footer
  const noteY = cardY + cardH + 12;
  doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#0f172a");
  doc.text("IMPORTANT NOTE: ", left, noteY, { continued: true });
  doc.font("Helvetica").fontSize(7.5).fillColor("#475569");
  doc.text(
    "Please refer to the terms & conditions and warranty documents for detailed information regarding product and system warranties. Product warranties are based on manufacturer & company terms."
  );

  // Page 1 Footer
  renderPageFooter(doc, q, 1);
}

// -------------------------------------------------------------
// PAGE 2: BILL OF MATERIAL & TECHNICAL SPECIFICATIONS
// -------------------------------------------------------------
function renderPage2(doc: typeof PDFDocument, q: Quotation) {
  const left = 36;
  const right = 559;
  const width = right - left;

  // Top Minimal Header
  drawCompanyLogo(doc, left, 26, 110, 42, false);

  doc.font("Helvetica-Bold").fontSize(10).fillColor("#0f172a");
  doc.text("SHREE DWARKADHISH ENTERPRISE", left + 125, 32);
  doc.font("Helvetica").fontSize(7.5).fillColor("#64748b");
  doc.text(`Solar Quotation: ${q.quotation_no || "QN-OFFICIAL"}  |  Date: ${formatDateDDMMYYYY(q.date)}`, left + 125, 46);

  doc.strokeColor("#e2e8f0").lineWidth(0.6).moveTo(left, 74).lineTo(right, 74).stroke();

  // Banner Title
  const bannerY = 86;
  doc.rect(left, bannerY, width, 40).fillColor("#0f172a").fill();
  doc.font("Helvetica-Bold").fontSize(12).fillColor("#ffffff");
  doc.text("BILL OF MATERIAL & TECHNICAL SPECIFICATIONS", 0, bannerY + 10, { align: "center", width: 595 });
  doc.font("Helvetica").fontSize(7.5).fillColor("#94a3b8");
  doc.text(`Engineered Component Schedule for ${q.total_kwp} kWp Solar Rooftop Plant`, 0, bannerY + 25, {
    align: "center",
    width: 595,
  });

  // Table Setup
  const tableY = 138;
  const colSr = 40;
  const colItem = 210;
  const colMake = 170;
  const colQty = 103;

  // Table Header
  doc.rect(left, tableY, width, 26).fillColor("#1e293b").fill();
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#ffffff");
  doc.text("Sr.", left + 12, tableY + 9);
  doc.text("Item / Component Description", left + colSr + 12, tableY + 9);
  doc.text("Make / Specification", left + colSr + colItem + 12, tableY + 9);
  doc.text("Quantity", left + colSr + colItem + colMake, tableY + 9, {
    width: colQty,
    align: "center",
  });

  const bom = q.bill_of_materials && q.bill_of_materials.length > 0
    ? q.bill_of_materials
    : [
      { sr_no: 1, item_name: "Solar Panel", make: "WAREE BI FACIAL", qty: "4" },
      { sr_no: 2, item_name: "Solar Inverter", make: "UTL SOLAR", qty: "1" },
      { sr_no: 3, item_name: "Solar Structure", make: "HDG Galvanized 2 MM For Legs And Rafter", qty: "As Per Required" },
      { sr_no: 4, item_name: "ACDC Box", make: "L & T", qty: "As Per Required" },
      { sr_no: 5, item_name: "AC Cable", make: "Polycab", qty: "As Per Required" },
      { sr_no: 6, item_name: "DC Cable", make: "Polycab", qty: "As Per Required" },
      { sr_no: 7, item_name: "Earthing Cable", make: "Polycab", qty: "As Per Required" },
      { sr_no: 8, item_name: "Earthing Kit", make: "Standard", qty: "As Per Required" },
      { sr_no: 9, item_name: "Other Accessories", make: "Standard", qty: "As Per Required" },
    ];

  let currentY = tableY + 26;
  const rowHeight = 30;

  bom.forEach((item, index) => {
    // Zebra background
    doc.rect(left, currentY, width, rowHeight).fillColor(index % 2 === 0 ? "#ffffff" : "#f8fafc").fill();
    doc.rect(left, currentY, width, rowHeight).strokeColor("#e2e8f0").lineWidth(0.5).stroke();

    // Column dividers
    doc.moveTo(left + colSr, currentY).lineTo(left + colSr, currentY + rowHeight).strokeColor("#e2e8f0").stroke();
    doc.moveTo(left + colSr + colItem, currentY).lineTo(left + colSr + colItem, currentY + rowHeight).strokeColor("#e2e8f0").stroke();
    doc.moveTo(left + colSr + colItem + colMake, currentY).lineTo(left + colSr + colItem + colMake, currentY + rowHeight).strokeColor("#e2e8f0").stroke();

    // Sr No
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#64748b");
    doc.text(String(item.sr_no || index + 1), left + 14, currentY + 10);

    // Item Name
    doc.font("Helvetica-Bold").fontSize(9).fillColor("#0f172a");
    doc.text(item.item_name, left + colSr + 12, currentY + 10, { width: colItem - 20 });

    // Make
    doc.font("Helvetica").fontSize(8.5).fillColor("#334155");
    doc.text(item.make, left + colSr + colItem + 12, currentY + 10, { width: colMake - 20 });

    // Qty
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f172a");
    doc.text(String(item.qty), left + colSr + colItem + colMake, currentY + 10, {
      width: colQty,
      align: "center",
    });

    currentY += rowHeight;
  });

  // Technical Assurance Card below the table
  const cardTopY = Math.max(currentY + 20, 460);
  const cardHeight = 240;
  drawCard(doc, left, cardTopY, width, cardHeight, 6, "#f8fafc", "#e2e8f0", 0.75);

  doc.font("Helvetica-Bold").fontSize(10).fillColor("#0f172a");
  doc.text("ENGINEERING STANDARDS & QUALITY ASSURANCE", left + 16, cardTopY + 14);

  doc.font("Helvetica").fontSize(7.5).fillColor("#64748b");
  doc.text(
    "All bill of materials supplied and installed by Shree Dwarkadhish Enterprise strictly comply with MNRE & DISCOM standards.",
    left + 16,
    cardTopY + 28
  );

  // 3 Assurance Pillars
  const pillarW = (width - 48) / 3;
  const pillarY = cardTopY + 48;

  // Pillar 1: Solar Modules
  doc.rect(left + 14, pillarY, pillarW, 76).fillColor("#ffffff").strokeColor("#e2e8f0").lineWidth(0.5).fillAndStroke();
  doc.rect(left + 14, pillarY, pillarW, 3).fillColor("#1d4ed8").fill();
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f172a");
  doc.text("Tier-1 PV Modules", left + 22, pillarY + 12);
  doc.font("Helvetica").fontSize(7.5).fillColor("#475569");
  doc.text(
    "ALMM listed, high-efficiency bifacial / mono-perc cells with anti-reflective glass & IP68 junction boxes.",
    left + 22,
    pillarY + 26,
    { width: pillarW - 16 }
  );

  // Pillar 2: Inverter
  doc.rect(left + 20 + pillarW, pillarY, pillarW, 76).fillColor("#ffffff").strokeColor("#e2e8f0").lineWidth(0.5).fillAndStroke();
  doc.rect(left + 20 + pillarW, pillarY, pillarW, 3).fillColor("#059669").fill();
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f172a");
  doc.text("Grid-Tied Inverter", left + 28 + pillarW, pillarY + 12);
  doc.font("Helvetica").fontSize(7.5).fillColor("#475569");
  doc.text(
    "Advanced MPPT tracking, inbuilt AC/DC surge protection, IP65 waterproof enclosure & smart Wi-Fi monitoring.",
    left + 28 + pillarW,
    pillarY + 26,
    { width: pillarW - 16 }
  );

  // Pillar 3: Mounting Structure
  doc.rect(left + 26 + pillarW * 2, pillarY, pillarW, 76).fillColor("#ffffff").strokeColor("#e2e8f0").lineWidth(0.5).fillAndStroke();
  doc.rect(left + 26 + pillarW * 2, pillarY, pillarW, 3).fillColor("#0f172a").fill();
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f172a");
  doc.text("HDG Galvanized Structure", left + 34 + pillarW * 2, pillarY + 12);
  doc.font("Helvetica").fontSize(7.5).fillColor("#475569");
  doc.text(
    "2.0mm thick hot-dip galvanized steel engineered to endure extreme coastal wind speeds of up to 150 km/h.",
    left + 34 + pillarW * 2,
    pillarY + 26,
    { width: pillarW - 16 }
  );

  // Additional Guarantee Note
  doc.font("Helvetica-Bold").fontSize(8).fillColor("#059669");
  doc.text("DISCOM Net-Meter & PM Surya Ghar Compliant", left + 16, cardTopY + 138);
  doc.font("Helvetica").fontSize(7.5).fillColor("#475569");
  doc.text(
    "Our electrical design adheres to state safety regulations, copper earthing electrode specifications, and bidirectional net-metering norms established by PGVCL and the Ministry of New and Renewable Energy.",
    left + 16,
    cardTopY + 152,
    { width: width - 32 }
  );

  // Page 2 Footer
  renderPageFooter(doc, q, 2);
}

// -------------------------------------------------------------
// PAGE 3: SOLAR ROI & PERFORMANCE REPORT + DOCUMENTS CHECKLIST
// -------------------------------------------------------------
function renderPage3(doc: typeof PDFDocument, q: Quotation, roi: ReturnType<typeof calculateSolarROI>) {
  const left = 36;
  const right = 559;
  const width = right - left;

  // Top Minimal Header
  drawCompanyLogo(doc, left, 26, 110, 42, false);

  doc.font("Helvetica-Bold").fontSize(10).fillColor("#0f172a");
  doc.text("SHREE DWARKADHISH ENTERPRISE", left + 125, 32);
  doc.font("Helvetica").fontSize(7.5).fillColor("#64748b");
  doc.text(`Financial Model: ${q.total_kwp} kWp Solar Plant  |  Ref: ${q.quotation_no || ""}`, left + 125, 46);

  doc.strokeColor("#e2e8f0").lineWidth(0.6).moveTo(left, 74).lineTo(right, 74).stroke();

  // Report Main Title
  const titleY = 86;
  doc.font("Helvetica-Bold").fontSize(13).fillColor("#0f172a");
  doc.text("SOLAR SYSTEM PERFORMANCE & FINANCIAL ROI REPORT", 0, titleY, { align: "center", width: 595 });
  doc.font("Helvetica").fontSize(8).fillColor("#64748b");
  doc.text(
    `30-Year Performance, Generation Metrics & Financial Savings Analysis for ${q.total_kwp} kWp Configuration`,
    0,
    titleY + 16,
    { align: "center", width: 595 }
  );

  let curY = 118;
  const cardW = 163;
  const cardH = 64;
  const gap = 17;

  // 1. ELECTRICITY GENERATION
  doc.font("Helvetica-Bold").fontSize(9).fillColor("#0f172a");
  doc.text("1. ESTIMATED ELECTRICITY GENERATION (Units in kWh)", left, curY);
  curY += 15;

  // Monthly Gen
  drawCard(doc, left, curY, cardW, cardH, 6, "#ffffff", "#e2e8f0", 0.75);
  doc.rect(left + 12, curY, cardW - 24, 2.5).fillColor("#0284c7").fill();
  doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#64748b");
  doc.text("MONTHLY GENERATION", left, curY + 12, { align: "center", width: cardW });
  doc.font("Helvetica-Bold").fontSize(16).fillColor("#0f172a");
  doc.text(`${formatIndianNumber(roi.monthly_gen_kwh)} kWh`, left, curY + 30, { align: "center", width: cardW });

  // Annual Gen
  drawCard(doc, left + cardW + gap, curY, cardW, cardH, 6, "#ffffff", "#e2e8f0", 0.75);
  doc.rect(left + cardW + gap + 12, curY, cardW - 24, 2.5).fillColor("#059669").fill();
  doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#64748b");
  doc.text("ANNUAL GENERATION", left + cardW + gap, curY + 12, { align: "center", width: cardW });
  doc.font("Helvetica-Bold").fontSize(16).fillColor("#0f172a");
  doc.text(`${formatIndianNumber(roi.annual_gen_kwh)} kWh`, left + cardW + gap, curY + 30, { align: "center", width: cardW });

  // 30 Years Gen
  drawCard(doc, left + (cardW + gap) * 2, curY, cardW, cardH, 6, "#ffffff", "#e2e8f0", 0.75);
  doc.rect(left + (cardW + gap) * 2 + 12, curY, cardW - 24, 2.5).fillColor("#4f46e5").fill();
  doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#64748b");
  doc.text("30-YEAR TOTAL", left + (cardW + gap) * 2, curY + 12, { align: "center", width: cardW });
  doc.font("Helvetica-Bold").fontSize(16).fillColor("#0f172a");
  doc.text(`${formatIndianNumber(roi.thirty_year_gen_kwh)} kWh`, left + (cardW + gap) * 2, curY + 30, {
    align: "center",
    width: cardW,
  });

  curY += cardH + 16;

  // 2. FINANCIAL SAVINGS METRICS
  doc.font("Helvetica-Bold").fontSize(9).fillColor("#0f172a");
  doc.text("2. FINANCIAL ELECTRICITY BILL SAVINGS", left, curY);
  curY += 15;

  // Monthly Savings
  drawCard(doc, left, curY, cardW, cardH, 6, "#ffffff", "#e2e8f0", 0.75);
  doc.rect(left + 12, curY, cardW - 24, 2.5).fillColor("#0284c7").fill();
  doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#64748b");
  doc.text("MONTHLY SAVINGS", left, curY + 12, { align: "center", width: cardW });
  doc.font("Helvetica-Bold").fontSize(15).fillColor("#0f172a");
  doc.text(`INR ${formatIndianNumber(roi.monthly_savings_inr)}`, left, curY + 30, { align: "center", width: cardW });

  // Annual Savings
  drawCard(doc, left + cardW + gap, curY, cardW, cardH, 6, "#ffffff", "#e2e8f0", 0.75);
  doc.rect(left + cardW + gap + 12, curY, cardW - 24, 2.5).fillColor("#059669").fill();
  doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#64748b");
  doc.text("ANNUAL SAVINGS", left + cardW + gap, curY + 12, { align: "center", width: cardW });
  doc.font("Helvetica-Bold").fontSize(15).fillColor("#0f172a");
  doc.text(`INR ${formatIndianNumber(roi.annual_savings_inr)}`, left + cardW + gap, curY + 30, { align: "center", width: cardW });

  // 30 Years Savings
  drawCard(doc, left + (cardW + gap) * 2, curY, cardW, cardH, 6, "#ffffff", "#e2e8f0", 0.75);
  doc.rect(left + (cardW + gap) * 2 + 12, curY, cardW - 24, 2.5).fillColor("#4f46e5").fill();
  doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#64748b");
  doc.text("30-YEAR TOTAL SAVINGS", left + (cardW + gap) * 2, curY + 12, { align: "center", width: cardW });
  doc.font("Helvetica-Bold").fontSize(15).fillColor("#0f172a");
  doc.text(roi.thirty_year_savings_inr, left + (cardW + gap) * 2, curY + 30, {
    align: "center",
    width: cardW,
  });

  curY += cardH + 18;

  // 3. FINANCIAL ROI & ENVIRONMENTAL IMPACT (2x2 Grid)
  doc.font("Helvetica-Bold").fontSize(9).fillColor("#0f172a");
  doc.text("3. RETURN ON INVESTMENT & ENVIRONMENTAL OFFSET", left, curY);
  curY += 15;

  const wideCardW = (width - 16) / 2;
  const wideCardH = 50;

  // Simple Payback
  drawCard(doc, left, curY, wideCardW, wideCardH, 6, "#ffffff", "#e2e8f0", 0.75);
  doc.font("Helvetica-Bold").fontSize(17).fillColor("#047857");
  doc.text(roi.payback_period_years, left + 14, curY + 10);
  doc.font("Helvetica-Bold").fontSize(8).fillColor("#0f172a");
  doc.text("Simple Payback Period", left + 14, curY + 32);
  doc.font("Helvetica").fontSize(7).fillColor("#64748b");
  doc.text("Capital recovery timeline based on net cost", left + 110, curY + 33);

  // Annual ROI
  drawCard(doc, left + wideCardW + 16, curY, wideCardW, wideCardH, 6, "#ffffff", "#e2e8f0", 0.75);
  doc.font("Helvetica-Bold").fontSize(17).fillColor("#1d4ed8");
  doc.text(roi.annual_roi_percent, left + wideCardW + 30, curY + 10);
  doc.font("Helvetica-Bold").fontSize(8).fillColor("#0f172a");
  doc.text("Annual Return on Investment", left + wideCardW + 30, curY + 32);
  doc.font("Helvetica").fontSize(7).fillColor("#64748b");
  doc.text("Annual financial savings vs system cost", left + wideCardW + 150, curY + 33);

  curY += wideCardH + 10;

  // CO2 Mitigated
  drawCard(doc, left, curY, wideCardW, wideCardH, 6, "#ffffff", "#e2e8f0", 0.75);
  doc.font("Helvetica-Bold").fontSize(17).fillColor("#0f172a");
  doc.text(`${roi.co2_tonnes} Tonnes`, left + 14, curY + 10);
  doc.font("Helvetica-Bold").fontSize(8).fillColor("#0f172a");
  doc.text("CO2 Emissions Mitigated", left + 14, curY + 32);
  doc.font("Helvetica").fontSize(7).fillColor("#64748b");
  doc.text("Clean green energy carbon offset", left + 125, curY + 33);

  // Trees Planted
  drawCard(doc, left + wideCardW + 16, curY, wideCardW, wideCardH, 6, "#ffffff", "#e2e8f0", 0.75);
  doc.font("Helvetica-Bold").fontSize(17).fillColor("#047857");
  doc.text(`${roi.trees_planted} Trees`, left + wideCardW + 30, curY + 10);
  doc.font("Helvetica-Bold").fontSize(8).fillColor("#0f172a");
  doc.text("Trees Planted Equivalent", left + wideCardW + 30, curY + 32);
  doc.font("Helvetica").fontSize(7).fillColor("#64748b");
  doc.text("Equivalent lifetime environmental impact", left + wideCardW + 135, curY + 33);

  curY += wideCardH + 20;

  // 4. REQUIRED DOCUMENTS CHECKLIST
  const docCardH = 135;
  drawCard(doc, left, curY, width, docCardH, 6, "#f8fafc", "#e2e8f0", 0.75);

  // Card Header Pill
  doc.rect(left, curY, width, 24).fillColor("#e0f2fe").fill();
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0369a1");
  doc.text("REQUIRED DOCUMENTS CHECKLIST (FOR NET-METERING & SUBSIDY CLAIM)", 0, curY + 7, {
    align: "center",
    width: 595,
  });

  const checkY = curY + 32;
  const col1X = left + 16;
  const col2X = left + width / 2 + 10;

  drawCheckmark(doc, col1X, checkY + 1);
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f172a");
  doc.text("1. Electricity Bill", col1X + 16, checkY);
  doc.font("Helvetica").fontSize(7.5).fillColor("#64748b");
  doc.text("(Latest 2 months bill showing consumer number)", col1X + 16, checkY + 12);

  drawCheckmark(doc, col2X, checkY + 1);
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f172a");
  doc.text("2. Bank Details", col2X + 16, checkY);
  doc.font("Helvetica").fontSize(7.5).fillColor("#64748b");
  doc.text("(Cancelled Cheque / Passbook copy for subsidy credit)", col2X + 16, checkY + 12);

  const checkY2 = checkY + 32;

  drawCheckmark(doc, col1X, checkY2 + 1);
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f172a");
  doc.text("3. PAN Card Copy", col1X + 16, checkY2);
  doc.font("Helvetica").fontSize(7.5).fillColor("#64748b");
  doc.text("(Self-attested identification copy of consumer)", col1X + 16, checkY2 + 12);

  drawCheckmark(doc, col2X, checkY2 + 1);
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f172a");
  doc.text("4. Property Ownership Proof", col2X + 16, checkY2);
  doc.font("Helvetica").fontSize(7.5).fillColor("#64748b");
  doc.text("(Index-II / House Tax receipt / Assessment copy)", col2X + 16, checkY2 + 12);

  const checkY3 = checkY2 + 32;
  drawCheckmark(doc, col1X, checkY3 + 1);
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f172a");
  doc.text("5. Aadhaar Card Copy", col1X + 16, checkY3);
  doc.font("Helvetica").fontSize(7.5).fillColor("#64748b");
  doc.text("(Linked with registered mobile for PM Surya Ghar portal OTP)", col1X + 16, checkY3 + 12);

  // Page 3 Footer
  renderPageFooter(doc, q, 3);
}

// -------------------------------------------------------------
// PAGE 4: COMMERCIAL TERMS, CONDITIONS, SIGNATURE & BANNER
// -------------------------------------------------------------
function renderPage4(doc: typeof PDFDocument, q: Quotation) {
  const left = 36;
  const right = 559;
  const width = right - left;

  // Top Minimal Header
  drawCompanyLogo(doc, left, 26, 110, 42, false);

  doc.font("Helvetica-Bold").fontSize(10).fillColor("#0f172a");
  doc.text("SHREE DWARKADHISH ENTERPRISE", left + 125, 32);
  doc.font("Helvetica").fontSize(7.5).fillColor("#64748b");
  doc.text(`Commercial Terms & Scope of Work  |  Quotation: ${q.quotation_no || ""}`, left + 125, 46);

  doc.strokeColor("#e2e8f0").lineWidth(0.6).moveTo(left, 74).lineTo(right, 74).stroke();

  let curY = 86;

  // 1. PAYMENT TERMS
  const ptCardH = 110;
  drawCard(doc, left, curY, width, ptCardH, 6, "#ffffff", "#e2e8f0", 0.75);

  doc.rect(left, curY, width, 22).fillColor("#ccfbf1").fill();
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f766e");
  doc.text("PAYMENT TERMS & MILESTONES", left + 14, curY + 6);

  let ptTextY = curY + 28;
  const paymentTerms = [
    "Advance token amount with documents for solar registration.",
    "50% for solar panel, balance of system (BOS), and mounting structure material dispatch.",
    "Remaining payment against complete installation & physical testing.",
    "Delivery period: 3 Days after financial clearance & site readiness.",
    "Installation & commissioning period: 30 days.",
  ];

  paymentTerms.forEach((term, idx) => {
    doc.font("Helvetica-Bold").fontSize(8).fillColor("#0f766e");
    doc.text(`${idx + 1}.`, left + 16, ptTextY);
    doc.font("Helvetica").fontSize(8).fillColor("#1e293b");
    doc.text(term, left + 32, ptTextY, { width: width - 48 });
    ptTextY += 15;
  });

  curY += ptCardH + 14;

  // 2. TERMS & CONDITIONS
  const tcCardH = 195;
  drawCard(doc, left, curY, width, tcCardH, 6, "#ffffff", "#e2e8f0", 0.75);

  doc.rect(left, curY, width, 22).fillColor("#f1f5f9").fill();
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f172a");
  doc.text("STANDARD TERMS & EXECUTION CONDITIONS", left + 14, curY + 6);

  let tcTextY = curY + 28;
  const conditions = [
    "As per agreement advance with documents and remaining payment After Client Quotation.",
    "Once the system registration is done, if cancelled, the client shall bear the required processing charges.",
    "Material will be dispatched only after 100% payment is received.",
    "Offer valid only for 15 days from the quotation date.",
    "Wiring more than 30 meters charged at Rs. 400/mtr extra.",
    "Installation completed in 45 days (subject to payment completion).",
    "Panel power generation warranty 30 years & Inverter warranty 10 years as per manufacturer policy. (Maintenance warranty: 5 year).",
    "Application for solar meter submission will be processed only after full payment is cleared.",
    "Subsidy amount will be credited directly to your bank account by the government approx. 60 to 90 days after claim.",
    "Subject to local Bhuj / Gujarat jurisdiction.",
  ];

  conditions.forEach((cond, idx) => {
    doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#0f172a");
    doc.text(`${idx + 1}.`, left + 16, tcTextY);
    doc.font("Helvetica").fontSize(7.5).fillColor("#334155");
    doc.text(cond, left + 32, tcTextY, { width: width - 48 });
    tcTextY += 16;
  });

  curY += tcCardH + 14;

  // 3. SIGNATURE & ACCEPTANCE BLOCK
  const sigBlockH = 65;
  const halfWidth = (width - 16) / 2;

  // Left: Customer Acceptance Block
  drawCard(doc, left, curY, halfWidth, sigBlockH, 6, "#f8fafc", "#cbd5e1", 0.75);
  doc.font("Helvetica-Bold").fontSize(8).fillColor("#0f172a");
  doc.text("Customer Acceptance & Confirmation", left + 12, curY + 8);
  doc.font("Helvetica").fontSize(6.5).fillColor("#64748b");
  doc.text("I hereby accept the technical specs, pricing, and terms outlined above.", left + 12, curY + 20, {
    width: halfWidth - 24,
  });

  doc.strokeColor("#94a3b8").lineWidth(0.8).moveTo(left + 12, curY + 48).lineTo(left + halfWidth - 12, curY + 48).stroke();
  doc.font("Helvetica").fontSize(6.5).fillColor("#64748b");
  doc.text("Customer Signature & Date", left + 12, curY + 52);

  // Right: Official Company Signature & Stamp Block
  const sigX = left + halfWidth + 16;
  drawCompanySignature(doc, sigX + 15, curY - 4, halfWidth - 30, sigBlockH + 8);

  doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#0f172a");
  doc.text("Thanking you...", sigX + 40, curY + sigBlockH + 4);

  // 4. EXECUTIVE FOOTER BANNER
  const bannerY = curY + sigBlockH + 16;
  const bannerH = 78;
  doc.rect(left, bannerY, width, bannerH).fillColor("#0b192c").fill();

  // Company Logo on Left
  drawCompanyLogo(doc, left + 14, bannerY + 16, 110, 46, true);

  // Details on Right
  const detailsX = left + 138;
  doc.font("Helvetica-Bold").fontSize(12).fillColor("#ffffff");
  doc.text("SHREE DWARKADHISH ENTERPRISE", detailsX, bannerY + 14);

  doc.font("Helvetica-Bold").fontSize(7).fillColor("#38bdf8");
  doc.text("POWERING A GREEN FUTURE • SAVE ELECTRICITY | SAVE NATURE | SAVE WATER", detailsX, bannerY + 30);

  doc.font("Helvetica").fontSize(7.5).fillColor("#f1f5f9");
  doc.text("Contact: +91 8780307052   |   Email: shreedwrkadhishenterprise2@gmail.com", detailsX, bannerY + 44);

  doc.font("Helvetica").fontSize(7).fillColor("#94a3b8");
  doc.text("Office: Shop No - 221, Shanti Chember Station Road, Bhuj - 370001 (Kutch, Gujarat)", detailsX, bannerY + 58);

  // Page 4 Footer
  renderPageFooter(doc, q, 4);
}
