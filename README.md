# Shree Dwarkadhish Enterprises - Solar Quotation & Invoicing Portal

A full-stack enterprise web application built using **Next.js (React 19)**, **Supabase (PostgreSQL)**, and a serverless-friendly PDF generation engine powered by **PDFKit** to manage, store, and generate Solar Quotations and GST Tax Invoices.

---

## 🌟 Key Features

### 1. Database Schema (Supabase / PostgreSQL)
- **`customers` Table**: Stores customer identifiers, beneficiary name, address, contact number, and project classification (e.g., `Rural ( Residence )`, `Commercial`).
- **`quotations` Table**: Stores `quotation_no`, date, solar capacity `total_kwp`, customer foreign key, and PostgreSQL **JSONB** structures for:
  - `project_details`: Dynamic breakdown array (`Description`, `Price`, `Remark`) including System Cost, GST, and Central/Gujarat State Subsidies.
  - `bill_of_materials`: Dynamic specification array (`Item Name`, `Make`, `Qty`) for Solar Panels, Inverter, HDG Structure, ACDC Box, Cables, Earthing kits.
  - `roi_metrics`: Stored energy generation metrics, monetary savings, simple payback, and carbon offsets.
- **`invoices` Table**: Stores `invoice_number`, date, due date, customer foreign key, and a **JSONB** column for:
  - `line_items`: Array of (`Description`, `HSN/SAC`, `Qty`, `Unit`, `Rate`, `GST %`, `GST Amount`, `Total Amount`).
  - Automated tax totals: `subtotal`, `taxable_value`, `cgst`, `sgst`, `round_off`, `grand_total`, and Indian currency `amount_in_words`.
- Pre-seeded with authentic records from Shree Dwarkadhish Enterprises (`Sanirajsinh Jadeja` Quotation and `Koli Bijalbhai Adha Bhai` Tax Invoice).

### 2. Business Logic & Solar ROI Engine
- **Solar System Performance & Financial ROI Calculations**:
  - **Generation**: Auto-calculates Monthly (`300 kWh` @ 2.18 kWp), Annual (`3,605 kWh`), and 30-Year cumulative generation (`1,02,118 kWh`).
  - **Financial Savings**: Real-time monetary electricity bill reductions (Monthly `INR 1,803`, Annual `INR 21,633`, 30-Year `INR 6.13 Lakhs`).
  - **Payback & ROI**: Auto-computes **Simple Payback Period** (`1.5 Years`) and **Annual ROI** (`66.1%`) based on net customer investment after Central PM Surya Ghar and Gujarat State Government subsidies.
  - **Environmental Metrics**: Carbon mitigation (`84 Tonnes CO2`) and equivalent tree offsets (`134 Trees`).
- **GST Invoice Tax Engine**:
  - Dynamically calculates Taxable Value, CGST (e.g., 9%), SGST (e.g., 9%), Round-off adjustment, and Grand Total.
  - Built-in Indian Number-to-Words converter producing strings like `Fifteen Thousand Rupees Only`.

### 3. Serverless PDF Generation Routes
Serverless-friendly, memory-efficient PDF generation using direct streaming vector graphics without Puppeteer or headless browser overhead (prevents Vercel 50MB function limits):
- **`/api/generate-quotation` (4-Page Official Document)**:
  - **Page 1**: Company Header with vector SDE Logo, Project Details, Beneficiary Info, Subsidies Breakdown Table, Warranty Badges (30Y Panel, 10Y Inverter, 5Y Service), and Important Notes.
  - **Page 2**: Technical Bill of Material (BOM) specification document with component badges.
  - **Page 3**: Solar System Performance & Financial ROI report with visual metric cards and "REQUIRED DOCUMENTS CHECKLIST (RESIDENCE)".
  - **Page 4**: Payment Terms, Terms & Conditions, Authorized Signatory with digital signature, and branded footer banner.
- **`/api/generate-invoice` (1-Page Tax Invoice)**:
  - Header with SDE Monogram and Bhuj branch contact details.
  - Dual-column "Bill To" & "Invoice Details" block.
  - Line items table with HSN/SAC, Qty, Unit, Rate, and GST % breakdown.
  - Amount in Words, CGST/SGST summary, Round-off adjustment, Terms & Conditions, and authorized proprietor signature.
  - Footer installation declaration note.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ or 20+
- npm or yarn

### 1. Installation
Clone the repository and install the dependencies:
```bash
npm install
```

### 2. Supabase Configuration (Optional)
If connecting to a live Supabase PostgreSQL database:
1. Run the SQL script located in [`supabase/schema.sql`](file:///d:/Projects/SDE/supabase/schema.sql) in your Supabase SQL Editor.
2. Create a `.env.local` file with your credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```
> *Note: If no Supabase credentials are provided, the application automatically falls back to an offline/localStorage mode with pre-seeded demo records so you can test and use the app immediately!*

### 3. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production
```bash
npm run build
npm run start
```

---

## 📁 Project Structure

```
d:/Projects/SDE/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── generate-quotation/route.ts  # Quotation 4-page PDF endpoint
│   │   │   └── generate-invoice/route.ts    # Tax Invoice 1-page PDF endpoint
│   │   ├── history/page.tsx                 # Searchable archive & document list
│   │   ├── invoices/new/page.tsx            # Tax invoice builder
│   │   ├── quotations/new/page.tsx          # 3-Step Solar quotation wizard
│   │   ├── preview/page.tsx                 # Full-screen PDF viewer & downloader
│   │   ├── layout.tsx                       # Root layout & navigation shell
│   │   └── page.tsx                         # Executive dashboard & metrics
│   ├── components/
│   │   ├── Navbar.tsx                       # Brand header & Supabase status badge
│   │   ├── QuotationWizard.tsx              # Multi-step quotation & live ROI calculator
│   │   ├── InvoiceForm.tsx                  # Dynamic invoice table & GST calculator
│   │   ├── PdfViewerModal.tsx               # In-app PDF preview modal
│   │   └── StatsCards.tsx                   # Dashboard KPI stat cards
│   ├── lib/
│   │   ├── calculations.ts                  # Solar ROI & GST & Number-to-Words logic
│   │   ├── db.ts                            # Supabase / Local storage repository
│   │   ├── supabase.ts                      # Supabase client wrapper
│   │   └── pdf/
│   │       ├── drawings.ts                  # SDE Logo, signature & icon vector drawings
│   │       ├── generateQuotationPdf.ts      # 4-page Quotation PDF generator
│   │       └── generateInvoicePdf.ts        # 1-page Tax Invoice PDF generator
│   └── types/                               # TypeScript interface definitions
├── supabase/
│   └── schema.sql                           # PostgreSQL database schema & seed SQL
├── .env.example                             # Environment variable template
├── next.config.ts                           # Next.js & Turbopack configuration
└── package.json
```

---

## 📄 License
Internal proprietary application for **Shree Dwarkadhish Enterprises**, Bhuj - Kutch, Gujarat.
