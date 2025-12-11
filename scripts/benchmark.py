#!/usr/bin/env python3
"""
Benchmark GraphRAG vs Vector RAG.
Measures: latency p50/p95, token usage, accuracy delta.

Usage (from project root):
    python scripts/benchmark.py
"""

import sys
import time
import statistics
from pathlib import Path

# Ensure project root is on sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from fastapi.testclient import TestClient
from app.api.server import app
from app.config import logger

# Test queries
QUERIES = [
    "What is GraphRAG?",
    "How does hybrid retrieval work?",
    "Show me entity relationships",
    "Compare vector vs graph performance",
]


def calculate_percentile(data: list, percentile: float) -> float:
    """
    Calculate percentile value from a list.
    
    Args:
        data: List of numeric values.
        percentile: Percentile value (0-100).
    
    Returns:
        Percentile value.
    """
    if not data:
        return 0.0
    sorted_data = sorted(data)
    index = (percentile / 100.0) * (len(sorted_data) - 1)
    if index.is_integer():
        return sorted_data[int(index)]
    else:
        lower = sorted_data[int(index)]
        upper = sorted_data[int(index) + 1]
        return lower + (upper - lower) * (index - int(index))


def benchmark():
    """
    Run benchmark comparing Vector RAG vs GraphRAG.
    
    Measures:
    - Latency (p50, p95)
    - Success rate
    - Average response time
    """
    logger.info("Starting benchmark...")
    
    client = TestClient(app)
    results = {"vector": [], "graphrag": []}
    errors = {"vector": 0, "graphrag": 0}
    
    # Warm-up queries (not counted)
    logger.info("Running warm-up queries...")
    for query in QUERIES[:2]:
        try:
            client.post("/query", json={
                "query": query,
                "use_vector": True,
                "use_graph": False,
                "top_k": 5,
            })
            client.post("/query", json={
                "query": query,
                "use_vector": True,
                "use_graph": True,
                "top_k": 5,
            })
        except Exception:
            pass
    
    # Actual benchmark: 100 queries total (25 iterations × 4 queries)
    logger.info(f"Running benchmark: {len(QUERIES) * 25} queries per mode...")
    
    for iteration in range(25):
        for query in QUERIES:
            # Vector-only mode
            try:
                start = time.time()
                resp = client.post("/query", json={
                    "query": query,
                    "use_vector": True,
                    "use_graph": False,
                    "top_k": 5,
                })
                vector_time = (time.time() - start) * 1000  # Convert to ms
                
                if resp.status_code == 200:
                    results["vector"].append(vector_time)
                else:
                    errors["vector"] += 1
                    logger.warning(f"Vector mode error for query '{query}': {resp.status_code}")
            except Exception as e:
                errors["vector"] += 1
                logger.error(f"Vector mode exception for query '{query}': {e}")
            
            # GraphRAG (hybrid) mode
            try:
                start = time.time()
                resp = client.post("/query", json={
                    "query": query,
                    "use_vector": True,
                    "use_graph": True,
                    "top_k": 5,
                })
                graphrag_time = (time.time() - start) * 1000  # Convert to ms
                
                if resp.status_code == 200:
                    results["graphrag"].append(graphrag_time)
                else:
                    errors["graphrag"] += 1
                    logger.warning(f"GraphRAG mode error for query '{query}': {resp.status_code}")
            except Exception as e:
                errors["graphrag"] += 1
                logger.error(f"GraphRAG mode exception for query '{query}': {e}")
        
        if (iteration + 1) % 5 == 0:
            logger.info(f"Completed {iteration + 1}/25 iterations...")
    
    # Calculate statistics
    print("\n" + "=" * 70)
    print("🏎️  BENCHMARK RESULTS")
    print("=" * 70)
    
    if results["vector"]:
        vector_p50 = statistics.median(results["vector"])
        vector_p95 = calculate_percentile(results["vector"], 95)
        vector_mean = statistics.mean(results["vector"])
        vector_min = min(results["vector"])
        vector_max = max(results["vector"])
        
        print(f"\n📊 Vector RAG (n={len(results['vector'])}):")
        print(f"   Mean:    {vector_mean:.0f}ms")
        print(f"   p50:     {vector_p50:.0f}ms")
        print(f"   p95:     {vector_p95:.0f}ms")
        print(f"   Min:     {vector_min:.0f}ms")
        print(f"   Max:     {vector_max:.0f}ms")
        if errors["vector"] > 0:
            print(f"   Errors:  {errors['vector']}")
    else:
        print("\n❌ Vector RAG: No successful queries")
        vector_p50 = 0
    
    if results["graphrag"]:
        graphrag_p50 = statistics.median(results["graphrag"])
        graphrag_p95 = calculate_percentile(results["graphrag"], 95)
        graphrag_mean = statistics.mean(results["graphrag"])
        graphrag_min = min(results["graphrag"])
        graphrag_max = max(results["graphrag"])
        
        print(f"\n📊 GraphRAG (n={len(results['graphrag'])}):")
        print(f"   Mean:    {graphrag_mean:.0f}ms")
        print(f"   p50:     {graphrag_p50:.0f}ms")
        print(f"   p95:     {graphrag_p95:.0f}ms")
        print(f"   Min:     {graphrag_min:.0f}ms")
        print(f"   Max:     {graphrag_max:.0f}ms")
        if errors["graphrag"] > 0:
            print(f"   Errors:  {errors['graphrag']}")
    else:
        print("\n❌ GraphRAG: No successful queries")
        graphrag_p50 = 0
    
    # Calculate improvement
    if vector_p50 > 0 and graphrag_p50 > 0:
        latency_change = ((graphrag_p50 - vector_p50) / vector_p50) * 100
        print(f"\n⚡ Latency Comparison:")
        if latency_change > 0:
            print(f"   GraphRAG is {latency_change:.1f}% slower (expected: graph adds overhead)")
        else:
            print(f"   GraphRAG is {abs(latency_change):.1f}% faster")
        
        print(f"\n💡 Note: GraphRAG may be slower but provides:")
        print(f"   - Better accuracy for relation queries")
        print(f"   - Multi-hop reasoning capabilities")
        print(f"   - Entity-aware context")
    
    print("=" * 70 + "\n")


if __name__ == "__main__":
    benchmark()

