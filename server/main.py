"""
Main application entry point for GraphRAG Engine.

This module sets up the FastAPI application with all necessary configurations,
dependencies, and API routes.
"""

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from app.core.config import settings
from app.core.logging import get_logger
from app.core.exceptions import add_exception_handlers
from app.core.metrics import metrics_collector
from app.api.v1.router import router as api_v1_router
from app.api.v1.admin import router as admin_router
from app.api.v1.export import router as export_router
from app.services.graph_store import graph_store_service
from app.services.vector_store import vector_store_service


logger = get_logger()


def create_app() -> FastAPI:
    """
    Create and configure the FastAPI application.
    
    Returns:
        FastAPI: Configured FastAPI application instance
    """
    app = FastAPI(
        title=settings.app_name,
        description="Production-grade GraphRAG Engine for enterprise use",
        version="0.1.0",
        debug=settings.debug
    )
    
    # Add CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],  # In production, configure specific origins
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Register exception handlers
    add_exception_handlers(app)
    
    # Include API routes
    app.include_router(api_v1_router, prefix="/api/v1", tags=["query"])
    app.include_router(admin_router, prefix="/api/v1/admin", tags=["admin"])
    app.include_router(export_router, prefix="/api/v1", tags=["export"])
    
    @app.get("/health")
    async def health_check():
        """
        Enhanced health check endpoint that verifies connectivity to all services.
        
        Checks:
        - Neo4j graph database connectivity
        - ChromaDB vector store connectivity
        - OpenAI API availability (if configured)
        
        Returns:
            Dict: Health status with service connectivity details
        """
        health_status = {
            "status": "healthy",
            "service": settings.app_name,
            "services": {}
        }
        
        # Check Neo4j connectivity
        try:
            if not graph_store_service._connected:
                await graph_store_service.aconnect()
            await graph_store_service.aexecute_query("RETURN 1 as test")
            health_status["services"]["neo4j"] = {"status": "connected", "uri": settings.neo4j_uri}
        except Exception as e:
            health_status["services"]["neo4j"] = {"status": "error", "error": str(e)}
            health_status["status"] = "degraded"
        
        # Check ChromaDB connectivity
        try:
            if not vector_store_service._connected:
                await vector_store_service.aconnect()
            count = vector_store_service.get_document_count()
            health_status["services"]["chromadb"] = {"status": "connected", "document_count": count}
        except Exception as e:
            health_status["services"]["chromadb"] = {"status": "error", "error": str(e)}
            health_status["status"] = "degraded"
        
        # Check OpenAI API configuration
        if settings.openai_api_key:
            health_status["services"]["openai"] = {"status": "configured"}
        else:
            health_status["services"]["openai"] = {"status": "not_configured"}
            health_status["status"] = "degraded"
        
        return health_status
    
    @app.get("/metrics", response_class=PlainTextResponse)
    async def metrics_endpoint():
        """
        Prometheus-style metrics endpoint.
        
        Returns:
            str: Metrics in Prometheus text format
        """
        return metrics_collector.export_prometheus_format()
    
    @app.get("/metrics/json")
    async def metrics_json():
        """
        JSON metrics endpoint for detailed monitoring.
        
        Returns:
            Dict: Complete metrics in JSON format
        """
        return metrics_collector.get_all_metrics()
    
    logger.info(f"Application '{settings.app_name}' initialized")
    return app


# Create the main application instance
app = create_app()


if __name__ == "__main__":
    uvicorn.run(
        "server.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level=settings.log_level.lower()
    )