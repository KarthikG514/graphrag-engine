"""
Admin/Governance API for GraphRAG Engine.

This module provides endpoints for knowledge governance, entity verification,
and deduplication management.
"""

from fastapi import APIRouter, HTTPException, status
from typing import List, Dict, Any
from pydantic import BaseModel
from ...services.graph_store import graph_store_service
from ...processors.deduplication import deduplication_service
from ...processors.promotion import knowledge_promotion_service
from ...schemas.feedback import FeedbackCreate, FeedbackResponse
from ...core.logging import get_logger
from datetime import datetime
import uuid


logger = get_logger()
router = APIRouter()


class VerifyEntityRequest(BaseModel):
    """Request model for entity verification."""
    reason: str = "Manual verification"


class MergeEntitiesRequest(BaseModel):
    """Request model for entity merging."""
    primary_id: int
    secondary_id: int
    reason: str = "Duplicate detected"


@router.get("/entities/unverified")
async def get_unverified_entities():
    """
    Get all unverified (TempEntity) nodes sorted by mention count.
    
    Returns:
        List[Dict]: List of unverified entities with their statistics
    """
    try:
        logger.info("Fetching unverified entities")
        
        if not graph_store_service._connected:
            await graph_store_service.aconnect()
        
        query = """
        MATCH (temp:TempEntity)
        OPTIONAL MATCH (source:Source)-[:PROVIDES]->(chunk:Chunk)-[:MENTIONS]->(temp)
        WITH temp, count(DISTINCT source) as source_count, 
             count(DISTINCT chunk) as mention_count
        RETURN id(temp) as id,
               temp.name as name,
               temp.type as type,
               temp.description as description,
               temp.is_permanent as is_permanent,
               source_count,
               mention_count
        ORDER BY source_count DESC, mention_count DESC
        """
        
        results = await graph_store_service.aexecute_query(query)
        
        logger.info(f"Found {len(results)} unverified entities")
        return {
            "entities": results,
            "total": len(results)
        }
        
    except Exception as e:
        logger.error(f"Error fetching unverified entities: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch unverified entities: {str(e)}"
        )


@router.post("/entities/{entity_id}/verify")
async def verify_entity(entity_id: int, request: VerifyEntityRequest):
    """
    Manually promote a TempEntity to a permanent Entity.
    
    Args:
        entity_id (int): ID of the entity to verify
        request (VerifyEntityRequest): Verification details
        
    Returns:
        Dict: Verification result
    """
    try:
        logger.info(f"Verifying entity {entity_id}: {request.reason}")
        
        if not graph_store_service._connected:
            await graph_store_service.aconnect()
        
        # Get entity details first
        get_entity_query = """
        MATCH (temp) WHERE id(temp) = $entity_id
        RETURN temp.name as name, temp.type as type, labels(temp) as labels
        """
        
        entity_result = await graph_store_service.aexecute_query(
            get_entity_query,
            {"entity_id": entity_id}
        )
        
        if not entity_result:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Entity with id {entity_id} not found"
            )
        
        entity_data = entity_result[0]
        
        # Check if it's already permanent
        if 'Entity' in entity_data.get('labels', []):
            return {
                "success": True,
                "message": "Entity is already permanent",
                "entity_id": entity_id
            }
        
        # Promote using the existing promotion service
        promoted = await knowledge_promotion_service.promote_entity_if_needed(
            entity_data['name'],
            entity_data['type']
        )
        
        if not promoted:
            # Force promotion even if conditions aren't met
            promotion_query = """
            MATCH (temp:TempEntity) WHERE id(temp) = $entity_id
            WITH temp
            CREATE (e:Entity {
                name: temp.name,
                type: temp.type,
                description: temp.description,
                is_permanent: true
            })
            WITH temp, e
            // Copy all relationships
            OPTIONAL MATCH (temp)<-[r_in]-(other)
            FOREACH (rel IN CASE WHEN r_in IS NOT NULL THEN [r_in] ELSE [] END |
                CREATE (other)-[:MENTIONS {confidence: rel.confidence}]->(e)
            )
            WITH temp, e
            OPTIONAL MATCH (temp)-[r_out]->(other)
            FOREACH (rel IN CASE WHEN r_out IS NOT NULL THEN [r_out] ELSE [] END |
                CREATE (e)-[:RELATED_TO {description: rel.description}]->(other)
            )
            WITH temp, e
            DETACH DELETE temp
            RETURN id(e) as new_id
            """
            
            result = await graph_store_service.aexecute_query(
                promotion_query,
                {"entity_id": entity_id}
            )
            
            new_id = result[0]['new_id'] if result else None
        
        logger.info(f"Entity {entity_id} verified successfully")
        
        return {
            "success": True,
            "message": "Entity verified and promoted to permanent",
            "entity_id": entity_id,
            "reason": request.reason
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error verifying entity: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to verify entity: {str(e)}"
        )


