from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Literal, Optional
from services.backtest_service import BacktestService

router = APIRouter()
backtest_svc = BacktestService()


class BacktestRequest(BaseModel):
    ticker: str
    strategy: Literal["ensemble_signal", "ma_crossover", "rsi_mean_revert", "macd_momentum"]
    start_date: str          # YYYY-MM-DD
    end_date: str
    initial_capital: float = 100_000.0
    position_size: float = 0.1   # fraction of capital per trade
    stop_loss_pct: Optional[float] = 0.05
    take_profit_pct: Optional[float] = 0.15


@router.post("/run")
async def run_backtest(req: BacktestRequest):
    """Run a historical strategy backtest and return equity curve + metrics."""
    try:
        result = await backtest_svc.run(req)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/strategies")
async def list_strategies():
    return [
        {"id": "ensemble_signal",   "name": "AlphaAI Ensemble",       "description": "Uses the full ML+sentiment ensemble signal"},
        {"id": "ma_crossover",      "name": "MA Crossover (20/50)",    "description": "Golden cross / death cross strategy"},
        {"id": "rsi_mean_revert",   "name": "RSI Mean Reversion",      "description": "Buy oversold (<30), sell overbought (>70)"},
        {"id": "macd_momentum",     "name": "MACD Momentum",           "description": "MACD line cross above signal line"},
    ]
