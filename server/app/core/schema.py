"""
Graph Schema Definition for GraphRAG Engine.

This module defines the node types, relationships, and constraints for the Neo4j graph database.
"""

from typing import Dict, Any, Literal
from datetime import datetime


# Node Type Definitions
class NodeType:
    """
    Constants for node types in the graph schema.
    """
    SOURCE = "Source"
    CHUNK = "Chunk"
    ENTITY = "Entity"
    TEMP_ENTITY = "TempEntity"  # For temporary entities that may be promoted


# Relationship Type Definitions
class RelationshipType:
    """
    Constants for relationship types in the graph schema.
    """
    PROVIDES = "PROVIDES"
    MENTIONS = "MENTIONS"
    RELATED_TO = "RELATED_TO"


# Node Properties Schemas
class SourceProperties:
    """
    Schema for Source node properties.
    """
    @staticmethod
    def get_properties(url: str, source_type: Literal["web", "local"], timestamp: datetime) -> Dict[str, Any]:
        """
        Get properties for a Source node.
        
        Args:
            url (str): URL of the source
            source_type (Literal["web", "local"]): Type of the source
            timestamp (datetime): Timestamp of when the source was processed
            
        Returns:
            Dict[str, Any]: Properties for the Source node
        """
        return {
            "url": url,
            "type": source_type,
            "timestamp": timestamp.isoformat() if timestamp else datetime.utcnow().isoformat()
        }


class ChunkProperties:
    """
    Schema for Chunk node properties.
    """
    @staticmethod
    def get_properties(text: str, embedding_id: str, index: int) -> Dict[str, Any]:
        """
        Get properties for a Chunk node.
        
        Args:
            text (str): Text content of the chunk
            embedding_id (str): ID of the associated embedding
            index (int): Index position of the chunk in the original document
            
        Returns:
            Dict[str, Any]: Properties for the Chunk node
        """
        return {
            "text": text,
            "embedding_id": embedding_id,
            "index": index
        }


class EntityProperties:
    """
    Schema for Entity node properties.
    """
    @staticmethod
    def get_properties(name: str, entity_type: str, description: str, is_permanent: bool = False) -> Dict[str, Any]:
        """
        Get properties for an Entity node.
        
        Args:
            name (str): Name of the entity
            entity_type (str): Type/classification of the entity
            description (str): Description of the entity
            is_permanent (bool): Whether this entity is permanent (True) or temporary (False)
            
        Returns:
            Dict[str, Any]: Properties for the Entity node
        """
        return {
            "name": name,
            "type": entity_type,
            "description": description,
            "is_permanent": is_permanent
        }


# Relationship Properties Schemas
class MentionsRelationship:
    """
    Schema for MENTIONS relationship properties.
    """
    @staticmethod
    def get_properties(confidence: float) -> Dict[str, Any]:
        """
        Get properties for a MENTIONS relationship.
        
        Args:
            confidence (float): Confidence score for the mention relationship
            
        Returns:
            Dict[str, Any]: Properties for the MENTIONS relationship
        """
        return {
            "confidence": confidence
        }


class RelatedToRelationship:
    """
    Schema for RELATED_TO relationship properties.
    """
    @staticmethod
    def get_properties(description: str) -> Dict[str, Any]:
        """
        Get properties for a RELATED_TO relationship.
        
        Args:
            description (str): Description of the relationship
            
        Returns:
            Dict[str, Any]: Properties for the RELATED_TO relationship
        """
        return {
            "description": description
        }


