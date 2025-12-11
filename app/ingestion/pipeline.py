# app/ingestion/pipeline.py

"""
Ingestion pipeline for GraphRAG.

- Loads raw documents from data/raw
- Extracts text
- Chunks into smaller pieces
- Indexes chunks into the vector store (Chroma)

NOTE: This version uses dummy embeddings (all zeros) so it runs without
calling any external embedding API. We'll replace with real embeddings later.
"""

import os
import asyncio
from pathlib import Path
from typing import List, Tuple

from app.config import logger, settings
from app.models import RawDocument, Chunk
from app.config import get_vector_store
from app.ingestion.entity_extraction import EntityExtractor
from app.kg.kg_builder import build_kg

try:
    from pypdf import PdfReader
except ImportError:
    PdfReader = None
    # PDF support will be skipped if pypdf is not installed


# ---------------------------------------------------------------------------
# File discovery & text extraction
# ---------------------------------------------------------------------------

def all_files(input_dir: Path) -> List[Path]:
    """
    Walk the given directory and return all .md, .txt, and .pdf files.

    Args:
        input_dir: Root directory to search.

    Returns:
        List of file paths.
    """
    paths: List[Path] = []
    for root, _, files in os.walk(input_dir):
        for f in files:
            lower = f.lower()
            if lower.endswith((".md", ".txt", ".pdf")):
                paths.append(Path(root) / f)
    return paths


def extract_text(path: Path) -> str:
    """
    Extract text from a file path.

    - .md / .txt: read as UTF-8
    - .pdf: use pypdf if available

    Args:
        path: File path.

    Returns:
        Extracted text (empty string on error).
    """
    suffix = path.suffix.lower()

    if suffix in [".md", ".txt"]:
        try:
            return path.read_text(encoding="utf-8", errors="ignore")
        except Exception as e:
            logger.error(f"Failed to read text file {path}: {e}")
            return ""

    if suffix == ".pdf":
        if PdfReader is None:
            logger.warning(f"pypdf not installed; skipping PDF: {path}")
            return ""
        try:
            reader = PdfReader(str(path))
            texts = []
            for page in reader.pages:
                page_text = page.extract_text() or ""
                texts.append(page_text)
            return "\n".join(texts)
        except Exception as e:
            logger.error(f"Failed to extract PDF {path}: {e}")
            return ""

    # Unknown extension
    logger.warning(f"Unsupported file type (skipping): {path}")
    return ""


# ---------------------------------------------------------------------------
# Chunking
# ---------------------------------------------------------------------------

def _split_text_into_chunks(
    text: str,
    chunk_size: int,
    overlap: int
) -> List[str]:
    """
    Very simple word-based chunking.

    Args:
        text: Full document text.
        chunk_size: Rough number of words per chunk.
        overlap: Number of words of overlap between chunks.

    Returns:
        List of chunk text strings.
    """
    words = text.split()
    if not words:
        return []

    chunks: List[str] = []
    start = 0
    n = len(words)

    while start < n:
        end = start + chunk_size
        chunk_words = words[start:end]
        chunks.append(" ".join(chunk_words))
        # move start forward with overlap
        start = end - overlap
        if start < 0:
            start = 0

    return chunks


def chunk_documents(
    docs: List[RawDocument],
    chunk_size: int,
    overlap: int
) -> List[Chunk]:
    """
    Convert RawDocuments into smaller Chunk objects.

    Args:
        docs: List of RawDocument.
        chunk_size: Rough words per chunk.
        overlap: Overlap in words between chunks.

    Returns:
        List of Chunk objects.
    """
    all_chunks: List[Chunk] = []

    for doc in docs:
        pieces = _split_text_into_chunks(doc.text, chunk_size, overlap)
        for i, piece in enumerate(pieces):
            chunk = Chunk(
                doc_id=doc.id,
                text=piece,
                order=i,
                # character positions are not tracked in this simple version
                start_char=0,
                end_char=0,
                embedding=None,  # will be filled when we add real embeddings
            )
            all_chunks.append(chunk)

    logger.info(f"Created {len(all_chunks)} chunks from {len(docs)} documents")
    return all_chunks


# ---------------------------------------------------------------------------
# Vector store indexing
# ---------------------------------------------------------------------------

