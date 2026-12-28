-- ==============================================================================
-- Shree Dwarkadhish Enterprise - Database Schema
-- Supabase / PostgreSQL Schema for Solar Quotations & Invoices Management
-- ==============================================================================

-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Customers Table
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address TEXT,
    contact_number TEXT,
    gst_number TEXT,
    project_type TEXT DEFAULT 'Rural ( Residence )',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Quotations Table
CREATE TABLE IF NOT EXISTS quotations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    quotation_no TEXT UNIQUE NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    total_kwp NUMERIC(8, 2) NOT NULL DEFAULT 2.18,
    project_details JSONB NOT NULL DEFAULT '[]'::jsonb,
    bill_of_materials JSONB NOT NULL DEFAULT '[]'::jsonb,
    roi_metrics JSONB DEFAULT '{}'::jsonb,
    total_system_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
    central_subsidy NUMERIC(12, 2) NOT NULL DEFAULT 0,
    state_subsidy NUMERIC(12, 2) NOT NULL DEFAULT 0,
    grand_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Invoices Table
CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    invoice_number TEXT UNIQUE NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE,
    gst_number TEXT,
    line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
    taxable_value NUMERIC(12, 2) NOT NULL DEFAULT 0,
    cgst NUMERIC(12, 2) NOT NULL DEFAULT 0,
    sgst NUMERIC(12, 2) NOT NULL DEFAULT 0,
    round_off NUMERIC(6, 2) NOT NULL DEFAULT 0,
    grand_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
    amount_in_words TEXT,
    terms JSONB DEFAULT '[]'::jsonb,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_quotations_customer_id ON quotations(customer_id);
CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON invoices(customer_id);
CREATE INDEX IF NOT EXISTS idx_quotations_date ON quotations(date DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_date ON invoices(date DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

-- Default open policies for application access (can be restricted with auth in production)
CREATE POLICY "Public full access to customers" ON customers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public full access to quotations" ON quotations FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public full access to invoices" ON invoices FOR ALL USING (true) WITH CHECK (true);

-- ==============================================================================
-- Seed Data from Shree Dwarkadhish Enterprise Reference Documents
-- ==============================================================================

-- Seed Customer 1: Sanirajsinh Jadeja
INSERT INTO customers (id, name, address, contact_number, project_type)
VALUES (
    'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    'SANIRAJSINH JADEJA',
    'MADHAPAR -BHUJ',
    '8141824424',
    'Rural ( Residence )'
) ON CONFLICT (id) DO NOTHING;

-- Seed Quotation 1: QN-1516905114012026
INSERT INTO quotations (
    id,
    customer_id,
    quotation_no,
    date,
    total_kwp,
    project_details,
    bill_of_materials,
    roi_metrics,
    total_system_cost,
    central_subsidy,
    state_subsidy,
    grand_total
) VALUES (
    'f1e2d3c4-b5a6-7890-1234-56789abcdef0',
    'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    'QN-1516905114012026',
    '2026-11-05',
    2.18,
    '[
        {"sr_no": 1, "description": "2.18 KW Solar Rooftop System", "price": 123809, "remark": ""},
        {"sr_no": 2, "description": "GST", "price": 6190, "remark": "With GST"},
        {"sr_no": 3, "description": "Total System Cost Paid by Customer", "price": 129999, "remark": ""},
        {"sr_no": 4, "description": "Central Government Subsidy", "price": -63240, "remark": "Credit to Bank"},
        {"sr_no": 5, "description": "Gujarat Government Subsidy", "price": -34050, "remark": "Credit to Bank"}
    ]'::jsonb,
    '[
        {"sr_no": 1, "item_name": "Solar Panel", "make": "WAREE BI FACIAL", "qty": "4"},
        {"sr_no": 2, "item_name": "Solar Inverter", "make": "UTL SOLAR", "qty": "1"},
        {"sr_no": 3, "item_name": "Solar Structure", "make": "HDG Galvanized 2 MM For Legs And Rafter", "qty": "As Per Required"},
        {"sr_no": 4, "item_name": "ACDC Box", "make": "L & T", "qty": "As Per Required"},
        {"sr_no": 5, "item_name": "AC Cable", "make": "Polycab", "qty": "As Per Required"},
        {"sr_no": 6, "item_name": "DC Cable", "make": "Polycab", "qty": "As Per Required"},
        {"sr_no": 7, "item_name": "Earthing Cable", "make": "Polycab", "qty": "As Per Required"},
        {"sr_no": 8, "item_name": "Earthing Kit", "make": "Standard", "qty": "As Per Required"},
        {"sr_no": 9, "item_name": "Other Accessories", "make": "Standard", "qty": "As Per Required"}
    ]'::jsonb,
    '{
        "monthly_gen_kwh": 300,
        "annual_gen_kwh": 3605,
        "thirty_year_gen_kwh": 102118,
        "monthly_savings_inr": 1803,
        "annual_savings_inr": 21633,
        "thirty_year_savings_inr": "INR 6.13 Lakhs",
        "payback_period_years": "1.5 Years",
        "annual_roi_percent": "66.1%",
        "co2_tonnes": 84,
        "trees_planted": 134
    }'::jsonb,
    129999.00,
    63240.00,
    34050.00,
    32709.00
) ON CONFLICT (quotation_no) DO NOTHING;

-- Seed Customer 2: Koli Bijalbhai Adha Bhai
INSERT INTO customers (id, name, address, contact_number, project_type)
VALUES (
    'b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e',
    'KOLI BIJALBHAI ADHA BHAI',
    'RAYDHANPAR BHUJ KUTCH',
    '901670791',
    'Rural ( Agriculture / Pump )'
) ON CONFLICT (id) DO NOTHING;

-- Seed Invoice 1: INV-2611-001
INSERT INTO invoices (
    id,
    customer_id,
    invoice_number,
    date,
    due_date,
    line_items,
    subtotal,
    taxable_value,
    cgst,
    sgst,
    round_off,
    grand_total,
    amount_in_words,
    terms,
    notes
) VALUES (
    'c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f',
    'b2c3d4e5-f6a7-8b9c-0d1e-2f3a4b5c6d7e',
    'INV-2611-001',
    '2026-11-05',
    '2026-12-05',
    '[
        {
            "sr_no": 1,
            "description": "5KW SOLAR PUMP I&C",
            "hsn_sac": "",
            "qty": 1,
            "unit": "Nos",
            "rate": 12711.86,
            "gst_percent": 18,
            "gst_amount": 2288.13,
            "amount": 14999.99
        }
    ]'::jsonb,
    12711.86,
    12711.86,
    1144.07,
    1144.07,
    0.01,
    15000.00,
    'Fifteen Thousand Rupees Only',
    '[
        "1. Warranty - 1 Year BOS.",
        "2. 5 Years System Warranty.",
        "3. Inverter - 8 Years & Panel 30 Year Warranty As Per Manufacturer Term & Conditions."
    ]'::jsonb,
    'Only the installation work of the solar pump has been carried out. No materials or equipment of any kind have been provided with the solar pump.'
) ON CONFLICT (invoice_number) DO NOTHING;

