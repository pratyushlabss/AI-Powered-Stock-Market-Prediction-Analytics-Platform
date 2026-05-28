"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, RefreshCw, Sparkles } from "lucide-react";

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const PROMPT = `Give me a concise 4-point AI market briefing for today covering:
1. Overall market direction and key drivers
2. Top sector strength and weakness
3. Key risk factors investors should watch
4. One actionable insight for traders today
Format as bullet points. Be specific and data-driven. Keep each point to 1-2 sentences.`;

export default function AIMarketSummary() {
  const [text,    setText]    = useState("");
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const run = async () => {
    if (loading) return;
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    setText(""); setLoading(true); setDone(false);

    try {
      const res = await fetch(`${BASE}/api/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: PROMPT, include_prediction: false }),
        signal: abortRef.current.signal,
      });

      const reader = res.body!.getReader();
      const dec    = new TextDecoder();
      let   buf    = "";

      while (true) {
        const { done: d, value } = await reader.read();
        if (d) break;
        buf += dec.decode(value);
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (line.startsWith("data: ")) setText((t) => t + line.slice(6));
        }
      }
    } catch (e: any) {
      if (e.name !== "AbortError") setText("Unable to generate summary. Is Ollama running?");
    }
    setLoading(false); setDone(true);
  };

  useEffect(() => { run(); }, []);

  // Parse bullet points from streamed text
  const bullets = text
    .split(/\n(?=[•\-*\d])|(?<=\.)\s+(?=[•\-*\d])/g)
    .map((b) => b.trim().replace(/^[•\-*\d\.]+\s*/, ""))
    .filter((b) => b.length > 10)
    .slice(0, 5);

  return (
    <div className="glass-card rounded-2xl p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-brand/15 border border-brand/25 flex items-center justify-center">
            <Bot size={13} className="text-brand" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white/70">AI Market Brief</h3>
            <p className="text-xs text-white/30 mt-0.5">Powered by Ollama · llama3.2</p>
          </div>
        </div>
        <button
          onClick={run}
          disabled={loading}
          className="w-7 h-7 rounded-lg bg-surface-1 border border-white/[0.07] flex items-center justify-center text-white/40 hover:text-white/80 hover:border-brand/30 transition-all disabled:opacity-30"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3">
        {loading && !text && (
          <div className="space-y-2.5">
            {[1, 0.9, 0.8, 0.7].map((w, i) => (
              <div key={i} className="flex gap-2">
                <div className="skeleton w-1 h-4 rounded flex-shrink-0 mt-0.5" />
                <div className="skeleton flex-1 h-4 rounded" style={{ width: `${w * 100}%` }} />
              </div>
            ))}
            <p className="text-[11px] text-brand animate-pulse mt-2 flex items-center gap-1.5">
              <Sparkles size={11} />
              Analyzing markets with AI…
            </p>
          </div>
        )}

        {text && (
          <>
            {bullets.length > 1 ? (
              <AnimatePresence>
                {bullets.map((b, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.08 }}
                    className="flex gap-2.5"
                  >
                    <div className="w-1 h-1 rounded-full bg-brand mt-2 flex-shrink-0" />
                    <p className="text-sm text-white/70 leading-relaxed">{b}</p>
                  </motion.div>
                ))}
              </AnimatePresence>
            ) : (
              <p className="text-sm text-white/70 leading-relaxed whitespace-pre-wrap">
                {text}
                {loading && (
                  <span className="inline-block w-0.5 h-4 bg-brand ml-0.5 animate-pulse align-middle" />
                )}
              </p>
            )}
          </>
        )}
      </div>

      {done && (
        <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-white/[0.05] text-[10px] text-white/25">
          <div className="w-1 h-1 rounded-full bg-up" />
          <span>Generated by local Ollama · {new Date().toLocaleTimeString()}</span>
        </div>
      )}
    </div>
  );
}
