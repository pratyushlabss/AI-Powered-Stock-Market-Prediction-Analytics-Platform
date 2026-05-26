"use client";

import CandlestickChart from "@/components/charts/CandlestickChart";
import AISignalPanel from "@/components/panels/AISignalPanel";
import PredictionPanel from "@/components/panels/PredictionPanel";
import TechnicalsPanel from "@/components/panels/TechnicalsPanel";
import SentimentPanel from "@/components/panels/SentimentPanel";
import RiskPanel from "@/components/panels/RiskPanel";
import IntradayPanel from "@/components/panels/IntradayPanel";
import ChatBot from "@/components/ChatBot";
import { useStockStore } from "@/store/stockStore";
import { useEffect } from "react";
import { api } from "@/lib/api";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface Props {
  params: { ticker: string };
}

export default function TickerPage({ params }: Props) {
  const { ticker } = params;
  const { setQuote, setCandles, setPrediction } = useStockStore();

  useEffect(() => {
    (async () => {
      // Quote and candles load together — always works (no API key needed)
      const [quote, candles] = await Promise.all([
        api.getQuote(ticker),
        api.getCandles(ticker),
      ]);
      setQuote(ticker, quote);
      setCandles(ticker, candles);

      // Prediction is optional — fails gracefully if model not trained yet
      try {
        const prediction = await api.predict(ticker, "1d");
        setPrediction(ticker, prediction);
      } catch {
        // No trained model yet — panels show "train model" state
      }
    })();
  }, [ticker, setQuote, setCandles, setPrediction]);

  return (
    <div className="min-h-screen bg-background p-4 space-y-4">
      {/* Back navigation */}
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-gray-400 hover:text-foreground transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <h2 className="text-xl font-bold text-foreground">{ticker}</h2>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-12 gap-4">
        {/* Chart — full width */}
        <div className="col-span-12">
          <CandlestickChart ticker={ticker} />
        </div>

        {/* Left column: signals + prediction */}
        <div className="col-span-12 lg:col-span-3 space-y-4">
          <AISignalPanel ticker={ticker} />
          <PredictionPanel ticker={ticker} />
          <IntradayPanel ticker={ticker} />
        </div>

        {/* Middle column: technicals + sentiment */}
        <div className="col-span-12 lg:col-span-5 space-y-4">
          <TechnicalsPanel ticker={ticker} />
          <SentimentPanel ticker={ticker} />
        </div>

        {/* Right column: risk + chatbot */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          <RiskPanel ticker={ticker} />
          <ChatBot ticker={ticker} />
        </div>
      </div>
    </div>
  );
}
