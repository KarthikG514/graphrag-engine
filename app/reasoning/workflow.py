# app/reasoning/workflow.py

"""
Reasoning workflow for the GraphRAG engine.

This module:
- Executes a QueryPlan
- Calls hybrid retrieval (vector + graph)
- Produces a ReasoningState with all retrieved evidence

Answer generation (natural language final answer) will be handled
in app/reasoning/answer.py.
"""

from typing import Optional
import asyncio

from app.config import logger
from app.models import (
    QueryPlan,
    ReasoningState,
    HybridConfig,
    RetrievalResult,
)
from app.retrieval.hybrid import hybrid_retrieve


def _config_from_plan(plan: QueryPlan, top_k: int = 5) -> HybridConfig:
    """
    Translate a QueryPlan into a HybridConfig for retrieval.

    Simple mapping:
    - strategy = vector_only → use_vector=True, use_graph=False
    - strategy = graph_only  → use_vector=False, use_graph=True
    - strategy = hybrid      → both True

    Args:
        plan: QueryPlan instance.
        top_k: Number of chunks to retrieve via vector search.

    Returns:
        HybridConfig model instance.
    """
    strategy = plan.retrieval_strategy

    use_vector = True
    use_graph = True

    if strategy == "vector_only":
        use_vector = True
        use_graph = False
    elif strategy == "graph_only":
        use_vector = False
        use_graph = True
    elif strategy == "hybrid":
        use_vector = True
        use_graph = True
    else:
        # Fallback to hybrid
        use_vector = True
        use_graph = True

    cfg = HybridConfig(
        use_vector=use_vector,
        use_graph=use_graph,
        use_entities=True,
        depth=plan.max_hops,
        top_k=top_k,
        keyword_weight=0.5,
        entity_weight=0.5,
    )

    logger.info(
        f"HybridConfig from plan: strategy={strategy}, "
        f"use_vector={cfg.use_vector}, use_graph={cfg.use_graph}, "
        f"depth={cfg.depth}, top_k={cfg.top_k}"
    )
    return cfg


def execute_plan(
    plan: QueryPlan,
    top_k: int = 5,
) -> ReasoningState:
    """
    Execute the given QueryPlan:
    - Build HybridConfig from the plan
    - Run hybrid_retrieve() to gather chunks, entities, graph paths
    - Populate a ReasoningState with all retrieved evidence

    Args:
        plan: QueryPlan produced by app/planner/query_planner.py
        top_k: Number of chunks for vector retrieval.

    Returns:
        ReasoningState with evidence attached.
    """
    logger.info(f"Executing plan for query={plan.query!r}")

    cfg = _config_from_plan(plan, top_k=top_k)

    # Run hybrid retrieval
    retrieval: RetrievalResult = hybrid_retrieve(plan.query, cfg)

    # Build reasoning state
    state = ReasoningState(
        query=plan.query,
        plan=plan,
        retrieved_chunks=retrieval.chunks,
        retrieved_entities=retrieval.entities,
        graph_paths=retrieval.graph_paths,
        intermediate_answers=[],
        confidence_score=0.0,  # will be updated by answer generation
    )

    logger.info(
        f"execute_plan: got {len(state.retrieved_chunks)} chunks, "
        f"{len(state.retrieved_entities)} entities, "
        f"{len(state.graph_paths)} paths"
    )

    return state
