"""
Test that all modules can be imported cleanly.

Usage (from project root):
    python scripts/test_imports.py
"""

import sys
from pathlib import Path

# Ensure project root is on sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

def test_imports():
    """Test that all key modules can be imported."""
    print("Testing imports...")
    
    try:
        print("  - app.config...")
        from app.config import logger, settings, get_neo4j_driver, get_vector_store
        print("    ✓ app.config imported successfully")
        
        print("  - app.models...")
        from app.models import (
            RawDocument, Chunk, Entity, Relation,
            QueryPlan, QueryPlanType, ReasoningState, Answer,
            QueryRequest, QueryResponse, RetrievalResult
        )
        print("    ✓ app.models imported successfully")
        
        print("  - app.ingestion.pipeline...")
        from app.ingestion.pipeline import ingest_documents
        print("    ✓ app.ingestion.pipeline imported successfully")
        
        print("  - app.ingestion.entity_extraction...")
        from app.ingestion.entity_extraction import EntityExtractor
        print("    ✓ app.ingestion.entity_extraction imported successfully")
        
        print("  - app.kg.kg_builder...")
        from app.kg.kg_builder import build_kg
        print("    ✓ app.kg.kg_builder imported successfully")
        
        print("  - app.vector_store.chroma_client...")
        from app.vector_store.chroma_client import search_chunks
        print("    ✓ app.vector_store.chroma_client imported successfully")
        
        print("  - app.retrieval.hybrid...")
        from app.retrieval.hybrid import hybrid_retrieve
        print("    ✓ app.retrieval.hybrid imported successfully")
        
        print("  - app.planner.query_planner...")
        from app.planner.query_planner import generate_plan
        print("    ✓ app.planner.query_planner imported successfully")
        
        print("  - app.reasoning.workflow...")
        from app.reasoning.workflow import execute_plan
        print("    ✓ app.reasoning.workflow imported successfully")
        
        print("  - app.reasoning.answer...")
        from app.reasoning.answer import synthesize_answer
        print("    ✓ app.reasoning.answer imported successfully")
        
        print("  - app.api.server...")
        from app.api.server import app
        print("    ✓ app.api.server imported successfully")
        
        print("  - app.eval.evaluator...")
        from app.eval.evaluator import run_evaluation_sync
        print("    ✓ app.eval.evaluator imported successfully")
        
        print("\n✅ All imports successful!")
        return True
        
    except Exception as e:
        print(f"\n❌ Import failed: {e}")
        import traceback
        traceback.print_exc()
        return False


if __name__ == "__main__":
    success = test_imports()
    sys.exit(0 if success else 1)

