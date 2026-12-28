export interface Customer {
  id?: string;
  name: string;
  address: string;
  contact_number: string;
  gst_number?: string;
  project_type: string;
  created_at?: string;
}

export type ProjectDetailRole = "charge" | "gst" | "subtotal" | "deduction";

export interface ProjectDetailItem {
  sr_no: number;
  description: string;
  price: number | string;
  remark: string;
  role?: ProjectDetailRole;
}

export interface BillOfMaterialItem {
  sr_no: number;
  item_name: string;
  make: string;
  qty: string | number;
}

export interface ROIMetrics {
  monthly_gen_kwh: number;
  annual_gen_kwh: number;
  thirty_year_gen_kwh: number;
  monthly_savings_inr: number;
  annual_savings_inr: number;
  thirty_year_savings_inr: string; // e.g., "INR 6.13 Lakhs"
  payback_period_years: string; // e.g., "1.5 Years"
  annual_roi_percent: string; // e.g., "66.1%"
  co2_tonnes: number;
  trees_planted: number;
}

export interface Quotation {
  id?: string;
  customer_id?: string;
  quotation_no: string;
  date: string;
  total_kwp: number;
  customer: Customer;
  project_details: ProjectDetailItem[];
  bill_of_materials: BillOfMaterialItem[];
  roi_metrics?: ROIMetrics;
  total_system_cost: number;
  central_subsidy: number;
  state_subsidy: number;
  grand_total: number;
  with_gst?: boolean;
  created_at?: string;
}

export interface LineItem {
  sr_no: number;
  description: string;
  hsn_sac: string;
  qty: number;
  unit: string;
  rate: number;
  gst_percent: number;
  gst_amount?: number;
  taxable_amount?: number;
  amount: number;
  with_gst?: boolean;
}

export interface Invoice {
  id?: string;
  customer_id?: string;
  invoice_number: string;
  date: string;
  due_date?: string;
  customer: Customer;
  line_items: LineItem[];
  subtotal: number;
  taxable_value: number;
  cgst: number;
  sgst: number;
  round_off: number;
  grand_total: number;
  amount_in_words: string;
  terms?: string[];
  notes?: string;
  with_gst?: boolean;
  gst_number?: string;
  created_at?: string;
}

