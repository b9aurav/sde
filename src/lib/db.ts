import { Customer, Invoice, Quotation } from "@/types";
import { calculateSolarROI } from "./calculations";
import { getSupabaseClient, isSupabaseConfigured } from "./supabase";

const DEFAULT_QUOTATIONS: Quotation[] = [
  {
    id: "f1e2d3c4-b5a6-7890-1234-56789abcdef0",
    customer_id: "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    quotation_no: "QN-1516905114012026",
    date: "2026-11-05",
    total_kwp: 2.18,
    customer: {
      id: "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
      name: "SANIRAJSINH JADEJA",
      address: "MADHAPAR -BHUJ",
      contact_number: "8141824424",
      project_type: "Rural ( Residence )",
    },
    project_details: [
      { sr_no: 1, description: "2.18 KW Solar Rooftop System", price: 123809, remark: "" },
      { sr_no: 2, description: "GST", price: 6190, remark: "With GST" },
      { sr_no: 3, description: "Total System Cost Paid by Customer", price: 129999, remark: "" },
      { sr_no: 4, description: "Central Government Subsidy", price: -63240, remark: "Credit to Bank" },
      { sr_no: 5, description: "Gujarat Government Subsidy", price: -34050, remark: "Credit to Bank" },
    ],
    bill_of_materials: [
      { sr_no: 1, item_name: "Solar Panel", make: "WAREE BI FACIAL", qty: "4" },
      { sr_no: 2, item_name: "Solar Inverter", make: "UTL SOLAR", qty: "1" },
      { sr_no: 3, item_name: "Solar Structure", make: "HDG Galvanized 2 MM For Legs And Rafter", qty: "As Per Required" },
      { sr_no: 4, item_name: "ACDC Box", make: "L & T", qty: "As Per Required" },
      { sr_no: 5, item_name: "AC Cable", make: "Polycab", qty: "As Per Required" },
      { sr_no: 6, item_name: "DC Cable", make: "Polycab", qty: "As Per Required" },
      { sr_no: 7, item_name: "Earthing Cable", make: "Polycab", qty: "As Per Required" },
      { sr_no: 8, item_name: "Earthing Kit", make: "Standard", qty: "As Per Required" },
      { sr_no: 9, item_name: "Other Accessories", make: "Standard", qty: "As Per Required" },
    ],
    roi_metrics: {
      monthly_gen_kwh: 300,
      annual_gen_kwh: 3605,
      thirty_year_gen_kwh: 102118,
      monthly_savings_inr: 1803,
      annual_savings_inr: 21633,
      thirty_year_savings_inr: "INR 6.13 Lakhs",
      payback_period_years: "1.5 Years",
      annual_roi_percent: "66.1%",
      co2_tonnes: 84,
      trees_planted: 134,
    },
    total_system_cost: 129999,
    central_subsidy: 63240,
    state_subsidy: 34050,
    grand_total: 32709,
    created_at: "2026-11-05T10:00:00.000Z",
  },
];

const DEFAULT_INVOICES: Invoice[] = [
  {
    id: "c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f",
    customer_id: "b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e",
    invoice_number: "INV-2611-001",
    date: "2026-11-05",
    due_date: "2026-12-05",
    customer: {
      id: "b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e",
      name: "KOLI BIJALBHAI ADHA BHAI",
      address: "RAYDHANPAR BHUJ KUTCH",
      contact_number: "901670791",
      project_type: "Rural ( Agriculture / Pump )",
    },
    line_items: [
      {
        sr_no: 1,
        description: "5KW SOLAR PUMP I&C",
        hsn_sac: "",
        qty: 1,
        unit: "Nos",
        rate: 12711.86,
        gst_percent: 18,
        gst_amount: 2288.13,
        amount: 14999.99,
      },
    ],
    subtotal: 12711.86,
    taxable_value: 12711.86,
    cgst: 1144.07,
    sgst: 1144.07,
    round_off: 0.01,
    grand_total: 15000.0,
    amount_in_words: "Fifteen Thousand Rupees Only",
    terms: [
      "1. Warranty - 1 Year BOS.",
      "2. 5 Years System Warranty.",
      "3. Inverter - 8 Years & Panel 30 Year Warranty As Per Manufacturer Term & Conditions.",
    ],
    notes:
      "Only the installation work of the solar pump has been carried out. No materials or equipment of any kind have been provided with the solar pump.",
    with_gst: true,
    created_at: "2026-11-05T11:00:00.000Z",
  },
];

