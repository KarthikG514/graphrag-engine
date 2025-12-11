"""
Run evaluation for GraphRAG engine.

Usage (from project root):
    python scripts/run_eval.py
"""

import sys
from pathlib import Path

# Ensure project root is on sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from app.config import logger
from app.eval.evaluator import run_evaluation_sync


def main() -> None:
    """Run evaluation and print results."""
    logger.info("Starting evaluation...")
    
    eval_file = PROJECT_ROOT / "app" / "eval" / "eval_data.jsonl"
    
    results = run_evaluation_sync(
        eval_file=str(eval_file),
        compare_modes=True,
    )
    
    print("\n" + "=" * 60)
    print("EVALUATION RESULTS")
    print("=" * 60)
    print(f"Mode: {results.mode}")
    print(f"Number of samples: {results.num_samples}")
    print(f"Average vector score: {results.avg_vector_score:.3f}")
    print(f"Average GraphRAG score: {results.avg_graphrag_score:.3f}")
    print(f"Improvement: {results.improvement_percent:.1f}%")
    print("=" * 60 + "\n")


if __name__ == "__main__":
    main()

