#!/usr/bin/env python3
"""
Run script for the GraphRAG Engine backend server.

This script starts the FastAPI server using uvicorn.
Make sure you have:
1. Installed all Python dependencies: pip install -r requirements.txt
2. Set up your .env file with API keys and configuration
3. Started Neo4j database (if running locally)
4. ChromaDB will be initialized automatically

Usage:
    python run_backend.py
    or
    uvicorn app.api.server:app --host 0.0.0.0 --port 8000 --reload
"""

import os
import sys
import uvicorn

# Add the project root to Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

if __name__ == "__main__":
    # Check if .env file exists
    env_file = os.path.join(os.path.dirname(__file__), ".env")
    if not os.path.exists(env_file):
        print("⚠️  Warning: .env file not found!")
        print("   Please create a .env file with your configuration.")
        print("   See .env.example for reference.")
        print()
    
    print("🚀 Starting GraphRAG Engine Backend Server...")
    print("   Server will be available at: http://localhost:8000")
    print("   API docs will be available at: http://localhost:8000/docs")
    print()
    
    # Run the server
    uvicorn.run(
        "app.api.server:app",
        host="0.0.0.0",
        port=8000,
        reload=True,  # Enable auto-reload in development
        log_level="info"
    )

