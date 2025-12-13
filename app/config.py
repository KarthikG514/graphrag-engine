# app/config.py

import os
import logging
from functools import lru_cache
from typing import Any, Dict, List, Optional

from pydantic_settings import BaseSettings
from neo4j import GraphDatabase, Driver
from chromadb import PersistentClient
from chromadb.api.models import Collection

# OpenAI client
from openai import AsyncOpenAI

# Gemini client
import google.generativeai as genai
try:
    from google.generativeai.types import HarmCategory, HarmBlockThreshold
    HAS_SAFETY_ENUMS = True
except ImportError:
    HAS_SAFETY_ENUMS = False


# ---------------------------------------------------------------------
# SETTINGS
# ---------------------------------------------------------------------


class Settings(BaseSettings):
    # Neo4j
    NEO4J_URI: str = "neo4j://127.0.0.1:7687"
    NEO4J_USER: str = "neo4j"
    NEO4J_PASSWORD: str = "neo4j"

    # Chroma
    CHROMA_PERSIST_DIR: str = "./chroma_db"
    CHROMA_COLLECTION_NAME: str = "graphrag_chunks"

    # Provider selector: "openai" or "gemini"
    LLM_PROVIDER: str = "gemini"  # default now gemini

    # LLM / embeddings generic keys
    LLM_API_KEY: str
    # Defaults tuned for Gemini; .env can override
    # Common Gemini models: "gemini-2.5-flash", "gemini-2.5-pro", "gemini-pro-latest"
    LLM_MODEL: str = "gemini-2.5-flash"
    LLM_API_BASE: str = ""  # not used for Gemini

    EMBEDDING_API_KEY: str
    EMBEDDING_MODEL: str = "text-embedding-004"
    EMBEDDING_DIM: int = 768

    # App
    LOG_LEVEL: str = "INFO"
    MAX_WORKERS: int = 4

    # Chunking
    DEFAULT_CHUNK_SIZE: int = 512
    DEFAULT_CHUNK_OVERLAP: int = 50

    # Retrieval
    DEFAULT_TOP_K: int = 10
    DEFAULT_GRAPH_DEPTH: int = 2

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()


# ---------------------------------------------------------------------
# LOGGER
# ---------------------------------------------------------------------


logger = logging.getLogger("app.config")
logger.setLevel(getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO))

