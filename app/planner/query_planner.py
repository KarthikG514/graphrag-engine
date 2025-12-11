# app/planner/query_planner.py

"""
Query planner for the GraphRAG engine.

This module converts a natural language query into a QueryPlan:
- Classifies query type (factoid / relation / multi-hop / analytic)
- Chooses retrieval strategy (vector_only / graph_only / hybrid)
- Optionally records high-level reasoning steps (for traceability)

NOTE:
- Current implementation is heuristic (rule-based) so it works
  WITHOUT any LLM integration.
- Later you can upgrade this to use llm_call() for smarter planning.
"""

from typing import List

from app.config import logger, tokenize
from app.models import QueryPlan, QueryPlanType


# -----------------------------------------------------------------------------
# Heuristic classification helpers
# -----------------------------------------------------------------------------

def _classify_query_type(query: str) -> QueryPlanType:
    """
    Classify the query into one of the QueryPlanType enum values
    using simple keyword / pattern heuristics.

    Args:
        query: User query string.

    Returns:
        QueryPlanType enum value.
    """
    q_lower = query.lower()

    # Relation / multi-hop style clues
    if "how are" in q_lower and "related" in q_lower:
        return QueryPlanType.RELATION
    if "relationship between" in q_lower:
        return QueryPlanType.RELATION
    if "connects" in q_lower or "connection between" in q_lower:
        return QueryPlanType.MULTI_HOP
    if "path between" in q_lower:
        return QueryPlanType.MULTI_HOP

    # Analytic / summarization
    if any(word in q_lower for word in ["compare", "contrast", "advantages", "disadvantages", "summary", "summarize", "analyze", "analysis"]):
        return QueryPlanType.ANALYTIC

    # Factoid: who/what/when/where style
    if q_lower.startswith(("who ", "what ", "when ", "where ", "which ")):
        return QueryPlanType.FACTOID

    # Default fallback
    return QueryPlanType.FACTOID


def _extract_candidate_entities(query: str, max_entities: int = 4) -> List[str]:
    """
    Very simple entity extractor from tokens:
    - Uses tokenize() from app.config
    - Keeps tokens with length >= 3
    - Returns first N unique tokens

    Args:
        query: Input query.
        max_entities: Maximum entities to return.

    Returns:
        List of candidate entity strings.
    """
    tokens = tokenize(query)
    entities: List[str] = []
    seen = set()

    for t in tokens:
        if len(t) < 3:
            continue
        if t in seen:
            continue
        seen.add(t)
        entities.append(t)
        if len(entities) >= max_entities:
            break

    return entities


def _choose_retrieval_strategy(qtype: QueryPlanType) -> str:
    """
    Choose retrieval strategy based on query type.

    Args:
        qtype: Query type enum.

    Returns:
        Strategy string: "vector_only", "graph_only", or "hybrid".
    """
    if qtype in (QueryPlanType.RELATION, QueryPlanType.MULTI_HOP):
        # Relations / multi-hop questions benefit from graph + vectors
        return "hybrid"
    elif qtype == QueryPlanType.ANALYTIC:
        # Analytics often need broad recall; hybrid is still useful
        return "hybrid"
    else:
        # Simple factoids: vector is often enough
        return "vector_only"


def _default_reasoning_steps(qtype: QueryPlanType) -> List[str]:
    """
    Provide a simple list of reasoning steps for traceability.

    Args:
        qtype: Query type.

    Returns:
        List of human-readable step descriptions.
    """
    if qtype == QueryPlanType.FACTOID:
        return [
            "Retrieve most relevant chunks using vector search.",
            "Read top chunks and extract the direct answer.",
        ]
    if qtype == QueryPlanType.RELATION:
        return [
            "Identify the two main entities in the query.",
            "Explore graph neighborhood for both entities.",
            "Summarize how they are related using graph paths and chunks.",
        ]
    if qtype == QueryPlanType.MULTI_HOP:
        return [
            "Identify all key entities in the query.",
            "Traverse graph paths between them up to max_hops.",
            "Aggregate evidence from graph and chunks to answer.",
        ]
    if qtype == QueryPlanType.ANALYTIC:
        return [
            "Retrieve broad set of chunks relevant to the topic.",
            "Cluster or group evidence by concept.",
            "Summarize comparisons / pros & cons from evidence.",
        ]
    return ["Retrieve relevant information and synthesize an answer."]


# -----------------------------------------------------------------------------
# Public API
# -----------------------------------------------------------------------------

def generate_plan(query: str, max_hops: int = 3) -> QueryPlan:
    """
    Generate a QueryPlan for a given query using heuristics.

    Args:
        query: User query.
        max_hops: Max graph hops allowed for graph-based reasoning.

    Returns:
        QueryPlan model instance.
    """
    logger.info(f"Generating QueryPlan for query={query!r}")

    qtype = _classify_query_type(query)
    entities = _extract_candidate_entities(query)
    retrieval_strategy = _choose_retrieval_strategy(qtype)
    reasoning_steps = _default_reasoning_steps(qtype)

    plan = QueryPlan(
        query=query,
        query_type=qtype,
        entities=entities,
        reasoning_steps=reasoning_steps,
        retrieval_strategy=retrieval_strategy,
        max_hops=max_hops,
    )

    logger.info(
        f"QueryPlan: type={plan.query_type}, "
        f"strategy={plan.retrieval_strategy}, "
        f"entities={plan.entities}"
    )
    return plan
