"""
API routers for GraphRAG Engine.
Provides REST API endpoints for frontend.
"""

from fastapi import APIRouter, HTTPException
from typing import List, Optional
from datetime import datetime
import uuid
from pydantic import BaseModel

# In-memory storage for demo (replace with database in production)
conversations_db: dict = {}
datasets_db: dict = {}
documents_db: dict = {}
messages_db: dict = {}

# Create router
router = APIRouter(prefix="/api/v1", tags=["api"])


# -----------------------------------------------------------------------------
# Models
# -----------------------------------------------------------------------------

class ConversationCreate(BaseModel):
    title: str
    dataset_id: Optional[str] = None


class ConversationUpdate(BaseModel):
    title: Optional[str] = None
    starred: Optional[bool] = None


class MessageCreate(BaseModel):
    role: str
    content: str
    conversation_id: Optional[str] = None


class DatasetCreate(BaseModel):
    name: str
    description: Optional[str] = None


class DatasetUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


# -----------------------------------------------------------------------------
# Health & Info
# -----------------------------------------------------------------------------

@router.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "ok"}


# -----------------------------------------------------------------------------
# Conversations
# -----------------------------------------------------------------------------

@router.get("/conversations")
def get_conversations() -> List[dict]:
    """Get all conversations."""
    return list(conversations_db.values())


@router.get("/conversations/{conversation_id}")
def get_conversation(conversation_id: str) -> dict:
    """Get a conversation by ID."""
    if conversation_id not in conversations_db:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    conversation = conversations_db[conversation_id]
    # Get messages for this conversation
    messages = [msg for msg in messages_db.values() if msg.get("conversation_id") == conversation_id]
    conversation["messages"] = sorted(messages, key=lambda x: x.get("created_at", ""))
    
    return conversation


@router.post("/conversations")
def create_conversation(data: ConversationCreate) -> dict:
    """Create a new conversation."""
    conversation_id = str(uuid.uuid4())
    now = datetime.utcnow().isoformat()
    
    conversation = {
        "id": conversation_id,
        "title": data.title,
        "created_at": now,
        "updated_at": now,
        "message_count": 0,
        "starred": False,
        "dataset_id": data.dataset_id,
    }
    
    conversations_db[conversation_id] = conversation
    return conversation


@router.patch("/conversations/{conversation_id}")
def update_conversation(conversation_id: str, data: ConversationUpdate) -> dict:
    """Update a conversation."""
    if conversation_id not in conversations_db:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    conversation = conversations_db[conversation_id]
    if data.title is not None:
        conversation["title"] = data.title
    if data.starred is not None:
        conversation["starred"] = data.starred
    
    conversation["updated_at"] = datetime.utcnow().isoformat()
    return conversation


@router.delete("/conversations/{conversation_id}")
def delete_conversation(conversation_id: str):
    """Delete a conversation."""
    if conversation_id not in conversations_db:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    del conversations_db[conversation_id]
    # Also delete associated messages
    messages_to_delete = [msg_id for msg_id, msg in messages_db.items() 
                         if msg.get("conversation_id") == conversation_id]
    for msg_id in messages_to_delete:
        del messages_db[msg_id]
    
    return {"status": "deleted"}


# -----------------------------------------------------------------------------
# Chat
# -----------------------------------------------------------------------------

