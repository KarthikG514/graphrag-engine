# app/ingestion/entity_extraction.py

import logging
import json
import asyncio
from typing import List, Dict, Any, Tuple
from app.models import Chunk, Entity, Relation
from app.config import llm_call

logger = logging.getLogger(__name__)


class EntityExtractor:
    """Extracts entities and relations from text chunks using LLM."""
    
    def __init__(self):
        """Initialize entity extractor."""
        logger.info("Initialized EntityExtractor")
    
    async def extract_from_chunk(
        self,
        chunk: Chunk
    ) -> Tuple[List[Entity], List[Relation]]:
        """
        Extract entities and relations from a single chunk.
        
        Args:
            chunk: Text chunk to process
            
        Returns:
            Tuple of (entities, relations)
        """
        logger.info(f"Extracting entities from chunk {chunk.id}")
        
        try:
            # Create extraction prompt
            prompt = self._create_extraction_prompt(chunk.text)
            
            # Call LLM with JSON mode
            response = await llm_call(
                prompt=prompt,
                system_prompt=self._get_system_prompt(),
                temperature=0.3,
                max_tokens=2000,
                json_mode=True
            )
            
            # Parse response
            parsed = json.loads(response)
            
            # Convert to Entity and Relation objects
            entities = self._parse_entities(parsed.get("entities", []), chunk)
            relations = self._parse_relations(parsed.get("relations", []), chunk, entities)
            
            logger.info(f"Extracted {len(entities)} entities and {len(relations)} relations from chunk {chunk.id}")
            return entities, relations
            
        except Exception as e:
            logger.error(f"Failed to extract entities from chunk {chunk.id}: {str(e)}", exc_info=True)
            return [], []
    
    async def extract_from_chunks(
        self,
        chunks: List[Chunk]
    ) -> Tuple[List[Entity], List[Relation]]:
        """
        Extract entities and relations from multiple chunks.
        
        Args:
            chunks: List of chunks to process
            
        Returns:
            Tuple of (all_entities, all_relations)
        """
        logger.info(f"Extracting entities from {len(chunks)} chunks")
        
        all_entities = []
        all_relations = []
        
        for chunk in chunks:
            try:
                entities, relations = await self.extract_from_chunk(chunk)
                all_entities.extend(entities)
                all_relations.extend(relations)
            except Exception as e:
                logger.error(f"Error processing chunk {chunk.id}: {str(e)}")
                continue
        
        # Deduplicate entities by name and type
        all_entities = self._deduplicate_entities(all_entities)
        
        logger.info(f"Extracted total: {len(all_entities)} unique entities, {len(all_relations)} relations")
        return all_entities, all_relations
    
    def _get_system_prompt(self) -> str:
        """
        Get system prompt for entity extraction.
        
        Returns:
            System prompt string
        """
        return """You are an expert knowledge graph extraction system. Your task is to extract entities and relations from text.

Extract:
1. Entities: Important nouns, concepts, people, organizations, locations, events, etc.
2. Relations: Relationships between entities

Return JSON in this exact format:
{
  "entities": [
    {
      "name": "entity name",
      "type": "PERSON|ORGANIZATION|LOCATION|CONCEPT|EVENT|OTHER",
      "description": "brief description"
    }
  ],
  "relations": [
    {
      "source": "source entity name",
      "target": "target entity name",
      "type": "RELATED_TO|WORKS_FOR|LOCATED_IN|PART_OF|CAUSED_BY|OTHER",
      "description": "relationship description"
    }
  ]
}

Guidelines:
- Extract only significant entities (not common words)
- Use consistent naming for the same entity
- Relations must reference entities in the entities list
- Keep descriptions concise
- Assign appropriate types to entities and relations"""
    
    def _create_extraction_prompt(self, content: str) -> str:
        """
        Create extraction prompt for a chunk.
        
        Args:
            content: Chunk content
            
        Returns:
            Formatted prompt
        """
        return f"""Extract entities and relations from the following text. Return only the JSON object.

Text:
{content}

Remember to:
- Extract all important entities (people, organizations, locations, concepts, events)
- Identify relationships between entities
- Use consistent entity names
- Provide brief descriptions
- Return valid JSON only"""
    
    def _parse_entities(
        self,
        entities_data: List[Dict[str, Any]],
        chunk: Chunk
    ) -> List[Entity]:
        """
        Parse entity data into Entity objects.
        
        Args:
            entities_data: Raw entity data from LLM
            chunk: Source chunk
            
        Returns:
            List of Entity objects
        """
        entities = []
        
        for ent_data in entities_data:
            try:
                name = ent_data.get("name", "").strip()
                entity_type = ent_data.get("type", "OTHER").upper()
                description = ent_data.get("description", "")
                
                if not name:
                    continue
                
                entity = Entity(
                    name=name,
                    type=entity_type,
                    description=description,
                    source_chunk_ids=[chunk.id],
                )
                
                entities.append(entity)
                
            except Exception as e:
                logger.warning(f"Failed to parse entity: {ent_data}, error: {str(e)}")
                continue
        
        return entities
    
    def _parse_relations(
        self,
        relations_data: List[Dict[str, Any]],
        chunk: Chunk,
        entities: List[Entity]
    ) -> List[Relation]:
        """
        Parse relation data into Relation objects.
        
        Args:
            relations_data: Raw relation data from LLM
            chunk: Source chunk
            entities: Extracted entities from same chunk
            
        Returns:
            List of Relation objects
        """
        relations = []
        
        # Create entity name mapping
        entity_map = {ent.name.lower(): ent.name for ent in entities}
        
        for rel_data in relations_data:
            try:
                source_name = rel_data.get("source", "").strip()
                target_name = rel_data.get("target", "").strip()
                relation_type = rel_data.get("type", "RELATED_TO").upper()
                
                # Get entity names (normalized)
                source_entity_name = entity_map.get(source_name.lower())
                target_entity_name = entity_map.get(target_name.lower())
                
                if not source_entity_name or not target_entity_name:
                    logger.debug(f"Skipping relation - entity not found: {source_name} -> {target_name}")
                    continue
                
                relation = Relation(
                    source_entity_name=source_entity_name,
                    target_entity_name=target_entity_name,
                    rel_type=relation_type,
                    source_chunk_id=chunk.id,
                    confidence=0.8
                )
                
                relations.append(relation)
                
            except Exception as e:
                logger.warning(f"Failed to parse relation: {rel_data}, error: {str(e)}")
                continue
        
        return relations
    
    def _deduplicate_entities(self, entities: List[Entity]) -> List[Entity]:
        """
        Deduplicate entities by merging those with same name and type.
        
        Args:
            entities: List of entities potentially containing duplicates
            
        Returns:
            Deduplicated list of entities
        """
        entity_map: Dict[tuple, Entity] = {}
        
        for entity in entities:
            key = (entity.name.lower(), entity.type)
            
            if key in entity_map:
                # Merge source chunk IDs
                existing = entity_map[key]
                existing.source_chunk_ids.extend(entity.source_chunk_ids)
                existing.source_chunk_ids = list(set(existing.source_chunk_ids))
                
                # Keep longer description
                if len(entity.description or "") > len(existing.description or ""):
                    existing.description = entity.description
            else:
                entity_map[key] = entity
        
        return list(entity_map.values())


async def extract_entities_and_relations(
    chunks: List[Chunk]
) -> Tuple[List[Entity], List[Relation]]:
    """
    Convenience function to extract entities and relations from chunks.
    
    Args:
        chunks: List of chunks to process
        
    Returns:
        Tuple of (entities, relations)
    """
    extractor = EntityExtractor()
    return await extractor.extract_from_chunks(chunks)