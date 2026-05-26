"use client";

import HoldingsTable from "@/components/portfolio/HoldingsTable";
import PortfolioChart from "@/components/portfolio/PortfolioChart";
import RiskAllocation from "@/components/portfolio/RiskAllocation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PortfolioPage() {
  return (
    <div className="min-h-screen bg-background p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-gray-400 hover:text-foreground">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-bold">Portfolio</h1>
      </div>
      <div className="grid grid-cols-12 gap-4">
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
