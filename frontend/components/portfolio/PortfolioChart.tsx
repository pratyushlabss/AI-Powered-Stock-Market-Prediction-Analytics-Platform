"use client";

import { usePortfolioStore } from "@/store/portfolioStore";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { fmt, fmtPct } from "@/lib/utils";

const COLORS = ["#6366F1", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#06B6D4", "#F97316"];

export default function PortfolioChart() {
  const { analysis, holdings } = usePortfolioStore();

  const data = (analysis?.holdings ?? holdings).map((h: any, i: number) => ({
    name: h.ticker,
    value: h.value ?? h.quantity * h.avg_cost,
  }));

  return (
    <div className="bg-surface-1 rounded-xl p-5 space-y-4">
      <h2 className="text-sm font-semibold">Allocation</h2>

      {/* Summary metrics */}
      {analysis && (
        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            { label: "Total Value", value: `$${analysis.total_value?.toLocaleString()}` },
            { label: "Total P&L",   value: `$${fmt(analysis.total_pnl)}`, color: analysis.total_pnl >= 0 ? "text-up" : "text-down" },
            { label: "Return",      value: fmtPct(analysis.total_pnl_pct), color: analysis.total_pnl_pct >= 0 ? "text-up" : "text-down" },
          ].map((m) => (
            <div key={m.label} className="bg-surface-2 rounded-lg p-3">
              <p className="text-xs text-gray-400">{m.label}</p>
              <p className={`text-lg font-bold mt-1 ${m.color ?? "text-foreground"}`}>{m.value}</p>
            </div>
          ))}
        </div>
      )}

      {data.length > 0 ? (
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
              {data.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip
              contentStyle={{ background: "#1F2937", border: "1px solid #374151", borderRadius: 8, fontSize: 12 }}
              formatter={(v: number) => [`$${v.toLocaleString()}`, "Value"]}
            />
          </PieChart>
        </ResponsiveContainer>
      ) : (
        <p className="text-center text-sm text-gray-400 py-16">Add holdings to see allocation.</p>
      )}
    </div>
  );
}
