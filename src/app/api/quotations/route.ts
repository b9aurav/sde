import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";
import { saveServerQuotation, getServerQuotations } from "@/lib/serverStore";
import { calculateSolarROI } from "@/lib/calculations";
import { Quotation } from "@/types";

export async function GET(req: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("quotations")
        .select(`*, customer:customers(*)`)
        .order("created_at", { ascending: false });

      if (!error && data) {
        return NextResponse.json({
          quotations: data.map((q: any) => ({
            ...q,
            customer: q.customer || {
              name: "Customer",
              address: "",
              contact_number: "",
              project_type: "",
            },
          })),
        });
      }
    }

    return NextResponse.json({ quotations: getServerQuotations() });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const q: Quotation = body.quotation || body;

    if (!q || !q.quotation_no) {
      return NextResponse.json({ error: "Quotation number is required" }, { status: 400 });
    }

    const roi = q.roi_metrics || calculateSolarROI(q.total_kwp, q.grand_total);
    const quotationToSave: Quotation = {
      ...q,
      id: q.id || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `quot-${Date.now()}`),
      created_at: q.created_at || new Date().toISOString(),
      roi_metrics: roi,
    };

    const supabase = getSupabaseClient();
    if (supabase) {
      // 1. Upsert Customer
      let customerId = quotationToSave.customer_id;
      if (!customerId && quotationToSave.customer?.name) {
        const { data: custData, error: custErr } = await supabase
          .from("customers")
          .insert({
            name: quotationToSave.customer.name,
            address: quotationToSave.customer.address || "",
            contact_number: quotationToSave.customer.contact_number || "",
            project_type: quotationToSave.customer.project_type || "Rural ( Residence )",
          })
          .select("id")
          .single();

        if (!custErr && custData) {
          customerId = custData.id;
          quotationToSave.customer_id = customerId;
        }
      }

      // 2. Upsert Quotation with onConflict on quotation_no
      const { data: savedData, error: quotErr } = await supabase
        .from("quotations")
        .upsert(
          {
            id: quotationToSave.id,
            customer_id: customerId,
            quotation_no: quotationToSave.quotation_no,
            date: quotationToSave.date,
            total_kwp: quotationToSave.total_kwp,
            project_details: quotationToSave.project_details,
            bill_of_materials: quotationToSave.bill_of_materials,
            roi_metrics: quotationToSave.roi_metrics,
            total_system_cost: quotationToSave.total_system_cost,
            central_subsidy: quotationToSave.central_subsidy,
            state_subsidy: quotationToSave.state_subsidy,
            grand_total: quotationToSave.grand_total,
          },
          { onConflict: "quotation_no" }
        )
        .select(`*, customer:customers(*)`)
        .single();

      if (!quotErr && savedData) {
        quotationToSave.id = savedData.id;
        if (savedData.customer) {
          quotationToSave.customer = savedData.customer;
        }
      } else if (quotErr) {
        console.error("Supabase Quotation upsert error:", quotErr);
      }
    }

    // Always mirror to server store for instant local lookups
    saveServerQuotation(quotationToSave);

    return NextResponse.json({ success: true, quotation: quotationToSave });
  } catch (error: any) {
    console.error("Failed to save quotation:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

