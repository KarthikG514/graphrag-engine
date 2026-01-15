"""
Reasoning Engine for GraphRAG Engine.

This module implements the async orchestrator that generates reasoned responses
with transparent reasoning streams.
"""

import asyncio
import time
from typing import AsyncGenerator, Dict, Any, List
from openai import AsyncOpenAI
from ..schemas.stream import StreamEvent, StreamEventType
from ..schemas.query import QueryRoute
from .decision import decision_engine
from ..services.vector_store import vector_store_service
from ..services.graph_store import graph_store_service
from ..processors.nlp import nlp_processor
from ..processors.evaluation import evaluation_service
from ..core.config import settings
from ..core.logging import get_logger
from ..core.exceptions import QueryProcessingError
from ..services import get_llm_service


logger = get_logger()


class ReasoningEngine:
    """
    The Reasoning Engine orchestrates the parallel execution of different
    knowledge retrieval strategies and synthesizes the results into a final response.
    """
    
    def __init__(self):
        """
        Initialize the Reasoning Engine with required dependencies.
        """
        try:
            self.llm_service = get_llm_service()
        except Exception as e:
            logger.error(f"Failed to initialize LLM service: {str(e)}")
            raise
    
    async def generate_reasoned_response(
        self, 
        query: str
    ) -> AsyncGenerator[StreamEvent, None]:
        """
        Generate a reasoned response with transparent reasoning streams.
        
        This function:
        a) Calls the 'Decision Engine' to get the execution plan
        b) Yields a 'THOUGHT' event 
        c) Orchestrates parallel execution of vector search, graph traversal, and web discovery
        d) Yields 'ENTITY_EXTRACTED' and 'SOURCE_FOUND' events as they are discovered
        e) Synthesizes evidence into a final response with citations
        
        Args:
            query (str): The user query to process
            
        Yields:
            StreamEvent: Streaming events during the reasoning process
        """
        start_time = time.time()
        logger.info(f"Starting reasoned response generation for query: {query[:100]}...")
        
        try:
            # Step 1: Call Decision Engine to get execution plan
            yield StreamEvent(
                event_type=StreamEventType.THOUGHT,
                content="Analyzing query intent and determining execution plan..."
            )
            
            query_intent = await decision_engine.analyze_query(query)
            
            yield StreamEvent(
                event_type=StreamEventType.THOUGHT,
                content=f"Query intent analyzed: route={query_intent.route}, reasoning={query_intent.reasoning}"
            )
            
            # Step 2: Initialize result containers
            vector_results = []
            graph_results = []
            web_results = []
            
            # Step 3: Execute parallel retrieval based on route
            tasks = []
            
            # Always run vector search
            tasks.append(self._perform_vector_search(query))
            
            # Always run graph search
            tasks.append(self._perform_graph_search(query, query_intent.entities))
            
            # Run web search based on decision
            if query_intent.route == QueryRoute.WEB_SEARCH:
                tasks.append(self._perform_web_search(query))
            
            # Execute tasks concurrently and stream results as they come in
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            # Process results and stream events
            for i, result in enumerate(results):
                if isinstance(result, Exception):
                    logger.error(f"Error in parallel task {i}: {str(result)}")
                    yield StreamEvent(
                        event_type=StreamEventType.ERROR,
                        content=f"Error in retrieval task: {str(result)}"
                    )
                    continue
                
                if i == 0:  # Vector search results
                    vector_results = result
                    for item in vector_results:
                        yield StreamEvent(
                            event_type=StreamEventType.SOURCE_FOUND,
                            content={
                                "source": "vector_store",
                                "content": item.get('document', '')[:100] + "...",
                                "confidence": item.get('distance', 0.0)
                            }
                        )
                
                elif i == 1:  # Graph search results
                    graph_results, extracted_entities = result
                    for entity in extracted_entities:
                        yield StreamEvent(
                            event_type=StreamEventType.ENTITY_EXTRACTED,
                            content=entity
                        )
                    
                    for item in graph_results:
                        yield StreamEvent(
                            event_type=StreamEventType.SOURCE_FOUND,
                            content={
                                "source": "graph_store",
                                "content": str(item)[:100] + "...",
                                "relationship": item.get('relationship', 'unknown')
                            }
                        )
                
                elif i == 2 and query_intent.route == QueryRoute.WEB_SEARCH:  # Web search results
                    web_results = result
                    for item in web_results:
                        yield StreamEvent(
                            event_type=StreamEventType.SOURCE_FOUND,
                            content={
                                "source": "web_search",
                                "url": item.get('url', ''),
                                "content": item.get('content', '')[:100] + "..."
                            }
                        )
            
            # Step 4: Synthesize all gathered evidence into final response
            yield StreamEvent(
                event_type=StreamEventType.THOUGHT,
                content="Synthesizing gathered evidence into final response..."
            )
            
            final_response = await self._synthesize_response(
                query, vector_results, graph_results, web_results
            )
            
            # Step 4.5: HALLUCINATION GUARDRAIL - Run conflict check and evaluation
            yield StreamEvent(
                event_type=StreamEventType.THOUGHT,
                content="Running quality checks and hallucination guardrails..."
            )
            
            # Extract context chunks and sources for evaluation
            context_chunks = [item.get('document', '') for item in vector_results]
            graph_entities = graph_results
            sources = [item.get('url', '') for item in web_results if item.get('url')]
            
            # Run comprehensive evaluation
            evaluation_result = await evaluation_service.evaluate_response(
                query=query,
                answer=final_response.get('answer', ''),
                context_chunks=context_chunks,
                graph_entities=graph_entities,
                sources=sources
            )
            
            # Run conflict check (hallucination detection)
            conflict_check = await evaluation_service.check_conflict(
                answer=final_response.get('answer', ''),
                source_chunks=context_chunks
            )
            
            # Inject evaluation scores into response
            final_response['evaluation'] = evaluation_result
            final_response['conflict_check'] = conflict_check
            final_response['confidence_score'] = evaluation_result.get('overall_confidence', 0.5)
            
            # Add warning if hallucination risk detected
            if evaluation_result.get('is_hallucination_risk', False):
                yield StreamEvent(
                    event_type=StreamEventType.ERROR,
                    content={
                        "warning": "Low Confidence Warning",
                        "message": evaluation_result.get('warning_message', ''),
                        "faithfulness_score": evaluation_result.get('faithfulness_score', 0.0),
                        "flagged_claims": conflict_check.get('flagged_claims', [])
                    }
                )
            
            # Step 5: Return final answer
            yield StreamEvent(
                event_type=StreamEventType.FINAL_ANSWER,
                content=final_response
            )
            
            execution_time = time.time() - start_time
            logger.info(f"Reasoned response generation completed in {execution_time:.2f}s")
            
        except Exception as e:
            logger.error(f"Error generating reasoned response: {str(e)}")
            yield StreamEvent(
                event_type=StreamEventType.ERROR,
                content=f"Failed to generate reasoned response: {str(e)}"
            )
    
    async def _perform_vector_search(self, query: str) -> List[Dict[str, Any]]:
        """
        Perform vector search using the vector store service.
        
        Args:
            query (str): The query to search for
            
        Returns:
            List[Dict[str, Any]]: Search results
        """
        try:
            # Connect to vector store if not already connected
            if not vector_store_service._connected:
                vector_store_service.connect()
            
            # Perform semantic search
            results = vector_store_service.query(query_text=query, n_results=5)
            
            logger.debug(f"Vector search returned {len(results)} results")
            return results
            
        except Exception as e:
            logger.error(f"Vector search failed: {str(e)}")
            return []
    
    async def _perform_graph_search(
        self, 
        query: str, 
        entities: List[str]
    ) -> tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
        """
        Perform graph search using the graph store service.
        
        Args:
            query (str): The query to search for
            entities (List[str]): Entities extracted from the query
            
        Returns:
            tuple[List[Dict[str, Any]], List[Dict[str, Any]]]: 
                Graph results and extracted entities
        """
        try:
            # Connect to graph store if not already connected
            if not graph_store_service._connected:
                await graph_store_service.aconnect()
            
            # Search for entities in the graph
            graph_results = []
            extracted_entities = []
            
            for entity in entities:
                # Find nodes matching the entity
                nodes = await graph_store_service.afind_nodes(
                    label=None,  # Search all labels
                    properties={"name": entity} if entity else None
                )
                
                for node in nodes:
                    graph_results.append(node)
                    extracted_entities.append({
                        "name": node.get("properties", {}).get("name", ""),
                        "type": node.get("labels", ["unknown"])[0] if node.get("labels") else "unknown",
                        "description": node.get("properties", {}).get("description", "")
                    })
            
            # If no entities provided, try to extract them from the query
            if not entities and not graph_results:
                # Simple extraction - in production this would use NLP
                # For now, just return any nodes that might be relevant
                sample_nodes = await graph_store_service.afind_nodes(label=None, properties=None)
                graph_results.extend(sample_nodes[:3])  # Limit to 3 for performance
            
            logger.debug(f"Graph search returned {len(graph_results)} results")
            return graph_results, extracted_entities
            
        except Exception as e:
            logger.error(f"Graph search failed: {str(e)}")
            return [], []
    
    async def _perform_web_search(self, query: str) -> List[Dict[str, Any]]:
        """
        Perform web search using Tavily and NLP processor.
        
        Args:
            query (str): The query to search for
            
        Returns:
            List[Dict[str, Any]]: Search results
        """
        try:
            # Use the decision engine's web search functionality
            web_response = await decision_engine.process_web_search_query(query)
            
            # The web search already processes results through NLP, 
            # so we return a simplified result structure
            return [{
                "url": "web_search",
                "content": web_response,
                "query": query
            }]
            
        except Exception as e:
            logger.error(f"Web search failed: {str(e)}")
            return []
    
    async def _synthesize_response(
        self,
        query: str,
        vector_results: List[Dict[str, Any]],
        graph_results: List[Dict[str, Any]],
        web_results: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Synthesize all gathered evidence into a final response using an LLM.
        
        Args:
            query (str): Original query
            vector_results (List[Dict[str, Any]]): Results from vector search
            graph_results (List[Dict[str, Any]]): Results from graph search
            web_results (List[Dict[str, Any]]): Results from web search
            
        Returns:
            Dict[str, Any]: Synthesized response with citations
        """
        try:
            # Prepare context from all sources
            vector_context = "\n".join([item.get('document', '') for item in vector_results[:3]])
            graph_context = "\n".join([str(item) for item in graph_results[:3]])
            web_context = "\n".join([item.get('content', '') for item in web_results[:3]])
            
            # Create synthesis prompt that enforces strict context usage
            prompt = f"""
            Synthesize a response to the following query based ONLY on the provided context.
            
            Query: {query}
            
            Vector Search Context:
            {vector_context}
            
            Graph Search Context:
            {graph_context}
            
            Web Search Context:
            {web_context}
            
            INSTRUCTIONS:
            1. Only answer based on the provided Graph and Vector context
            2. If unsure or if the context doesn't contain sufficient information, explicitly state what is missing
            3. Provide citations for your answer
            4. Be concise but comprehensive
            5. Format your response as JSON with fields: answer, citations, confidence, missing_context
            """
            
            system_instruction = "You are a helpful assistant that only answers based on provided context. If context is insufficient, state what is missing."
            
            synthesis_result = self.llm_service.generate_json(prompt, system_instruction=system_instruction)
            
            return synthesis_result
            
        except Exception as e:
            logger.error(f"Synthesis failed: {str(e)}")
            return {
                "answer": f"Unable to synthesize response due to processing error: {str(e)}",
                "citations": [],
                "confidence": 0.0,
                "missing_context": "Error during synthesis process"
            }


# Global instance of the Reasoning Engine
reasoning_engine = ReasoningEngine()