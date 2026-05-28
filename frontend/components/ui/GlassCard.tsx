import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface Props {
  children: ReactNode;
  className?: string;
  glow?: "brand" | "cyan" | "emerald" | "rose" | "violet" | "none";
  hover?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const GLOW: Record<string, string> = {
  brand:   "hover:border-brand/30   hover:shadow-glow-brand",
  cyan:    "hover:border-cyan/30    hover:shadow-glow-cyan",
  emerald: "hover:border-emerald/30 hover:shadow-glow-emerald",
  rose:    "hover:border-rose/30    hover:shadow-glow-rose",
  violet:  "hover:border-violet/30  hover:shadow-glow-violet",
  none:    "",
};

const PAD: Record<string, string> = {
  none: "",
  sm:   "p-3",
  md:   "p-5",
  lg:   "p-6",
};

export default function GlassCard({
  children,
  className,
  glow = "brand",
  hover = true,
  padding = "md",
}: Props) {
  return (
    <div
      className={cn(
        "glass-card rounded-2xl transition-all duration-200",
        hover && GLOW[glow],
        PAD[padding],
        className,
      )}
    >
      {children}
    </div>
  );
}
