"""
User and Workspace models for multi-tenant GraphRAG Engine.
"""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field
from uuid import uuid4


class Workspace(BaseModel):
    """
    Workspace model representing a tenant in the multi-tenant system.
    
    Each workspace has its own isolated knowledge graph and vector store.
    """
    id: str = Field(default_factory=lambda: str(uuid4()))
    name: str = Field(..., min_length=1, max_length=100)
    slug: str = Field(..., min_length=1, max_length=50)
    description: Optional[str] = None
    owner_id: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    is_active: bool = True
    settings: dict = Field(default_factory=dict)
    
    class Config:
        json_schema_extra = {
            "example": {
                "id": "ws_a1b2c3d4",
                "name": "Acme Corp Research",
                "slug": "acme-research",
                "description": "Main research workspace for Acme Corporation",
                "owner_id": "user_12345",
                "is_active": True,
                "settings": {
                    "max_sources": 1000,
                    "retention_days": 365
                }
            }
        }


class User(BaseModel):
    """
    User model with workspace association and role-based access.
    """
    id: str = Field(default_factory=lambda: str(uuid4()))
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    full_name: Optional[str] = None
    hashed_password: str
    is_active: bool = True
    is_superuser: bool = False
    workspaces: List[str] = Field(default_factory=list)  # List of workspace IDs
    default_workspace_id: Optional[str] = None
    scopes: List[str] = Field(default_factory=lambda: ["read", "write"])
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    last_login: Optional[datetime] = None
    
    class Config:
        json_schema_extra = {
            "example": {
                "id": "user_12345",
                "username": "john.doe",
                "email": "john.doe@example.com",
                "full_name": "John Doe",
                "is_active": True,
                "is_superuser": False,
                "workspaces": ["ws_a1b2c3d4", "ws_e5f6g7h8"],
                "default_workspace_id": "ws_a1b2c3d4",
                "scopes": ["read", "write", "admin"]
            }
        }


class UserCreate(BaseModel):
    """Schema for creating a new user."""
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: Optional[str] = None
    workspace_name: str = Field(..., description="Name for the user's default workspace")


class UserLogin(BaseModel):
    """Schema for user login."""
    username: str
    password: str


class UserResponse(BaseModel):
    """Public user response (without sensitive data)."""
    id: str
    username: str
    email: EmailStr
    full_name: Optional[str]
    is_active: bool
    workspaces: List[str]
    default_workspace_id: Optional[str]
    scopes: List[str]
    created_at: datetime


class WorkspaceCreate(BaseModel):
    """Schema for creating a new workspace."""
    name: str = Field(..., min_length=1, max_length=100)
    slug: str = Field(..., min_length=1, max_length=50)
    description: Optional[str] = None
    settings: dict = Field(default_factory=dict)


class WorkspaceResponse(BaseModel):
    """Public workspace response."""
    id: str
    name: str
    slug: str
    description: Optional[str]
    owner_id: str
    created_at: datetime
    is_active: bool
