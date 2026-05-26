"use client";

import { useEffect, useState } from "react";

interface SlotInfo {
  label: string;
  status: "past" | "current" | "future";
  hour: number;
}

function buildSlots(
  openH: number, openM: number,
  closeH: number, closeM: number,
  nowH: number, nowM: number
): SlotInfo[] {
  const slots: SlotInfo[] = [];
  for (let h = openH; h < closeH; h++) {
    const slotStart = h * 60 + (h === openH ? openM : 0);
    const slotEnd   = (h + 1) * 60;
    const nowMins   = nowH * 60 + nowM;
    let status: "past" | "current" | "future" = "future";
    if (nowMins > slotEnd)   status = "past";
    else if (nowMins >= slotStart) status = "current";
    slots.push({
      label: `${h}:${h === openH && openM > 0 ? String(openM).padStart(2, "0") : "00"}`,
      hour: h,
      status,
    });
  }
  return slots;
}

interface Props {
  market: "india" | "usa" | "both";
}

export default function HourlyTimeline({ market }: Props) {
  const [nowIST, setNowIST] = useState({ h: 0, m: 0 });
  const [nowET,  setNowET]  = useState({ h: 0, m: 0 });

  useEffect(() => {
    const update = () => {
      const nowIST_str = new Date().toLocaleTimeString("en-US", {
        timeZone: "Asia/Kolkata", hour12: false, hour: "2-digit", minute: "2-digit",
      });
      const nowET_str = new Date().toLocaleTimeString("en-US", {
        timeZone: "America/New_York", hour12: false, hour: "2-digit", minute: "2-digit",
      });
      const [ih, im] = nowIST_str.split(":").map(Number);
      const [eh, em] = nowET_str.split(":").map(Number);
      setNowIST({ h: ih, m: im });
      setNowET({ h: eh, m: em });
    };
    update();
    const t = setInterval(update, 60_000);
    return () => clearInterval(t);
  }, []);

  const indiaSlots = buildSlots(9, 15, 15, 30, nowIST.h, nowIST.m);
  const usSlots    = buildSlots(9, 30, 16,  0, nowET.h,  nowET.m);

  const showIndia = market !== "usa";
  const showUS    = market !== "india";

  return (
    <div className="bg-surface-1 rounded-xl border border-surface-2 p-5 space-y-4">
      <h3 className="text-sm font-semibold text-foreground">Hourly Slots</h3>

      {showIndia && (
        <SlotRow
          label="India"
          flag="🇮🇳"
          slots={indiaSlots}
          openLabel="9:15"
          closeLabel="15:30"
          tzLabel="IST"
        />
      )}
      {showUS && (
        <SlotRow
          label="USA"
          flag="🇺🇸"
          slots={usSlots}
          openLabel="9:30"
          closeLabel="16:00"
          tzLabel="ET"
        />
      )}

      <div className="flex gap-4 text-xs text-gray-500 pt-1 border-t border-surface-2">
        <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-brand inline-block" />Current</div>
        <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-surface-2 inline-block" />Past</div>
        <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-surface-2 border border-gray-500 inline-block" />Upcoming</div>
      </div>
    </div>
  );
}

function SlotRow({
  label, flag, slots, openLabel, closeLabel, tzLabel
}: {
  label: string; flag: string; slots: SlotInfo[];
  openLabel: string; closeLabel: string; tzLabel: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-gray-300">{flag} {label}</span>
        <span className="text-xs text-gray-500 font-mono">{openLabel}–{closeLabel} {tzLabel}</span>
      </div>
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {slots.map((slot, i) => (
          <div key={i} className="flex items-center gap-1 flex-shrink-0">
            <div className="flex flex-col items-center gap-1">
              <div
                className={`w-3 h-3 rounded-full transition-all ${
                  slot.status === "current"
                    ? "bg-brand ring-2 ring-brand/30 scale-125"
                    : slot.status === "past"
                    ? "bg-surface-2"
                    : "bg-surface-2 border border-gray-500"
                }`}
              />
              <span
                className={`text-[10px] font-mono leading-none ${
                  slot.status === "current"
                    ? "text-brand font-bold"
                    : slot.status === "past"
                    ? "text-gray-600"
                    : "text-gray-500"
                }`}
              >
                {slot.label}
              </span>
            </div>
            {i < slots.length - 1 && (
              <div
                className={`w-4 h-px mb-4 ${
                  slot.status === "past" ? "bg-surface-2" : "bg-gray-700"
                }`}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
