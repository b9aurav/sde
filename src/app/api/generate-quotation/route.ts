import { NextRequest, NextResponse } from "next/server";
import { getQuotationById } from "@/lib/db";
import { getServerQuotations } from "@/lib/serverStore";
import { generateQuotationPdf } from "@/lib/pdf/generateQuotationPdf";
import { Quotation } from "@/types";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const download = searchParams.get("download") === "true";

    if (!id) {
      return NextResponse.json({ error: "Quotation ID is required" }, { status: 400 });
    }

    let quotation = await getQuotationById(id);
    if (!quotation) {
      const serverList = getServerQuotations();
      quotation = serverList.find((q) => q.id === id || q.quotation_no === id) || null;
    }

    if (!quotation) {
      return NextResponse.json(
        { error: `Quotation '${id}' not found on server` },
        { status: 404 }
      );
    }

    const pdfBuffer = await generateQuotationPdf(quotation);
    const filename = `Quotation_${quotation.quotation_no || id}.pdf`;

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
    console.error("Error generating quotation PDF:", error);
    return NextResponse.json(
      { error: "Failed to generate quotation PDF", details: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const quotation: Quotation = body.quotation || body;

    if (!quotation || !quotation.quotation_no) {
      return NextResponse.json({ error: "Invalid quotation payload" }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const download = searchParams.get("download") === "true";

    const pdfBuffer = await generateQuotationPdf(quotation);
    const filename = `Quotation_${quotation.quotation_no}.pdf`;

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
    console.error("Error generating quotation PDF:", error);
    return NextResponse.json(
      { error: "Failed to generate quotation PDF", details: error?.message },
      { status: 500 }
    );
  }
}
