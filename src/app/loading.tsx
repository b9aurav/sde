import React from "react";
import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 px-4">
      <div className="relative flex items-center justify-center">
        <div className="w-16 h-16 rounded-2xl bg-white p-2 shadow-xl flex items-center justify-center animate-pulse">
          <img
            src="/logo.png"
            alt="Loading..."
            className="h-10 w-auto object-contain"
          />
        </div>
        <div className="absolute -inset-2 rounded-3xl border border-blue-500/20 animate-ping pointer-events-none" />
      </div>

      <div className="flex items-center gap-2.5 text-slate-400 text-sm font-semibold">
        <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
        <span>Loading...</span>
      </div>
    </div>
  );
}

