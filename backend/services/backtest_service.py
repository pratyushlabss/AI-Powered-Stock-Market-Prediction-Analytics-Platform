import numpy as np
import pandas as pd
from data.scrapers.yfinance_scraper import YFinanceScraper
from data.processors.indicator_engine import IndicatorEngine

yf = YFinanceScraper()
ie = IndicatorEngine()


class BacktestService:
    async def run(self, req) -> dict:
        df = await yf.get_candles(req.ticker, interval="1d", period="5y")
        if df is None or df.empty:
            return {"error": "no data"}

        df = ie.compute_all(df)
        start = pd.Timestamp(req.start_date)
        end   = pd.Timestamp(req.end_date)
        df = df.loc[start:end].copy()
        if df.empty:
            return {"error": "no data in range"}

        signals = self._generate_signals(df, req.strategy)
        equity, trades = self._simulate(df, signals, req)

        returns = pd.Series(equity).pct_change().dropna().values
        total_ret   = (equity[-1] / equity[0] - 1) * 100
        sharpe      = float(returns.mean() / (returns.std() + 1e-8) * np.sqrt(252))
        max_dd      = self._max_drawdown(equity)
        win_rate    = sum(1 for t in trades if t["pnl"] > 0) / max(len(trades), 1) * 100

        return {
            "ticker": req.ticker,
            "strategy": req.strategy,
            "equity_curve": [{"date": str(df.index[i].date()), "value": round(equity[i], 2)} for i in range(len(equity))],
            "trades": trades,
            "metrics": {
                "total_return_pct": round(total_ret, 2),
                "sharpe_ratio": round(sharpe, 3),
                "max_drawdown_pct": round(max_dd * 100, 2),
                "win_rate_pct": round(win_rate, 1),
                "total_trades": len(trades),
                "final_value": round(equity[-1], 2),
            },
        }

    def _generate_signals(self, df: pd.DataFrame, strategy: str) -> pd.Series:
        sig = pd.Series(0, index=df.index)
        if strategy == "ma_crossover":
            sig[df["SMA_20"] > df["SMA_50"]] = 1
            sig[df["SMA_20"] < df["SMA_50"]] = -1
        elif strategy == "rsi_mean_revert":
            sig[df["RSI_14"] < 30] = 1
            sig[df["RSI_14"] > 70] = -1
        elif strategy == "macd_momentum":
            sig[(df["MACD_12_26_9"] > df["MACDs_12_26_9"])] = 1
            sig[(df["MACD_12_26_9"] < df["MACDs_12_26_9"])] = -1
        return sig

    def _simulate(self, df: pd.DataFrame, signals: pd.Series, req) -> tuple:
        capital = req.initial_capital
        position = 0.0
        entry_price = 0.0
        equity = [capital]
        trades = []

        for i in range(1, len(df)):
            sig = signals.iloc[i - 1]
            price = float(df["Close"].iloc[i])
            prev_price = float(df["Close"].iloc[i - 1])

            if sig == 1 and position == 0:
                size = capital * req.position_size
                position = size / price
                entry_price = price
                capital -= size

            elif position > 0:
                cur_pnl_pct = (price - entry_price) / entry_price
                stop_hit = req.stop_loss_pct and cur_pnl_pct < -req.stop_loss_pct
                tp_hit   = req.take_profit_pct and cur_pnl_pct > req.take_profit_pct
                exit_sig = sig == -1

                if stop_hit or tp_hit or exit_sig:
                    pnl = position * (price - entry_price)
                    capital += position * price
                    trades.append({
                        "date": str(df.index[i].date()),
                        "side": "SELL",
                        "price": price,
                        "pnl": round(pnl, 2),
                    })
                    position = 0.0

            equity.append(round(capital + position * price, 2))

        return equity, trades

    def _max_drawdown(self, equity: list) -> float:
        arr = np.array(equity)
        peak = np.maximum.accumulate(arr)
        dd = (arr - peak) / peak
        return float(dd.min())