_console = logging.StreamHandler()
_console.setLevel(getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO))
_formatter = logging.Formatter(
    "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
_console.setFormatter(_formatter)
if not logger.handlers:
    logger.addHandler(_console)

logger.info("Configuration loaded:")
logger.info(f"  NEO4J_URI: {settings.NEO4J_URI}")
logger.info(f"  NEO4J_USER: {settings.NEO4J_USER}")
logger.info(f"  CHROMA_PERSIST_DIR: {settings.CHROMA_PERSIST_DIR}")
logger.info(f"  CHROMA_COLLECTION_NAME: {settings.CHROMA_COLLECTION_NAME}")
logger.info(f"  LLM_PROVIDER: {settings.LLM_PROVIDER}")
logger.info(f"  LLM_MODEL: {settings.LLM_MODEL}")
logger.info(f"  LLM_API_BASE: {settings.LLM_API_BASE}")
logger.info(f"  EMBEDDING_MODEL: {settings.EMBEDDING_MODEL}")
logger.info(f"  EMBEDDING_DIM: {settings.EMBEDDING_DIM}")
logger.info(f"  LLM_API_KEY: {'SET' if settings.LLM_API_KEY else 'MISSING'}")
logger.info(
    f"  EMBEDDING_API_KEY: {'SET' if settings.EMBEDDING_API_KEY else 'MISSING'}"
)


# ---------------------------------------------------------------------
# SIMPLE TEXT HELPERS (used in various modules)
# ---------------------------------------------------------------------


def tokenize(text: str) -> List[str]:
    """Very simple whitespace tokenizer."""
    return text.lower().split()


def detokenize(tokens: List[str]) -> str:
    return " ".join(tokens)


def dedupe(items: List[Any], key_fn=None) -> List[Any]:
    """
    Order-preserving dedupe.
    
    Args:
        items: List of items to deduplicate.
        key_fn: Optional function to extract a key for comparison.
                If None, uses items directly. If provided, deduplicates
                based on key_fn(item).
    
    Returns:
        Deduplicated list preserving order.
    """
    seen = set()
    out: List[Any] = []
    for x in items:
        if key_fn is not None:
            key = key_fn(x)
        else:
            key = x
        
        if key not in seen:
            seen.add(key)
            out.append(x)
    return out


# ---------------------------------------------------------------------
# NEO4J
# ---------------------------------------------------------------------


@lru_cache()
def get_neo4j_driver() -> Driver:
    """Create and cache Neo4j driver."""
    logger.info(f"Connecting to Neo4j at {settings.NEO4J_URI}")
    try:
        driver = GraphDatabase.driver(
            settings.NEO4J_URI,
            auth=(settings.NEO4J_USER, settings.NEO4J_PASSWORD),
        )
        driver.verify_connectivity()
        logger.info("Neo4j connectivity verified.")
        return driver
    except Exception as e:
        logger.error(f"Failed to connect to Neo4j: {e}", exc_info=True)
        raise


# ---------------------------------------------------------------------
# CHROMA
# ---------------------------------------------------------------------


@lru_cache()
def get_chroma_client() -> PersistentClient:
    """Create and cache a ChromaDB client."""
    logger.info(f"Initializing ChromaDB at {settings.CHROMA_PERSIST_DIR}")
    client = PersistentClient(path=settings.CHROMA_PERSIST_DIR)
    logger.info("ChromaDB client initialized successfully")
    return client


def get_chroma_collection() -> Collection:
    """Get or create the main Chroma collection."""
    client = get_chroma_client()
    name = settings.CHROMA_COLLECTION_NAME
    try:
        collection = client.get_collection(name=name)
        logger.info(f"Retrieved existing collection: {name}")
    except Exception:
        collection = client.create_collection(name=name)
        logger.info(f"Created new collection: {name}")
    return collection


def get_vector_store():
    """
    Backwards-compatibility helper for older code that imports
    get_vector_store from app.config.
    """
    return get_chroma_collection()


# ---------------------------------------------------------------------
# PROVIDER INITIALIZATION HELPERS
# ---------------------------------------------------------------------


@lru_cache()
def _get_openai_client() -> AsyncOpenAI:
    """Async OpenAI client (used only when LLM_PROVIDER='openai')."""
    client = AsyncOpenAI(
        api_key=settings.LLM_API_KEY,
        base_url=settings.LLM_API_BASE or None,
    )
    return client


@lru_cache()
def _configure_gemini() -> None:
    """Configure Gemini client (used when LLM_PROVIDER='gemini')."""
    # Force the GA endpoint (v1) to ensure model names like gemini-1.5-flash
    # resolve correctly.
    genai.configure(
        api_key=settings.LLM_API_KEY,
        client_options={"api_endpoint": "https://generativelanguage.googleapis.com"},
        transport="rest",
    )
    logger.info("Gemini client configured.")


# ---------------------------------------------------------------------
# LLM CALL (OpenAI or Gemini)
# ---------------------------------------------------------------------


async def llm_call(
    prompt: str,
    system_prompt: Optional[str] = None,
    json_mode: bool = False,
    max_tokens: int = 512,
    temperature: float = 0.2,
) -> str:
    """
    Generic LLM call that supports OpenAI or Gemini depending on
    settings.LLM_PROVIDER.
    """
    provider = settings.LLM_PROVIDER.lower()
    logger.info(
        f"LLM call using provider={provider}, model={settings.LLM_MODEL}, "
        f"json_mode={json_mode}"
    )

    # ---------------- OpenAI path ----------------
    if provider == "openai":
        client = _get_openai_client()

        messages: List[Dict[str, str]] = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        kwargs: Dict[str, Any] = {
            "model": settings.LLM_MODEL,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }

        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}

        try:
            response = await client.chat.completions.create(**kwargs)
            content = response.choices[0].message.content or ""
            return content
        except Exception as e:
            logger.error(f"LLM call (OpenAI) failed: {e}", exc_info=True)
            raise

    # ---------------- Gemini path ---------------- 
    if provider == "gemini":
        _configure_gemini()

        full_prompt = (
            f"{system_prompt}\n\n{prompt}" if system_prompt else prompt
        )

        # GenerativeModel expects just the model name, not "models/" prefix
        # Remove "models/" prefix if present
        gemini_model = settings.LLM_MODEL
        if gemini_model.startswith("models/"):
            gemini_model = gemini_model.replace("models/", "")

        try:
            # Simplified model creation - use dict for generation config
            generation_config = {
                "temperature": temperature,
                "max_output_tokens": max_tokens,
            }
            
            # Create model
            model = genai.GenerativeModel(
                gemini_model,
                generation_config=generation_config
            )
            
            # sync call inside async - use run_in_executor to avoid blocking
            import asyncio
            
            def _generate_sync():
                """Helper function to run sync Gemini call"""
                return model.generate_content(full_prompt)
            
            try:
                loop = asyncio.get_running_loop()
                response = await loop.run_in_executor(None, _generate_sync)
            except RuntimeError:
                # No running loop, call directly (shouldn't happen in async function)
                response = model.generate_content(full_prompt)
            text = getattr(response, "text", None)

            if not text and hasattr(response, "candidates"):
                for c in response.candidates:
                    # Check if content was blocked
                    if hasattr(c, "finish_reason"):
                        if c.finish_reason and "SAFETY" in str(c.finish_reason):
                            logger.warning(f"Content blocked by safety filter: {c.finish_reason}")
                            continue
                    
                    if getattr(c, "content", None) and getattr(c.content, "parts", None):
                        parts = c.content.parts
                        text = "".join(
                            getattr(p, "text", "") for p in parts
                        ).strip()
                        if text:
                            break

            if not text:
                # Check if response was blocked
                if hasattr(response, "prompt_feedback"):
                    fb = response.prompt_feedback
                    if hasattr(fb, "block_reason") and fb.block_reason:
                        logger.error(f"Prompt was blocked by safety filter: {fb.block_reason}")
                        raise ValueError(f"Prompt was blocked: {fb.block_reason}")
                
                # Log detailed response info for debugging
                logger.error(f"Gemini response details: {dir(response)}")
                if hasattr(response, "candidates"):
                    for i, c in enumerate(response.candidates):
                        logger.error(f"Candidate {i}: finish_reason={getattr(c, 'finish_reason', None)}")
                
                raise ValueError("No text generated from Gemini model - check API key and model availability")

            logger.info(f"Successfully generated {len(text)} characters from Gemini")
            return text
        except Exception as e:
            error_msg = str(e)
            logger.error(f"LLM call (Gemini) failed: {error_msg}", exc_info=True)
            
            # Provide helpful error message for model not found
            if "not found" in error_msg.lower() or "404" in error_msg:
                logger.error(
                    f"Model '{gemini_model}' not found. "
                    f"Try using 'gemini-pro' or 'gemini-1.5-pro' instead. "
                    f"Update LLM_MODEL in your .env file."
                )
            raise

    # ---------------- Unknown provider ----------------
    raise RuntimeError(f"Unsupported LLM_PROVIDER: {settings.LLM_PROVIDER}")