@router.post("/entities/merge")
async def merge_entities(request: MergeEntitiesRequest):
    """
    Merge two entities, keeping the primary and deleting the secondary.
    
    Args:
        request (MergeEntitiesRequest): Merge request details
        
    Returns:
        Dict: Merge operation result
    """
    try:
        logger.info(f"Merging entities: primary={request.primary_id}, secondary={request.secondary_id}, reason={request.reason}")
        
        result = await deduplication_service.merge_entities(
            request.primary_id,
            request.secondary_id
        )
        
        result["reason"] = request.reason
        
        logger.info(f"Entities merged successfully")
        
        return result
        
    except Exception as e:
        logger.error(f"Error merging entities: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to merge entities: {str(e)}"
        )


@router.get("/entities/duplicates")
async def get_duplicate_suggestions(threshold: float = 0.85):
    """
    Get high-confidence duplicate entity suggestions.
    
    Args:
        threshold (float): Minimum similarity threshold (0.0-1.0)
        
    Returns:
        List[Dict]: List of potential duplicate pairs with similarity scores
    """
    try:
        logger.info(f"Finding duplicate suggestions with threshold {threshold}")
        
        duplicates = await deduplication_service.find_duplicate_candidates(threshold)
        
        # Format results for API response
        formatted_duplicates = []
        for entity1, entity2, similarity in duplicates:
            formatted_duplicates.append({
                "entity1": {
                    "id": entity1.get('id'),
                    "name": entity1.get('name'),
                    "type": entity1.get('type'),
                    "description": entity1.get('description')
                },
                "entity2": {
                    "id": entity2.get('id'),
                    "name": entity2.get('name'),
                    "type": entity2.get('type'),
                    "description": entity2.get('description')
                },
                "similarity": similarity
            })
        
        logger.info(f"Found {len(formatted_duplicates)} potential duplicates")
        
        return {
            "duplicates": formatted_duplicates,
            "total": len(formatted_duplicates),
            "threshold": threshold
        }
        
    except Exception as e:
        logger.error(f"Error finding duplicates: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to find duplicates: {str(e)}"
        )


@router.get("/entities/stats")
async def get_entity_statistics():
    """
    Get overall entity statistics for the knowledge graph.
    
    Returns:
        Dict: Entity statistics including counts by type
    """
    try:
        logger.info("Fetching entity statistics")
        
        if not graph_store_service._connected:
            await graph_store_service.aconnect()
        
        stats_query = """
        // Count permanent entities
        MATCH (perm:Entity)
        WITH count(perm) as permanent_count
        
        // Count temporary entities
        MATCH (temp:TempEntity)
        WITH permanent_count, count(temp) as temporary_count
        
        // Count total relationships
        MATCH ()-[r:MENTIONS|RELATED_TO]->()
        WITH permanent_count, temporary_count, count(r) as relationship_count
        
        // Count sources
        MATCH (s:Source)
        WITH permanent_count, temporary_count, relationship_count, count(s) as source_count
        
        RETURN permanent_count, temporary_count, relationship_count, source_count
        """
        
        result = await graph_store_service.aexecute_query(stats_query)
        
        if result:
            stats = result[0]
        else:
            stats = {
                "permanent_count": 0,
                "temporary_count": 0,
                "relationship_count": 0,
                "source_count": 0
            }
        
        logger.info(f"Entity statistics: {stats}")
        
        return {
            "statistics": stats,
            "total_entities": stats.get('permanent_count', 0) + stats.get('temporary_count', 0)
        }
        
    except Exception as e:
        logger.error(f"Error fetching entity statistics: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch entity statistics: {str(e)}"
        )


