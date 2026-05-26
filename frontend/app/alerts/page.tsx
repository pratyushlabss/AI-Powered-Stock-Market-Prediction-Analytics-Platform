"use client";

import AlertsManager from "@/components/AlertsManager";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function AlertsPage() {
  return (
    <div className="min-h-screen bg-background p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-gray-400 hover:text-foreground">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-bold">Alerts</h1>
      </div>
      <AlertsManager />
    </div>
  );
}
