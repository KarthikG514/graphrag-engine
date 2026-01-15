"""
Incremental NLP Processor for GraphRAG Engine.

This module implements knowledge extraction from text using LLM-based strategies.
"""

import hashlib
import uuid
import json
from typing import List, Dict, Any, Tuple
from openai import AsyncOpenAI
from ..schemas.knowledge import (
    KnowledgePackage, SourceNode, ChunkNode, EntityNode, 
    MentionsRelationship, RelatedToRelationship, SourceType
)
from ..core.config import settings
from ..core.logging import get_logger
from ..core.exceptions import QueryProcessingError
from ..core.schema import CypherTemplates, EntityProperties
from ..services import get_llm_service


logger = get_logger()


class NLPProcessor:
    """
    Processor for extracting knowledge from text using LLM-based strategies.
    """
    
    def __init__(self):
        """
        Initialize the NLP Processor with required dependencies.
        """
        self.llm_service = None
        self._initialize_llm_service()
    
    def _initialize_llm_service(self):
        """Lazy initialization of LLM service."""
        try:
            self.llm_service = get_llm_service()
            if self.llm_service:
                logger.info("LLM service initialized successfully for NLP Processor")
            else:
                logger.warning("LLM service not available. NLP features requiring LLM will be disabled.")
        except Exception as e:
            logger.error(f"Failed to initialize LLM service: {str(e)}")
            logger.warning("NLP Processor will continue without LLM service. Some features may be unavailable.")
            self.llm_service = None
    
    async def extract_knowledge_from_text(
        self, 
        text: str, 
        source_metadata: Dict[str, Any]
    ) -> KnowledgePackage:
        """
        Extract knowledge from text and return a structured KnowledgePackage.
        
        This method:
        a) Generates a unique ID for the Source
        b) Splits text into semantic Chunks
        c) Extracts Entities and their Relationships
        d) Returns a structured KnowledgePackage
        
        Args:
            text (str): The text to extract knowledge from
            source_metadata (Dict[str, Any]): Metadata about the source document
            
        Returns:
            KnowledgePackage: Structured knowledge extracted from the text
        """
        logger.info(f"Starting knowledge extraction from text of length {len(text)}")
        
        try:
            # Generate source node
            source_url = source_metadata.get("url", f"local://{uuid.uuid4()}")
            source_type = source_metadata.get("type", "local")
            
            source_node = SourceNode(
                url=source_url,
                type=SourceType(source_type) if source_type in ["web", "local"] else SourceType.LOCAL,
                timestamp=source_metadata.get("timestamp")
            )
            
            # Split text into semantic chunks
            chunks = self._split_text_into_chunks(text, source_url)
            
            # Extract entities and relationships
            entities, mentions, relationships = await self._extract_with_llm(text, chunks)
            
            # Create knowledge package
            knowledge_package = KnowledgePackage(
                source=source_node,
                chunks=chunks,
                entities=entities,
                mentions=mentions,
                relationships=relationships
            )
            
            logger.info(f"Knowledge extraction completed: {len(entities)} entities, {len(mentions)} mentions, {len(relationships)} relationships")
            return knowledge_package
            
        except Exception as e:
            logger.error(f"Error during knowledge extraction: {str(e)}")
            raise QueryProcessingError(f"Failed to extract knowledge from text: {str(e)}")
    
    def _split_text_into_chunks(self, text: str, source_url: str) -> List[ChunkNode]:
        """
        Split text into semantic chunks.
        
        Args:
            text (str): The text to split
            source_url (str): URL of the source document
            
        Returns:
            List[ChunkNode]: List of chunk nodes
        """
        # Create a unique identifier for the source to use in embedding IDs
        source_hash = hashlib.md5(source_url.encode()).hexdigest()[:8]
        
        # Simple chunking by paragraphs or sentences
        paragraphs = text.split('\n\n')
        chunks = []
        chunk_index = 0
        
        for paragraph in paragraphs:
            # If paragraph is too long, split by sentences
            if len(paragraph) > 1000:  # Max chunk size
                sentences = paragraph.split('. ')
                current_chunk = ""
                
                for sentence in sentences:
                    if len(current_chunk + sentence) < 1000:
                        current_chunk += sentence + ". "
                    else:
                        if current_chunk:
                            chunk_id = f"{source_hash}_chunk_{chunk_index}"
                            chunks.append(ChunkNode(
                                text=current_chunk.strip(),
                                embedding_id=chunk_id,
                                index=chunk_index
                            ))
                            chunk_index += 1
                            current_chunk = sentence + ". "
                
                if current_chunk.strip():
                    chunk_id = f"{source_hash}_chunk_{chunk_index}"
                    chunks.append(ChunkNode(
                        text=current_chunk.strip(),
                        embedding_id=chunk_id,
                        index=chunk_index
                    ))
                    chunk_index += 1
            else:
                chunk_id = f"{source_hash}_chunk_{chunk_index}"
                chunks.append(ChunkNode(
                    text=paragraph.strip(),
                    embedding_id=chunk_id,
                    index=chunk_index
                ))
                chunk_index += 1
        
        logger.debug(f"Split text into {len(chunks)} chunks")
        return chunks
    
    async def _extract_with_llm(
        self, 
        text: str, 
        chunks: List[ChunkNode]
    ) -> Tuple[List[EntityNode], List[MentionsRelationship], List[RelatedToRelationship]]:
        """
        Extract entities and relationships using an LLM.
        
        Args:
            text (str): The original text
            chunks (List[ChunkNode]): The text chunks
            
        Returns:
            Tuple[List[EntityNode], List[MentionsRelationship], List[RelatedToRelationship]]:
                Extracted entities, mentions, and relationships
        """
        try:
            # Limit text size for LLM processing
            processed_text = text[:4000]  # Truncate if too long
            
            prompt = f"""
            Analyze the following text and extract knowledge in structured format:
            
            Text: "{processed_text}"
            
            Extract:
            1. Named entities with their types (person, organization, location, concept, etc.)
            2. Relationships between entities
            3. Links between text chunks and entities (which entities are mentioned in which chunks)
            
            Respond in JSON format with:
            - "entities": Array of objects with "name", "type", "description"
            - "relationships": Array of objects with "entity1_name", "entity1_type", "entity2_name", "entity2_type", "description"
            - "mentions": Array of objects with "chunk_embedding_id", "entity_name", "entity_type", "confidence"
            """
            
            system_instruction = "You are an expert at extracting structured knowledge from text. Respond only with valid JSON."
            
            extraction_data = self.llm_service.generate_json(prompt, system_instruction=system_instruction)
            
            # Convert to our models
            entities = []
            for entity_data in extraction_data.get("entities", []):
                entities.append(EntityNode(
                    name=entity_data["name"],
                    type=entity_data["type"],
                    description=entity_data.get("description", ""),
                    is_permanent=False  # Initially all entities are temporary
                ))
            
            mentions = []
            for mention_data in extraction_data.get("mentions", []):
                mentions.append(MentionsRelationship(
                    chunk_embedding_id=mention_data["chunk_embedding_id"],
                    entity_name=mention_data["entity_name"],
                    entity_type=mention_data["entity_type"],
                    confidence=mention_data.get("confidence", 0.7)
                ))
            
            relationships = []
            for rel_data in extraction_data.get("relationships", []):
                relationships.append(RelatedToRelationship(
                    entity1_name=rel_data["entity1_name"],
                    entity1_type=rel_data["entity1_type"],
                    entity2_name=rel_data["entity2_name"],
                    entity2_type=rel_data["entity2_type"],
                    description=rel_data.get("description", "")
                ))
            
            return entities, mentions, relationships
            
        except Exception as e:
            logger.warning(f"LLM extraction failed, falling back to rule-based extraction: {str(e)}")
            return self._extract_with_rules(text, chunks)
    
    def _extract_with_rules(
        self, 
        text: str, 
        chunks: List[ChunkNode]
    ) -> Tuple[List[EntityNode], List[MentionsRelationship], List[RelatedToRelationship]]:
        """
        Extract entities and relationships using rule-based strategies.
        
        Args:
            text (str): The original text
            chunks (List[ChunkNode]): The text chunks
            
        Returns:
            Tuple[List[EntityNode], List[MentionsRelationship], List[RelatedToRelationship]]:
                Extracted entities, mentions, and relationships
        """
        import re
        
        # Simple regex-based entity extraction
        # This is a basic implementation - in production, you'd use spaCy or similar
        entities = set()
        
        # Extract capitalized words (potential entities)
        potential_entities = re.findall(r'\b[A-Z][A-Za-z]{2,}(?:\s+[A-Z][A-Za-z]*)*\b', text)
        
        # Filter out common words that are not likely entities
        common_words = {
            'The', 'And', 'For', 'With', 'The', 'This', 'That', 'These', 'Those', 
            'A', 'An', 'Is', 'Are', 'Was', 'Were', 'Be', 'Been', 'Being', 
            'Have', 'Has', 'Had', 'Do', 'Does', 'Did', 'Will', 'Would', 
            'Could', 'Should', 'May', 'Might', 'Must', 'Can', 'I', 'You', 
            'He', 'She', 'It', 'We', 'They', 'Me', 'Him', 'Her', 'Us', 
            'Them', 'My', 'Your', 'His', 'Its', 'Our', 'Their', 'Mine', 
            'Yours', 'Ours', 'To', 'In', 'On', 'At', 'By', 'For', 'Of', 
            'As', 'If', 'Or', 'Not', 'So', 'Up', 'Out', 'Down', 'Off', 
            'Over', 'Under', 'Again', 'Further', 'Then', 'Once', 'The', 
            'All', 'Some', 'Any', 'Each', 'Every', 'No', 'Other', 'Another', 
            'Such', 'Much', 'Many', 'Little', 'Few', 'Own', 'Same', 'New', 
            'Old', 'Good', 'Bad', 'Right', 'Wrong', 'Big', 'Small', 'Large', 
            'Great', 'First', 'Last', 'Next', 'Previous', 'Following', 'Final'
        }
        
        for entity in potential_entities:
            if entity not in common_words and len(entity) > 2:
                entities.add((entity, "Entity"))  # Default type
        
        # Convert to EntityNode objects
        entity_nodes = []
        for name, entity_type in entities:
            entity_nodes.append(EntityNode(
                name=name,
                type=entity_type,
                description=f"Extracted entity: {name}",
                is_permanent=False
            ))
        
        # Create mentions - each chunk mentions entities that appear in it
        mentions = []
        for chunk in chunks:
            for entity in entity_nodes:
                if entity.name.lower() in chunk.text.lower():
                    mentions.append(MentionsRelationship(
                        chunk_embedding_id=chunk.embedding_id,
                        entity_name=entity.name,
                        entity_type=entity.type,
                        confidence=0.8  # High confidence for simple text matching
                    ))
        
        # Create some basic relationships (simplified)
        relationships = []
        entity_list = list(entities)
        for i in range(len(entity_list)):
            for j in range(i + 1, len(entity_list)):
                # Create a relationship between entities that appear in the same text
                relationships.append(RelatedToRelationship(
                    entity1_name=entity_list[i][0],
                    entity1_type=entity_list[i][1],
                    entity2_name=entity_list[j][0],
                    entity2_type=entity_list[j][1],
                    description="Mentioned in same document"
                ))
        
        return entity_nodes, mentions, relationships


# Global instance of the NLP Processor
# Initialized with error handling - will continue even if LLM service is unavailable
try:
    nlp_processor = NLPProcessor()
except Exception as e:
    logger.error(f"Failed to initialize NLP Processor: {str(e)}")
    logger.warning("Creating NLP Processor without LLM service. Some features will be unavailable.")
    # Create a minimal instance that won't crash
    nlp_processor = NLPProcessor()
    nlp_processor.llm_service = None