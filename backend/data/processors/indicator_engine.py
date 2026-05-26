import pandas as pd
import pandas_ta as ta


class IndicatorEngine:
    """Computes 30+ technical indicators on an OHLCV DataFrame using pandas-ta."""

    def compute_all(self, df: pd.DataFrame) -> pd.DataFrame:
        df = df.copy()

        # ── Trend ──────────────────────────────────────────────────────────────
        df.ta.sma(length=20, append=True)
        df.ta.sma(length=50, append=True)
        df.ta.sma(length=200, append=True)
        df.ta.ema(length=12, append=True)
        df.ta.ema(length=26, append=True)
        df.ta.macd(append=True)
        df.ta.adx(append=True)
        df.ta.aroon(append=True)
        df.ta.ichimoku(append=True)

        # ── Momentum ───────────────────────────────────────────────────────────
        df.ta.rsi(append=True)
        df.ta.stoch(append=True)
        df.ta.cci(append=True)
        df.ta.roc(append=True)
        df.ta.willr(append=True)
        df.ta.mom(append=True)
        df.ta.trix(append=True)

        # ── Volatility ─────────────────────────────────────────────────────────
        df.ta.bbands(append=True)
        df.ta.atr(append=True)
        df.ta.kc(append=True)
        df.ta.donchian(append=True)

        # ── Volume ─────────────────────────────────────────────────────────────
        df.ta.obv(append=True)
        df.ta.ad(append=True)
        df.ta.mfi(append=True)
        df.ta.vwap(append=True)
        df.ta.cmf(append=True)

        # ── Support / Resistance ───────────────────────────────────────────────
        df["pivot"] = (df["High"] + df["Low"] + df["Close"]) / 3
        df["r1"] = 2 * df["pivot"] - df["Low"]
        df["s1"] = 2 * df["pivot"] - df["High"]
        df["r2"] = df["pivot"] + (df["High"] - df["Low"])
        df["s2"] = df["pivot"] - (df["High"] - df["Low"])

        # ── Custom ─────────────────────────────────────────────────────────────
        df["returns_1d"] = df["Close"].pct_change(1)
        df["returns_5d"] = df["Close"].pct_change(5)
        df["returns_20d"] = df["Close"].pct_change(20)
        df["vol_ratio"] = df["Volume"] / df["Volume"].rolling(20).mean()
        df["price_vs_sma20"] = (df["Close"] - df["SMA_20"]) / df["SMA_20"]
        df["price_vs_sma50"] = (df["Close"] - df["SMA_50"]) / df["SMA_50"]
        df["high_low_range"] = (df["High"] - df["Low"]) / df["Close"]

        return df.fillna(0)