@router.post("/chat")
def chat_endpoint(request: dict) -> dict:
    """
    Chat endpoint - forwards to the main query endpoint.
    This is a compatibility layer for the frontend chat API.
    """
    from app.models import QueryRequest, QueryResponse, Answer
    from app.planner.query_planner import generate_plan
    from app.reasoning.workflow import execute_plan
    from app.reasoning.answer import synthesize_answer
    from app.config import logger
    import time
    
    # Convert chat request to query request
    messages = request.get("messages", [])
    if not messages:
        raise HTTPException(status_code=400, detail="No messages provided")
    
    # Get the last user message
    user_messages = [msg for msg in messages if msg.get("role") == "user"]
    if not user_messages:
        raise HTTPException(status_code=400, detail="No user message found")
    
    query_text = user_messages[-1].get("content", "")
    if not query_text:
        raise HTTPException(status_code=400, detail="Empty query")
    
    # Create query request
    params = request.get("params", {})
    query_req = QueryRequest(
        query=query_text,
        use_vector=params.get("use_vector", True),
        use_graph=params.get("use_graph", True),
        max_hops=params.get("max_hops", 3),
        top_k=params.get("top_k", 5),
    )
    
    # Execute query pipeline
    t0 = time.time()
    try:
        # 1. Plan
        plan = generate_plan(query_req.query, max_hops=query_req.max_hops)
        if query_req.use_vector and query_req.use_graph:
            plan.retrieval_strategy = "hybrid"
        elif query_req.use_vector:
            plan.retrieval_strategy = "vector_only"
        elif query_req.use_graph:
            plan.retrieval_strategy = "graph_only"
        else:
            plan.retrieval_strategy = "vector_only"
        plan.max_hops = query_req.max_hops
        t1 = time.time()
        
        # 2. Execute plan
        state = execute_plan(plan, top_k=query_req.top_k)
        t2 = time.time()
        
        # 3. Answer synthesis
        answer = synthesize_answer(state)
        t3 = time.time()
        
        retrieval_time_ms = (t2 - t1) * 1000.0
        reasoning_time_ms = (t3 - t2) * 1000.0
        total_time_ms = (t3 - t0) * 1000.0
        
        response = QueryResponse(
            query=query_req.query,
            answer=answer,
            retrieval_time_ms=retrieval_time_ms,
            reasoning_time_ms=reasoning_time_ms,
            total_time_ms=total_time_ms,
        )
    except Exception as e:
        logger.error(f"Chat endpoint failed: {e}", exc_info=True)
        fallback_answer = Answer(
            answer_text=f"I encountered an error processing your query: {str(e)}",
            citations=[],
            reasoning_trace="Error occurred during query processing.",
            confidence=0.0,
        )
        response = QueryResponse(
            query=query_text,
            answer=fallback_answer,
            retrieval_time_ms=0.0,
            reasoning_time_ms=0.0,
            total_time_ms=(time.time() - t0) * 1000.0,
        )
    
    # Convert to chat response format
    message_id = str(uuid.uuid4())
    conversation_id = request.get("conversation_id") or str(uuid.uuid4())
    
    # Create assistant message
    assistant_message = {
        "id": message_id,
        "role": "assistant",
        "content": response.answer.answer_text,
        "created_at": datetime.utcnow().isoformat(),
        "meta": {
            "confidence": response.answer.confidence,
            "citations": [
                {
                    "doc_id": cit.get("doc_id", ""),
                    "chunk_id": cit.get("chunk_id", ""),
                    "note": cit.get("note", ""),
                    "score": cit.get("score", 0.0),
                    "excerpt": cit.get("excerpt", ""),
                }
                for cit in response.answer.citations
            ],
            "timing": {
                "total_ms": response.total_time_ms,
                "retrieval_ms": response.retrieval_time_ms,
                "reasoning_ms": response.reasoning_time_ms,
            },
        },
    }
    
    # Save messages if conversation_id provided
    if conversation_id:
        if conversation_id not in conversations_db:
            # Create conversation if it doesn't exist
            conversations_db[conversation_id] = {
                "id": conversation_id,
                "title": query_text[:50] + "..." if len(query_text) > 50 else query_text,
                "created_at": datetime.utcnow().isoformat(),
                "updated_at": datetime.utcnow().isoformat(),
                "message_count": 0,
                "starred": False,
            }
        
        # Save user message
        user_msg_id = str(uuid.uuid4())
        messages_db[user_msg_id] = {
            "id": user_msg_id,
            "conversation_id": conversation_id,
            "role": "user",
            "content": query_text,
            "created_at": datetime.utcnow().isoformat(),
        }
        
        # Save assistant message
        assistant_message["conversation_id"] = conversation_id
        messages_db[message_id] = assistant_message
        
        # Update conversation
        conv = conversations_db[conversation_id]
        conv["message_count"] = len([m for m in messages_db.values() if m.get("conversation_id") == conversation_id])
        conv["updated_at"] = datetime.utcnow().isoformat()
    
    return {
        "message": assistant_message,
        "conversation_id": conversation_id,
    }


# -----------------------------------------------------------------------------
# Datasets
# -----------------------------------------------------------------------------

@router.get("/datasets")
def get_datasets() -> List[dict]:
    """Get all datasets."""
    return list(datasets_db.values())


@router.get("/datasets/{dataset_id}")
def get_dataset(dataset_id: str) -> dict:
    """Get a dataset by ID."""
    if dataset_id not in datasets_db:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return datasets_db[dataset_id]


@router.post("/datasets")
def create_dataset(data: DatasetCreate) -> dict:
    """Create a new dataset."""
    dataset_id = str(uuid.uuid4())
    now = datetime.utcnow().isoformat()
    
    dataset = {
        "id": dataset_id,
        "name": data.name,
        "description": data.description,
        "document_count": 0,
        "status": "ready",
        "created_at": now,
    }
    
    datasets_db[dataset_id] = dataset
    return dataset


@router.patch("/datasets/{dataset_id}")
def update_dataset(dataset_id: str, data: DatasetUpdate) -> dict:
    """Update a dataset."""
    if dataset_id not in datasets_db:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    dataset = datasets_db[dataset_id]
    if data.name is not None:
        dataset["name"] = data.name
    if data.description is not None:
        dataset["description"] = data.description
    
    return dataset


@router.delete("/datasets/{dataset_id}")
def delete_dataset(dataset_id: str):
    """Delete a dataset."""
    if dataset_id not in datasets_db:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    del datasets_db[dataset_id]
    return {"status": "deleted"}


@router.post("/datasets/{dataset_id}/documents")
def upload_documents(dataset_id: str) -> dict:
    """Upload documents to a dataset."""
    if dataset_id not in datasets_db:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    # For now, just return success
    # In production, this would process and store the files
    # Note: File upload implementation would go here
    uploaded = 0
    
    dataset = datasets_db[dataset_id]
    dataset["document_count"] += uploaded
    
    return {"uploaded": uploaded, "failed": 0}


# -----------------------------------------------------------------------------
# Documents
# -----------------------------------------------------------------------------

@router.get("/documents/{document_id}")
def get_document(document_id: str) -> dict:
    """Get a document by ID."""
    if document_id not in documents_db:
        raise HTTPException(status_code=404, detail="Document not found")
    return documents_db[document_id]

