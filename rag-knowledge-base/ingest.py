"""
Ingest PDF/text documents into ChromaDB for RAG.
Usage:
    cd rag-knowledge-base
    python ingest.py --dir ./annual-reports
    python ingest.py --dir ./market-research
    python ingest.py --dir ./financial-textbooks
"""

import argparse
import hashlib
import sys
from pathlib import Path

CHROMA_DIR = str(Path(__file__).parent.parent / "backend" / "chromadb")
EMBED_MODEL = "sentence-transformers/all-MiniLM-L6-v2"
CHUNK_SIZE  = 512
CHUNK_OVERLAP = 64


def chunk_text(text: str, size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    words = text.split()
    chunks = []
    for i in range(0, len(words), size - overlap):
        chunk = " ".join(words[i: i + size])
        if chunk:
            chunks.append(chunk)
    return chunks


def extract_text(path: Path) -> str:
    suffix = path.suffix.lower()
    if suffix == ".pdf":
        try:
            import pypdf
            reader = pypdf.PdfReader(str(path))
            return "\n".join(p.extract_text() or "" for p in reader.pages)
        except ImportError:
            print("pypdf not installed. pip install pypdf")
            return ""
    elif suffix in {".txt", ".md"}:
        return path.read_text(encoding="utf-8", errors="ignore")
    return ""


def ingest_directory(directory: str):
    from chromadb import PersistentClient
    from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction

    client = PersistentClient(path=CHROMA_DIR)
    ef     = SentenceTransformerEmbeddingFunction(model_name=EMBED_MODEL)
    coll   = client.get_or_create_collection("financial_docs", embedding_function=ef)

    dir_path = Path(directory)
    files = list(dir_path.glob("**/*.pdf")) + list(dir_path.glob("**/*.txt")) + list(dir_path.glob("**/*.md"))

    if not files:
        print(f"No supported files found in {directory}")
        return

    total_chunks = 0
    for file in files:
        print(f"Processing: {file.name}…")
        text = extract_text(file)
        if not text.strip():
            print(f"  No text extracted — skip.")
            continue

        chunks = chunk_text(text)
        ids = [hashlib.md5(f"{file.name}:{i}:{c[:50]}".encode()).hexdigest() for i, c in enumerate(chunks)]
        metas = [{"source": file.name, "chunk": i} for i in range(len(chunks))]

        coll.upsert(documents=chunks, ids=ids, metadatas=metas)
        total_chunks += len(chunks)
        print(f"  {len(chunks)} chunks ingested.")

    print(f"\nDone. {total_chunks} total chunks in ChromaDB at: {CHROMA_DIR}")
    print(f"Total documents in collection: {coll.count()}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--dir", required=True, help="Directory containing PDFs/text files")
    args = parser.parse_args()
    ingest_directory(args.dir)
