"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { api } from "@/lib/api";
import { Bell, Plus, Trash2, ToggleLeft, ToggleRight, AlertCircle } from "lucide-react";
import GlassCard from "@/components/ui/GlassCard";

const ALERT_TYPES = [
  "price_above", "price_below", "rsi_above", "rsi_below",
  "volume_spike", "signal_change",
];

export default function AlertsManager() {
  const { data: alertsRaw } = useSWR("alerts", api.getAlerts, { refreshInterval: 5000 });
  const alerts = alertsRaw as any[] | undefined;
  const [form, setForm] = useState({ ticker: "", alert_type: "price_above", threshold: "" });

  const create = async () => {
    if (!form.ticker) return;
    await api.createAlert({ ...form, threshold: Number(form.threshold) });
    mutate("alerts");
    setForm({ ticker: "", alert_type: "price_above", threshold: "" });
  };

  const remove = async (id: number) => { await api.deleteAlert(id);  mutate("alerts"); };
  const toggle = async (id: number) => { await api.toggleAlert(id);  mutate("alerts"); };

  return (
    <div className="space-y-5">
      {/* Create form */}
      <GlassCard>
        <h2 className="text-sm font-semibold text-white/70 flex items-center gap-2 mb-4">
          <Bell size={14} className="text-amber" />
          Create Alert
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            value={form.ticker}
            onChange={(e) => setForm({ ...form, ticker: e.target.value.toUpperCase() })}
            placeholder="Ticker (e.g. AAPL)"
            className="bg-surface-1/70 border border-white/[0.07] text-sm text-white placeholder-white/25 rounded-xl px-4 py-2.5 focus:outline-none focus:border-brand/50 transition-all"
          />
          <select
            value={form.alert_type}
            onChange={(e) => setForm({ ...form, alert_type: e.target.value })}
            className="bg-surface-1/70 border border-white/[0.07] text-sm text-white rounded-xl px-4 py-2.5 focus:outline-none focus:border-brand/50 transition-all"
          >
            {ALERT_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
          </select>
          <input
            type="number"
            value={form.threshold}
            onChange={(e) => setForm({ ...form, threshold: e.target.value })}
            placeholder="Threshold value"
            className="bg-surface-1/70 border border-white/[0.07] text-sm text-white placeholder-white/25 rounded-xl px-4 py-2.5 focus:outline-none focus:border-brand/50 transition-all"
          />
          <button
            onClick={create}
            className="flex items-center justify-center gap-2 bg-brand hover:bg-brand-dark text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-glow-brand"
          >
            <Plus size={14} /> Add Alert
          </button>
        </div>
      </GlassCard>

      {/* Alert list */}
      <GlassCard padding="none">
        <div className="p-4 border-b border-white/[0.05]">
          <h2 className="text-sm font-semibold text-white/70">Active Alerts</h2>
          <p className="text-xs text-white/30 mt-0.5">{alerts?.length ?? 0} alert{alerts?.length !== 1 ? "s" : ""} configured</p>
        </div>

        {(!alerts || alerts.length === 0) ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <AlertCircle size={28} className="text-white/15 mb-3" />
            <p className="text-sm text-white/35">No alerts yet.</p>
            <p className="text-xs text-white/20 mt-1">Create one above to get notified on price moves.</p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.04]">
            {alerts.map((a: any) => (
              <div key={a.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-white/[0.02] transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${a.active ? "bg-up animate-pulse" : "bg-white/20"}`} />
                  <div>
                    <span className="text-sm font-semibold text-white">{a.ticker}</span>
                    <span className="text-xs text-white/40 ml-2">{a.alert_type.replace(/_/g, " ")}</span>
                    {a.threshold && <span className="text-xs text-white/30 ml-1">@ {a.threshold}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${a.active ? "bg-up/10 text-up border border-up/20" : "bg-white/5 text-white/30 border border-white/10"}`}>
                    {a.active ? "Active" : "Paused"}
                  </span>
                  <button onClick={() => toggle(a.id)} className={`transition-colors ${a.active ? "text-up hover:text-up/70" : "text-white/30 hover:text-white/60"}`}>
                    {a.active ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                  </button>
                  <button onClick={() => remove(a.id)} className="text-white/20 hover:text-down transition-colors">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
