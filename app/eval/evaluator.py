"""
Evaluation module for GraphRAG engine.

This module provides evaluation functionality to compare:
- Vector-only retrieval
- GraphRAG (hybrid) retrieval

Uses LLM-as-judge scoring.
"""

import json
import asyncio
from pathlib import Path
from typing import List, Dict, Any, Optional

from app.config import logger, llm_call
from app.models import EvalSample, EvalResults, QueryRequest, QueryResponse
from app.api.server import query_endpoint


# -----------------------------------------------------------------------------
# Evaluation Data Loading
# -----------------------------------------------------------------------------


def load_eval_data(eval_file: str = "app/eval/eval_data.jsonl") -> List[EvalSample]:
    """
    Load evaluation samples from a JSONL file.
    
    Args:
        eval_file: Path to JSONL file with one EvalSample per line.
    
    Returns:
        List of EvalSample objects.
    """
    eval_path = Path(eval_file)
    if not eval_path.exists():
        logger.warning(f"Evaluation file not found: {eval_path}")
        return []
    
    samples: List[EvalSample] = []
    with open(eval_path, "r", encoding="utf-8") as f:
        for line_num, line in enumerate(f, 1):
            line = line.strip()
            if not line:
                continue
            try:
                data = json.loads(line)
                sample = EvalSample(**data)
                samples.append(sample)
            except Exception as e:
                logger.error(f"Failed to parse line {line_num} in {eval_file}: {e}")
                continue
    
    logger.info(f"Loaded {len(samples)} evaluation samples from {eval_file}")
    return samples


# -----------------------------------------------------------------------------
# LLM-as-Judge Scoring
# -----------------------------------------------------------------------------


async def score_answer(
    query: str,
    expected_answer: str,
    actual_answer: str,
    mode: str = "vector",
) -> float:
    """
    Use LLM-as-judge to score an answer on a 0-1 scale.
    
    Args:
        query: Original query.
        expected_answer: Expected/reference answer.
        actual_answer: Actual answer from the system.
        mode: "vector" or "graphrag" (for context in prompt).
    
    Returns:
        Score between 0.0 and 1.0.
    """
    prompt = f"""You are evaluating answers from a retrieval system.

Query: {query}

Expected Answer (reference):
{expected_answer}

Actual Answer ({mode} mode):
{actual_answer}

Rate the actual answer on a scale of 0.0 to 1.0, where:
- 1.0 = Perfect match or equivalent information
- 0.8-0.9 = Very good, minor gaps
- 0.6-0.7 = Good, some missing information
- 0.4-0.5 = Partial answer, significant gaps
- 0.0-0.3 = Poor or incorrect answer

Respond with ONLY a number between 0.0 and 1.0 (e.g., "0.85")."""

    try:
        response = await llm_call(
            prompt=prompt,
            system_prompt="You are a precise evaluator. Output only a number.",
            temperature=0.1,
            max_tokens=10,
            json_mode=False,
        )
        
        # Extract number from response
        response = response.strip()
        # Try to find first float
        import re
        match = re.search(r'\d+\.?\d*', response)
        if match:
            score = float(match.group())
            # Clamp to [0, 1]
            score = max(0.0, min(1.0, score))
            return score
        else:
            logger.warning(f"Could not parse score from LLM response: {response}")
            return 0.5  # Default neutral score
    except Exception as e:
        logger.error(f"LLM scoring failed: {e}", exc_info=True)
        return 0.5  # Default neutral score


# -----------------------------------------------------------------------------
# Evaluation Runner
# -----------------------------------------------------------------------------


async def evaluate_sample(
    sample: EvalSample,
    use_vector: bool = True,
    use_graph: bool = True,
) -> Dict[str, Any]:
    """
    Evaluate a single sample.
    
    Args:
        sample: EvalSample to evaluate.
        use_vector: Whether to use vector retrieval.
        use_graph: Whether to use graph retrieval.
    
    Returns:
        Dict with query, mode, score, and answer.
    """
    mode = "hybrid" if (use_vector and use_graph) else ("vector" if use_vector else "graph")
    
    # Create query request
    req = QueryRequest(
        query=sample.query,
        top_k=5,
        use_vector=use_vector,
        use_graph=use_graph,
    )
    
    # Run query
    try:
        response: QueryResponse = query_endpoint(req)
        actual_answer = response.answer.answer_text
        
        # Score using LLM-as-judge
        score = await score_answer(
            query=sample.query,
            expected_answer=sample.expected_answer,
            actual_answer=actual_answer,
            mode=mode,
        )
        
        return {
            "query": sample.query,
            "mode": mode,
            "score": score,
            "answer": actual_answer,
            "expected": sample.expected_answer,
        }
    except Exception as e:
        logger.error(f"Evaluation failed for query '{sample.query}': {e}", exc_info=True)
        return {
            "query": sample.query,
            "mode": mode,
            "score": 0.0,
            "answer": "",
            "error": str(e),
        }


async def run_evaluation(
    eval_file: str = "app/eval/eval_data.jsonl",
    compare_modes: bool = True,
) -> EvalResults:
    """
    Run full evaluation comparing vector vs GraphRAG.
    
    Args:
        eval_file: Path to evaluation data file.
        compare_modes: If True, run both vector-only and hybrid modes.
    
    Returns:
        EvalResults with aggregate metrics.
    """
    samples = load_eval_data(eval_file)
    if not samples:
        logger.error("No evaluation samples loaded")
        return EvalResults(
            mode="both" if compare_modes else "vector",
            num_samples=0,
        )
    
    logger.info(f"Running evaluation on {len(samples)} samples")
    
    vector_scores: List[float] = []
    graphrag_scores: List[float] = []
    
    for sample in samples:
        # Vector-only mode
        if compare_modes:
            vector_result = await evaluate_sample(sample, use_vector=True, use_graph=False)
            vector_scores.append(vector_result["score"])
        
        # GraphRAG (hybrid) mode
        graphrag_result = await evaluate_sample(sample, use_vector=True, use_graph=True)
        graphrag_scores.append(graphrag_result["score"])
    
    # Compute aggregates
    avg_vector = sum(vector_scores) / len(vector_scores) if vector_scores else 0.0
    avg_graphrag = sum(graphrag_scores) / len(graphrag_scores) if graphrag_scores else 0.0
    
    improvement = 0.0
    if avg_vector > 0:
        improvement = ((avg_graphrag - avg_vector) / avg_vector) * 100.0
    
    results = EvalResults(
        mode="both" if compare_modes else "graphrag",
        avg_vector_score=avg_vector,
        avg_graphrag_score=avg_graphrag,
        num_samples=len(samples),
        improvement_percent=improvement,
    )
    
    logger.info(
        f"Evaluation complete: "
        f"vector={avg_vector:.3f}, "
        f"graphrag={avg_graphrag:.3f}, "
        f"improvement={improvement:.1f}%"
    )
    
    return results


def run_evaluation_sync(
    eval_file: str = "app/eval/eval_data.jsonl",
    compare_modes: bool = True,
) -> EvalResults:
    """
    Synchronous wrapper for run_evaluation.
    
    Args:
        eval_file: Path to evaluation data file.
        compare_modes: If True, run both vector-only and hybrid modes.
    
    Returns:
        EvalResults with aggregate metrics.
    """
    return asyncio.run(run_evaluation(eval_file, compare_modes))

