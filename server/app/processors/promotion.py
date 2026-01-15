"""
Knowledge Promotion Logic for GraphRAG Engine.

This module implements the logic for promoting temporary entities to permanent entities
based on their frequency of mention across different sources.
"""

from typing import Dict, Any, Optional
from ..services.graph_store import graph_store_service
from ..core.schema import CypherTemplates, NodeType
from ..core.logging import get_logger
from ..core.exceptions import GraphStoreError


logger = get_logger()


class KnowledgePromotionService:
    """
    Service for managing the promotion of temporary entities to permanent entities.
    
    This service checks if entities already exist in Neo4j before creating them,
    promotes temporary entities to permanent ones when they meet certain criteria,
    and updates relationship confidence scores based on frequency.
    """
    
    def __init__(self):
        """
        Initialize the Knowledge Promotion Service.
        """
        self.graph_service = graph_store_service
    
    async def check_entity_exists(self, name: str, entity_type: str) -> Optional[Dict[str, Any]]:
        """
        Check if an entity already exists in Neo4j.
        
        Args:
            name (str): Name of the entity
            entity_type (str): Type of the entity
            
        Returns:
            Optional[Dict[str, Any]]: Entity data if it exists, None otherwise
        """
        try:
            # Use the predefined query template
            result = await self.graph_service.aexecute_query(
                CypherTemplates.ENTITY_EXISTS,
                {"name": name, "type": entity_type}
            )
            
            if result:
                logger.debug(f"Entity {name} ({entity_type}) already exists")
                return result[0]  # Return the first match
            else:
                logger.debug(f"Entity {name} ({entity_type}) does not exist")
                return None
                
        except Exception as e:
            logger.error(f"Error checking if entity exists: {str(e)}")
            raise GraphStoreError(f"Failed to check entity existence: {str(e)}")
    
    async def promote_entity_if_needed(self, name: str, entity_type: str) -> bool:
        """
        Check if an entity should be promoted from temporary to permanent.
        
        An entity is promoted if it exists as a 'TempEntity' and is mentioned 
        by 3+ different Sources.
        
        Args:
            name (str): Name of the entity
            entity_type (str): Type of the entity
            
        Returns:
            bool: True if the entity was promoted, False otherwise
        """
        try:
            # Count how many different sources mention this entity
            result = await self.graph_service.aexecute_query(
                CypherTemplates.COUNT_SOURCES_MENTIONING_ENTITY,
                {"name": name, "type": entity_type}
            )
            
            if result:
                source_count = result[0].get('source_count', 0)
                logger.debug(f"Entity {name} ({entity_type}) mentioned by {source_count} sources")
                
                # If mentioned by 3+ sources and is a TempEntity, promote it
                if source_count >= 3:
                    # Check if it's currently a TempEntity
                    entity_result = await self.graph_service.aexecute_query(
                        CypherTemplates.ENTITY_EXISTS,
                        {"name": name, "type": entity_type}
                    )
                    
                    if entity_result and 'TempEntity' in str(entity_result[0]):
                        # Promote the TempEntity to Entity
                        promotion_result = await self.graph_service.aexecute_query(
                            CypherTemplates.PROMOTE_TEMP_ENTITY,
                            {"name": name, "type": entity_type}
                        )
                        
                        if promotion_result:
                            logger.info(f"Promoted entity {name} ({entity_type}) to permanent")
                            return True
                        else:
                            logger.warning(f"Failed to promote entity {name} ({entity_type})")
                            return False
            else:
                logger.debug(f"No sources found mentioning entity {name} ({entity_type})")
                
            return False
            
        except Exception as e:
            logger.error(f"Error during entity promotion check: {str(e)}")
            raise GraphStoreError(f"Failed to check entity promotion: {str(e)}")
    
    async def update_relationship_confidence(
        self, 
        chunk_embedding_id: str, 
        entity_name: str, 
        entity_type: str, 
        new_confidence: float
    ) -> bool:
        """
        Update the confidence score on a relationship based on frequency.
        
        Args:
            chunk_embedding_id (str): Embedding ID of the chunk
            entity_name (str): Name of the entity
            entity_type (str): Type of the entity
            new_confidence (float): New confidence score
            
        Returns:
            bool: True if the relationship was updated, False otherwise
        """
        try:
            result = await self.graph_service.aexecute_query(
                CypherTemplates.UPDATE_MENTIONS_CONFIDENCE,
                {
                    "chunk_embedding_id": chunk_embedding_id,
                    "entity_name": entity_name,
                    "entity_type": entity_type,
                    "new_confidence": new_confidence
                }
            )
            
            if result:
                logger.debug(f"Updated confidence for relationship between chunk {chunk_embedding_id} and entity {entity_name}")
                return True
            else:
                logger.warning(f"No relationship found to update for chunk {chunk_embedding_id} and entity {entity_name}")
                return False
                
        except Exception as e:
            logger.error(f"Error updating relationship confidence: {str(e)}")
            raise GraphStoreError(f"Failed to update relationship confidence: {str(e)}")
    
    async def process_knowledge_package(self, knowledge_package: Dict[str, Any]) -> None:
        """
        Process a knowledge package and apply promotion logic.
        
        This method:
        1. Checks if entities already exist before creating them
        2. Creates new entities if they don't exist
        3. Updates relationship confidences
        4. Checks for entity promotion opportunities
        
        Args:
            knowledge_package (Dict[str, Any]): The knowledge package to process
        """
        try:
            logger.info("Starting knowledge package processing with promotion logic")
            
            # Process source node
            source_data = knowledge_package["source"]
            await self.graph_service.aexecute_query(
                CypherTemplates.CREATE_SOURCE,
                {
                    "url": source_data["url"],
                    "type": source_data["type"],
                    "timestamp": source_data["timestamp"]
                }
            )
            
            # Process chunk nodes
            for chunk in knowledge_package.get("chunks", []):
                await self.graph_service.aexecute_query(
                    CypherTemplates.CREATE_CHUNK,
                    {
                        "text": chunk["text"],
                        "embedding_id": chunk["embedding_id"],
                        "index": chunk["index"]
                    }
                )
            
            # Process entity nodes and relationships
            for entity in knowledge_package.get("entities", []):
                # Check if entity already exists
                existing_entity = await self.check_entity_exists(
                    entity["name"], 
                    entity["type"]
                )
                
                if not existing_entity:
                    # Create the entity (as TempEntity initially)
                    await self.graph_service.aexecute_query(
                        CypherTemplates.CREATE_TEMP_ENTITY,
                        {
                            "name": entity["name"],
                            "type": entity["type"],
                            "description": entity["description"],
                            "is_permanent": entity["is_permanent"]
                        }
                    )
                    logger.debug(f"Created new TempEntity: {entity['name']} ({entity['type']})")
                else:
                    logger.debug(f"Entity already exists: {entity['name']} ({entity['type']})")
            
            # Process mentions relationships
            for mention in knowledge_package.get("mentions", []):
                # Check if relationship already exists, if so update confidence
                # For now, we'll create or update as needed
                await self.graph_service.aexecute_query(
                    CypherTemplates.CREATE_MENTIONS_RELATIONSHIP,
                    {
                        "chunk_embedding_id": mention["chunk_embedding_id"],
                        "entity_name": mention["entity_name"],
                        "entity_type": mention["entity_type"],
                        "confidence": mention["confidence"]
                    }
                )
            
            # Process related_to relationships
            for relationship in knowledge_package.get("relationships", []):
                # Determine which type of relationship query to use based on entity permanence
                # For simplicity, we'll create relationships between all entities
                await self.graph_service.aexecute_query(
                    CypherTemplates.CREATE_RELATED_TO_MIXED_RELATIONSHIP,
                    {
                        "entity1_name": relationship["entity1_name"],
                        "entity1_type": relationship["entity1_type"],
                        "entity2_name": relationship["entity2_name"],
                        "entity2_type": relationship["entity2_type"],
                        "description": relationship["description"]
                    }
                )
            
            # Process PROVIDES relationships
            source_url = knowledge_package["source"]["url"]
            for chunk in knowledge_package.get("chunks", []):
                await self.graph_service.aexecute_query(
                    CypherTemplates.CREATE_PROVIDES_RELATIONSHIP,
                    {
                        "source_url": source_url,
                        "embedding_id": chunk["embedding_id"]
                    }
                )
            
            # Check for promotion opportunities for all entities in this package
            for entity in knowledge_package.get("entities", []):
                await self.promote_entity_if_needed(
                    entity["name"], 
                    entity["type"]
                )
            
            logger.info("Knowledge package processing completed")
            
        except Exception as e:
            logger.error(f"Error processing knowledge package: {str(e)}")
            raise GraphStoreError(f"Failed to process knowledge package: {str(e)}")


# Global instance of the Knowledge Promotion Service
knowledge_promotion_service = KnowledgePromotionService()