# ---------------------------------------------------------------------
# EMBEDDINGS (OpenAI or Gemini)
# ---------------------------------------------------------------------


async def embed_texts(texts: List[str]) -> List[List[float]]:
    """
    Generate embeddings for a list of texts.

    Uses:
      - OpenAI embeddings when LLM_PROVIDER='openai'
      - Gemini text-embedding-004 (or configured model) when LLM_PROVIDER='gemini'
    """
    provider = settings.LLM_PROVIDER.lower()
    logger.info(
        f"Generating embeddings via provider={provider}, "
        f"model={settings.EMBEDDING_MODEL}, dim={settings.EMBEDDING_DIM}"
    )

    # -------------- OpenAI embeddings --------------
    if provider == "openai":
        client = _get_openai_client()
        try:
            response = await client.embeddings.create(
                model=settings.EMBEDDING_MODEL,
                input=texts,
            )
            embeddings: List[List[float]] = [
                d.embedding for d in response.data
            ]
            return embeddings
        except Exception as e:
            logger.error(
                f"Embedding generation (OpenAI) failed: {e}", exc_info=True
            )
            # Fallback to dummy embeddings
            return [
                [0.0] * settings.EMBEDDING_DIM for _ in texts
            ]

    # -------------- Gemini embeddings --------------
    if provider == "gemini":
        _configure_gemini()
        vectors: List[List[float]] = []

        # Embedding model name - remove "models/" prefix if present
        embedding_model = settings.EMBEDDING_MODEL
        if embedding_model.startswith("models/"):
            embedding_model = embedding_model.replace("models/", "")

        try:
            for t in texts:
                resp = genai.embed_content(
                    model=embedding_model,
                    content=t,
                    task_type="retrieval_document",
                )
                vec = resp["embedding"]

                # Ensure length == EMBEDDING_DIM
                if len(vec) > settings.EMBEDDING_DIM:
                    vec = vec[: settings.EMBEDDING_DIM]
                elif len(vec) < settings.EMBEDDING_DIM:
                    vec = vec + [0.0] * (settings.EMBEDDING_DIM - len(vec))

                vectors.append(vec)
            return vectors
        except Exception as e:
            logger.error(
                f"Embedding generation (Gemini) failed: {e}", exc_info=True
            )
            return [
                [0.0] * settings.EMBEDDING_DIM for _ in texts
            ]

    # -------------- Unknown provider -------------- 
    raise RuntimeError(
        f"Unsupported LLM_PROVIDER for embeddings: {settings.LLM_PROVIDER}"
    )


