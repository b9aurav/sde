"use client";

import React from "react";
import { FileText, Receipt, Zap, IndianRupee } from "lucide-react";
import { formatIndianCurrency } from "@/lib/calculations";

interface StatsProps {
  stats: {
    quotationsCount: number;
    invoicesCount: number;
    totalQuotedKwp: number;
    totalQuotedAmount: number;
    totalInvoicedAmount: number;
  };
  loading?: boolean;
}

export default function StatsCards({ stats, loading }: StatsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm flex items-start justify-between"
          >
            <div className="space-y-3 w-3/4">
              <div className="h-3 bg-slate-800 rounded-md w-24" />
              <div className="h-7 bg-slate-800 rounded-md w-20" />
              <div className="h-3 bg-slate-800/60 rounded-md w-32" />
            </div>
            <div className="w-12 h-12 rounded-xl bg-slate-800 shrink-0" />
          </div>
        ))}
      </div>
    );
  }
  const cards = [
    {
      title: "Quotations Created",
      value: stats.quotationsCount,
      subtitle: `${stats.totalQuotedKwp} kWp quoted`,
      icon: FileText,
      gradient: "from-blue-600 to-indigo-700",
      iconBg: "bg-blue-500/20 text-blue-400",
    },
    {
      title: "Tax Invoices",
      value: stats.invoicesCount,
      subtitle: `${formatIndianCurrency(stats.totalInvoicedAmount)} billed`,
      icon: Receipt,
      gradient: "from-emerald-600 to-teal-700",
      iconBg: "bg-emerald-500/20 text-emerald-400",
    },
    {
      title: "Total Capacity",
      value: `${stats.totalQuotedKwp} kWp`,
      subtitle: "Solar Rooftop Systems",
      icon: Zap,
      gradient: "from-amber-500 to-orange-600",
      iconBg: "bg-amber-500/20 text-amber-400",
    },
    {
      title: "Quotation Pipeline",
      value: formatIndianCurrency(stats.totalQuotedAmount),
      subtitle: "Gross customer value",
      icon: IndianRupee,
      gradient: "from-purple-600 to-pink-700",
      iconBg: "bg-purple-500/20 text-purple-400",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <div
            key={i}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm hover:border-slate-700 transition-all flex items-start justify-between"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {c.title}
              </p>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-2">
                {c.value}
              </h3>
              <p className="text-xs font-medium text-slate-400 mt-1">
                {c.subtitle}
              </p>
            </div>
            <div className={`p-3 rounded-xl ${c.iconBg}`}>
              <Icon className="w-6 h-6" />
            </div>
          </div>
        );
      })}
    </div>
  );
}

