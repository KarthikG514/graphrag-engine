"""
Evaluation Metrics Service for GraphRAG Engine.

This module implements LLM-as-a-Judge evaluation to measure response quality,
faithfulness, relevance, and context density.
"""

from typing import Dict, Any, List, Optional
from openai import AsyncOpenAI
from ..core.config import settings
from ..core.logging import get_logger
from ..core.exceptions import GraphStoreError
import json
from ..services import get_llm_service


logger = get_logger()


class EvaluationService:
    """
    LLM-as-a-Judge evaluation service for GraphRAG responses.
    
    Measures:
    - Faithfulness: Answer only contains facts from context
    - Answer Relevance: Response addresses user's intent
    - Context Density: How many retrieved entities were useful
    """
    
    def __init__(self):
        """Initialize the Evaluation Service with LLM client."""
        self.llm_service = None
        self._initialize_llm_service()
    
    def _initialize_llm_service(self):
        """Lazy initialization of LLM service."""
        try:
            self.llm_service = get_llm_service()
            if self.llm_service:
                logger.info("LLM service initialized successfully for Evaluation Service")
            else:
                logger.warning("LLM service not available. Evaluation features will be disabled.")
        except Exception as e:
            logger.error(f"Failed to initialize LLM service: {str(e)}")
            logger.warning("Evaluation Service will continue without LLM service. Evaluation features will be unavailable.")
            self.llm_service = None
    
    async def evaluate_response(
        self,
        query: str,
        answer: str,
        context_chunks: List[str],
        graph_entities: List[Dict[str, Any]],
        sources: List[str]
    ) -> Dict[str, Any]:
        """
        Comprehensive evaluation of a GraphRAG response.
        
        Args:
            query (str): Original user query
            answer (str): Generated answer
            context_chunks (List[str]): Retrieved text chunks from vector store
            graph_entities (List[Dict]): Retrieved entities from graph
            sources (List[str]): Source URLs/references
            
        Returns:
            Dict: Evaluation metrics with scores and analysis
        """
        try:
            # Run parallel evaluations
            faithfulness_score = await self._evaluate_faithfulness(answer, context_chunks)
            relevance_score = await self._evaluate_relevance(query, answer)
            context_density = await self._evaluate_context_density(
                answer, context_chunks, graph_entities
            )
            
            # Determine overall confidence
            overall_confidence = (
                faithfulness_score * 0.5 +  # Faithfulness is most important
                relevance_score * 0.3 +
                context_density * 0.2
            )
            
            evaluation_result = {
                "faithfulness_score": faithfulness_score,
                "relevance_score": relevance_score,
                "context_density": context_density,
                "overall_confidence": overall_confidence,
                "is_hallucination_risk": faithfulness_score < 0.8,
                "warning_message": self._generate_warning_message(
                    faithfulness_score, relevance_score, context_density
                ),
                "metrics": {
                    "context_chunks_count": len(context_chunks),
                    "graph_entities_count": len(graph_entities),
                    "sources_count": len(sources),
                    "answer_length": len(answer.split())
                }
            }
            
            logger.info(
                f"Evaluation complete - Confidence: {overall_confidence:.2f}, "
                f"Faithfulness: {faithfulness_score:.2f}"
            )
            
            return evaluation_result
            
        except Exception as e:
            logger.error(f"Evaluation failed: {str(e)}")
            # Return default scores on error
            return {
                "faithfulness_score": 0.5,
                "relevance_score": 0.5,
                "context_density": 0.5,
                "overall_confidence": 0.5,
                "is_hallucination_risk": True,
                "warning_message": "Evaluation unavailable",
                "error": str(e)
            }
    
    async def _evaluate_faithfulness(
        self,
        answer: str,
        context_chunks: List[str]
    ) -> float:
        """
        Evaluate if the answer only contains facts from the context.
        
        Args:
            answer (str): Generated answer
            context_chunks (List[str]): Retrieved context
            
        Returns:
            float: Faithfulness score (0.0-1.0)
        """

        
        try:
            combined_context = "\n\n".join(context_chunks[:5])  # Limit to top 5 chunks
            
            prompt = f"""
You are an evaluation judge. Your task is to determine if the ANSWER only contains facts that can be verified from the PROVIDED CONTEXT.

ANSWER:
{answer}

PROVIDED CONTEXT:
{combined_context}

Evaluation Criteria:
1. Every claim in the ANSWER must be directly supported by the CONTEXT
2. If the ANSWER adds information not in the CONTEXT, mark it as unfaithful
3. Ignore differences in phrasing as long as the meaning is preserved
4. If the ANSWER contradicts the CONTEXT, mark it as unfaithful

Respond with a JSON object:
{{
  "is_faithful": true/false,
  "confidence": 0.0-1.0,
  "unsupported_claims": ["list of claims not in context"],
  "reasoning": "brief explanation"
}}
"""
            
            system_instruction = "You are a precise evaluation judge. Respond only with valid JSON."
            
            result = self.llm_service.generate_json(prompt, system_instruction=system_instruction)
            faithfulness_score = result.get("confidence", 0.5)
            
            if not result.get("is_faithful", True):
                logger.warning(
                    f"Unfaithful response detected. Unsupported claims: {result.get('unsupported_claims', [])}"
                )
            
            return faithfulness_score
            
        except Exception as e:
            logger.error(f"Faithfulness evaluation failed: {str(e)}")
            return 0.5
    
    async def _evaluate_relevance(
        self,
        query: str,
        answer: str
    ) -> float:
        """
        Evaluate if the answer addresses the user's intent.
        
        Args:
            query (str): Original query
            answer (str): Generated answer
            
        Returns:
            float: Relevance score (0.0-1.0)
        """

        
        try:
            prompt = f"""
You are an evaluation judge. Determine if the ANSWER properly addresses the USER QUERY.

USER QUERY:
{query}

ANSWER:
{answer}

Evaluation Criteria:
1. Does the answer directly address what was asked?
2. Is the information provided relevant to the query intent?
3. Does the answer stay on topic?
4. Is the level of detail appropriate for the question?

Respond with a JSON object:
{{
  "is_relevant": true/false,
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation"
}}
"""
            
            system_instruction = "You are a precise evaluation judge. Respond only with valid JSON."
            
            result = self.llm_service.generate_json(prompt, system_instruction=system_instruction)
            relevance_score = result.get("confidence", 0.5)
            
            return relevance_score
            
        except Exception as e:
            logger.error(f"Relevance evaluation failed: {str(e)}")
            return 0.5
    
    async def _evaluate_context_density(
        self,
        answer: str,
        context_chunks: List[str],
        graph_entities: List[Dict[str, Any]]
    ) -> float:
        """
        Evaluate how efficiently the retrieved context was used.
        
        Args:
            answer (str): Generated answer
            context_chunks (List[str]): Retrieved chunks
            graph_entities (List[Dict]): Retrieved entities
            
        Returns:
            float: Context density score (0.0-1.0)
        """
        try:
            # Simple heuristic: check how many entities appear in the answer
            if not graph_entities:
                return 0.5
            
            entities_used = 0
            answer_lower = answer.lower()
            
            for entity in graph_entities:
                entity_name = entity.get('name', '').lower()
                if entity_name and entity_name in answer_lower:
                    entities_used += 1
            
            # Calculate density: what proportion of entities were used
            density = entities_used / len(graph_entities) if graph_entities else 0.0
            
            # Normalize: 30%+ usage is considered good
            normalized_density = min(density / 0.3, 1.0)
            
            logger.debug(
                f"Context density: {entities_used}/{len(graph_entities)} entities used "
                f"(score: {normalized_density:.2f})"
            )
            
            return normalized_density
            
        except Exception as e:
            logger.error(f"Context density evaluation failed: {str(e)}")
            return 0.5
    
    def _generate_warning_message(
        self,
        faithfulness: float,
        relevance: float,
        density: float
    ) -> Optional[str]:
        """
        Generate a user-friendly warning message based on scores.
        
        Args:
            faithfulness (float): Faithfulness score
            relevance (float): Relevance score
            density (float): Context density score
            
        Returns:
            Optional[str]: Warning message or None
        """
        warnings = []
        
        if faithfulness < 0.8:
            warnings.append("Low faithfulness - response may contain unverified claims")
        
        if relevance < 0.7:
            warnings.append("Response may not fully address your question")
        
        if density < 0.3:
            warnings.append("Limited context used - consider refining your query")
        
        if warnings:
            return " | ".join(warnings)
        
        return None
    
    async def check_conflict(
        self,
        answer: str,
        source_chunks: List[str]
    ) -> Dict[str, Any]:
        """
        Check for conflicts between answer and source chunks.
        
        This is the core hallucination guardrail that identifies
        specific claims that conflict with the source material.
        
        Args:
            answer (str): Generated answer
            source_chunks (List[str]): Source text chunks
            
        Returns:
            Dict: Conflict analysis with flagged claims
        """

        
        try:
            combined_sources = "\n\n".join(source_chunks[:5])
            
            prompt = f"""
You are a fact-checking judge. Identify any claims in the ANSWER that contradict or are not supported by the SOURCES.

ANSWER:
{answer}

SOURCES:
{combined_sources}

Your task:
1. Extract all factual claims from the ANSWER
2. Verify each claim against the SOURCES
3. Flag claims that are unsupported or contradictory
4. Provide specific quotes from SOURCES when possible

Respond with JSON:
{{
  "has_conflict": true/false,
  "confidence": 0.0-1.0,
  "flagged_claims": [
    {{
      "claim": "specific claim text",
      "issue": "unsupported" or "contradictory",
      "source_quote": "relevant source text or null"
    }}
  ],
  "reasoning": "brief explanation"
}}
"""
            
            system_instruction = "You are a precise fact-checking judge. Respond only with valid JSON."
            
            result = self.llm_service.generate_json(prompt, system_instruction=system_instruction)
            
            if result.get("has_conflict"):
                logger.warning(
                    f"Conflict detected in answer. Flagged claims: {len(result.get('flagged_claims', []))}"
                )
            
            return result
            
        except Exception as e:
            logger.error(f"Conflict check failed: {str(e)}")
            return {"has_conflict": False, "confidence": 0.5, "error": str(e)}


# Global instance of the Evaluation Service
# Global instance of the Evaluation Service
# Initialized with error handling - will continue even if LLM service is unavailable
try:
    evaluation_service = EvaluationService()
except Exception as e:
    logger.error(f"Failed to initialize Evaluation Service: {str(e)}")
    logger.warning("Creating Evaluation Service without LLM service. Evaluation features will be unavailable.")
    evaluation_service = EvaluationService()
    evaluation_service.llm_service = None
