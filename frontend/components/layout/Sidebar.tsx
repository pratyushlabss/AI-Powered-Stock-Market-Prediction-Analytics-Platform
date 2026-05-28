"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Zap, TrendingUp, Brain, BriefcaseBusiness,
  FlaskConical, BellDot, ChevronLeft, ChevronRight,
  LineChart, Cpu, Bot, Settings,
} from "lucide-react";

const NAV = [
  {
    group: "Markets",
    items: [
      { label: "Dashboard",      icon: LayoutDashboard, href: "/dashboard",          accent: "brand" },
      { label: "Intraday",       icon: Zap,             href: "/dashboard/intraday", accent: "cyan"  },
    ],
  },
  {
    group: "Analysis",
    items: [
      { label: "Backtesting",    icon: FlaskConical,    href: "/dashboard/backtest",   accent: "violet" },
      { label: "Portfolio",      icon: BriefcaseBusiness, href: "/dashboard/portfolio", accent: "emerald" },
    ],
  },
  {
    group: "Alerts",
    items: [
      { label: "Alerts",         icon: BellDot,         href: "/dashboard/alerts",   accent: "amber" },
    ],
  },
];

const ACCENT_CLASSES: Record<string, string> = {
  brand:   "text-brand   bg-brand/10   border-brand/30",
  cyan:    "text-cyan    bg-cyan/10    border-cyan/30",
  violet:  "text-violet  bg-violet/10  border-violet/30",
  emerald: "text-up      bg-up/10      border-up/30",
  amber:   "text-amber   bg-amber/10   border-amber/30",
};

export default function Sidebar() {
  const pathname  = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("sidebar-collapsed");
    if (stored) setCollapsed(stored === "true");
  }, []);

  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem("sidebar-collapsed", String(!c));
      return !c;
    });
  };

  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 240 }}
      transition={{ duration: 0.25, ease: "easeInOut" }}
      className="relative flex-shrink-0 h-screen flex flex-col glass-strong border-r border-white/[0.06] z-30 overflow-hidden"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/[0.06]">
        <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-brand flex items-center justify-center shadow-glow-brand">
          <LineChart size={18} className="text-white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.18 }}
            >
              <div className="text-sm font-bold text-white tracking-tight leading-none">AlphaAI</div>
              <div className="text-[10px] text-brand font-semibold tracking-widest uppercase leading-none mt-0.5">Quant</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-2 space-y-5">
        {NAV.map((section) => (
          <div key={section.group}>
            <AnimatePresence>
              {!collapsed && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-[10px] font-semibold text-white/25 uppercase tracking-widest px-3 mb-1.5"
                >
                  {section.group}
                </motion.p>
              )}
            </AnimatePresence>

            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                const Icon = item.icon;
                const accentCls = ACCENT_CLASSES[item.accent] ?? ACCENT_CLASSES.brand;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all duration-150 ${
                      isActive
                        ? `${accentCls} border`
                        : "text-white/50 hover:text-white/90 hover:bg-white/[0.04] border border-transparent"
                    }`}
                  >
                    <Icon
                      size={17}
                      className={`flex-shrink-0 transition-colors ${
                        isActive ? "" : "group-hover:text-white/80"
                      }`}
                    />
                    <AnimatePresence>
                      {!collapsed && (
                        <motion.span
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.15 }}
                          className="text-sm font-medium whitespace-nowrap"
                        >
                          {item.label}
                        </motion.span>
                      )}
                    </AnimatePresence>

                    {/* Tooltip when collapsed */}
                    {collapsed && (
                      <div className="absolute left-full ml-3 px-2.5 py-1.5 bg-surface-1 border border-white/10 rounded-lg text-xs font-medium text-white whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-elevated">
                        {item.label}
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* AI Status indicator */}
      <div className={`px-3 pb-2 ${collapsed ? "flex justify-center" : ""}`}>
        <div className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 bg-up/[0.07] border border-up/20 ${collapsed ? "justify-center" : ""}`}>
          <div className="relative flex-shrink-0">
            <Cpu size={14} className="text-up" />
            <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-up animate-pulse-glow" />
          </div>
          {!collapsed && (
            <div>
              <div className="text-[10px] font-semibold text-up">Ollama Online</div>
              <div className="text-[9px] text-white/30">llama3.2 · local</div>
            </div>
          )}
        </div>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={toggle}
        className="flex items-center justify-center h-10 border-t border-white/[0.06] text-white/30 hover:text-white/70 hover:bg-white/[0.04] transition-colors"
      >
        {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
      </button>
    </motion.aside>
  );
}
