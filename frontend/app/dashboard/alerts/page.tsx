"use client";

import AlertsManager from "@/components/AlertsManager";
import { Bell } from "lucide-react";

export default function AlertsPage() {
  return (
    <div className="p-6 space-y-6 min-h-full bg-dots">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Bell size={20} className="text-amber" />
          <span className="text-gradient-brand">Price Alerts</span>
        </h1>
        <p className="text-sm text-white/35 mt-0.5">Get notified when stocks hit your targets</p>
      </div>
      <AlertsManager />
    </div>
  );
}
