"""
Decision Engine for GraphRAG Engine.

This module implements the LLM-based router that analyzes user queries and 
determines the optimal processing route (VECTOR_ONLY, GRAPH_EXTENDED, or WEB_SEARCH).
"""

import re
import time
from typing import Dict, List, Optional
from openai import AsyncOpenAI
from tavily import TavilyClient
from ..schemas.query import QueryIntent, QueryRoute
from ..core.config import settings
from ..core.logging import get_logger
from ..core.exceptions import QueryProcessingError
from ..processors.nlp import nlp_processor
from ..processors.promotion import knowledge_promotion_service
from ..services import get_llm_service
import json


logger = get_logger()


class DecisionEngine:
    """
    The Decision Engine analyzes user queries and routes them to the appropriate
    processing pipeline based on content, context, and entity recognition.
    """
    
    def __init__(self):
        """
        Initialize the Decision Engine with required dependencies.
        """
        self.llm_service = None
        self._initialize_llm_service()
        
        if settings.tavily_api_key:
            self.tavily_client = TavilyClient(api_key=settings.tavily_api_key)
        else:
            logger.warning("Tavily API key not configured, web search will not work")
            self.tavily_client = None
    
    def _initialize_llm_service(self):
        """Lazy initialization of LLM service."""
        try:
            self.llm_service = get_llm_service()
            if self.llm_service:
                logger.info("LLM service initialized successfully for Decision Engine")
            else:
                logger.warning("LLM service not available. Decision Engine will use fallback routing.")
        except Exception as e:
            logger.error(f"Failed to initialize LLM service: {str(e)}")
            logger.warning("Decision Engine will continue without LLM service. Using fallback routing.")
            self.llm_service = None
    
    async def analyze_query(self, query: str) -> QueryIntent:
        """
        Analyze a user query and return routing information.
        
        This method uses an LLM to determine the optimal processing route for the query
        based on factors like entity recognition, query type, and required knowledge.
        
        Args:
            query (str): The user query to analyze
            
        Returns:
            QueryIntent: Routing information including route, reasoning, and entities
        """
        start_time = time.time()
        logger.info(f"Analyzing query: {query[:100]}...")
        
        try:
            # Extract entities from the query using regex patterns as fallback
            entities = self._extract_entities(query)
            
            # Determine the routing decision
            # Use LLM for sophisticated routing decision
            routing_decision = await self._get_llm_routing_decision(query, entities)
            
            execution_time = time.time() - start_time
            logger.info(f"Query analysis completed in {execution_time:.2f}s")
            
            return QueryIntent(
                route=routing_decision["route"],
                reasoning=routing_decision["reasoning"],
                entities=entities,
                confidence=routing_decision.get("confidence", 0.8)
            )
            
        except Exception as e:
            logger.error(f"Error analyzing query: {str(e)}")
            raise QueryProcessingError(f"Failed to analyze query: {str(e)}")
    
    async def process_web_search_query(self, query: str) -> str:
        """
        Process a query using web search and extract knowledge.
        
        Args:
            query (str): The query to process via web search
            
        Returns:
            str: The response from web search with extracted knowledge
        """
        if not self.tavily_client:
            logger.error("Tavily client not configured for web search")
            return f"Web search not available: {query}"
        
        try:
            logger.info(f"Performing web search for query: {query}")
            
            # Perform web search
            search_result = self.tavily_client.search(
                query=query,
                search_depth="advanced",
                max_results=5
            )
            
            # Extract content from search results
            content_parts = []
            for result in search_result.get('results', []):
                content = result.get('content', '')
                if content:
                    content_parts.append(content)
            
            if not content_parts:
                return f"No results found for query: {query}"
            
            # Combine all content
            combined_content = " ".join(content_parts[:3])  # Use first 3 results
            
            # Extract knowledge from the web search results
            source_metadata = {
                "url": "web_search",
                "type": "web",
                "query": query
            }
            
            knowledge_package = await nlp_processor.extract_knowledge_from_text(
                combined_content,
                source_metadata
            )
            
            # Process the knowledge package with promotion logic
            await knowledge_promotion_service.process_knowledge_package(knowledge_package.dict())
            
            logger.info(f"Web search and knowledge extraction completed for query: {query}")
            
            # Return a summary of the results
            return f"Web search completed. Found {len(knowledge_package.entities)} entities and {len(knowledge_package.relationships)} relationships from search results."
            
        except Exception as e:
            logger.error(f"Error processing web search query: {str(e)}")
            raise QueryProcessingError(f"Failed to process web search query: {str(e)}")
    
    def _extract_entities(self, query: str) -> List[str]:
        """
        Extract entities from the query using regex patterns.
        
        Args:
            query (str): The query to extract entities from
            
        Returns:
            List[str]: List of extracted entities
        """
        # Common patterns for entity extraction
        patterns = [
            r'\b[A-Z][A-Za-z]*\b',  # Proper nouns
            r'\b\d{4}\b',  # Years
            r'\b[A-Z]{2,}\b',  # Acronyms
            r'\b[A-Za-z]+@[A-Za-z.]+\b',  # Email addresses
            r'\b(?:http[s]?://)?(?:www\.)?[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b',  # URLs
        ]
        
        entities = set()
        for pattern in patterns:
            matches = re.findall(pattern, query)
            entities.update(matches)
        
        # Filter out common words that aren't likely to be entities
        common_words = {'The', 'And', 'For', 'With', 'The', 'This', 'That', 'These', 'Those', 'A', 'An', 'Is', 'Are', 'Was', 'Were', 'Be', 'Been', 'Being', 'Have', 'Has', 'Had', 'Do', 'Does', 'Did', 'Will', 'Would', 'Could', 'Should', 'May', 'Might', 'Must', 'Can', 'I', 'You', 'He', 'She', 'It', 'We', 'They', 'Me', 'Him', 'Her', 'Us', 'Them', 'My', 'Your', 'His', 'Its', 'Our', 'Their', 'Mine', 'Yours', 'Ours', 'To', 'In', 'On', 'At', 'By', 'For', 'Of', 'As', 'If', 'Or', 'Not', 'So', 'Up', 'Out', 'Down', 'Off', 'Over', 'Under', 'Again', 'Further', 'Then', 'Once'}
        
        filtered_entities = [entity for entity in entities if entity not in common_words and len(entity) > 1]
        
        logger.debug(f"Extracted entities: {filtered_entities}")
        return filtered_entities
    
    async def _get_llm_routing_decision(self, query: str, entities: List[str]) -> Dict:
        """
        Use an LLM to determine the optimal routing decision.
        
        Args:
            query (str): The user query
            entities (List[str]): Extracted entities from the query
            
        Returns:
            Dict: Routing decision with route, reasoning, and confidence
        """
        try:
            prompt = f"""
            Analyze the following query and determine the optimal processing route.
            
            Query: \"{query}\"
            Identified Entities: {entities}
            
            Available routes:
            1. VECTOR_ONLY: For simple factual questions that can be answered with document retrieval
            2. GRAPH_EXTENDED: For complex questions requiring relationship analysis, entity connections, or multi-hop reasoning
            3. WEB_SEARCH: For current events, real-time information, or queries about recent developments
            
            Respond in JSON format with:
            - \"route\": The chosen route (VECTOR_ONLY, GRAPH_EXTENDED, or WEB_SEARCH)
            - \"reasoning\": Explanation for the routing decision
            - \"confidence\": Confidence score between 0 and 1
            """
            
            system_instruction = "You are an expert at routing user queries to the appropriate processing pipeline. Respond only with valid JSON."
            
            routing_data = self.llm_service.generate_json(prompt, system_instruction=system_instruction)
            
            # Validate the route
            try:
                QueryRoute(routing_data["route"])
            except ValueError:
                logger.warning(f"Invalid route returned by LLM: {routing_data['route']}, defaulting to VECTOR_ONLY")
                routing_data["route"] = QueryRoute.VECTOR_ONLY.value
            
            return routing_data
            
        except Exception as e:
            logger.warning(f"LLM routing failed, falling back to rule-based routing: {str(e)}")
            return self._get_rule_based_routing_decision(query, entities)
    
    def _get_rule_based_routing_decision(self, query: str, entities: List[str]) -> Dict:
        """
        Use rule-based logic to determine the optimal routing decision.
        
        Args:
            query (str): The user query
            entities (List[str]): Extracted entities from the query
            
        Returns:
            Dict: Routing decision with route, reasoning, and confidence
        """
        query_lower = query.lower()
        
        # Check for current events or real-time information requests
        current_event_indicators = [
            'current', 'latest', 'recent', 'now', 'today', 'yesterday', 
            'recently', 'new', 'breaking', 'news', 'update', 'happening'
        ]
        
        if any(indicator in query_lower for indicator in current_event_indicators):
            return {
                "route": QueryRoute.WEB_SEARCH,
                "reasoning": "Query appears to request current or real-time information",
                "confidence": 0.8
            }
        
        # Check for relationship or connection queries
        relationship_indicators = [
            'relationship', 'connection', 'connected to', 'related to', 'between', 
            'how.*connected', 'interact', 'affects', 'influence', 'network', 
            'graph', 'linked', 'connected', 'connection'
        ]
        
        for indicator in relationship_indicators:
            if re.search(indicator, query_lower):
                return {
                    "route": QueryRoute.GRAPH_EXTENDED,
                    "reasoning": f"Query contains relationship indicators: {indicator}",
                    "confidence": 0.7
                }
        
        # Check for multi-hop reasoning
        multi_hop_indicators = [
            'who.*said', 'what.*told', 'where.*got', 'how.*connected', 
            'why.*result', 'what.*caused', 'which.*led', 'traced back'
        ]
        
        for indicator in multi_hop_indicators:
            if re.search(indicator, query_lower):
                return {
                    "route": QueryRoute.GRAPH_EXTENDED,
                    "reasoning": f"Query suggests multi-hop reasoning: {indicator}",
                    "confidence": 0.75
                }
        
        # Default to vector search for simple factual queries
        return {
            "route": QueryRoute.VECTOR_ONLY,
            "reasoning": "Query appears to be a simple factual question suitable for vector search",
            "confidence": 0.9
        }


# Global instance of the Decision Engine
# Initialized with error handling - will continue even if LLM service is unavailable
try:
    decision_engine = DecisionEngine()
except Exception as e:
    logger.error(f"Failed to initialize Decision Engine: {str(e)}")
    logger.warning("Creating Decision Engine without LLM service. Using fallback routing.")
    decision_engine = DecisionEngine()
    decision_engine.llm_service = None