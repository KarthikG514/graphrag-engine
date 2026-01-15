"""
Streaming-related data models for GraphRAG Engine.

This module defines Pydantic models for streaming events during reasoning processes.
"""

from pydantic import BaseModel, Field
from typing import Union, Dict, Any
from datetime import datetime
from enum import Enum


class StreamEventType(str, Enum):
    """
    Enum representing the different types of streaming events.
    """
    THOUGHT = "THOUGHT"
    ENTITY_EXTRACTED = "ENTITY_EXTRACTED"
    SOURCE_FOUND = "SOURCE_FOUND"
    FINAL_ANSWER = "FINAL_ANSWER"
    ERROR = "ERROR"


class StreamEvent(BaseModel):
    """
    Model representing a streaming event during reasoning processes.
    """
    event_type: StreamEventType = Field(
        ..., 
        description="Type of the streaming event"
    )
    content: Union[str, Dict[str, Any]] = Field(
        ..., 
        description="Content of the event (string or object)"
    )
    timestamp: datetime = Field(
        default_factory=datetime.utcnow,
        description="Timestamp of when the event occurred"
    )