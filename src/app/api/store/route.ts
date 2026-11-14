import { NextRequest, NextResponse } from "next/server";
import { saveServerQuotation, saveServerInvoice } from "@/lib/serverStore";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, data } = body;

    if (type === "quotation" && data) {
      saveServerQuotation(data);
      return NextResponse.json({ success: true });
    } else if (type === "invoice" && data) {
      saveServerInvoice(data);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid store payload" }, { status: 400 });
  } catch (error: any) {
    console.error("Store error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

