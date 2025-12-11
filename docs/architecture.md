# GraphRAG Engine Architecture

## Overview

The GraphRAG (Graph-based Retrieval-Augmented Generation) engine combines traditional vector search with knowledge graph reasoning to provide more accurate and contextually rich answers to user queries.

## System Architecture

```mermaid
graph TD
A[📄 Documents<br/>TXT, PDF, MD] --> B[🐛 Ingestion Pipeline<br/>Chunking + Entity Extraction]
B --> C[🧠 Neo4j KG<br/>Entities + Relations]
B --> D[⚡ Chroma Vectors<br/>1536-dim embeddings]

E[❓ User Query] --> F[🎯 LLM Query Planner<br/>QueryPlan JSON]
F -->|vector_only| G[🔍 Vector Retrieval<br/>top_k=5 chunks]
F -->|graph_only| H[🌐 Graph Patterns<br/>Entity neighborhood]
F -->|hybrid| I[🔄 Hybrid Retrieval<br/>Merge + Rerank]

G --> J[🧮 Reasoning Engine<br/>ReasoningState]
H --> J
I --> J
J --> K[✨ Answer Synthesis<br/>Answer + Citations]

style A fill:#e1f5fe
style E fill:#f3e5f5
style K fill:#e8f5e8
```

## Components

### 1. Ingestion Pipeline (`app/ingestion/`)
- **Document Loading**: Supports TXT, PDF, and Markdown files
- **Chunking**: Sliding window chunking with configurable overlap
- **Entity Extraction**: LLM-based extraction of entities and relations
- **Dual Indexing**: 
  - Vector embeddings stored in ChromaDB
  - Knowledge graph stored in Neo4j

### 2. Query Planner (`app/planner/`)
- **Query Classification**: Categorizes queries as factoid, relation, multi-hop, or analytic
- **Strategy Selection**: Chooses optimal retrieval strategy (vector-only, graph-only, or hybrid)
- **Entity Extraction**: Identifies key entities from the query

### 3. Retrieval Layer (`app/retrieval/`)
- **Vector Retrieval**: Semantic search using ChromaDB embeddings
- **Graph Patterns**: 
  - Entity neighborhood exploration
  - Relation path finding between entities
  - Topic subgraph extraction
- **Hybrid Merging**: Combines vector and graph results with deduplication

### 4. Reasoning Engine (`app/reasoning/`)
- **State Management**: Maintains ReasoningState with retrieved evidence
- **Answer Synthesis**: LLM-based generation with citations
- **Context Building**: Selects top chunks and summarizes graph paths

### 5. Knowledge Graph (`app/kg/`)
- **Neo4j Storage**: Entities and relations stored as nodes and edges
- **Graph Patterns**: Cypher queries for entity neighborhoods and paths
- **Chunk Linking**: Connects entities to source document chunks

### 6. Vector Store (`app/vector_store/`)
- **ChromaDB**: Persistent vector database
- **Embeddings**: OpenAI or Gemini embeddings (configurable)
- **Metadata**: Stores document IDs and chunk ordering

## Data Flow

1. **Ingestion**:
   - Documents → Chunks → Entities/Relations
   - Chunks → ChromaDB (with embeddings)
   - Entities/Relations → Neo4j (knowledge graph)

2. **Query Processing**:
   - Query → QueryPlan (strategy selection)
   - QueryPlan → Hybrid Retrieval
   - Retrieval → ReasoningState (evidence collection)
   - ReasoningState → Answer (LLM synthesis)

## Key Features

- ✅ **Hybrid Retrieval**: Combines semantic search with graph reasoning
- ✅ **Adaptive Planning**: LLM-based query strategy selection
- ✅ **Graceful Degradation**: Falls back to vector-only if Neo4j unavailable
- ✅ **Citation Support**: Tracks source documents and chunks
- ✅ **Production-Ready**: Error handling, logging, and monitoring

## Technology Stack

- **LLM**: OpenAI GPT-4 / Google Gemini (configurable)
- **Vector DB**: ChromaDB
- **Graph DB**: Neo4j
- **API Framework**: FastAPI
- **Language**: Python 3.10+

