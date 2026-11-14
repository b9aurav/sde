import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";

let cachedLogoBuffer: Buffer | null = null;

export function getLogoBuffer(): Buffer | null {
  if (cachedLogoBuffer) return cachedLogoBuffer;
  try {
    const logoFile = path.join(process.cwd(), "public", "logo.png");
    if (fs.existsSync(/*turbopackIgnore: true*/ logoFile)) {
      cachedLogoBuffer = fs.readFileSync(/*turbopackIgnore: true*/ logoFile);
      return cachedLogoBuffer;
    }
  } catch (e) {
    // Return null fallback
  }
  return null;
}

/**
 * Draws the official company logo image in PDF documents
 */
export function drawCompanyLogo(
  doc: typeof PDFDocument,
  x: number,
  y: number,
  width: number = 130,
  height: number = 48,
  isDark: boolean = false
) {
  const buf = getLogoBuffer();
  if (buf) {
    try {
      doc.save();
      if (isDark) {
        // In dark banners, render a clean white rounded badge behind the logo for maximum contrast
        doc.roundedRect(x - 2, y - 2, width + 4, height + 4, 6)
           .fillColor("#ffffff")
           .fill();
      }
      doc.image(buf, x, y, {
        fit: [width, height],
        align: "center",
        valign: "center",
      });
      doc.restore();
      return;
    } catch (err) {
      console.error("Failed to render logo image in PDF:", err);
    }
  }

  // Fallback to placeholder if image buffer is not available
  drawLogoPlaceholder(doc, x, y, width, height, isDark);
}

/**
 * Draws a clean, professional Company Logo Placeholder
 */
export function drawLogoPlaceholder(
  doc: typeof PDFDocument,
  x: number,
  y: number,
  width: number = 130,
  height: number = 48,
  isDark: boolean = false
) {
  doc.save();
  doc.roundedRect(x, y, width, height, 6);
  if (isDark) {
    doc.fillColor("#1e293b").strokeColor("#475569").lineWidth(0.8).fillAndStroke();
  } else {
    doc.fillColor("#f8fafc").strokeColor("#cbd5e1").lineWidth(0.8).fillAndStroke();
  }

  // Placeholder label
  doc.font("Helvetica-Bold")
     .fontSize(8.5)
     .fillColor(isDark ? "#38bdf8" : "#1e40af");
  doc.text("[ COMPANY LOGO ]", x, y + height / 2 - 9, {
    width: width,
    align: "center",
  });

  doc.font("Helvetica")
     .fontSize(6.5)
     .fillColor(isDark ? "#94a3b8" : "#64748b");
  doc.text("Shree Dwarkadhish Enterprises", x, y + height / 2 + 3, {
    width: width,
    align: "center",
  });

  doc.restore();
}

/**
 * Draws the SDE company logo (uses official logo image)
 */
export function drawSdeLogo(
  doc: typeof PDFDocument,
  x: number,
  y: number,
  scale: number = 0.8
) {
  const w = 135 * scale;
  const h = 50 * scale;
  drawCompanyLogo(doc, x, y, w, h, false);
}

/**
 * Draws a clean, professional Authorized Signature & Stamp Placeholder
 */
export function drawSignaturePlaceholder(
  doc: typeof PDFDocument,
  x: number,
  y: number,
  width: number = 175,
  height: number = 55
) {
  doc.save();
  // Dashed boundary for official signature & stamp
  doc.roundedRect(x, y, width, height, 6)
     .fillColor("#f8fafc")
     .strokeColor("#94a3b8")
     .lineWidth(0.8)
     .dash(4, { space: 3 })
     .fillAndStroke();

  doc.undash();

  // Signature horizontal line
  doc.strokeColor("#cbd5e1").lineWidth(0.8);
  doc.moveTo(x + 15, y + height - 15).lineTo(x + width - 15, y + height - 15).stroke();

  // Centered labels
  doc.font("Helvetica-Bold").fontSize(7.5).fillColor("#475569");
  doc.text("[ AUTHORIZED SIGNATURE & STAMP ]", x, y + 13, {
    width: width,
    align: "center",
  });

  doc.font("Helvetica").fontSize(6.5).fillColor("#94a3b8");
  doc.text("Shree Dwarkadhish Enterprise", x, y + 24, {
    width: width,
    align: "center",
  });

  doc.restore();
}

let cachedSigBuffer: Buffer | null = null;

