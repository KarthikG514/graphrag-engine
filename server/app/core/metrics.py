"""
Metrics and telemetry for GraphRAG Engine.

This module implements Prometheus-style metrics collection for monitoring
query latency, token usage, and system performance.
"""

from typing import Dict, Any, Optional
from datetime import datetime
from collections import defaultdict
import time
from .logging import get_logger


logger = get_logger()


class MetricsCollector:
    """
    Prometheus-style metrics collector for GraphRAG Engine.
    
    Tracks:
    - Query latency (p50, p95, p99)
    - Token usage per query
    - API endpoint hit counts
    - Error rates
    """
    
    def __init__(self):
        """Initialize the metrics collector."""
        self.query_latencies = []
        self.token_usage = []
        self.endpoint_hits = defaultdict(int)
        self.error_counts = defaultdict(int)
        self.start_time = datetime.utcnow()
    
    def record_query_latency(self, latency_ms: float, endpoint: str = "query"):
        """
        Record query latency.
        
        Args:
            latency_ms (float): Query latency in milliseconds
            endpoint (str): API endpoint name
        """
        self.query_latencies.append({
            "latency_ms": latency_ms,
            "endpoint": endpoint,
            "timestamp": datetime.utcnow()
        })
        
        # Keep only last 10000 entries
        if len(self.query_latencies) > 10000:
            self.query_latencies = self.query_latencies[-10000:]
        
        logger.debug(f"Query latency recorded: {latency_ms:.2f}ms for {endpoint}")
    
    def record_token_usage(
        self, 
        prompt_tokens: int, 
        completion_tokens: int, 
        total_tokens: int
    ):
        """
        Record LLM token usage.
        
        Args:
            prompt_tokens (int): Number of prompt tokens
            completion_tokens (int): Number of completion tokens
            total_tokens (int): Total number of tokens
        """
        self.token_usage.append({
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "total_tokens": total_tokens,
            "timestamp": datetime.utcnow()
        })
        
        # Keep only last 10000 entries
        if len(self.token_usage) > 10000:
            self.token_usage = self.token_usage[-10000:]
        
        logger.debug(f"Token usage recorded: {total_tokens} tokens")
    
    def increment_endpoint_hit(self, endpoint: str):
        """
        Increment hit counter for an endpoint.
        
        Args:
            endpoint (str): API endpoint name
        """
        self.endpoint_hits[endpoint] += 1
    
    def increment_error(self, error_type: str):
        """
        Increment error counter.
        
        Args:
            error_type (str): Type of error
        """
        self.error_counts[error_type] += 1
    
    def get_latency_percentiles(self) -> Dict[str, float]:
        """
        Calculate latency percentiles.
        
        Returns:
            Dict: Dictionary with p50, p95, p99 latencies
        """
        if not self.query_latencies:
            return {"p50": 0.0, "p95": 0.0, "p99": 0.0}
        
        latencies = sorted([q["latency_ms"] for q in self.query_latencies])
        n = len(latencies)
        
        return {
            "p50": latencies[int(n * 0.50)] if n > 0 else 0.0,
            "p95": latencies[int(n * 0.95)] if n > 1 else latencies[-1] if n > 0 else 0.0,
            "p99": latencies[int(n * 0.99)] if n > 1 else latencies[-1] if n > 0 else 0.0,
        }
    
    def get_token_statistics(self) -> Dict[str, Any]:
        """
        Calculate token usage statistics.
        
        Returns:
            Dict: Token usage statistics
        """
        if not self.token_usage:
            return {
                "total_tokens": 0,
                "total_prompt_tokens": 0,
                "total_completion_tokens": 0,
                "avg_tokens_per_query": 0.0
            }
        
        total_tokens = sum(t["total_tokens"] for t in self.token_usage)
        total_prompt = sum(t["prompt_tokens"] for t in self.token_usage)
        total_completion = sum(t["completion_tokens"] for t in self.token_usage)
        
        return {
            "total_tokens": total_tokens,
            "total_prompt_tokens": total_prompt,
            "total_completion_tokens": total_completion,
            "avg_tokens_per_query": total_tokens / len(self.token_usage)
        }
    
    def get_all_metrics(self) -> Dict[str, Any]:
        """
        Get all collected metrics.
        
        Returns:
            Dict: Complete metrics summary
        """
        uptime = (datetime.utcnow() - self.start_time).total_seconds()
        
        return {
            "uptime_seconds": uptime,
            "query_count": len(self.query_latencies),
            "latency_percentiles": self.get_latency_percentiles(),
            "token_statistics": self.get_token_statistics(),
            "endpoint_hits": dict(self.endpoint_hits),
            "error_counts": dict(self.error_counts),
            "timestamp": datetime.utcnow().isoformat()
        }
    
    def export_prometheus_format(self) -> str:
        """
        Export metrics in Prometheus text format.
        
        Returns:
            str: Metrics in Prometheus format
        """
        metrics = self.get_all_metrics()
        lines = []
        
        # Uptime
        lines.append("# HELP graphrag_uptime_seconds Application uptime in seconds")
        lines.append("# TYPE graphrag_uptime_seconds gauge")
        lines.append(f"graphrag_uptime_seconds {metrics['uptime_seconds']}")
        
        # Query count
        lines.append("# HELP graphrag_query_total Total number of queries")
        lines.append("# TYPE graphrag_query_total counter")
        lines.append(f"graphrag_query_total {metrics['query_count']}")
        
        # Latency percentiles
        lines.append("# HELP graphrag_query_latency_ms Query latency in milliseconds")
        lines.append("# TYPE graphrag_query_latency_ms summary")
        for percentile, value in metrics['latency_percentiles'].items():
            lines.append(f'graphrag_query_latency_ms{{quantile="{percentile}"}} {value}')
        
        # Token usage
        token_stats = metrics['token_statistics']
        lines.append("# HELP graphrag_tokens_total Total tokens used")
        lines.append("# TYPE graphrag_tokens_total counter")
        lines.append(f"graphrag_tokens_total {token_stats['total_tokens']}")
        
        # Endpoint hits
        lines.append("# HELP graphrag_endpoint_hits_total Total hits per endpoint")
        lines.append("# TYPE graphrag_endpoint_hits_total counter")
        for endpoint, count in metrics['endpoint_hits'].items():
            lines.append(f'graphrag_endpoint_hits_total{{endpoint="{endpoint}"}} {count}')
        
        # Error counts
        lines.append("# HELP graphrag_errors_total Total errors by type")
        lines.append("# TYPE graphrag_errors_total counter")
        for error_type, count in metrics['error_counts'].items():
            lines.append(f'graphrag_errors_total{{type="{error_type}"}} {count}')
        
        return "\n".join(lines)


# Global metrics collector instance
metrics_collector = MetricsCollector()


def measure_latency(func):
    """
    Decorator to measure function execution latency.
    
    Args:
        func: Function to measure
        
    Returns:
        Wrapped function with latency measurement
    """
    async def async_wrapper(*args, **kwargs):
        start = time.time()
        try:
            result = await func(*args, **kwargs)
            latency_ms = (time.time() - start) * 1000
            metrics_collector.record_query_latency(latency_ms, func.__name__)
            return result
        except Exception as e:
            metrics_collector.increment_error(type(e).__name__)
            raise
    
    def sync_wrapper(*args, **kwargs):
        start = time.time()
        try:
            result = func(*args, **kwargs)
            latency_ms = (time.time() - start) * 1000
            metrics_collector.record_query_latency(latency_ms, func.__name__)
            return result
        except Exception as e:
            metrics_collector.increment_error(type(e).__name__)
            raise
    
    import asyncio
    if asyncio.iscoroutinefunction(func):
        return async_wrapper
    return sync_wrapper
