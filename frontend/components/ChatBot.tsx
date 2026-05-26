"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Bot, User } from "lucide-react";
import { cn } from "@/lib/utils";

interface Message { role: "user" | "assistant"; content: string }

interface Props { ticker?: string }

export default function ChatBot({ ticker }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: `Hello! I'm AlphaAI${ticker ? ` — ask me anything about ${ticker}` : ""}. I have access to live market data, technical indicators, and ML predictions.` }
  ]);
  const [input,    setInput]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const API_URL   = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setLoading(true);

    let assistantText = "";
    setMessages((prev) => [...prev, { role: "assistant", content: "▋" }]);

    try {
      const resp = await fetch(`${API_URL}/api/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg, ticker, include_prediction: true }),
      });

      const reader = resp.body?.getReader();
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
              { role: "assistant", content: assistantText + "▋" },
            ]);
          }
        }
      }
    } catch {
      assistantText = "Failed to get a response. Make sure the backend is running.";
    }

    setMessages((prev) => [
      ...prev.slice(0, -1),
      { role: "assistant", content: assistantText || "No response." },
    ]);
    setLoading(false);
  };

  return (
    <div className="bg-surface-1 rounded-xl flex flex-col h-96">
      <div className="flex items-center gap-2 p-4 border-b border-surface-2">
        <Bot size={16} className="text-brand" />
        <h3 className="text-sm font-medium text-foreground">AlphaAI Chat</h3>
        <span className="ml-auto text-xs text-gray-500">Powered by {process.env.NEXT_PUBLIC_LLM ?? "Ollama"}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, i) => (
          <div key={i} className={cn("flex gap-2 text-sm", msg.role === "user" ? "justify-end" : "justify-start")}>
            {msg.role === "assistant" && <Bot size={14} className="text-brand mt-0.5 shrink-0" />}
            <div className={cn(
              "max-w-[85%] rounded-xl px-3 py-2 leading-relaxed",
              msg.role === "user"
                ? "bg-brand text-white"
                : "bg-surface-2 text-foreground"
            )}>
              {msg.content}
            </div>
            {msg.role === "user" && <User size={14} className="text-gray-400 mt-0.5 shrink-0" />}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="p-3 border-t border-surface-2 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && send()}
          placeholder={ticker ? `Ask about ${ticker}…` : "Ask about any stock…"}
          className="flex-1 bg-surface-2 text-foreground text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-brand placeholder-gray-500"
        />
        <button
          onClick={send}
          disabled={loading || !input.trim()}
          className="bg-brand hover:bg-brand-dark text-white p-2 rounded-lg transition-colors disabled:opacity-40"
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  );
}
