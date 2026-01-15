"""
Vector Store Service for GraphRAG Engine.

This module provides a ChromaDB wrapper for vector storage and retrieval operations.
"""

import chromadb
from chromadb.config import Settings
from typing import List, Dict, Any, Optional
from ..core.config import settings
from ..core.logging import get_logger
from ..core.exceptions import VectorStoreError


logger = get_logger()


class VectorStoreService:
    """
    Service class for managing vector storage operations using ChromaDB.
    
    Provides methods for connecting to the vector store, adding documents,
    querying vectors, and managing collections.
    Supports multi-tenant isolation using collection scoping and metadata filtering.
    """
    
    def __init__(self):
        """
        Initialize the Vector Store service with configuration.
        """
        self.client = None
        self.collection = None
        self._connected = False
        self._current_tenant_id: Optional[str] = None
    
    def set_tenant_context(self, tenant_id: str) -> None:
        """
        Set the current tenant context for all subsequent operations.
        
        Args:
            tenant_id (str): The tenant ID to use for isolation
        """
        self._current_tenant_id = tenant_id
        logger.debug(f"Tenant context set to: {tenant_id}")
    
    def _get_tenant_collection_name(self, base_name: str = "default") -> str:
        """
        Get tenant-scoped collection name.
        
        Args:
            base_name (str): Base collection name
            
        Returns:
            str: Tenant-scoped collection name
        """
        if self._current_tenant_id:
            return f"{base_name}_{self._current_tenant_id}"
        return base_name
    
    def _inject_tenant_metadata(
        self, 
        metadatas: Optional[List[Dict[str, Any]]] = None
    ) -> List[Dict[str, Any]]:
        """
        Inject tenant_id into document metadata.
        
        Args:
            metadatas (Optional[List[Dict]]): Original metadata list
            
        Returns:
            List[Dict]: Metadata with tenant_id injected
        """
        if not self._current_tenant_id:
            return metadatas or []
        
        result = []
        for meta in (metadatas or [{}]):
            enriched = meta.copy()
            enriched['tenant_id'] = self._current_tenant_id
            result.append(enriched)
        
        return result
    
    def _get_tenant_filter(self, additional_filter: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        """
        Create metadata filter for tenant isolation.
        
        Args:
            additional_filter (Optional[Dict]): Additional filter conditions
            
        Returns:
            Optional[Dict]: Combined filter with tenant_id
        """
        if not self._current_tenant_id:
            return additional_filter
        
        tenant_filter = {'tenant_id': self._current_tenant_id}
        
        if additional_filter:
            # Merge filters
            return {**tenant_filter, **additional_filter}
        
        return tenant_filter
    
    def connect(self, collection_name: str = "default_collection") -> bool:
        """
        Establish connection to the ChromaDB vector store.
        
        Args:
            collection_name (str): Name of the collection to use
            
        Returns:
            bool: True if connection successful, False otherwise
        """
        try:
            # Initialize ChromaDB client with persistent storage
            self.client = chromadb.PersistentClient(
                path=settings.chroma_path,
                settings=Settings(anonymized_telemetry=False)
            )
            
            # Get or create the specified collection (tenant-scoped)
            scoped_name = self._get_tenant_collection_name(collection_name)
            self.collection = self.client.get_or_create_collection(
                name=scoped_name,
                metadata={"hnsw:space": "cosine"}  # Use cosine similarity
            )
            
            self._connected = True
            logger.info(f"Connected to ChromaDB collection: {scoped_name}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to connect to ChromaDB: {str(e)}")
            raise VectorStoreError(f"Failed to connect to vector store: {str(e)}")
    
    def add_documents(
        self, 
        documents: List[str], 
        metadatas: Optional[List[Dict[str, Any]]] = None,
        ids: Optional[List[str]] = None
    ) -> List[str]:
        """
        Add documents to the vector store.
        
        Args:
            documents (List[str]): List of document texts to embed and store
            metadatas (Optional[List[Dict]]): Optional metadata for each document
            ids (Optional[List[str]]): Optional IDs for the documents
            
        Returns:
            List[str]: IDs of the added documents
        """
        if not self._connected:
            raise VectorStoreError("Vector store is not connected")
        
        try:
            if ids is None:
                # Generate IDs if not provided
                ids = [f"doc_{i}" for i in range(len(documents))]
            
            if metadatas is None:
                # Create empty metadata list if not provided
                metadatas = [{}] * len(documents)
            
            # Inject tenant_id into metadata
            metadatas = self._inject_tenant_metadata(metadatas)
            
            # Add documents to the collection
            self.collection.add(
                documents=documents,
                metadatas=metadatas,
                ids=ids
            )
            
            logger.info(f"Added {len(documents)} documents to vector store")
            return ids
            
        except Exception as e:
            logger.error(f"Failed to add documents to vector store: {str(e)}")
            raise VectorStoreError(f"Failed to add documents: {str(e)}")
    
    def query(
        self, 
        query_text: str, 
        n_results: int = 5,
        where: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        """
        Query the vector store for similar documents.
        
        Args:
            query_text (str): The query text to search for
            n_results (int): Number of results to return (default: 5)
            where (Optional[Dict]): Optional filter conditions
            
        Returns:
            List[Dict]: List of matching documents with metadata and similarity scores
        """
        if not self._connected:
            raise VectorStoreError("Vector store is not connected")
        
        try:
            # Add tenant filter to where clause
            where = self._get_tenant_filter(where)
            
            # Perform the query
            results = self.collection.query(
                query_texts=[query_text],
                n_results=n_results,
                where=where
            )
            
            # Format results
            formatted_results = []
            for i in range(len(results['documents'][0])):
                result = {
                    'document': results['documents'][0][i],
                    'metadata': results['metadatas'][0][i] if results['metadatas'][0] else {},
                    'distance': results['distances'][0][i] if results['distances'][0] else None,
                    'id': results['ids'][0][i] if results['ids'][0] else None
                }
                formatted_results.append(result)
            
            logger.debug(f"Query returned {len(formatted_results)} results")
            return formatted_results
            
        except Exception as e:
            logger.error(f"Failed to query vector store: {str(e)}")
            raise VectorStoreError(f"Failed to query vector store: {str(e)}")
    
    def get_document_count(self) -> int:
        """
        Get the total number of documents in the collection.
        
        Returns:
            int: Number of documents in the collection
        """
        if not self._connected:
            raise VectorStoreError("Vector store is not connected")
        
        try:
            count = self.collection.count()
            logger.debug(f"Vector store contains {count} documents")
            return count
        except Exception as e:
            logger.error(f"Failed to get document count: {str(e)}")
            raise VectorStoreError(f"Failed to get document count: {str(e)}")
    
    def close(self) -> None:
        """
        Close the connection to the vector store.
        """
        if self._connected:
            # ChromaDB doesn't require explicit connection closing
            # but we'll reset our connection state
            self.client = None
            self.collection = None
            self._connected = False
            logger.info("Vector store connection closed")
    
    async def aconnect(self, collection_name: str = "default_collection") -> bool:
        """
        Async method to establish connection to the ChromaDB vector store.
        
        Args:
            collection_name (str): Name of the collection to use
            
        Returns:
            bool: True if connection successful, False otherwise
        """
        return self.connect(collection_name)
    
    async def aadd_documents(
        self, 
        documents: List[str], 
        metadatas: Optional[List[Dict[str, Any]]] = None,
        ids: Optional[List[str]] = None
    ) -> List[str]:
        """
        Async method to add documents to the vector store.
        
        Args:
            documents (List[str]): List of document texts to embed and store
            metadatas (Optional[List[Dict]]): Optional metadata for each document
            ids (Optional[List[str]]): Optional IDs for the documents
            
        Returns:
            List[str]: IDs of the added documents
        """
        return self.add_documents(documents, metadatas, ids)
    
    async def aquery(
        self, 
        query_text: str, 
        n_results: int = 5,
        where: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        """
        Async method to query the vector store for similar documents.
        
        Args:
            query_text (str): The query text to search for
            n_results (int): Number of results to return (default: 5)
            where (Optional[Dict]): Optional filter conditions
            
        Returns:
            List[Dict]: List of matching documents with metadata and similarity scores
        """
        return self.query(query_text, n_results, where)


# Global instance of the Vector Store Service
vector_store_service = VectorStoreService()