def _build_dummy_embeddings(num: int, dim: int) -> List[List[float]]:
    """
    Build a list of dummy embedding vectors (all zeros).

    This lets us store vectors in Chroma without calling a real embedding API.
    We'll replace with real embeddings later.

    Args:
        num: Number of vectors.
        dim: Dimension of each vector.

    Returns:
        num x dim list of floats.
    """
    return [[0.0] * dim for _ in range(num)]


def index_chunks_in_vector_store(chunks: List[Chunk]) -> None:
    """
    Add chunks to the Chroma vector store.

    For now, uses dummy embeddings (zeros). Replace with real embeddings
    once your EmbeddingService is wired up.

    Args:
        chunks: List of Chunk objects.
    """
    if not chunks:
        logger.warning("No chunks to index in vector store")
        return

    collection = get_vector_store()
    if collection is None:
        logger.error("Vector store (Chroma collection) is None; cannot index chunks")
        return

    ids = [c.id for c in chunks]
    texts = [c.text for c in chunks]
    metadatas = [
        {
            "doc_id": c.doc_id,
            "order": c.order,
        }
        for c in chunks
    ]

    # Dummy embeddings — replace with real embeddings later
    embeddings = _build_dummy_embeddings(len(chunks), settings.EMBEDDING_DIM)

    logger.info(f"Indexing {len(chunks)} chunks into Chroma (dummy embeddings)")
    collection.add(
        ids=ids,
        documents=texts,
        metadatas=metadatas,
        embeddings=embeddings,
    )
    logger.info("Vector indexing complete")


# ---------------------------------------------------------------------------
# Top-level pipeline
# ---------------------------------------------------------------------------

def load_raw_documents(input_dir: Path) -> List[RawDocument]:
    """
    Load all supported files from input_dir into RawDocument models.

    Args:
        input_dir: Directory containing .md/.txt/.pdf files.

    Returns:
        List of RawDocument.
    """
    paths = all_files(input_dir)
    logger.info(f"Found {len(paths)} raw files under {input_dir}")

    documents: List[RawDocument] = []
    for path in paths:
        text = extract_text(path)
        if not text.strip():
            logger.warning(f"Empty or unreadable file, skipping: {path}")
            continue

        doc = RawDocument(
            filename=path.name,
            text=text,
            source_path=str(path),
        )
        documents.append(doc)

    logger.info(f"Loaded {len(documents)} RawDocument objects")
    return documents


def ingest_documents(input_dir: str | Path = "data/raw") -> Tuple[int, int]:
    """
    Main ingestion entrypoint used by scripts/ingest_docs.py.

    Steps:
      1. Load RawDocument objects from input_dir
      2. Chunk them into Chunk objects
      3. Extract entities and relations from chunks (optional, can be slow)
      4. Index chunks into the Chroma vector store
      5. Build knowledge graph in Neo4j (if entities/relations extracted)

    Args:
        input_dir: Directory with raw files.

    Returns:
        Tuple of (num_documents, num_chunks)
    """
    input_path = Path(input_dir).resolve()
    if not input_path.exists():
        logger.error(f"Ingestion input dir does not exist: {input_path}")
        return 0, 0

    logger.info(f"Starting ingestion from: {input_path}")

    # 1) Load docs
    docs = load_raw_documents(input_path)
    if not docs:
        logger.warning("No documents loaded")
        return 0, 0

    # 2) Chunk
    chunks = chunk_documents(
        docs,
        chunk_size=settings.DEFAULT_CHUNK_SIZE,
        overlap=settings.DEFAULT_CHUNK_OVERLAP,
    )
    if not chunks:
        logger.warning("No chunks created")
        return len(docs), 0

    # 3) Index in vector store
    index_chunks_in_vector_store(chunks)

    # 4) Extract entities and relations (optional - can be slow)
    # Skip if Neo4j is not available or if you want faster ingestion
    try:
        logger.info("Extracting entities and relations from chunks...")
        extractor = EntityExtractor()
        entities, relations = asyncio.run(extractor.extract_from_chunks(chunks))
        
        if entities or relations:
            logger.info(f"Extracted {len(entities)} entities and {len(relations)} relations")
            # 5) Build knowledge graph
            build_kg(entities, relations, chunks)
        else:
            logger.info("No entities/relations extracted, skipping KG build")
    except Exception as e:
        logger.warning(f"Entity extraction/KG build failed (continuing anyway): {e}", exc_info=True)

    logger.info(
        f"Ingestion complete: {len(docs)} documents -> {len(chunks)} chunks"
    )
    return len(docs), len(chunks)
