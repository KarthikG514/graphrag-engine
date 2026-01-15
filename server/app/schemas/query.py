"""
Query-related data models for GraphRAG Engine.

This module defines Pydantic models for query processing and routing.
"""

from pydantic import BaseModel, Field
from typing import List, Optional
from enum import Enum


class QueryRoute(str, Enum):
    """
    Enum representing the different query routing options.
    """
    VECTOR_ONLY = "VECTOR_ONLY"
    GRAPH_EXTENDED = "GRAPH_EXTENDED"
    WEB_SEARCH = "WEB_SEARCH"


class QueryIntent(BaseModel):
    """
    Model representing the intent and routing information for a query.
    """
    route: QueryRoute = Field(
        ..., 
        description="The routing decision for the query"
    )
    reasoning: str = Field(
        ..., 
        description="Explanation of why this routing decision was made"
    )
    entities: List[str] = Field(
        default_factory=list,
        description="List of entities identified in the query"
    )
    confidence: float = Field(
        ge=0.0, 
        le=1.0, 
        default=1.0,
        description="Confidence score for the routing decision"
    )


class QueryRequest(BaseModel):
    """
    Model representing a query request from the client.
    """
    query: str = Field(
        ..., 
        min_length=1,
        max_length=2000,
        description="The user query to be processed"
    )
    query_type: Optional[str] = Field(
        None,
        description="Optional hint about the type of query"
    )
    context: Optional[dict] = Field(
        None,
        description="Optional additional context for the query"
    )


class QueryResponse(BaseModel):
    """
    Model representing the response to a query request.
    """
    query: str
    route: QueryRoute
    reasoning: str
    entities: List[str]
    response: str
    confidence: float
    execution_time: float