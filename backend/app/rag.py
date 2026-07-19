"""
Retrieval-Augmented Generation pipeline.

Ingests standards documents (NUC BMAS, ABET, UNESCO, Bologna Process, etc.),
chunks and embeds them, stores vectors in Qdrant, and retrieves the most
relevant passages to ground curriculum generation and review in real source
material -- this is what makes generation outputs explainable and citable
rather than free-floating LLM claims.
"""
import io
import uuid
from typing import List, Tuple

from pypdf import PdfReader
from docx import Document as DocxDocument
from qdrant_client import QdrantClient
from qdrant_client.http import models as qmodels
from sentence_transformers import SentenceTransformer

from app.config import settings

_embedder: SentenceTransformer | None = None
_qdrant: QdrantClient | None = None


def get_embedder() -> SentenceTransformer:
    global _embedder
    if _embedder is None:
        _embedder = SentenceTransformer(settings.EMBEDDING_MODEL)
    return _embedder


def get_qdrant() -> QdrantClient:
    global _qdrant
    if _qdrant is None:
        _qdrant = QdrantClient(host=settings.QDRANT_HOST, port=settings.QDRANT_PORT)
        _ensure_collection(_qdrant)
    return _qdrant


def _ensure_collection(client: QdrantClient):
    collections = [c.name for c in client.get_collections().collections]
    if settings.QDRANT_COLLECTION not in collections:
        client.create_collection(
            collection_name=settings.QDRANT_COLLECTION,
            vectors_config=qmodels.VectorParams(
                size=settings.EMBEDDING_DIM, distance=qmodels.Distance.COSINE
            ),
        )


def extract_text(filename: str, raw_bytes: bytes) -> str:
    """Extract plain text from an uploaded standards document (pdf, docx, txt)."""
    lower = filename.lower()
    if lower.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(raw_bytes))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    if lower.endswith(".docx"):
        doc = DocxDocument(io.BytesIO(raw_bytes))
        return "\n".join(p.text for p in doc.paragraphs)
    # fall back: treat as plain text (txt, html, csv, json, xml, md)
    return raw_bytes.decode("utf-8", errors="ignore")


def chunk_text(text: str, chunk_size: int = 900, overlap: int = 150) -> List[str]:
    """Simple sliding-window chunker over whitespace-normalized text."""
    words = text.split()
    if not words:
        return []
    chunks = []
    step = max(chunk_size - overlap, 1)
    for start in range(0, len(words), step):
        chunk_words = words[start:start + chunk_size]
        if not chunk_words:
            continue
        chunks.append(" ".join(chunk_words))
        if start + chunk_size >= len(words):
            break
    return chunks


def index_document_chunks(
    document_id: str, framework: str, title: str, chunks: List[str]
) -> List[Tuple[str, int, str]]:
    """Embed and upsert chunks into Qdrant. Returns (point_id, chunk_index, text) tuples
    for the caller to persist as DocumentChunk rows."""
    if not chunks:
        return []
    embedder = get_embedder()
    client = get_qdrant()
    vectors = embedder.encode(chunks, show_progress_bar=False).tolist()

    points = []
    results = []
    for idx, (chunk, vector) in enumerate(zip(chunks, vectors)):
        point_id = str(uuid.uuid4())
        points.append(
            qmodels.PointStruct(
                id=point_id,
                vector=vector,
                payload={
                    "document_id": document_id,
                    "framework": framework,
                    "title": title,
                    "chunk_index": idx,
                    "text": chunk,
                },
            )
        )
        results.append((point_id, idx, chunk))

    client.upsert(collection_name=settings.QDRANT_COLLECTION, points=points)
    return results


def retrieve(query: str, top_k: int | None = None, frameworks: List[str] | None = None) -> List[dict]:
    """Retrieve the most relevant standards passages for a generation/review query.
    Optionally filtered to specific frameworks (e.g. ["NUC BMAS", "ABET"])."""
    embedder = get_embedder()
    client = get_qdrant()
    vector = embedder.encode([query])[0].tolist()

    query_filter = None
    if frameworks:
        query_filter = qmodels.Filter(
            should=[
                qmodels.FieldCondition(key="framework", match=qmodels.MatchValue(value=fw))
                for fw in frameworks
            ]
        )

    hits = client.search(
        collection_name=settings.QDRANT_COLLECTION,
        query_vector=vector,
        limit=top_k or settings.RAG_TOP_K,
        query_filter=query_filter,
    )
    return [
        {
            "text": h.payload.get("text", ""),
            "framework": h.payload.get("framework", ""),
            "title": h.payload.get("title", ""),
            "score": h.score,
        }
        for h in hits
    ]
