"""
RAG pipeline: ChromaDB vector store + LLM reasoning.
Uses Ollama locally, Claude in production.
"""

from pathlib import Path
from config import settings

CHROMA_DIR = str(Path(__file__).parent.parent.parent / "chromadb")
EMBED_MODEL = "sentence-transformers/all-MiniLM-L6-v2"

QUANT_PROMPT = """\
You are AlphaAI, an elite quantitative analyst.

## Retrieved Documents:
{context}

## Live Market Data:
{market_data}

## ML Model Prediction:
{ml_prediction}

## Question:
{question}

Provide a precise, data-driven answer with:
- Specific price levels (support, resistance, targets)
- Probability estimates and time horizons
- Key risk factors
- Actionable recommendation

Answer:"""


class RAGChain:
    def __init__(self):
        self._vectorstore = None
        self._llm = None

    def _get_vectorstore(self):
        if self._vectorstore is None:
            from chromadb import PersistentClient
            from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction
            client = PersistentClient(path=CHROMA_DIR)
            ef = SentenceTransformerEmbeddingFunction(model_name=EMBED_MODEL)
            self._vectorstore = client.get_or_create_collection("financial_docs", embedding_function=ef)
        return self._vectorstore

    def document_count(self) -> int:
        try:
            return self._get_vectorstore().count()
        except Exception:
            return 0

    async def query(self, question: str, ticker: str = "", market_data: dict = {}, ml_prediction: dict = {}) -> dict:
        store = self._get_vectorstore()
        query_text = f"{ticker} {question}" if ticker else question

        try:
            results = store.query(query_texts=[query_text], n_results=5)
            docs = results["documents"][0] if results["documents"] else []
            context = "\n\n".join(docs) if docs else "No relevant documents found."
        except Exception:
            context = "Vector store not yet populated. Run rag-knowledge-base/ingest.py first."

        prompt = QUANT_PROMPT.format(
            context=context,
            market_data=str(market_data) if market_data else "N/A",
            ml_prediction=str(ml_prediction) if ml_prediction else "N/A",
            question=question,
        )

        from services.claude_service import LLMService
        llm = LLMService()
        answer = await llm.chat(prompt)

        return {
            "answer": answer,
            "sources": results.get("metadatas", [[]])[0] if "results" in dir() else [],
        }
