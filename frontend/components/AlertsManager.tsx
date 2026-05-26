"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { api } from "@/lib/api";
import { Bell, Plus, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { cn } from "@/lib/utils";

const ALERT_TYPES = [
  "price_above", "price_below", "rsi_above", "rsi_below",
  "volume_spike", "signal_change",
];

export default function AlertsManager() {
  const { data: alerts } = useSWR("alerts", api.getAlerts, { refreshInterval: 5000 });
  const [form, setForm] = useState({ ticker: "", alert_type: "price_above", threshold: "" });

  const create = async () => {
    if (!form.ticker) return;
    await api.createAlert({ ...form, threshold: Number(form.threshold) });
    mutate("alerts");
    setForm({ ticker: "", alert_type: "price_above", threshold: "" });
  };

  const remove  = async (id: number) => { await api.deleteAlert(id);      mutate("alerts"); };
  const toggle  = async (id: number) => { await api.toggleAlert(id);      mutate("alerts"); };

  return (
    <div className="space-y-6">
      {/* Create form */}
      <div className="bg-surface-1 rounded-xl p-5">
        <h2 className="text-sm font-medium text-gray-400 mb-4 flex items-center gap-2">
          <Bell size={14} /> Create Alert
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            value={form.ticker}
            onChange={(e) => setForm({ ...form, ticker: e.target.value.toUpperCase() })}
            placeholder="Ticker"
            className="bg-surface-2 text-foreground text-sm rounded px-3 py-2 focus:outline-none focus:ring-1 focus:ring-brand"
          />
          <select
            value={form.alert_type}
            onChange={(e) => setForm({ ...form, alert_type: e.target.value })}
            className="bg-surface-2 text-foreground text-sm rounded px-3 py-2 focus:outline-none"
          >
            {ALERT_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
          </select>
          <input
            type="number"
            value={form.threshold}
            onChange={(e) => setForm({ ...form, threshold: e.target.value })}
            placeholder="Threshold"
            className="bg-surface-2 text-foreground text-sm rounded px-3 py-2 focus:outline-none focus:ring-1 focus:ring-brand"
          />
          <button
            onClick={create}
            className="flex items-center justify-center gap-2 bg-brand hover:bg-brand-dark text-white text-sm font-medium px-4 py-2 rounded-lg"
          >
            <Plus size={14} /> Add Alert
          </button>
        </div>
      </div>

      {/* Alert list */}
      <div className="bg-surface-1 rounded-xl divide-y divide-surface-2">
        {(!alerts || alerts.length === 0) && (
          <p className="p-6 text-center text-sm text-gray-400">No alerts yet.</p>
        )}
        {alerts?.map((a: any) => (
          <div key={a.id} className="flex items-center justify-between p-4">
            <div>
              <span className="font-medium text-foreground">{a.ticker}</span>
              <span className="text-xs text-gray-400 ml-2">{a.alert_type.replace(/_/g, " ")}</span>
              {a.threshold && <span className="text-xs text-gray-400 ml-1">@ {a.threshold}</span>}
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => toggle(a.id)} className={a.active ? "text-up" : "text-gray-500"}>
                {a.active ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
              </button>
              <button onClick={() => remove(a.id)} className="text-gray-500 hover:text-down">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
