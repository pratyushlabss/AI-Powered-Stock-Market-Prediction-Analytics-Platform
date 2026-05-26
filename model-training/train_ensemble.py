"""
Optimize ensemble weights after LSTM + XGBoost + Transformer are trained.
Usage: python train_ensemble.py --tickers "AAPL,MSFT,RELIANCE.NS"
"""

import argparse
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "backend"))

from data.scrapers.yfinance_scraper import YFinanceScraper
from data.processors.indicator_engine import IndicatorEngine
from ml.training.trainer import ModelTrainer


async def optimize(ticker: str):
    yf = YFinanceScraper()
    ie = IndicatorEngine()
    print(f"[{ticker}] Optimizing ensemble weights…")
    df = await yf.get_candles(ticker, interval="1d", period="5y")
    if df is None or len(df) < 252:
        print(f"[{ticker}] Insufficient data — skip.")
        return
    df = ie.compute_all(df)
    trainer = ModelTrainer(ticker)
    weights = trainer.optimize_ensemble_weights(df)
    print(f"[{ticker}] Optimized weights: {weights}")


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--tickers", required=True)
    args = parser.parse_args()
    tickers = [t.strip() for t in args.tickers.split(",")]
    for ticker in tickers:
        await optimize(ticker)


if __name__ == "__main__":
    asyncio.run(main())
