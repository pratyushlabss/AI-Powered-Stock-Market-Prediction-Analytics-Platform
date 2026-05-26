"""
Intraday signal engine — computes VWAP/EMA/RSI/MACD/ATR/ORB/gap strategies
and produces a scored trade setup (entry, stop-loss, targets, confidence 0-95).
"""
import numpy as np
import pandas as pd
from typing import Optional


class IntradayService:

    # ── Indicator computation ─────────────────────────────────────────────────

    def compute_indicators(self, df: pd.DataFrame) -> pd.DataFrame:
        if df.empty or len(df) < 15:
            return df
        df = df.copy()

        # VWAP — cumulative, resets implicitly because we only fetch today's data
        tp = (df["High"] + df["Low"] + df["Close"]) / 3
        cum_vol = df["Volume"].cumsum().replace(0, 1)
        df["VWAP"] = (tp * df["Volume"]).cumsum() / cum_vol

        # EMAs
        df["EMA9"]  = df["Close"].ewm(span=9,  adjust=False).mean()
        df["EMA21"] = df["Close"].ewm(span=21, adjust=False).mean()
        df["EMA50"] = df["Close"].ewm(span=50, adjust=False).mean()

        # RSI-14
        df["RSI"] = self._rsi(df["Close"], 14)

        # MACD (12-26-9)
        e12 = df["Close"].ewm(span=12, adjust=False).mean()
        e26 = df["Close"].ewm(span=26, adjust=False).mean()
        df["MACD"]        = e12 - e26
        df["MACD_Signal"] = df["MACD"].ewm(span=9, adjust=False).mean()
        df["MACD_Hist"]   = df["MACD"] - df["MACD_Signal"]

        # ATR-14
        df["ATR"] = self._atr(df, 14)

        # Volume ratio vs 20-bar average
        vol_ma = df["Volume"].rolling(20).mean()
        df["Volume_Ratio"] = df["Volume"] / vol_ma.replace(0, 1)

        # Bollinger Bands (20, 2σ)
        mid       = df["Close"].rolling(20).mean()
        std       = df["Close"].rolling(20).std()
        df["BB_Upper"] = mid + 2 * std
        df["BB_Lower"] = mid - 2 * std

        # Stochastic %K / %D (14, 3)
        lo14 = df["Low"].rolling(14).min()
        hi14 = df["High"].rolling(14).max()
        rng  = (hi14 - lo14).replace(0, 1)
        df["Stoch_K"] = 100 * (df["Close"] - lo14) / rng
        df["Stoch_D"] = df["Stoch_K"].rolling(3).mean()

        return df

    def _rsi(self, prices: pd.Series, period: int) -> pd.Series:
        delta = prices.diff()
        gain  = delta.clip(lower=0).rolling(period).mean()
        loss  = (-delta.clip(upper=0)).rolling(period).mean()
        rs    = gain / loss.replace(0, 1e-10)
        return 100 - (100 / (1 + rs))

    def _atr(self, df: pd.DataFrame, period: int) -> pd.Series:
        hl  = df["High"] - df["Low"]
        hpc = (df["High"] - df["Close"].shift()).abs()
        lpc = (df["Low"]  - df["Close"].shift()).abs()
        tr  = pd.concat([hl, hpc, lpc], axis=1).max(axis=1)
        return tr.rolling(period).mean()

    # ── Opening Range Breakout ────────────────────────────────────────────────

    def compute_opening_range(self, df: pd.DataFrame, orb_bars: int = 6) -> dict:
        """ORB from first orb_bars 5-min candles (default = 30 min)."""
        if len(df) < orb_bars:
            return {}
        orb = df.head(orb_bars)
        orb_high = float(orb["High"].max())
        orb_low  = float(orb["Low"].min())
        orb_rng  = orb_high - orb_low
        current  = float(df.iloc[-1]["Close"])

        breakout = None
        if current > orb_high * 1.001:
            breakout = "LONG"
        elif current < orb_low * 0.999:
            breakout = "SHORT"

        return {
            "orb_high":    round(orb_high, 2),
            "orb_low":     round(orb_low, 2),
            "orb_range":   round(orb_rng, 2),
            "orb_range_pct": round((orb_rng / orb_low) * 100, 2) if orb_low else 0,
            "breakout":    breakout,
        }

    # ── Gap analysis ─────────────────────────────────────────────────────────

    def analyze_gap(self, df: pd.DataFrame) -> dict:
        if len(df) < 2:
            return {"gap_pct": 0.0, "gap_type": "NONE"}
        prev_close  = float(df.iloc[-len(df) // 2]["Close"])  # rough yesterday close
        today_open  = float(df.iloc[0]["Open"])
        gap_pct     = ((today_open - prev_close) / prev_close * 100) if prev_close else 0
        gap_type = "NONE"
        if gap_pct > 0.5:
            gap_type = "GAP_UP"
        elif gap_pct < -0.5:
            gap_type = "GAP_DOWN"
        return {
            "gap_pct":    round(gap_pct, 2),
            "gap_type":   gap_type,
            "prev_close": round(prev_close, 2),
            "today_open": round(today_open, 2),
        }

    # ── Master signal generator ───────────────────────────────────────────────

    def generate_signal(self, df: pd.DataFrame, ticker: str) -> dict:
        """
        Returns a scored dict:
          signal: LONG | SHORT | NEUTRAL
          confidence: 0-95
          entry, stop_loss, target_1, target_2, rr_ratio
          strategy, reasons, risk_level
        """
        if df.empty or len(df) < 20:
            return {"signal": "INSUFFICIENT_DATA", "ticker": ticker}

        df  = self.compute_indicators(df)
        last = df.iloc[-1]
        prev = df.iloc[-2]

        close      = float(last["Close"])
        vwap       = float(last.get("VWAP", close))
        ema9       = float(last.get("EMA9",  close))
        ema21      = float(last.get("EMA21", close))
        ema50      = float(last.get("EMA50", close))
        rsi        = float(last.get("RSI",   50))
        prev_rsi   = float(prev.get("RSI",   50))
        macd       = float(last.get("MACD",       0))
        macd_sig   = float(last.get("MACD_Signal", 0))
        macd_hist  = float(last.get("MACD_Hist",   0))
        atr        = float(last.get("ATR", close * 0.005)) or (close * 0.005)
        vol_ratio  = float(last.get("Volume_Ratio", 1.0))
        prev_ema9  = float(prev.get("EMA9",  ema9))
        prev_ema21 = float(prev.get("EMA21", ema21))
        stoch_k    = float(last.get("Stoch_K", 50))

        orb      = self.compute_opening_range(df)
        gap      = self.analyze_gap(df)
        gap_type = gap.get("gap_type", "NONE")
        gap_pct  = gap.get("gap_pct",  0.0)

        long_score  = 0
        short_score = 0
        long_reasons:  list[str] = []
        short_reasons: list[str] = []
        strategy = "TECHNICAL"

        # ─── 1. VWAP (0-25 pts) ───────────────────────────────────────────
        vwap_diff_pct = (close - vwap) / vwap * 100 if vwap else 0
        if close > vwap * 1.002:
            long_score += 20
            long_reasons.append(
                f"Price {abs(vwap_diff_pct):.1f}% above VWAP (${vwap:.2f}) — bullish institutional bias"
            )
        elif close < vwap * 0.998:
            short_score += 20
            short_reasons.append(
                f"Price {abs(vwap_diff_pct):.1f}% below VWAP (${vwap:.2f}) — bearish institutional bias"
            )
        # VWAP bounce (price near VWAP + momentum in direction)
        near_vwap = abs(close - vwap) / vwap < 0.003 if vwap else False
        if near_vwap and close > float(prev["Close"]):
            long_score += 5
            long_reasons.append(f"Bullish VWAP reclaim at ${vwap:.2f}")
        elif near_vwap and close < float(prev["Close"]):
            short_score += 5
            short_reasons.append(f"Bearish VWAP rejection at ${vwap:.2f}")

        # ─── 2. EMA stack (0-25 pts) ──────────────────────────────────────
        ema_bull = ema9 > ema21 and (ema21 > ema50 * 0.998)
        ema_bear = ema9 < ema21 and (ema21 < ema50 * 1.002)
        if ema_bull and close > ema9:
            long_score += 18
            long_reasons.append(f"Bullish EMA stack: EMA9>{ema9:.2f} > EMA21>{ema21:.2f}")
        elif ema_bear and close < ema9:
            short_score += 18
            short_reasons.append(f"Bearish EMA stack: EMA9<{ema9:.2f} < EMA21<{ema21:.2f}")
        # Fresh EMA9/21 crossover
        if prev_ema9 <= prev_ema21 and ema9 > ema21:
            long_score += 15
            long_reasons.append("Fresh EMA9 cross above EMA21 — momentum turning bullish")
            strategy = "EMA_CROSS"
        elif prev_ema9 >= prev_ema21 and ema9 < ema21:
            short_score += 15
            short_reasons.append("Fresh EMA9 cross below EMA21 — momentum turning bearish")
            strategy = "EMA_CROSS"

        # ─── 3. RSI (0-15 pts) ────────────────────────────────────────────
        if 45 <= rsi <= 65 and rsi > prev_rsi:
            long_score += 15
            long_reasons.append(f"RSI {rsi:.0f} in momentum zone, trending up")
        elif 35 <= rsi <= 55 and rsi < prev_rsi:
            short_score += 15
            short_reasons.append(f"RSI {rsi:.0f} weakening, trending down")
        elif rsi < 30:
            long_score += 10
            long_reasons.append(f"RSI {rsi:.0f} oversold — potential snap-back")
        elif rsi > 70:
            short_score += 10
            short_reasons.append(f"RSI {rsi:.0f} overbought — potential pullback")

        # ─── 4. MACD (0-15 pts) ───────────────────────────────────────────
        if macd > macd_sig and macd_hist > 0:
            long_score += 15
            long_reasons.append(f"MACD positive histogram — bullish momentum confirmed")
        elif macd < macd_sig and macd_hist < 0:
            short_score += 15
            short_reasons.append(f"MACD negative histogram — bearish momentum confirmed")

        # ─── 5. Volume (0-15 pts, added to both) ─────────────────────────
        if vol_ratio > 1.5:
            vol_pts = min(15, int(vol_ratio * 5))
            long_score  += vol_pts
            short_score += vol_pts
            vol_label = f"Volume {vol_ratio:.1f}x above average — institutional participation"
            long_reasons.append(vol_label)
            short_reasons.append(vol_label)

        # ─── 6. ORB (bonus +20) ───────────────────────────────────────────
        if orb.get("breakout") == "LONG":
            long_score += 20
            long_reasons.append(
                f"ORB breakout above ${orb['orb_high']:.2f} — momentum expansion"
            )
            strategy = "ORB"
        elif orb.get("breakout") == "SHORT":
            short_score += 20
            short_reasons.append(
                f"ORB breakdown below ${orb['orb_low']:.2f} — selling pressure"
            )
            strategy = "ORB"

        # ─── 7. Gap & Go (bonus +15) ──────────────────────────────────────
        if gap_type == "GAP_UP" and close > vwap:
            long_score += 15
            long_reasons.append(
                f"Gap up +{gap_pct:.1f}% holding above VWAP — Gap & Go long"
            )
            strategy = "GAP_AND_GO"
        elif gap_type == "GAP_DOWN" and close < vwap:
            short_score += 15
            short_reasons.append(
                f"Gap down {gap_pct:.1f}% with price below VWAP — Gap & Go short"
            )
            strategy = "GAP_AND_GO"

        # ─── Determine direction ──────────────────────────────────────────
        if long_score > short_score and long_score >= 30:
            signal     = "LONG"
            confidence = min(95, long_score)
            reasons    = long_reasons[:4]
        elif short_score > long_score and short_score >= 30:
            signal     = "SHORT"
            confidence = min(95, short_score)
            reasons    = short_reasons[:4]
        else:
            signal     = "NEUTRAL"
            confidence = 0
            reasons    = ["No clear directional bias — wait for confirmation"]

        # ─── Trade setup (ATR-based, sized for hourly holding) ────────────
        if signal == "LONG":
            entry      = close
            stop_loss  = entry - atr
            target_1   = entry + atr * 1.5
            target_2   = entry + atr * 2.5
        elif signal == "SHORT":
            entry      = close
            stop_loss  = entry + atr
            target_1   = entry - atr * 1.5
            target_2   = entry - atr * 2.5
        else:
            entry = stop_loss = close
            target_1 = target_2 = close

        risk_per_share   = abs(entry - stop_loss)
        reward_per_share = abs(target_2 - entry)
        rr_ratio = reward_per_share / risk_per_share if risk_per_share else 0

        atr_pct    = (atr / close) * 100 if close else 0
        risk_level = "LOW" if atr_pct < 0.8 else ("HIGH" if atr_pct > 1.8 else "MEDIUM")

        return {
            "ticker":      ticker,
            "signal":      signal,
            "confidence":  round(confidence),
            "strategy":    strategy,
            "entry":       round(entry, 2),
            "stop_loss":   round(stop_loss, 2),
            "target_1":    round(target_1, 2),
            "target_2":    round(target_2, 2),
            "rr_ratio":    round(rr_ratio, 2),
            "current_price": round(close, 2),
            "vwap":        round(vwap, 2),
            "vwap_signal": "ABOVE" if close > vwap else "BELOW",
            "rsi":         round(rsi, 1),
            "macd":        round(macd, 4),
            "volume_ratio": round(vol_ratio, 2),
            "atr":         round(atr, 2),
            "atr_pct":     round(atr_pct, 2),
            "risk_level":  risk_level,
            "reasons":     reasons,
            "orb":         orb,
            "gap":         gap,
        }

    # ── Position sizing ───────────────────────────────────────────────────────

    def compute_position_size(
        self, capital: float, risk_pct: float, entry: float, stop_loss: float
    ) -> dict:
        if not (capital > 0 and entry > 0 and stop_loss > 0 and entry != stop_loss):
            return {}

        risk_amount   = capital * (risk_pct / 100)
        risk_per_share = abs(entry - stop_loss)
        shares        = risk_amount / risk_per_share
        position_value = shares * entry

        # Half-Kelly approximation (55% win-rate, 1:2 R:R assumption)
        kelly_pct = 0.55 - (0.45 * (risk_per_share / (risk_per_share * 2)))
        half_kelly = max(1.0, min(20.0, kelly_pct * 50))

        # Cap position at half-Kelly allocation so it never exceeds Kelly %
        max_position_value = capital * (half_kelly / 100)
        if position_value > max_position_value:
            shares        = max_position_value / entry
            position_value = shares * entry

        return {
            "shares":           round(shares),
            "position_value":   round(position_value, 2),
            "risk_amount":      round(risk_amount, 2),
            "risk_per_share":   round(risk_per_share, 2),
            "risk_pct":         risk_pct,
            "position_pct":     round((position_value / capital) * 100, 1),
            "kelly_pct":        round(half_kelly, 1),
        }
