import React, { Suspense } from "react";
import QuotationWizard from "@/components/QuotationWizard";

export const metadata = {
  title: "Create Solar Quotation | Shree Dwarkadhish Enterprises",
  description: "Create official multi-page Solar Rooftop Quotation with ROI analysis",
};

export default function NewQuotationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-slate-400">
          <div className="w-7 h-7 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
          <span className="text-sm font-semibold">Loading Solar Quotation Wizard...</span>
        </div>
      }
    >
      <QuotationWizard />
    </Suspense>
  );
}
