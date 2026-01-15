# GraphRAG Engine

Production-grade GraphRAG Engine for enterprise use. This platform combines vector search, graph analysis, and web search to provide intelligent, explainable answers to complex queries.

## Architecture

The GraphRAG Engine follows a service-oriented architecture with the following components:

- **Backend**: FastAPI (Python) with structured logging and global exception handling
- **Decision Engine**: LLM-based router that determines optimal query processing route
- **Vector Store**: ChromaDB wrapper for document retrieval
- **Graph Store**: Neo4j wrapper for relationship analysis
- **API Layer**: RESTful API with Pydantic validation

## Features

- **Intelligent Query Routing**: Automatically determines the best approach (vector-only, graph-extended, or web-search) based on query content and context
- **Structured Logging**: Comprehensive logging using loguru with file rotation and console output
- **Global Exception Handling**: Consistent error responses with proper HTTP status codes
- **Type Safety**: Full type hinting with Pydantic V2 validation
- **Async Support**: Asynchronous operations throughout for high performance

## Project Structure

```
server/
├── app/
│   ├── api/v1/           # API routes
│   ├── core/            # Core utilities (config, logging, exceptions)
│   ├── engines/         # Business logic (decision engine)
│   ├── services/        # Data access layers (vector, graph stores)
│   ├── models/          # Data models (not yet implemented)
│   ├── schemas/         # Pydantic schemas
│   └── processors/      # Data processors (not yet implemented)
```

## Setup

1. Install Poetry if not already installed:
   ```bash
   pip install poetry
   ```

2. Install dependencies:
   ```bash
   poetry install
   ```

3. Copy the environment template and configure your settings:
   ```bash
   cp .env.example .env
   # Edit .env with your API keys and database settings
   ```

4. Start the development server:
   ```bash
   poetry run uvicorn server.main:app --reload
   ```

## Environment Variables

- `OPENAI_API_KEY`: Your OpenAI API key for the decision engine
- `TAVILY_API_KEY`: Your Tavily API key for web search capabilities
- `NEO4J_URI`: Neo4j database URI (default: bolt://localhost:7687)
- `NEO4J_USERNAME`: Neo4j username (default: neo4j)
- `NEO4J_PASSWORD`: Neo4j password
- `CHROMA_PATH`: Path for ChromaDB persistence (default: ./chroma_data)
- `LOG_LEVEL`: Logging level (default: INFO)
- `DEBUG`: Enable debug mode (default: false)

## API Endpoints

- `POST /api/v1/query/intent`: Analyze a query and return routing intent
- `GET /api/v1/status`: Get system status
- `GET /health`: Health check endpoint

## Decision Engine

The Decision Engine uses an LLM to analyze queries and determine the optimal processing route:

- `VECTOR_ONLY`: For simple factual questions that can be answered with document retrieval
- `GRAPH_EXTENDED`: For complex questions requiring relationship analysis or multi-hop reasoning
- `WEB_SEARCH`: For current events or real-time information requests

## Services

### Vector Store Service
- ChromaDB integration for document storage and retrieval
- Support for metadata filtering
- Similarity search with configurable result count

### Graph Store Service
- Neo4j integration for entity relationships
- Cypher query execution
- Node creation and retrieval with label and property matching

## Development

To run tests:
```bash
poetry run pytest
```

To format code:
```bash
poetry run black .
```

To check types:
```bash
poetry run mypy .
```