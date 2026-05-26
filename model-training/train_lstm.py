"""
Standalone LSTM training script.
Usage: python train_lstm.py --tickers "AAPL,MSFT,RELIANCE.NS" --epochs 60
"""

import argparse
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "backend"))

from data.scrapers.yfinance_scraper import YFinanceScraper
from data.processors.indicator_engine import IndicatorEngine
from ml.training.trainer import ModelTrainer


async def train(ticker: str, epochs: int):
    yf = YFinanceScraper()
    ie = IndicatorEngine()
    print(f"[{ticker}] Fetching 5 years of data…")
    df = await yf.get_candles(ticker, interval="1d", period="5y")
    if df is None or len(df) < 252:
        print(f"[{ticker}] Insufficient data — skip.")
        return
    df = ie.compute_all(df)
    print(f"[{ticker}] {len(df)} rows. Training LSTM ({epochs} epochs)…")
    trainer = ModelTrainer(ticker)
    trainer.train_lstm(df, epochs=epochs)
    print(f"[{ticker}] LSTM saved.")


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--tickers", required=True)
    parser.add_argument("--epochs",  type=int, default=60)
    args = parser.parse_args()
    tickers = [t.strip() for t in args.tickers.split(",")]
    for ticker in tickers:
        await train(ticker, args.epochs)


if __name__ == "__main__":
    asyncio.run(main())
