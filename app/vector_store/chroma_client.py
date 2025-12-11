# app/vector_store/chroma_client.py

from typing import Any, Dict, List

from chromadb.api.models import Collection

from app.config import (
    logger,
    settings,
    get_chroma_collection,
    embed_texts,
)


# ---------------------------------------------------------------------
# INIT / COLLECTION ACCESS
# ---------------------------------------------------------------------


def init_vector_store() -> Collection:
    """
    Initialize (or retrieve) the Chroma collection used for GraphRAG.
    """
    return get_chroma_collection()


def _ensure_collection() -> Collection:
    """
    Internal helper to always get the main collection.
    """
    return get_chroma_collection()


# ---------------------------------------------------------------------
# INDEXING CHUNKS
# ---------------------------------------------------------------------


def index_chunks(collection: Collection, chunks: List[Dict[str, Any]]) -> None:
    """
    Index a list of chunks into Chroma.

    For now, we use dummy embeddings (zero vectors) of length settings.EMBEDDING_DIM
    to avoid LLM embedding cost during ingestion. At query time, we will generate
    real embeddings for the *query* and perform vector search over these stored
    vectors (dimension must still match).
    """
    if not chunks:
        logger.info("No chunks provided to index_chunks; skipping.")
        return

    ids: List[str] = []
    docs: List[str] = []
    metadatas: List[Dict[str, Any]] = []

    for i, ch in enumerate(chunks):
        chunk_id = str(ch.get("id", f"chunk-{i}"))
        text = ch.get("text", "") or ""
        metadata = ch.get("metadata", {}) or {}

        if not isinstance(metadata, dict):
            metadata = {"metadata": str(metadata)}

        ids.append(chunk_id)
        docs.append(text)
        metadatas.append(metadata)

    # Dummy embeddings (all zeros) but with correct dimension
    embedding_dim = settings.EMBEDDING_DIM
    embeddings: List[List[float]] = [
        [0.0] * embedding_dim for _ in ids
    ]

    logger.info(
        f"Indexing {len(ids)} chunks into Chroma (dummy embeddings, dim={embedding_dim})"
    )

    collection.add(
        ids=ids,
        documents=docs,
        metadatas=metadatas,
        embeddings=embeddings,
    )

    logger.info("Vector indexing complete")


# ---------------------------------------------------------------------
# VECTOR SEARCH
# ---------------------------------------------------------------------


async def search_chunks(query: str, top_k: int = 5) -> List[Dict[str, Any]]:
    """
    Run a vector search over Chroma for the given query text.

    - Uses embed_texts() from app.config (OpenAI or Gemini depending on settings)
    - Returns a list of hits: [{id, text, metadata, score}, ...]
    """
    collection = _ensure_collection()
    logger.info(
        f"Running vector search for query: {query!r} (top_k={top_k})"
    )

    # Generate query embedding via provider (OpenAI or Gemini)
    embedding_list = await embed_texts([query])
    if not embedding_list:
        logger.error("Embedding generation returned empty list; falling back to zeros.")
        query_embedding = [0.0] * settings.EMBEDDING_DIM
    else:
        query_embedding = embedding_list[0]

    # Chroma query
    res = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
    )

    ids_lists = res.get("ids", [[]])
    docs_lists = res.get("documents", [[]])
    metas_lists = res.get("metadatas", [[]])
    dists_lists = res.get("distances", [[]])

    ids = ids_lists[0] if ids_lists else []
    docs = docs_lists[0] if docs_lists else []
    metas = metas_lists[0] if metas_lists else []
    dists = dists_lists[0] if dists_lists else []

    hits: List[Dict[str, Any]] = []
    for idx, cid in enumerate(ids):
        hits.append(
            {
                "id": cid,
                "text": docs[idx] if idx < len(docs) else "",
                "metadata": metas[idx] if idx < len(metas) else {},
                "score": dists[idx] if idx < len(dists) else None,
            }
        )

    logger.info(f"Vector search returned {len(hits)} chunks.")
    return hits
