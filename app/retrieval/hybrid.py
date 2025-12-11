# app/retrieval/hybrid.py

"""
Hybrid retrieval (vector + graph) for the GraphRAG engine.

Responsibilities:
- Extract entity-like tokens from the query
- Run vector search over Chroma
- Run graph patterns over Neo4j
- Merge everything into a RetrievalResult
"""

from typing import List
import asyncio

from app.config import logger, tokenize, dedupe
from app.models import (
    Chunk,
    Entity,
    GraphPath,
    RetrievalResult,
    HybridConfig,
)
from app.vector_store.chroma_client import search_chunks
from app.retrieval.graph_patterns import (
    entity_neighborhood,
    relation_between_entities,
    topic_subgraph,
)


# -----------------------------------------------------------------------------
# Query Entity Extraction (simple, works without LLM)
# -----------------------------------------------------------------------------

def extract_query_entities(query: str, max_entities: int = 3) -> List[str]:
    """
    Very simple entity guesser from the query text.

    This does NOT require any LLM. It:
    - tokenizes the query
    - filters to tokens with length >= 3
    - deduplicates while preserving order

    Later, you can upgrade this to an LLM-based extractor if you want.

    Args:
        query: Input user query.
        max_entities: Max number of entity candidates to return.

    Returns:
        A list of candidate entity names.
    """
    tokens = tokenize(query)
    # Keep "meaningful" tokens only (you can tune this)
    candidates = [t for t in tokens if len(t) >= 3]

    # Deduplicate while preserving order
    seen = set()
    entities: List[str] = []
    for t in candidates:
        if t not in seen:
            seen.add(t)
            entities.append(t)
        if len(entities) >= max_entities:
            break

    logger.info(f"extract_query_entities: {entities} from query={query!r}")
    return entities


# -----------------------------------------------------------------------------
# Hybrid Retrieval
# -----------------------------------------------------------------------------

def hybrid_retrieve(query: str, config: HybridConfig) -> RetrievalResult:
    """
    Perform hybrid retrieval combining:
    - Vector search from Chroma
    - Graph patterns from Neo4j

    Args:
        query: Natural language query.
        config: HybridConfig with knobs for vector + graph usage.

    Returns:
        RetrievalResult with chunks, entities, graph_paths, and scores.
    """

    logger.info(
        f"Hybrid retrieval started for query={query!r} "
        f"with config={config.dict()}"
    )

    # -------------------------------------------------------------------------
    # 1) Vector retrieval
    # -------------------------------------------------------------------------
    vector_chunks: List[Chunk] = []
    if config.use_vector:
        try:
            # search_chunks is async, so we need to run it
            vector_hits = asyncio.run(search_chunks(query, top_k=config.top_k))
            # Convert dict hits to Chunk objects
            for hit in vector_hits:
                chunk = Chunk(
                    id=hit.get("id", ""),
                    doc_id=hit.get("metadata", {}).get("doc_id", ""),
                    text=hit.get("text", ""),
                    order=hit.get("metadata", {}).get("order", 0),
                    embedding=None,  # Not needed for retrieval result
                )
                vector_chunks.append(chunk)
        except Exception as exc:
            logger.error(f"Vector search failed: {exc}", exc_info=True)
            vector_chunks = []

    # -------------------------------------------------------------------------
    # 2) Graph retrieval
    # -------------------------------------------------------------------------
    all_graph_entities: List[Entity] = []
    all_graph_paths: List[GraphPath] = []

    if config.use_graph:
        # Step 2a: Get entity candidates from query
        query_entities: List[str] = []
        if config.use_entities:
            query_entities = extract_query_entities(query)
        else:
            query_entities = []

        # Step 2b: For each entity candidate, fetch neighborhood
        for name in query_entities:
            try:
                ents, paths = entity_neighborhood(
                    entity_name=name,
                    depth=config.depth,
                    max_paths=20,
                )
                all_graph_entities.extend(ents)
                all_graph_paths.extend(paths)
            except Exception as exc:
                logger.error(
                    f"Graph neighborhood retrieval failed for entity={name!r}: {exc}"
                )

        # Optional: If query looks like "how is A related to B", you can
        #           later detect that pattern and call relation_between_entities()
        #           here. For now we keep it simple.

    # -------------------------------------------------------------------------
    # 3) Deduplicate and merge
    # -------------------------------------------------------------------------

    # Deduplicate chunks by id
    merged_chunks: List[Chunk] = dedupe(
        vector_chunks,
        key_fn=lambda c: c.id,
    )

    # Deduplicate entities by (name, type)
    merged_entities: List[Entity] = dedupe(
        all_graph_entities,
        key_fn=lambda e: (e.name, e.type),
    )

    # Graph paths: we usually keep as-is; if needed, you can dedupe by
    # (tuple(nodes), tuple(rel_types))
    merged_paths: List[GraphPath] = all_graph_paths

    scores = {
        "vector_chunk_count": float(len(merged_chunks)),
        "graph_path_count": float(len(merged_paths)),
        "graph_entity_count": float(len(merged_entities)),
    }

    logger.info(
        f"Hybrid retrieval complete: {len(merged_chunks)} chunks, "
        f"{len(merged_entities)} entities, {len(merged_paths)} paths"
    )

    return RetrievalResult(
        chunks=merged_chunks,
        entities=merged_entities,
        graph_paths=merged_paths,
        scores=scores,
    )
