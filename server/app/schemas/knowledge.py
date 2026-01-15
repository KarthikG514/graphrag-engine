"""
Knowledge-related data models for GraphRAG Engine.

This module defines Pydantic models for knowledge extraction and representation.
"""

from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import datetime
from enum import Enum


class SourceType(str, Enum):
    """
    Enum representing the type of source.
    """
    WEB = "web"
    LOCAL = "local"


class SourceNode(BaseModel):
    """
    Model representing a Source node in the graph.
    """
    url: str = Field(
        ..., 
        description="URL of the source"
    )
    type: SourceType = Field(
        ..., 
        description="Type of the source (web or local)"
    )
    timestamp: datetime = Field(
        default_factory=datetime.utcnow,
        description="Timestamp of when the source was processed"
    )


class ChunkNode(BaseModel):
    """
    Model representing a Chunk node in the graph.
    """
    text: str = Field(
        ..., 
        min_length=1,
        description="Text content of the chunk"
    )
    embedding_id: str = Field(
        ..., 
        description="ID of the associated embedding"
    )
    index: int = Field(
        ..., 
        ge=0,
        description="Index position of the chunk in the original document"
    )


class EntityNode(BaseModel):
    """
    Model representing an Entity node in the graph.
    """
    name: str = Field(
        ..., 
        min_length=1,
        description="Name of the entity"
    )
    type: str = Field(
        ..., 
        min_length=1,
        description="Type/classification of the entity"
    )
    description: str = Field(
        default="",
        description="Description of the entity"
    )
    is_permanent: bool = Field(
        default=False,
        description="Whether this entity is permanent (True) or temporary (False)"
    )


class MentionsRelationship(BaseModel):
    """
    Model representing a MENTIONS relationship in the graph.
    """
    chunk_embedding_id: str = Field(
        ..., 
        description="Embedding ID of the chunk that mentions the entity"
    )
    entity_name: str = Field(
        ..., 
        description="Name of the mentioned entity"
    )
    entity_type: str = Field(
        ..., 
        description="Type of the mentioned entity"
    )
    confidence: float = Field(
        ge=0.0, 
        le=1.0, 
        default=0.5,
        description="Confidence score for the mention relationship"
    )


class RelatedToRelationship(BaseModel):
    """
    Model representing a RELATED_TO relationship in the graph.
    """
    entity1_name: str = Field(
        ..., 
        description="Name of the first entity"
    )
    entity1_type: str = Field(
        ..., 
        description="Type of the first entity"
    )
    entity2_name: str = Field(
        ..., 
        description="Name of the second entity"
    )
    entity2_type: str = Field(
        ..., 
        description="Type of the second entity"
    )
    description: str = Field(
        default="",
        description="Description of the relationship"
    )


class KnowledgePackage(BaseModel):
    """
    Model representing a complete knowledge package extracted from text.
    """
    source: SourceNode
    chunks: List[ChunkNode] = Field(
        default_factory=list,
        description="List of text chunks extracted from the source"
    )
    entities: List[EntityNode] = Field(
        default_factory=list,
        description="List of entities extracted from the text"
    )
    mentions: List[MentionsRelationship] = Field(
        default_factory=list,
        description="List of mention relationships between chunks and entities"
    )
    relationships: List[RelatedToRelationship] = Field(
        default_factory=list,
        description="List of relationships between entities"
    )
    
    class Config:
        # Allow extra fields for flexibility during development
        extra = "allow"


class KnowledgeExtractionRequest(BaseModel):
    """
    Model representing a knowledge extraction request.
    """
    text: str = Field(
        ..., 
        min_length=1,
        max_length=50000,  # Large text limit for document processing
        description="Text to extract knowledge from"
    )
    source_metadata: Dict[str, Any] = Field(
        default_factory=dict,
        description="Metadata about the source document"
    )
    extract_entities: bool = Field(
        default=True,
        description="Whether to extract entities from the text"
    )
    extract_relationships: bool = Field(
        default=True,
        description="Whether to extract relationships between entities"
    )