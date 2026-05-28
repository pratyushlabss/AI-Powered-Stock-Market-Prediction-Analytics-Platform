"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface Message { role: "user" | "assistant"; content: string }
interface Props { ticker?: string }

const SUGGESTIONS = [
  "What is the current market sentiment?",
  "Should I buy AAPL right now?",
  "Explain RSI and how to use it",
  "What are the key risks this week?",
];

export default function ChatBot({ ticker }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `Hello! I'm AlphaAI${ticker ? ` — your AI analyst for ${ticker}` : ""}. I have access to live market data, technical indicators, and ML predictions. Ask me anything about stocks, trends, or trade ideas.`,
    },
  ]);
  const [input,   setInput]   = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLInputElement>(null);
  const API_URL   = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (text?: string) => {
    const userMsg = (text ?? input).trim();
    if (!userMsg || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setLoading(true);

    let assistantText = "";
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    try {
      const resp = await fetch(`${API_URL}/api/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg, ticker, include_prediction: true }),
      });

      const reader  = resp.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("no reader");

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const lines = decoder.decode(value).split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            assistantText += line.slice(6);
            setMessages((prev) => [
              ...prev.slice(0, -1),
              { role: "assistant", content: assistantText },
            ]);
          }
        }
      }
    } catch {
      assistantText = "Failed to get a response. Make sure the backend and Ollama are running.";
    }

    setMessages((prev) => [
      ...prev.slice(0, -1),
      { role: "assistant", content: assistantText || "No response." },
    ]);
    setLoading(false);
    inputRef.current?.focus();
  };

  const showSuggestions = messages.length === 1 && !ticker;

  return (
    <div className="flex flex-col h-[480px]">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={cn("flex gap-3", msg.role === "user" ? "justify-end" : "justify-start")}
            >
              {msg.role === "assistant" && (
                <div className="w-6 h-6 rounded-lg bg-brand/15 border border-brand/25 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Bot size={12} className="text-brand" />
                </div>
              )}
              <div
                className={cn(
                  "max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                  msg.role === "user"
                    ? "bg-brand text-white rounded-tr-sm"
                    : "bg-surface-1 border border-white/[0.06] text-white/80 rounded-tl-sm",
                  !msg.content && "min-w-[60px]"
                )}
              >
                {msg.content || (
                  <span className="flex items-center gap-1.5 text-white/40">
                    <Sparkles size={11} className="animate-pulse text-brand" />
                    <span className="text-xs">Thinking…</span>
                  </span>
                )}
                {msg.role === "assistant" && loading && i === messages.length - 1 && msg.content && (
                  <span className="inline-block w-0.5 h-3.5 bg-brand ml-0.5 animate-pulse align-middle" />
                )}
              </div>
              {msg.role === "user" && (
                <div className="w-6 h-6 rounded-lg bg-white/[0.06] border border-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <User size={11} className="text-white/50" />
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Quick suggestions */}
        {showSuggestions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-2 gap-2 pt-2"
          >
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="text-left text-xs text-white/45 bg-surface-1/50 border border-white/[0.06] rounded-xl px-3 py-2 hover:bg-brand/10 hover:border-brand/25 hover:text-white/70 transition-all"
              >
                {s}
              </button>
            ))}
          </motion.div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-white/[0.05] flex gap-2 items-end">
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()}
          placeholder={ticker ? `Ask about ${ticker}…` : "Ask about any stock, market, or trade idea…"}
          className="flex-1 bg-surface-1/70 border border-white/[0.07] text-sm text-white placeholder-white/25 rounded-xl px-4 py-2.5 focus:outline-none focus:border-brand/50 transition-all"
        />
        <button
          onClick={() => send()}
          disabled={loading || !input.trim()}
          className="bg-brand hover:bg-brand-dark text-white p-2.5 rounded-xl transition-colors disabled:opacity-40 shadow-glow-brand flex-shrink-0"
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  );
}
