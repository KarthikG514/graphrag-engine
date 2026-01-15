"""
Exception handling module for GraphRAG Engine.

This module defines custom exceptions and global exception handlers for the API.
"""

from fastapi import HTTPException, Request, status
from fastapi.responses import JSONResponse
from typing import Dict, Any
from .logging import get_logger


logger = get_logger()


class GraphRAGException(HTTPException):
    """
    Base exception class for GraphRAG Engine.
    
    All custom exceptions in the application should inherit from this class.
    """
    
    def __init__(self, status_code: int, detail: str, error_code: str = None):
        """
        Initialize the GraphRAG exception.
        
        Args:
            status_code (int): HTTP status code for the error
            detail (str): Detailed error message
            error_code (str, optional): Application-specific error code
        """
        super().__init__(status_code=status_code, detail=detail)
        self.error_code = error_code
        logger.error(f"GraphRAGException: status_code={status_code}, detail={detail}, error_code={error_code}")


class QueryProcessingError(GraphRAGException):
    """
    Exception raised when query processing fails.
    """
    
    def __init__(self, detail: str = "Error occurred during query processing"):
        super().__init__(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=detail,
            error_code="QUERY_PROCESSING_ERROR"
        )


class VectorStoreError(GraphRAGException):
    """
    Exception raised when vector store operations fail.
    """
    
    def __init__(self, detail: str = "Error occurred with vector store"):
        super().__init__(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=detail,
            error_code="VECTOR_STORE_ERROR"
        )


class GraphStoreError(GraphRAGException):
    """
    Exception raised when graph store operations fail.
    """
    
    def __init__(self, detail: str = "Error occurred with graph store"):
        super().__init__(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=detail,
            error_code="GRAPH_STORE_ERROR"
        )


class ConfigurationError(GraphRAGException):
    """
    Exception raised when there are configuration issues.
    """
    
    def __init__(self, detail: str = "Configuration error"):
        super().__init__(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=detail,
            error_code="CONFIGURATION_ERROR"
        )


async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """
    Global exception handler for unhandled exceptions.
    
    Args:
        request (Request): The incoming request
        exc (Exception): The unhandled exception
        
    Returns:
        JSONResponse: A formatted JSON response with error details
    """
    if isinstance(exc, GraphRAGException):
        logger.error(f"GraphRAGException caught: {exc.detail}")
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": {
                    "type": exc.__class__.__name__,
                    "message": exc.detail,
                    "error_code": exc.error_code
                }
            }
        )
    else:
        # Log the full traceback for unknown exceptions
        logger.exception(f"Unhandled exception in {request.method} {request.url.path}")
        
        # Return a generic error response to avoid exposing internal details
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error": {
                    "type": "InternalServerError",
                    "message": "An unexpected error occurred"
                }
            }
        )


def add_exception_handlers(app):
    """
    Register exception handlers with the FastAPI application.
    
    Args:
        app: The FastAPI application instance
    """
    app.add_exception_handler(Exception, global_exception_handler)
    logger.info("Exception handlers registered")