"""
Main entry point for running the GraphRAG Engine FastAPI server.

Usage:
    python main.py
    or
    uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

from app.api.server import app

if __name__ == "__main__":
    import uvicorn
    
    # Run the server
    uvicorn.run(
        "app.api.server:app",
        host="0.0.0.0",
        port=8000,
        reload=True,  # Enable auto-reload in development
        log_level="info"
    )

