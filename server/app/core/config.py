"""
Configuration module for GraphRAG Engine.

This module defines the application settings using Pydantic BaseSettings.
"""

from pydantic_settings import BaseSettings
from typing import Optional
from pathlib import Path


class Settings(BaseSettings):
    """
    Application settings loaded from environment variables.
    """
    # API Keys and Services
    llm_provider: Optional[str] = None
    openai_api_key: Optional[str] = None
    gemini_api_key: Optional[str] = None
    tavily_api_key: Optional[str] = None
    
    # Security and Authentication
    jwt_secret: str = "your-secret-key-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_hours: int = 24
    
    # Database configurations
    neo4j_uri: str = "neo4j://127.0.0.1:7687"
    neo4j_username: str = "neo4j"
    neo4j_password: str = ""
    chroma_path: str = "./chroma_data"
    
    # Application settings
    app_name: str = "GraphRAG Engine"
    debug: bool = False
    log_level: str = "INFO"
    
    class Config:
        env_file = str(Path(__file__).parent.parent.parent.parent / ".env")
        extra = "ignore"  # Ignore extra fields in .env file
        case_sensitive = False  # Allow case-insensitive env vars


# Create a single instance of settings
settings = Settings()