# Cypher Query Templates
class CypherTemplates:
    """
    Predefined Cypher query templates for common operations.
    """
    
    # Create Source node
    CREATE_SOURCE = """
    MERGE (s:Source {url: $url})
    SET s.type = $type, s.timestamp = $timestamp
    RETURN s
    """
    
    # Create Chunk node
    CREATE_CHUNK = """
    MERGE (c:Chunk {embedding_id: $embedding_id})
    SET c.text = $text, c.index = $index
    RETURN c
    """
    
    # Create Entity node (with MERGE to ensure idempotency)
    CREATE_ENTITY = """
    MERGE (e:Entity {name: $name, type: $type})
    SET e.description = $description, e.is_permanent = $is_permanent
    RETURN e
    """
    
    # Create TempEntity node
    CREATE_TEMP_ENTITY = """
    MERGE (e:TempEntity {name: $name, type: $type})
    SET e.description = $description, e.is_permanent = $is_permanent
    RETURN e
    """
    
    # Create PROVIDES relationship
    CREATE_PROVIDES_RELATIONSHIP = """
    MATCH (source:Source {url: $source_url})
    MATCH (chunk:Chunk {embedding_id: $embedding_id})
    MERGE (source)-[:PROVIDES]->(chunk)
    RETURN source, chunk
    """
    
    # Create MENTIONS relationship
    CREATE_MENTIONS_RELATIONSHIP = """
    MATCH (chunk:Chunk {embedding_id: $chunk_embedding_id})
    OPTIONAL MATCH (entity:Entity {name: $entity_name, type: $entity_type})
    OPTIONAL MATCH (temp_entity:TempEntity {name: $entity_name, type: $entity_type})
    WITH chunk, entity, temp_entity
    CALL {
        WITH chunk, entity
        WITH chunk, entity WHERE entity IS NOT NULL
        CREATE (chunk)-[r:MENTIONS {confidence: $confidence}]->(entity)
        RETURN r
        UNION
        WITH chunk, temp_entity
        WITH chunk, temp_entity WHERE temp_entity IS NOT NULL
        CREATE (chunk)-[r:MENTIONS {confidence: $confidence}]->(temp_entity)
        RETURN r
    }
    RETURN chunk, CASE WHEN entity IS NOT NULL THEN entity ELSE temp_entity END AS matched_entity
    """
    
    # Create RELATED_TO relationship between Entities
    CREATE_RELATED_TO_RELATIONSHIP = """
    MATCH (e1:Entity {name: $entity1_name, type: $entity1_type})
    MATCH (e2:Entity {name: $entity2_name, type: $entity2_type})
    MERGE (e1)-[:RELATED_TO {description: $description}]->(e2)
    RETURN e1, e2
    """
    
    # Create RELATED_TO relationship between TempEntities
    CREATE_RELATED_TO_TEMP_RELATIONSHIP = """
    MATCH (e1:TempEntity {name: $entity1_name, type: $entity1_type})
    MATCH (e2:TempEntity {name: $entity2_name, type: $entity2_type})
    MERGE (e1)-[:RELATED_TO {description: $description}]->(e2)
    RETURN e1, e2
    """
    
    # Create RELATED_TO relationship between Entity and TempEntity
    CREATE_RELATED_TO_MIXED_RELATIONSHIP = """
    MATCH (e1:Entity {name: $entity1_name, type: $entity1_type})
    MATCH (e2:TempEntity {name: $entity2_name, type: $entity2_type})
    MERGE (e1)-[:RELATED_TO {description: $description}]->(e2)
    RETURN e1, e2
    """
    
    # Query to check if an entity exists
    ENTITY_EXISTS = """
    MATCH (e) WHERE (e:Entity OR e:TempEntity) AND e.name = $name AND e.type = $type
    RETURN e
    """
    
    # Query to promote TempEntity to Entity
    PROMOTE_TEMP_ENTITY = """
    MATCH (temp:TempEntity {name: $name, type: $type})
    WITH temp
    CALL {
        WITH temp
        CREATE (e:Entity {name: temp.name, type: temp.type, description: temp.description, is_permanent: true})
        WITH temp, e
        // Copy relationships from temp to new entity
        MATCH (temp)<-[r_in]-(other) WHERE type(r_in) IN ['MENTIONS', 'RELATED_TO']
        CREATE (other)-[new_r_in:type(r_in) {confidence: r_in.confidence, description: r_in.description}]->(e)
        WITH temp, e, r_in, other
        DELETE r_in
        RETURN count(new_r_in) as in_count
        UNION
        WITH temp, e
        MATCH (temp)-[r_out]->(other) WHERE type(r_out) IN ['MENTIONS', 'RELATED_TO']
        CREATE (e)-[new_r_out:type(r_out) {confidence: r_out.confidence, description: r_out.description}]->(other)
        WITH temp, e, r_out, other
        DELETE r_out
        RETURN count(new_r_out) as out_count
    }
    DELETE temp
    RETURN e
    """
    
    # Query to count sources that mention an entity
    COUNT_SOURCES_MENTIONING_ENTITY = """
    MATCH (source:Source)-[:PROVIDES]->(chunk:Chunk)-[:MENTIONS]->(entity)
    WHERE (entity:Entity OR entity:TempEntity) AND entity.name = $name AND entity.type = $type
    RETURN count(DISTINCT source) as source_count
    """
    
    # Query to update relationship confidence
    UPDATE_MENTIONS_CONFIDENCE = """
    MATCH (chunk:Chunk {embedding_id: $chunk_embedding_id})-[r:MENTIONS]->(entity)
    WHERE (entity:Entity OR entity:TempEntity) AND entity.name = $entity_name AND entity.type = $entity_type
    SET r.confidence = $new_confidence
    RETURN r
    """