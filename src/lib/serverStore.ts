import fs from "fs";
import path from "path";
import { Quotation, Invoice } from "@/types";

const DATA_DIR = path.join(process.cwd(), ".data");

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    } catch (e) {
      // ignore
    }
  }
}

export function getServerQuotations(): Quotation[] {
  ensureDir();
  const filePath = path.join(DATA_DIR, "quotations.json");
  if (fs.existsSync(filePath)) {
    try {
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    } catch (e) {
      return [];
    }
  }
  return [];
}

export function saveServerQuotation(quotation: Quotation): void {
  ensureDir();
  const list = getServerQuotations();
  const idx = list.findIndex(
    (q) => q.id === quotation.id || q.quotation_no === quotation.quotation_no
  );
  if (idx >= 0) {
    list[idx] = quotation;
  } else {
    list.unshift(quotation);
  }
  const filePath = path.join(DATA_DIR, "quotations.json");
  try {
    fs.writeFileSync(filePath, JSON.stringify(list, null, 2), "utf8");
  } catch (e) {
    console.error("Failed to write quotation to server store", e);
  }
}

export function getServerInvoices(): Invoice[] {
  ensureDir();
  const filePath = path.join(DATA_DIR, "invoices.json");
  if (fs.existsSync(filePath)) {
    try {
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    } catch (e) {
      return [];
    }
  }
  return [];
}

export function saveServerInvoice(invoice: Invoice): void {
  ensureDir();
  const list = getServerInvoices();
  const idx = list.findIndex(
    (i) => i.id === invoice.id || i.invoice_number === invoice.invoice_number
  );
  if (idx >= 0) {
    list[idx] = invoice;
  } else {
    list.unshift(invoice);
  }
  const filePath = path.join(DATA_DIR, "invoices.json");
  try {
    fs.writeFileSync(filePath, JSON.stringify(list, null, 2), "utf8");
  } catch (e) {
    console.error("Failed to write invoice to server store", e);
  }
}