@router.post("/feedback", response_model=FeedbackResponse)
async def submit_feedback(feedback: FeedbackCreate):
    """
    Submit user feedback for a query response.
    
    Links feedback to Source nodes in Neo4j to track reliability.
    
    Args:
        feedback (FeedbackCreate): Feedback details
        
    Returns:
        FeedbackResponse: Created feedback with ID
    """
    try:
        logger.info(f"Submitting feedback for query: {feedback.query_id}, rating: {feedback.rating}")
        
        if not graph_store_service._connected:
            await graph_store_service.aconnect()
        
        # Create feedback node
        feedback_id = str(uuid.uuid4())
        timestamp = datetime.utcnow()
        
        feedback_query = """
        CREATE (f:Feedback {
            id: $feedback_id,
            query_id: $query_id,
            rating: $rating,
            comment: $comment,
            timestamp: datetime($timestamp)
        })
        
        WITH f
        UNWIND $sources_used as source_url
        MATCH (s:Source {url: source_url})
        
        // Link feedback to sources
        MERGE (f)-[:RATED]->(s)
        
        // Update source reliability score
        WITH s, f
        OPTIONAL MATCH (s)<-[r:RATED]-()
        WITH s, 
             count(CASE WHEN r IS NOT NULL AND r.rating > 0 THEN 1 END) as positive_count,
             count(r) as total_count
        SET s.reliability_score = CASE 
            WHEN total_count > 0 THEN toFloat(positive_count) / total_count
            ELSE 0.5
        END
        
        RETURN f
        """
        
        result = await graph_store_service.aexecute_query(
            feedback_query,
            {
                "feedback_id": feedback_id,
                "query_id": feedback.query_id,
                "rating": feedback.rating,
                "comment": feedback.comment or "",
                "timestamp": timestamp.isoformat(),
                "sources_used": feedback.sources_used
            }
        )
        
        logger.info(f"Feedback {feedback_id} submitted successfully")
        
        return FeedbackResponse(
            id=feedback_id,
            query_id=feedback.query_id,
            rating=feedback.rating,
            comment=feedback.comment,
            sources_used=feedback.sources_used,
            timestamp=timestamp
        )
        
    except Exception as e:
        logger.error(f"Error submitting feedback: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to submit feedback: {str(e)}"
        )


@router.get("/analytics/metrics")
async def get_analytics_metrics():
    """
    Get analytics metrics for the dashboard.
    
    Returns metrics on:
    - Faithfulness scores over time
    - Token efficiency
    - Route usage statistics
    
    Returns:
        Dict: Analytics metrics
    """
    try:
        logger.info("Fetching analytics metrics")
        
        if not graph_store_service._connected:
            await graph_store_service.aconnect()
        
        # Get feedback and evaluation metrics
        metrics_query = """
        // Get average faithfulness over time (last 30 days)
        MATCH (f:Feedback)
        WHERE f.timestamp >= datetime() - duration('P30D')
        WITH date(f.timestamp) as day, avg(f.rating) as avg_rating
        ORDER BY day DESC
        LIMIT 30
        
        WITH collect({date: toString(day), rating: avg_rating}) as faithfulness_data
        
        // Get route usage statistics
        MATCH (q:Query)
        WITH faithfulness_data, 
             q.route as route, 
             count(*) as count
        
        WITH faithfulness_data,
             collect({route: route, count: count}) as route_usage
        
        // Get token efficiency
        MATCH (q:Query)
        WHERE q.tokens_used IS NOT NULL AND q.answer_length IS NOT NULL
        WITH faithfulness_data, route_usage,
             avg(toFloat(q.answer_length) / q.tokens_used) as avg_efficiency
        
        RETURN faithfulness_data, route_usage, avg_efficiency
        """
        
        result = await graph_store_service.aexecute_query(metrics_query)
        
        if result and len(result) > 0:
            metrics = result[0]
        else:
            metrics = {
                "faithfulness_data": [],
                "route_usage": [],
                "avg_efficiency": 0.0
            }
        
        logger.info(f"Analytics metrics retrieved")
        
        return {
            "faithfulness_over_time": metrics.get('faithfulness_data', []),
            "route_usage": metrics.get('route_usage', []),
            "token_efficiency": metrics.get('avg_efficiency', 0.0)
        }
        
    except Exception as e:
        logger.error(f"Error fetching analytics metrics: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch analytics metrics: {str(e)}"
        )
