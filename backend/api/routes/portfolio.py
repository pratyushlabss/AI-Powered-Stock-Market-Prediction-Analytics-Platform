from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
from services.portfolio_service import PortfolioService

router = APIRouter()
portfolio_svc = PortfolioService()


class Holding(BaseModel):
    ticker: str
    quantity: float
    avg_cost: float
    currency: str = "USD"


class PortfolioRequest(BaseModel):
    holdings: List[Holding]


@router.post("/analyze")
async def analyze_portfolio(req: PortfolioRequest):
    """Full portfolio analysis: P&L, risk metrics, allocation."""
    try:
        result = await portfolio_svc.analyze(req.holdings)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/optimize")
async def optimize_portfolio(req: PortfolioRequest):
    """Mean-variance optimization — returns optimal allocation weights."""
    try:
        result = await portfolio_svc.optimize(req.holdings)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/risk")
async def portfolio_risk(req: PortfolioRequest):
    """VaR (95%, 99%), CVaR, Sharpe ratio, Beta, max drawdown."""
    try:
        result = await portfolio_svc.compute_risk(req.holdings)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