const getLocalData = <T>(key: string, defaultVal: T): T => {
  if (typeof window === "undefined") return defaultVal;
  try {
    const item = window.localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultVal;
  } catch (err) {
    console.error(`Error reading ${key} from localStorage`, err);
    return defaultVal;
  }
};

const setLocalData = <T>(key: string, val: T): void => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch (err) {
    console.error(`Error saving ${key} to localStorage`, err);
  }
};

export async function getQuotations(): Promise<Quotation[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("quotations")
        .select(`
          *,
          customer:customers(*)
        `)
        .order("date", { ascending: false });

      if (!error && data && data.length > 0) {
        return data.map((q: any) => ({
          ...q,
          customer: q.customer || {
            name: "Customer",
            address: "",
            contact_number: "",
            project_type: "",
          },
        }));
      }
    } catch (err) {
      console.warn("Supabase fetch failed, falling back to store:", err);
    }
  }

  // On client, check localStorage
  if (typeof window !== "undefined") {
    return getLocalData<Quotation[]>("sde_quotations", DEFAULT_QUOTATIONS);
  }

  return DEFAULT_QUOTATIONS;
}

export async function getQuotationById(id: string): Promise<Quotation | null> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      // 1. Try finding by ID
      const { data: byId } = await supabase
        .from("quotations")
        .select(`*, customer:customers(*)`)
        .eq("id", id)
        .maybeSingle();

      if (byId) {
        return {
          ...byId,
          customer: byId.customer || {
            name: "Customer",
            address: "",
            contact_number: "",
            project_type: "",
          },
        };
      }

      // 2. Try finding by quotation_no
      const { data: byNo } = await supabase
        .from("quotations")
        .select(`*, customer:customers(*)`)
        .eq("quotation_no", id)
        .maybeSingle();

      if (byNo) {
        return {
          ...byNo,
          customer: byNo.customer || {
            name: "Customer",
            address: "",
            contact_number: "",
            project_type: "",
          },
        };
      }
    } catch (err) {
      console.warn("Supabase getQuotationById error:", err);
    }
  }

  const quotations = await getQuotations();
  return quotations.find((q) => q.id === id || q.quotation_no === id) || null;
}

export async function saveQuotation(quotation: Quotation): Promise<Quotation> {
  const newQuotation: Quotation = {
    ...quotation,
    id: quotation.id || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `quot-${Date.now()}`),
    created_at: quotation.created_at || new Date().toISOString(),
    roi_metrics: quotation.roi_metrics || calculateSolarROI(quotation.total_kwp, quotation.grand_total),
  };

  // On client, POST to /api/quotations so server & Supabase always have it
  if (typeof window !== "undefined") {
    try {
      const res = await fetch("/api/quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quotation: newQuotation }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.quotation) {
          const savedFromApi = json.quotation;
          const localList = getLocalData<Quotation[]>("sde_quotations", DEFAULT_QUOTATIONS);
          const existingIdx = localList.findIndex((q) => q.id === savedFromApi.id || q.quotation_no === savedFromApi.quotation_no);
          if (existingIdx >= 0) {
            localList[existingIdx] = savedFromApi;
          } else {
            localList.unshift(savedFromApi);
          }
          setLocalData("sde_quotations", localList);
          return savedFromApi;
        }
      }
    } catch (err) {
      console.warn("API quotation save notice:", err);
    }

    const localList = getLocalData<Quotation[]>("sde_quotations", DEFAULT_QUOTATIONS);
    const existingIdx = localList.findIndex((q) => q.id === newQuotation.id || q.quotation_no === newQuotation.quotation_no);
    if (existingIdx >= 0) {
      localList[existingIdx] = newQuotation;
    } else {
      localList.unshift(newQuotation);
    }
    setLocalData("sde_quotations", localList);
  }

  return newQuotation;
}

export async function deleteQuotation(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      await supabase.from("quotations").delete().eq("id", id);
    } catch (err) {
      console.warn("Supabase delete failed:", err);
    }
  }

  if (typeof window !== "undefined") {
    const localList = getLocalData<Quotation[]>("sde_quotations", DEFAULT_QUOTATIONS);
    const filtered = localList.filter((q) => q.id !== id && q.quotation_no !== id);
    setLocalData("sde_quotations", filtered);
  }
  return true;
}

