from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from ml.rag.rag_chain import RAGChain

router = APIRouter()
rag_chain = RAGChain()


class RAGQuery(BaseModel):
    question: str
    ticker: Optional[str] = None
    market_data: Optional[dict] = None
    ml_prediction: Optional[dict] = None


@router.post("/query")
async def rag_query(req: RAGQuery):
    """Answer a financial question using RAG over ingested documents."""
    try:
        result = await rag_chain.query(
            question=req.question,
            ticker=req.ticker,
            market_data=req.market_data or {},
            ml_prediction=req.ml_prediction or {},
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/status")
async def rag_status():
    """Returns how many documents are in the vector store."""
    count = rag_chain.document_count()
    return {"documents_indexed": count, "ready": count > 0}
