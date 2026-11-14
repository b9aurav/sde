import React, { Suspense } from "react";
import InvoiceForm from "@/components/InvoiceForm";

export const metadata = {
  title: "Create Tax Invoice | Shree Dwarkadhish Enterprises",
  description: "Create official GST Tax Invoice with automated calculations and words conversion",
};

export default function NewInvoicePage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-slate-400">
          <div className="w-7 h-7 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
          <span className="text-sm font-semibold">Loading Tax Invoice Form...</span>
        </div>
      }
    >
      <InvoiceForm />
    </Suspense>
  );
}
