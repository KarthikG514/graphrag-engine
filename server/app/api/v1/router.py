"""
API v1 Router for GraphRAG Engine.

This module defines the API routes for the v1 API endpoints.
"""

from fastapi import APIRouter, Depends, Request
from typing import Dict, Any, AsyncGenerator
from ...engines.decision import decision_engine
from ...engines.reasoning import reasoning_engine
from ...schemas.query import QueryRequest, QueryIntent
from ...schemas.stream import StreamEvent
from ...core.logging import get_logger
from fastapi.responses import StreamingResponse


logger = get_logger()
router = APIRouter()


@router.post("/query/intent", response_model=QueryIntent)
async def analyze_query_intent(query_request: QueryRequest) -> QueryIntent:
    """
    Analyze a query and return the routing intent.
    
    This endpoint uses the Decision Engine to analyze the user query and determine
    the optimal processing route (VECTOR_ONLY, GRAPH_EXTENDED, or WEB_SEARCH).
    
    Args:
        query_request (QueryRequest): The query request containing the user query
        
    Returns:
        QueryIntent: Routing information including route, reasoning, and entities
    """
    logger.info(f"Received query intent request: {query_request.query[:50]}...")
    
    # Use the decision engine to analyze the query
    intent = await decision_engine.analyze_query(query_request.query)
    
    logger.info(f"Query intent analysis completed: route={intent.route}")
    return intent


@router.get("/status")
async def get_status() -> Dict[str, Any]:
    """
    Get the status of the GraphRAG Engine services.
    
    Returns:
        Dict: Status information for all engine components
    """
    status_info = {
        "engine": "GraphRAG Engine",
        "version": "0.1.0",
        "status": "operational",
        "components": {
            "decision_engine": "ready",
            "vector_store": "not_connected",  # Would check actual connection
            "graph_store": "not_connected"    # Would check actual connection
        }
    }
    
    return status_info


@router.post("/query/stream")
async def stream_reasoned_response_post(query_request: QueryRequest):
    """
    Stream a reasoned response with transparent reasoning steps (POST version).
    
    This endpoint uses Server-Sent Events to stream the reasoning process
    including thoughts, entity extractions, source findings, and final answer.
    
    Args:
        query_request (QueryRequest): The query request containing the user query
        
    Returns:
        StreamingResponse: Server-Sent Events stream of reasoning steps
    """
    logger.info(f"Received streaming query request (POST): {query_request.query[:50]}...")
    
    async def event_generator():
        async for event in reasoning_engine.generate_reasoned_response(query_request.query):
            # Format the event as SSE
            yield f"data: {event.json()}\n\n"
    
    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.get("/query/stream")
async def stream_reasoned_response_get(request: Request):
    """
    Stream a reasoned response with transparent reasoning steps (GET version for EventSource).
    
    This endpoint uses Server-Sent Events to stream the reasoning process
    including thoughts, entity extractions, source findings, and final answer.
    
    Args:
        request (Request): The request object containing query parameter
        
    Returns:
        StreamingResponse: Server-Sent Events stream of reasoning steps
    """
    query = request.query_params.get("query", "")
    if not query:
        logger.error("No query parameter provided in GET request")
        return StreamingResponse(iter(["data: {\"error\": \"Query parameter is required\"}\n\n"]), media_type="text/event-stream")
    
    logger.info(f"Received streaming query request (GET): {query[:50]}...")
    
    async def event_generator():
        async for event in reasoning_engine.generate_reasoned_response(query):
            # Format the event as SSE
            yield f"data: {event.json()}\n\n"
    
    return StreamingResponse(event_generator(), media_type="text/event-stream")