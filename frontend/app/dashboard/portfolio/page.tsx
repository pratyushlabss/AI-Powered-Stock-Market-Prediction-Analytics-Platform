"use client";

import HoldingsTable from "@/components/portfolio/HoldingsTable";
import PortfolioChart from "@/components/portfolio/PortfolioChart";
import RiskAllocation from "@/components/portfolio/RiskAllocation";
import { BarChart3 } from "lucide-react";

export default function PortfolioPage() {
  return (
    <div className="p-6 space-y-6 min-h-full bg-dots">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <BarChart3 size={20} className="text-up" />
          <span className="text-gradient-brand">Portfolio</span>
        </h1>
        <p className="text-sm text-white/35 mt-0.5">Holdings, allocation and risk analysis</p>
      </div>
      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-8">
          <PortfolioChart />
        </div>
        <div className="col-span-12 lg:col-span-4">
          <RiskAllocation />
        </div>
        <div className="col-span-12">
          <HoldingsTable />
        </div>
      </div>
    </div>
  );
}
