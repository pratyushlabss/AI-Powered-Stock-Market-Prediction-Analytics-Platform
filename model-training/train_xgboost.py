"""
Standalone XGBoost training script.
Usage: python train_xgboost.py --tickers "AAPL,MSFT,RELIANCE.NS"
"""

import argparse
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "backend"))

from data.scrapers.yfinance_scraper import YFinanceScraper
from data.processors.indicator_engine import IndicatorEngine
from ml.training.trainer import ModelTrainer


async def train(ticker: str):
    yf = YFinanceScraper()
    ie = IndicatorEngine()
    print(f"[{ticker}] Fetching data…")
    df = await yf.get_candles(ticker, interval="1d", period="5y")
    if df is None or len(df) < 252:
        print(f"[{ticker}] Insufficient data — skip.")
        return
    df = ie.compute_all(df)
    print(f"[{ticker}] {len(df)} rows. Training XGBoost…")
    trainer = ModelTrainer(ticker)
    model = trainer.train_xgboost(df)
    fi = model.feature_importance()
    top5 = sorted(fi.items(), key=lambda x: x[1], reverse=True)[:5]
    print(f"[{ticker}] Top features: {top5}")
    print(f"[{ticker}] XGBoost saved.")


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--tickers", required=True)
    args = parser.parse_args()
    tickers = [t.strip() for t in args.tickers.split(",")]
    for ticker in tickers:
        await train(ticker)


if __name__ == "__main__":
    asyncio.run(main())
