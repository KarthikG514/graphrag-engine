# app/api/server.py

"""
FastAPI server for the GraphRAG engine.

Endpoints:
- GET  /health   → simple health check
- POST /query    → run full pipeline: plan → retrieve → reason → answer
"""

import time

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.config import logger
from app.models import QueryRequest, QueryResponse, Answer
from app.planner.query_planner import generate_plan
from app.reasoning.workflow import execute_plan
from app.reasoning.answer import synthesize_answer
from app.api.routers import router


# -----------------------------------------------------------------------------
# FastAPI app setup
# -----------------------------------------------------------------------------

app = FastAPI(
    title="GraphRAG Engine",
    version="0.1.0",
    description="Graph-based RAG engine with hybrid retrieval and planning.",
)

# Optional: CORS (you can adjust origins as needed)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # lock this down in prod
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routers
app.include_router(router)


# -----------------------------------------------------------------------------
# Helper: apply request overrides to the plan
# -----------------------------------------------------------------------------

def _apply_request_overrides_to_plan(plan, req: QueryRequest):
    """
    Override the plan's retrieval_strategy using the request flags:

    - If user sets use_vector / use_graph explicitly, map:
        vector_only:  use_vector=True,  use_graph=False
        graph_only:   use_vector=False, use_graph=True
        hybrid:       both True

    Args:
        plan: QueryPlan instance (mutable).
        req:  QueryRequest instance.
    """
    use_vector = req.use_vector
    use_graph = req.use_graph

    # If both True → hybrid
    # If only vector True → vector_only
    # If only graph True → graph_only
    # If both False → fallback to vector_only
    if use_vector and use_graph:
        strategy = "hybrid"
    elif use_vector and not use_graph:
        strategy = "vector_only"
    elif not use_vector and use_graph:
        strategy = "graph_only"
    else:
        strategy = "vector_only"

    plan.retrieval_strategy = strategy
    plan.max_hops = req.max_hops


# -----------------------------------------------------------------------------
# Routes
# -----------------------------------------------------------------------------

@app.get("/health")
def health_check() -> dict:
    """
    Health check endpoint.

    Returns:
        Simple JSON payload indicating the service is alive.
    """
    return {"status": "ok"}


@app.post("/query", response_model=QueryResponse)
def query_endpoint(req: QueryRequest) -> QueryResponse:
    """
    Main query endpoint.

    Pipeline:
    1. Generate a QueryPlan (planner)
    2. Optionally override retrieval strategy using request flags
    3. Execute plan (retrieval + reasoning state)
    4. Synthesize final answer with LLM
    5. Return QueryResponse with timing info

    Args:
        req: QueryRequest payload.

    Returns:
        QueryResponse with answer and timings.
    
    Raises:
        HTTPException: If the query processing fails.
    """
    logger.info(f"/query called with: {req.dict()}")

    t0 = time.time()

    try:
        # 1. Plan
        plan = generate_plan(req.query, max_hops=req.max_hops)
        _apply_request_overrides_to_plan(plan, req)
        t1 = time.time()

        # 2. Execute plan (retrieval + state building)
        state = execute_plan(plan, top_k=req.top_k)
        t2 = time.time()

        # 3. Answer synthesis (LLM)
        answer = synthesize_answer(state)
        t3 = time.time()

        retrieval_time_ms = (t2 - t1) * 1000.0
        reasoning_time_ms = (t3 - t2) * 1000.0
        total_time_ms = (t3 - t0) * 1000.0

        logger.info(
            f"/query done: retrieval_time_ms={retrieval_time_ms:.2f}, "
            f"reasoning_time_ms={reasoning_time_ms:.2f}, "
            f"total_time_ms={total_time_ms:.2f}"
        )

        return QueryResponse(
            query=req.query,
            answer=answer,
            retrieval_time_ms=retrieval_time_ms,
            reasoning_time_ms=reasoning_time_ms,
            total_time_ms=total_time_ms,
        )
    except Exception as e:
        logger.error(f"Query endpoint failed: {e}", exc_info=True)
        # Return a fallback response instead of raising HTTPException
        # This allows the client to see what went wrong
        fallback_answer = Answer(
            answer_text=f"I encountered an error processing your query: {str(e)}",
            citations=[],
            reasoning_trace="Error occurred during query processing.",
            confidence=0.0,
        )
        return QueryResponse(
            query=req.query,
            answer=fallback_answer,
            retrieval_time_ms=0.0,
            reasoning_time_ms=0.0,
            total_time_ms=(time.time() - t0) * 1000.0,
        )
