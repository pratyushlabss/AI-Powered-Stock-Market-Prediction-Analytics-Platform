"use client";

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

interface DataPoint { date: string; value: number }

export default function EquityCurve({ data }: { data: DataPoint[] }) {
  if (!data?.length) return <p className="text-gray-400 text-sm">No equity curve data.</p>;

  const initial = data[0].value;
  const final   = data[data.length - 1].value;
  const isPos   = final >= initial;

  return (
    <div>
      <h3 className="text-sm font-medium text-gray-400 mb-3">Equity Curve</h3>
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
          <defs>
            <linearGradient id="eq" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor={isPos ? "#10B981" : "#EF4444"} stopOpacity={0.3} />
              <stop offset="95%" stopColor={isPos ? "#10B981" : "#EF4444"} stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="date" tick={{ fill: "#6B7280", fontSize: 11 }} tickLine={false} interval="preserveStartEnd" />
          <YAxis tick={{ fill: "#6B7280", fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
          <Tooltip
            contentStyle={{ background: "#1F2937", border: "1px solid #374151", borderRadius: 8, fontSize: 12 }}
            formatter={(v: number) => [`$${v.toLocaleString()}`, "Value"]}
          />
          <Area type="monotone" dataKey="value" stroke={isPos ? "#10B981" : "#EF4444"} strokeWidth={2} fill="url(#eq)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