export async function getInvoices(): Promise<Invoice[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("invoices")
        .select(`
          *,
          customer:customers(*)
        `)
        .order("date", { ascending: false });

      if (!error && data && data.length > 0) {
        return data.map((inv: any) => ({
          ...inv,
          customer: inv.customer || {
            name: "Customer",
            address: "",
            contact_number: "",
            project_type: "",
          },
        }));
      }
    } catch (err) {
      console.warn("Supabase invoice fetch failed, falling back to store:", err);
    }
  }

  if (typeof window !== "undefined") {
    return getLocalData<Invoice[]>("sde_invoices", DEFAULT_INVOICES);
  }

  return DEFAULT_INVOICES;
}

export async function getInvoiceById(id: string): Promise<Invoice | null> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      // 1. Try finding by ID
      const { data: byId } = await supabase
        .from("invoices")
        .select(`*, customer:customers(*)`)
        .eq("id", id)
        .maybeSingle();

      if (byId) {
        return {
          ...byId,
          customer: byId.customer || {
            name: "Customer",
            address: "",
            contact_number: "",
            project_type: "",
          },
        };
      }

      // 2. Try finding by invoice_number
      const { data: byNo } = await supabase
        .from("invoices")
        .select(`*, customer:customers(*)`)
        .eq("invoice_number", id)
        .maybeSingle();

      if (byNo) {
        return {
          ...byNo,
          customer: byNo.customer || {
            name: "Customer",
            address: "",
            contact_number: "",
            project_type: "",
          },
        };
      }
    } catch (err) {
      console.warn("Supabase getInvoiceById error:", err);
    }
  }

  const invoices = await getInvoices();
  return invoices.find((inv) => inv.id === id || inv.invoice_number === id) || null;
}

export async function saveInvoice(invoice: Invoice): Promise<Invoice> {
  const newInvoice: Invoice = {
    ...invoice,
    id: invoice.id || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `inv-${Date.now()}`),
    created_at: invoice.created_at || new Date().toISOString(),
  };

  // On client, POST to /api/invoices so server & Supabase always have it
  if (typeof window !== "undefined") {
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoice: newInvoice }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.invoice) {
          const savedFromApi = json.invoice;
          const localList = getLocalData<Invoice[]>("sde_invoices", DEFAULT_INVOICES);
          const existingIdx = localList.findIndex((i) => i.id === savedFromApi.id || i.invoice_number === savedFromApi.invoice_number);
          if (existingIdx >= 0) {
            localList[existingIdx] = savedFromApi;
          } else {
            localList.unshift(savedFromApi);
          }
          setLocalData("sde_invoices", localList);
          return savedFromApi;
        }
      }
    } catch (err) {
      console.warn("API invoice save notice:", err);
    }

    const localList = getLocalData<Invoice[]>("sde_invoices", DEFAULT_INVOICES);
    const existingIdx = localList.findIndex((i) => i.id === newInvoice.id || i.invoice_number === newInvoice.invoice_number);
    if (existingIdx >= 0) {
      localList[existingIdx] = newInvoice;
    } else {
      localList.unshift(newInvoice);
    }
    setLocalData("sde_invoices", localList);
  }

  return newInvoice;
}

export async function deleteInvoice(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      await supabase.from("invoices").delete().eq("id", id);
    } catch (err) {
      console.warn("Supabase delete failed:", err);
    }
  }

  if (typeof window !== "undefined") {
    const localList = getLocalData<Invoice[]>("sde_invoices", DEFAULT_INVOICES);
    const filtered = localList.filter((i) => i.id !== id && i.invoice_number !== id);
    setLocalData("sde_invoices", filtered);
  }
  return true;
}

export async function getDashboardStats() {
  const quotations = await getQuotations();
  const invoices = await getInvoices();

  const totalQuotedKwp = quotations.reduce((acc, q) => acc + (Number(q.total_kwp) || 0), 0);
  const totalQuotedAmount = quotations.reduce((acc, q) => acc + (Number(q.grand_total) || 0), 0);
  const totalInvoicedAmount = invoices.reduce((acc, i) => acc + (Number(i.grand_total) || 0), 0);

  return {
    quotationsCount: quotations.length,
    invoicesCount: invoices.length,
    totalQuotedKwp: Number(totalQuotedKwp.toFixed(2)),
    totalQuotedAmount,
    totalInvoicedAmount,
    recentQuotations: quotations.slice(0, 5),
    recentInvoices: invoices.slice(0, 5),
  };
}
