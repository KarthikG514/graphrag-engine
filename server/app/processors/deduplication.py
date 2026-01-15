"""
Semantic Deduplication Service for GraphRAG Engine.

This module implements semantic similarity-based entity deduplication to maintain
a single source of truth in the knowledge graph.
"""

from typing import List, Dict, Any, Tuple, Optional
from openai import AsyncOpenAI
from ..services.graph_store import graph_store_service
from ..core.config import settings
from ..core.logging import get_logger
from ..core.exceptions import GraphStoreError


logger = get_logger()


class DeduplicationService:
    """
    The Librarian: Service for semantic deduplication of entities in the knowledge graph.
    
    This service identifies and merges duplicate entities using LLM-based semantic similarity
    while preserving all relationships and source traceability.
    """
    
    def __init__(self):
        """
        Initialize the Deduplication Service with required dependencies.
        """
        # Only initialize OpenAI client if API key is provided and not empty
        api_key = settings.openai_api_key
        if api_key and api_key.strip():
            try:
                self.openai_client = AsyncOpenAI(api_key=api_key.strip())
            except Exception as e:
                logger.warning(f"Failed to initialize OpenAI client for deduplication: {e}")
                self.openai_client = None
        else:
            logger.warning("OpenAI API key not configured for deduplication - service will be limited")
            self.openai_client = None
    
    async def find_duplicate_candidates(
        self, 
        threshold: float = 0.85
    ) -> List[Tuple[Dict[str, Any], Dict[str, Any], float]]:
        """
        Find potential duplicate entities using semantic similarity.
        
        Args:
            threshold (float): Minimum similarity score to consider duplicates (0.0-1.0)
            
        Returns:
            List[Tuple]: List of (entity1, entity2, similarity_score) tuples
        """
        try:
            # Connect to graph store if not already connected
            if not graph_store_service._connected:
                await graph_store_service.aconnect()
            
            # Get all entities
            query = """
            MATCH (e)
            WHERE e:Entity OR e:TempEntity
            RETURN e.name as name, e.type as type, e.description as description, 
                   labels(e) as labels, id(e) as id
            """
            entities = await graph_store_service.aexecute_query(query)
            
            duplicates = []
            
            # Compare each pair of entities
            for i in range(len(entities)):
                for j in range(i + 1, len(entities)):
                    entity1 = entities[i]
                    entity2 = entities[j]
                    
                    # Skip if types don't match
                    if entity1.get('type') != entity2.get('type'):
                        continue
                    
                    # Calculate similarity
                    similarity = await self._calculate_semantic_similarity(
                        entity1.get('name', ''),
                        entity2.get('name', ''),
                        entity1.get('description', ''),
                        entity2.get('description', '')
                    )
                    
                    if similarity >= threshold:
                        duplicates.append((entity1, entity2, similarity))
                        logger.info(f"Found potential duplicate: {entity1.get('name')} <-> {entity2.get('name')} (similarity: {similarity:.2f})")
            
            # Sort by similarity score descending
            duplicates.sort(key=lambda x: x[2], reverse=True)
            
            return duplicates
            
        except Exception as e:
            logger.error(f"Error finding duplicate candidates: {str(e)}")
            raise GraphStoreError(f"Failed to find duplicates: {str(e)}")
    
    async def _calculate_semantic_similarity(
        self,
        name1: str,
        name2: str,
        desc1: str,
        desc2: str
    ) -> float:
        """
        Calculate semantic similarity between two entities using LLM.
        
        Args:
            name1 (str): Name of first entity
            name2 (str): Name of second entity
            desc1 (str): Description of first entity
            desc2 (str): Description of second entity
            
        Returns:
            float: Similarity score between 0.0 and 1.0
        """
        if not self.openai_client:
            # Fallback to simple string similarity
            return self._simple_string_similarity(name1, name2)
        
        try:
            prompt = f"""
            Compare these two entities and determine if they represent the same real-world entity.
            
            Entity 1:
            Name: {name1}
            Description: {desc1}
            
            Entity 2:
            Name: {name2}
            Description: {desc2}
            
            Consider:
            - Are they the same company/person/concept with different naming?
            - Do they refer to the same thing with abbreviations or variations?
            - Examples: "OpenAI" and "OpenAI LP" are the same, "Apple Inc" and "Apple Computer" are the same
            
            Respond with a JSON object containing:
            - "are_same": boolean (true if they represent the same entity)
            - "confidence": float between 0.0 and 1.0
            - "reasoning": string explaining the decision
            """
            
            response = await self.openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are an expert at identifying duplicate entities. Respond only with valid JSON."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"},
                temperature=0.1
            )
            
            result = response.choices[0].message.content
            import json
            similarity_data = json.loads(result)
            
            if similarity_data.get("are_same", False):
                return similarity_data.get("confidence", 0.9)
            else:
                return 0.0
                
        except Exception as e:
            logger.warning(f"LLM similarity calculation failed: {str(e)}")
            return self._simple_string_similarity(name1, name2)
    
    def _simple_string_similarity(self, str1: str, str2: str) -> float:
        """
        Calculate simple string similarity as fallback.
        
        Args:
            str1 (str): First string
            str2 (str): Second string
            
        Returns:
            float: Similarity score between 0.0 and 1.0
        """
        str1 = str1.lower().strip()
        str2 = str2.lower().strip()
        
        if str1 == str2:
            return 1.0
        
        # Check if one is substring of another
        if str1 in str2 or str2 in str1:
            return 0.85
        
        # Simple token overlap
        tokens1 = set(str1.split())
        tokens2 = set(str2.split())
        
        if not tokens1 or not tokens2:
            return 0.0
        
        intersection = tokens1.intersection(tokens2)
        union = tokens1.union(tokens2)
        
        return len(intersection) / len(union) if union else 0.0
    
    async def merge_entities(
        self,
        primary_id: int,
        secondary_id: int
    ) -> Dict[str, Any]:
        """
        Merge two entities, keeping the primary and deleting the secondary.
        
        This function:
        - Reassigns all relationships from secondary to primary
        - Merges properties (combines descriptions)
        - Preserves all source/chunk links
        - Deletes the redundant secondary node
        
        Args:
            primary_id (int): ID of the entity to keep
            secondary_id (int): ID of the entity to merge and delete
            
        Returns:
            Dict: Merge operation result with statistics
        """
        try:
            if not graph_store_service._connected:
                await graph_store_service.aconnect()
            
            logger.info(f"Starting entity merge: primary={primary_id}, secondary={secondary_id}")
            
            # Execute merge in a transaction
            merge_query = """
            // Find both entities
            MATCH (primary) WHERE id(primary) = $primary_id
            MATCH (secondary) WHERE id(secondary) = $secondary_id
            
            // Merge descriptions
            WITH primary, secondary,
                 CASE 
                   WHEN primary.description <> '' AND secondary.description <> ''
                   THEN primary.description + ' | ' + secondary.description
                   WHEN primary.description <> ''
                   THEN primary.description
                   ELSE secondary.description
                 END as merged_description
            
            SET primary.description = merged_description
            
            // Reassign all incoming relationships from secondary to primary
            WITH primary, secondary
            MATCH (source)-[r_in]->(secondary)
            WHERE type(r_in) IN ['MENTIONS', 'RELATED_TO', 'PROVIDES']
            WITH primary, secondary, source, r_in, type(r_in) as rel_type, properties(r_in) as rel_props
            
            // Create equivalent relationship to primary if it doesn't exist
            CALL {
                WITH primary, source, rel_type, rel_props
                CALL apoc.create.relationship(source, rel_type, rel_props, primary) YIELD rel
                RETURN count(rel) as in_count
            }
            
            // Delete old incoming relationship
            WITH primary, secondary, r_in, in_count
            DELETE r_in
            
            // Reassign all outgoing relationships from secondary to primary
            WITH primary, secondary
            MATCH (secondary)-[r_out]->(target)
            WHERE type(r_out) IN ['MENTIONS', 'RELATED_TO', 'PROVIDES']
            WITH primary, secondary, target, r_out, type(r_out) as rel_type, properties(r_out) as rel_props
            
            // Create equivalent relationship from primary if it doesn't exist
            CALL {
                WITH primary, target, rel_type, rel_props
                CALL apoc.create.relationship(primary, rel_type, rel_props, target) YIELD rel
                RETURN count(rel) as out_count
            }
            
            // Delete old outgoing relationship
            WITH primary, secondary, r_out, out_count
            DELETE r_out
            
            // Delete the secondary entity
            WITH primary, secondary
            DELETE secondary
            
            // Return results
            RETURN primary, 
                   count(DISTINCT r_in) as relationships_merged_in,
                   count(DISTINCT r_out) as relationships_merged_out
            """
            
            # For Neo4j versions without APOC, use simpler merge
            simple_merge_query = """
            // Find both entities
            MATCH (primary) WHERE id(primary) = $primary_id
            MATCH (secondary) WHERE id(secondary) = $secondary_id
            
            // Merge descriptions
            WITH primary, secondary
            SET primary.description = 
                CASE 
                  WHEN primary.description IS NOT NULL AND secondary.description IS NOT NULL
                  THEN primary.description + ' | ' + secondary.description
                  WHEN primary.description IS NOT NULL
                  THEN primary.description
                  ELSE coalesce(secondary.description, '')
                END
            
            // Count and reassign incoming MENTIONS relationships
            WITH primary, secondary
            OPTIONAL MATCH (chunk)-[r_in:MENTIONS]->(secondary)
            WITH primary, secondary, collect({chunk: chunk, props: properties(r_in)}) as incoming_mentions
            
            FOREACH (rel IN incoming_mentions |
                MERGE (rel.chunk)-[:MENTIONS {confidence: rel.props.confidence}]->(primary)
            )
            
            // Count and reassign incoming RELATED_TO relationships
            WITH primary, secondary
            OPTIONAL MATCH (other)-[r_rel:RELATED_TO]->(secondary)
            WITH primary, secondary, collect({other: other, props: properties(r_rel)}) as incoming_relations
            
            FOREACH (rel IN incoming_relations |
                MERGE (rel.other)-[:RELATED_TO {description: rel.props.description}]->(primary)
            )
            
            // Count and reassign outgoing RELATED_TO relationships
            WITH primary, secondary
            OPTIONAL MATCH (secondary)-[r_out:RELATED_TO]->(target)
            WITH primary, secondary, collect({target: target, props: properties(r_out)}) as outgoing_relations
            
            FOREACH (rel IN outgoing_relations |
                MERGE (primary)-[:RELATED_TO {description: rel.props.description}]->(rel.target)
            )
            
            // Delete all relationships of secondary
            WITH primary, secondary
            OPTIONAL MATCH (secondary)-[r]-()
            DELETE r
            
            // Delete the secondary entity
            WITH primary, secondary
            DELETE secondary
            
            RETURN primary.name as primary_name, id(primary) as primary_id
            """
            
            result = await graph_store_service.aexecute_query(
                simple_merge_query,
                {"primary_id": primary_id, "secondary_id": secondary_id}
            )
            
            logger.info(f"Entity merge completed successfully: {result}")
            
            return {
                "success": True,
                "primary_id": primary_id,
                "secondary_id": secondary_id,
                "result": result
            }
            
        except Exception as e:
            logger.error(f"Error merging entities: {str(e)}")
            raise GraphStoreError(f"Failed to merge entities: {str(e)}")


# Global instance of the Deduplication Service
deduplication_service = DeduplicationService()
