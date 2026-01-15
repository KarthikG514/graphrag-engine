"""
Authentication and Authorization for GraphRAG Engine.

This module implements JWT-based authentication with OAuth2 password flow
and multi-tenant access control.
"""

from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel
from .config import settings
from .logging import get_logger


logger = get_logger()

# Password hashing context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# OAuth2 scheme
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/token")


class TokenData(BaseModel):
    """Token payload data model."""
    user_id: str
    tenant_id: str
    username: str
    scopes: list[str] = []


class Token(BaseModel):
    """OAuth2 token response model."""
    access_token: str
    token_type: str = "bearer"
    expires_in: int


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verify a plain password against a hashed password.
    
    Args:
        plain_password (str): The plain text password
        hashed_password (str): The hashed password
        
    Returns:
        bool: True if password matches, False otherwise
    """
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """
    Hash a password using bcrypt.
    
    Args:
        password (str): The plain text password
        
    Returns:
        str: The hashed password
    """
    return pwd_context.hash(password)


def create_access_token(
    data: Dict[str, Any],
    expires_delta: Optional[timedelta] = None
) -> str:
    """
    Create a JWT access token.
    
    Args:
        data (Dict): The payload data to encode
        expires_delta (Optional[timedelta]): Token expiration time
        
    Returns:
        str: The encoded JWT token
    """
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(hours=24)
    
    to_encode.update({"exp": expire, "iat": datetime.utcnow()})
    
    encoded_jwt = jwt.encode(
        to_encode,
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm
    )
    
    logger.info(f"Created access token for user: {data.get('sub')}")
    return encoded_jwt


def decode_access_token(token: str) -> TokenData:
    """
    Decode and validate a JWT access token.
    
    Args:
        token (str): The JWT token to decode
        
    Returns:
        TokenData: The decoded token data
        
    Raises:
        HTTPException: If token is invalid or expired
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm]
        )
        
        user_id: str = payload.get("sub")
        tenant_id: str = payload.get("tenant_id")
        username: str = payload.get("username")
        scopes: list = payload.get("scopes", [])
        
        if user_id is None or tenant_id is None:
            logger.warning("Token missing required claims")
            raise credentials_exception
        
        token_data = TokenData(
            user_id=user_id,
            tenant_id=tenant_id,
            username=username,
            scopes=scopes
        )
        
        return token_data
        
    except JWTError as e:
        logger.error(f"JWT validation error: {str(e)}")
        raise credentials_exception


async def get_current_user(token: str = Depends(oauth2_scheme)) -> TokenData:
    """
    FastAPI dependency to extract current user from JWT token.
    
    Args:
        token (str): The JWT token from the Authorization header
        
    Returns:
        TokenData: The current user's token data
        
    Raises:
        HTTPException: If token is invalid
    """
    return decode_access_token(token)


async def get_current_tenant(
    current_user: TokenData = Depends(get_current_user)
) -> str:
    """
    FastAPI dependency to extract current tenant ID.
    
    This is the primary dependency for enforcing multi-tenant isolation.
    All tenant-scoped endpoints should use this dependency.
    
    Args:
        current_user (TokenData): The current authenticated user
        
    Returns:
        str: The current tenant ID
    """
    logger.debug(f"Tenant context: {current_user.tenant_id} for user: {current_user.username}")
    return current_user.tenant_id


async def require_scope(required_scope: str):
    """
    Factory function to create a scope-checking dependency.
    
    Args:
        required_scope (str): The required scope (e.g., 'admin', 'write', 'read')
        
    Returns:
        Callable: A FastAPI dependency that checks for the required scope
    """
    async def scope_checker(current_user: TokenData = Depends(get_current_user)):
        if required_scope not in current_user.scopes:
            logger.warning(
                f"User {current_user.username} missing required scope: {required_scope}"
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions: requires '{required_scope}' scope"
            )
        return current_user
    
    return scope_checker


class AuthenticationError(Exception):
    """Custom exception for authentication failures."""
    pass


class AuthorizationError(Exception):
    """Custom exception for authorization failures."""
    pass
