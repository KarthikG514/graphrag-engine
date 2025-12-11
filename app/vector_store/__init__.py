# app/vector_store/__init__.py
"""
Vector store utilities for the GraphRAG engine.

This package provides helpers to:
- Index chunks into ChromaDB with embeddings
- Search relevant chunks given a natural language query
"""

from .chroma_client import index_chunks, search_chunks

__all__ = [
    "index_chunks",
    "search_chunks",
]
