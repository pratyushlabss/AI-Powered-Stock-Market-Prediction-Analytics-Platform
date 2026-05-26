import numpy as np
import pandas as pd
from typing import List
from data.scrapers.yfinance_scraper import YFinanceScraper

yf = YFinanceScraper()


class PortfolioService:
    async def analyze(self, holdings: list) -> dict:
        tickers = [h.ticker for h in holdings]
        prices = {}
        for ticker in tickers:
            q = await yf.get_quote(ticker)
            prices[ticker] = q["price"]

        total_cost = sum(h.quantity * h.avg_cost for h in holdings)
        total_value = sum(h.quantity * prices.get(h.ticker, h.avg_cost) for h in holdings)
        pnl = total_value - total_cost
        pnl_pct = (pnl / total_cost * 100) if total_cost else 0

        breakdown = []
        for h in holdings:
            price = prices.get(h.ticker, h.avg_cost)
            value = h.quantity * price
            cost  = h.quantity * h.avg_cost
            breakdown.append({
                "ticker": h.ticker,
                "quantity": h.quantity,
                "avg_cost": h.avg_cost,
                "current_price": price,
                "value": round(value, 2),
                "pnl": round(value - cost, 2),
                "pnl_pct": round((value - cost) / cost * 100, 2) if cost else 0,
                "weight": round(value / total_value * 100, 2) if total_value else 0,
            })

        return {
            "total_cost": round(total_cost, 2),
            "total_value": round(total_value, 2),
            "total_pnl": round(pnl, 2),
            "total_pnl_pct": round(pnl_pct, 2),
            "holdings": breakdown,
        }

    async def compute_risk(self, holdings: list) -> dict:
        tickers = [h.ticker for h in holdings]
        returns_data = {}
        for ticker in tickers:
            df = await yf.get_candles(ticker, interval="1d", period="1y")
            if df is not None and not df.empty:
                returns_data[ticker] = df["Close"].pct_change().dropna()

        if not returns_data:
            return {"error": "insufficient data"}

        returns_df = pd.DataFrame(returns_data).dropna()

        # Weights by current value
        quotes = {}
        for h in holdings:
            q = await yf.get_quote(h.ticker)
            quotes[h.ticker] = h.quantity * q["price"]
        total = sum(quotes.values()) or 1
        weights = np.array([quotes.get(t, 0) / total for t in tickers if t in returns_df.columns])
        valid_tickers = [t for t in tickers if t in returns_df.columns]
        r = returns_df[valid_tickers].values
        portfolio_returns = r @ weights

        var_95  = float(np.percentile(portfolio_returns, 5))
        var_99  = float(np.percentile(portfolio_returns, 1))
        cvar_95 = float(portfolio_returns[portfolio_returns <= var_95].mean())
        sharpe  = float(portfolio_returns.mean() / (portfolio_returns.std() + 1e-8) * np.sqrt(252))
        max_dd  = self._max_drawdown(portfolio_returns)

        return {
            "var_95_pct": round(var_95 * 100, 3),
            "var_99_pct": round(var_99 * 100, 3),
            "cvar_95_pct": round(cvar_95 * 100, 3),
            "sharpe_ratio": round(sharpe, 3),
            "max_drawdown_pct": round(max_dd * 100, 3),
            "daily_vol_pct": round(portfolio_returns.std() * 100, 3),
            "annualized_vol_pct": round(portfolio_returns.std() * np.sqrt(252) * 100, 3),
        }

    async def optimize(self, holdings: list) -> dict:
        """Minimum variance portfolio weights via Monte Carlo."""
        tickers = [h.ticker for h in holdings]
        returns_data = {}
        for ticker in tickers:
            df = await yf.get_candles(ticker, interval="1d", period="2y")
            if df is not None and not df.empty:
                returns_data[ticker] = df["Close"].pct_change().dropna()

        valid = [t for t in tickers if t in returns_data]
        if len(valid) < 2:
            return {"error": "need at least 2 tickers"}

        returns_df = pd.DataFrame({t: returns_data[t] for t in valid}).dropna()
        mu = returns_df.mean().values * 252
        cov = returns_df.cov().values * 252
        n = len(valid)

        best_sharpe = -np.inf
        best_weights = np.ones(n) / n
        rng = np.random.default_rng(42)

        for _ in range(5000):
            w = rng.dirichlet(np.ones(n))
            ret = float(w @ mu)
            vol = float(np.sqrt(w @ cov @ w))
            sr  = ret / (vol + 1e-8)
            if sr > best_sharpe:
                best_sharpe = sr
                best_weights = w

        return {
            "optimal_weights": {t: round(float(w), 4) for t, w in zip(valid, best_weights)},
            "expected_annual_return_pct": round(float(best_weights @ mu) * 100, 2),
            "expected_annual_vol_pct": round(float(np.sqrt(best_weights @ cov @ best_weights)) * 100, 2),
            "expected_sharpe": round(best_sharpe, 3),
        }

    def _max_drawdown(self, returns: np.ndarray) -> float:
        cum = np.cumprod(1 + returns)
        peak = np.maximum.accumulate(cum)
        dd = (cum - peak) / peak
        return float(dd.min())
