import { NextRequest, NextResponse } from "next/server";
import { getInvoiceById } from "@/lib/db";
import { getServerInvoices } from "@/lib/serverStore";
import { generateInvoicePdf } from "@/lib/pdf/generateInvoicePdf";
import { Invoice } from "@/types";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const download = searchParams.get("download") === "true";

    if (!id) {
      return NextResponse.json({ error: "Invoice ID is required" }, { status: 400 });
    }

    let invoice = await getInvoiceById(id);
    if (!invoice) {
      const serverList = getServerInvoices();
      invoice = serverList.find((i) => i.id === id || i.invoice_number === id) || null;
    }

    if (!invoice) {
      return NextResponse.json(
        { error: `Invoice '${id}' not found on server` },
        { status: 404 }
      );
    }

    const pdfBuffer = await generateInvoicePdf(invoice);
    const filename = `Invoice_${invoice.invoice_number || id}.pdf`;

    return new Response(pdfBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
        "Content-Length": pdfBuffer.length.toString(),
        "Cache-Control": "no-cache",
      },
    });
  } catch (error: any) {
    console.error("Error generating invoice PDF:", error);
    return NextResponse.json(
      { error: "Failed to generate invoice PDF", details: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const invoice: Invoice = body.invoice || body;

    if (!invoice || !invoice.invoice_number) {
      return NextResponse.json({ error: "Invalid invoice payload" }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const download = searchParams.get("download") === "true";

    const pdfBuffer = await generateInvoicePdf(invoice);
    const filename = `Invoice_${invoice.invoice_number}.pdf`;

    return new Response(pdfBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
        "Content-Length": pdfBuffer.length.toString(),
        "Cache-Control": "no-cache",
      },
    });
  } catch (error: any) {
    console.error("Error generating invoice PDF:", error);
    return NextResponse.json(
      { error: "Failed to generate invoice PDF", details: error?.message },
      { status: 500 }
    );
  }
}
