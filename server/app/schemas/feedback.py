"""
Feedback schemas for GraphRAG Engine.
"""

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class FeedbackCreate(BaseModel):
    """Schema for creating user feedback."""
    query_id: str
    rating: int  # 1 for thumbs up, -1 for thumbs down
    comment: Optional[str] = None
    sources_used: List[str] = []  # List of source URLs/IDs


class FeedbackResponse(BaseModel):
    """Schema for feedback response."""
    id: str
    query_id: str
    rating: int
    comment: Optional[str]
    sources_used: List[str]
    timestamp: datetime