export function getSignatureBuffer(): Buffer | null {
  if (cachedSigBuffer) return cachedSigBuffer;
  try {
    const sigFile = path.join(process.cwd(), "public", "signature.png");
    if (fs.existsSync(/*turbopackIgnore: true*/ sigFile)) {
      cachedSigBuffer = fs.readFileSync(/*turbopackIgnore: true*/ sigFile);
      return cachedSigBuffer;
    }
  } catch (e) {
    // Return null fallback
  }
  return null;
}

/**
 * Draws the official company signature and stamp in PDF documents
 */
export function drawCompanySignature(
  doc: typeof PDFDocument,
  x: number,
  y: number,
  width: number = 150,
  height: number = 66
) {
  const buf = getSignatureBuffer();
  if (buf) {
    try {
      doc.save();
      doc.image(buf, x, y, {
        fit: [width, height],
        align: "center",
        valign: "center",
      });
      doc.restore();
      return;
    } catch (err) {
      console.error("Failed to render signature image in PDF:", err);
    }
  }

  // Fallback to placeholder if buffer is not available
  drawSignaturePlaceholder(doc, x, y, width, height);
}

/**
 * Draws the Proprietor authorized digital signature (uses official signature image)
 */
export function drawSignature(
  doc: typeof PDFDocument,
  x: number,
  y: number,
  scale: number = 0.9
) {
  const w = 150 * scale;
  const h = 66 * scale;
  drawCompanySignature(doc, x, y, w, h);
}

/**
 * Draws rounded badge / card with border and background fill
 */
export function drawCard(
  doc: typeof PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number = 8,
  fillColor: string = "#f8fafc",
  strokeColor?: string,
  lineWidth: number = 1
) {
  doc.save();
  doc.roundedRect(x, y, w, h, radius);
  if (fillColor) {
    doc.fillColor(fillColor);
  }
  if (strokeColor) {
    doc.strokeColor(strokeColor).lineWidth(lineWidth);
    doc.fillAndStroke();
  } else {
    doc.fill();
  }
  doc.restore();
}

/**
 * Draws mini vector icons for ROI & BOM
 */
export function drawClockIcon(doc: typeof PDFDocument, x: number, y: number, color = "#059669") {
  doc.save();
  doc.translate(x, y);
  doc.circle(12, 12, 10).lineWidth(1.5).strokeColor(color).stroke();
  doc.moveTo(12, 12).lineTo(12, 6).lineWidth(1.5).strokeColor(color).stroke();
  doc.moveTo(12, 12).lineTo(16, 12).lineWidth(1.5).strokeColor(color).stroke();
  doc.restore();
}

export function drawChartIcon(doc: typeof PDFDocument, x: number, y: number, color = "#2563eb") {
  doc.save();
  doc.translate(x, y);
  doc.rect(4, 14, 4, 8).fillColor(color).fill();
  doc.rect(10, 9, 4, 13).fillColor(color).fill();
  doc.rect(16, 4, 4, 18).fillColor(color).fill();
  doc.path("M 2 12 L 8 6 L 14 9 L 22 2").lineWidth(1.5).strokeColor("#f59e0b").stroke();
  doc.restore();
}

export function drawCo2Icon(doc: typeof PDFDocument, x: number, y: number) {
  doc.save();
  doc.translate(x, y);
  doc.roundedRect(0, 2, 26, 20, 4).fillColor("#b91c1c").fill();
  doc.font("Helvetica-Bold").fontSize(9).fillColor("#ffffff").text("CO2", 3, 7);
  doc.restore();
}

export function drawTreeIcon(doc: typeof PDFDocument, x: number, y: number) {
  doc.save();
  doc.translate(x, y);
  doc.path("M 12 2 L 4 14 L 8 14 L 3 20 L 21 20 L 16 14 L 20 14 Z").fillColor("#15803d").fill();
  doc.rect(10, 20, 4, 4).fillColor("#78350f").fill();
  doc.restore();
}

export function drawSolarPanelIcon(doc: typeof PDFDocument, x: number, y: number) {
  doc.save();
  doc.translate(x, y);
  doc.rect(0, 0, 28, 20).fillColor("#1e3a8a").strokeColor("#93c5fd").lineWidth(1).fillAndStroke();
  doc.moveTo(14, 0).lineTo(14, 20).strokeColor("#93c5fd").lineWidth(0.8).stroke();
  doc.moveTo(0, 10).lineTo(28, 10).strokeColor("#93c5fd").lineWidth(0.8).stroke();
  doc.restore();
}