# ---------------------------------------------------------------------
# ADDITIONAL HELPER FUNCTIONS
# ---------------------------------------------------------------------


def summarize_paths(graph_paths: List[Any]) -> str:
    """
    Summarize a list of GraphPath objects into a readable string.
    
    Args:
        graph_paths: List of GraphPath objects from app.models.
    
    Returns:
        Human-readable summary string.
    """
    if not graph_paths:
        return "No graph paths found."
    
    lines: List[str] = []
    for i, path in enumerate(graph_paths[:10], 1):  # Limit to first 10
        nodes_str = " → ".join(path.nodes) if hasattr(path, 'nodes') else "unknown"
        rels_str = ", ".join(path.rel_types) if hasattr(path, 'rel_types') else "unknown"
        lines.append(f"Path {i}: {nodes_str} (relations: {rels_str})")
    
    if len(graph_paths) > 10:
        lines.append(f"... and {len(graph_paths) - 10} more paths")
    
    return "\n".join(lines) if lines else "No graph paths found."


def select_top_chunks_for_context(
    chunks: List[Any],
    max_tokens: int = 2000,
) -> List[Any]:
    """
    Select top chunks that fit within a token budget.
    
    Args:
        chunks: List of Chunk objects (or objects with .text attribute).
        max_tokens: Maximum approximate tokens to include.
    
    Returns:
        Subset of chunks fitting in token budget.
    """
    selected: List[Any] = []
    token_count = 0
    
    for chunk in chunks:
        text = getattr(chunk, 'text', str(chunk))
        tokens = len(text.split())
        if token_count + tokens > max_tokens:
            break
        selected.append(chunk)
        token_count += tokens
    
    return selected


def dedupe_chunks(chunks: List[Any]) -> List[Any]:
    """
    Deduplicate chunks by ID.
    
    Args:
        chunks: List of Chunk objects (or objects with .id attribute).
    
    Returns:
        Deduplicated list preserving order.
    """
    return dedupe(chunks, key_fn=lambda c: getattr(c, 'id', id(c)))


def dedupe_entities(entities: List[Any]) -> List[Any]:
    """
    Deduplicate entities by (name, type).
    
    Args:
        entities: List of Entity objects (or objects with .name and .type).
    
    Returns:
        Deduplicated list preserving order.
    """
    return dedupe(entities, key_fn=lambda e: (getattr(e, 'name', ''), getattr(e, 'type', '')))
