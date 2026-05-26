import type { Metadata } from "next";
import "./globals.css";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "AlphaAI Quant — AI Stock Prediction Platform",
  description: "Hybrid ML + LLM stock prediction covering NSE/BSE and NYSE/NASDAQ",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={cn("min-h-screen bg-background text-foreground antialiased")}>
        {children}
      </body>
    </html>
  );
}
