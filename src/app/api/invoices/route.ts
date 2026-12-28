import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";
import { saveServerInvoice, getServerInvoices } from "@/lib/serverStore";
import { Invoice } from "@/types";

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("invoices")
        .select(`*, customer:customers(*)`)
        .order("created_at", { ascending: false });

      if (!error && data) {
        return NextResponse.json({
          invoices: data.map((inv: any) => ({
            ...inv,
            customer: inv.customer || {
              name: "Customer",
              address: "",
              contact_number: "",
              project_type: "",
            },
          })),
        });
      }
    }

    return NextResponse.json({ invoices: getServerInvoices() });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const inv: Invoice = body.invoice || body;

    if (!inv || !inv.invoice_number) {
      return NextResponse.json({ error: "Invoice number is required" }, { status: 400 });
    }

    const invoiceToSave: Invoice = {
      ...inv,
      id: inv.id || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `inv-${Date.now()}`),
      created_at: inv.created_at || new Date().toISOString(),
    };

    const supabase = getSupabaseClient();
    if (supabase) {
      let customerId = invoiceToSave.customer_id;
      const customerGst = invoiceToSave.gst_number || invoiceToSave.customer?.gst_number || null;

      if (!customerId && invoiceToSave.customer?.name) {
        const { data: custData, error: custErr } = await supabase
          .from("customers")
          .insert({
            name: invoiceToSave.customer.name,
            address: invoiceToSave.customer.address || "",
            contact_number: invoiceToSave.customer.contact_number || "",
            gst_number: customerGst,
            project_type: invoiceToSave.customer.project_type || "Rural ( Residence )",
          })
          .select("id")
          .single();

        if (!custErr && custData) {
          customerId = custData.id;
          invoiceToSave.customer_id = customerId;
        }
      }

      const { data: savedData, error: invErr } = await supabase
        .from("invoices")
        .upsert(
          {
            id: invoiceToSave.id,
            customer_id: customerId,
            invoice_number: invoiceToSave.invoice_number,
            date: invoiceToSave.date,
            due_date: invoiceToSave.due_date,
            gst_number: customerGst,
            line_items: invoiceToSave.line_items,
            subtotal: invoiceToSave.subtotal,
            taxable_value: invoiceToSave.taxable_value,
            cgst: invoiceToSave.cgst,
            sgst: invoiceToSave.sgst,
            round_off: invoiceToSave.round_off,
            grand_total: invoiceToSave.grand_total,
            amount_in_words: invoiceToSave.amount_in_words,
            terms: invoiceToSave.terms,
            notes: invoiceToSave.notes,
          },
          { onConflict: "invoice_number" }
        )
        .select(`*, customer:customers(*)`)
        .single();

      if (!invErr && savedData) {
        invoiceToSave.id = savedData.id;
        if (savedData.customer) {
          invoiceToSave.customer = savedData.customer;
        }
      } else if (invErr) {
        console.error("Supabase Invoice upsert error:", invErr);
      }
    }

    saveServerInvoice(invoiceToSave);

    return NextResponse.json({ success: true, invoice: invoiceToSave });
  } catch (error: any) {
    console.error("Failed to save invoice:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

