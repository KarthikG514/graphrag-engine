"""
Run end-to-end ingestion for GraphRAG:

1. Load and chunk documents from data/raw/
2. (Inside pipeline) index chunks into Chroma / build KG, etc.

Usage (from project root):
    python scripts/ingest_docs.py
"""

import sys
from pathlib import Path

# Ensure project root is on sys.path (so `import app...` works)
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from app.config import logger
from app.ingestion.pipeline import ingest_documents


def main() -> None:
    """Thin wrapper around app.ingestion.pipeline.ingest_documents()."""
    data_dir = PROJECT_ROOT / "data" / "raw"
    if not data_dir.exists():
        logger.error(f"Input directory does not exist: {data_dir}")
        raise SystemExit(1)

    logger.info(f"Starting ingestion from: {data_dir}")

    result = ingest_documents(str(data_dir))

    # Support different return styles:
    # 1) (num_docs: int, num_chunks: int)
    # 2) (docs: list, chunks: list)
    # 3) {"docs": [...], "chunks": [...]}
    num_docs = None
    num_chunks = None

    # Case 1 / 2: tuple
    if isinstance(result, tuple) and len(result) == 2:
        a, b = result
        if isinstance(a, int) and isinstance(b, int):
            # (num_docs, num_chunks)
            num_docs, num_chunks = a, b
        else:
            # (docs, chunks)
            num_docs = len(a)
            num_chunks = len(b)

    # Case 3: dict style
    elif isinstance(result, dict):
        docs = result.get("docs", [])
        chunks = result.get("chunks", [])
        num_docs = len(docs)
        num_chunks = len(chunks)

    else:
        logger.warning(f"Unexpected ingest_documents() return type: {type(result)}")
        num_docs = num_docs or 0
        num_chunks = num_chunks or 0

    logger.info(
        f"Ingestion pipeline finished successfully. "
        f"Docs: {num_docs} | Chunks: {num_chunks}"
    )


if __name__ == "__main__":
    main()
