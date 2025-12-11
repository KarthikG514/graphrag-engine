# Quick Start Guide

## 🐳 Docker Compose (1-Click Demo)

The easiest way to get started is using Docker Compose:

### Prerequisites

- Docker and Docker Compose installed
- API key for your LLM provider (OpenAI or Gemini)

### Steps

1. **Set your API keys:**

```bash
export LLM_API_KEY="your-api-key-here"
export EMBEDDING_API_KEY="your-api-key-here"  # Optional, defaults to LLM_API_KEY
```

Or create a `.env` file:

```bash
LLM_API_KEY=your-api-key-here
EMBEDDING_API_KEY=your-api-key-here
LLM_PROVIDER=gemini
```

2. **Start the services:**

```bash
docker-compose up -d
```

This will:
- Start Neo4j on ports 7474 (HTTP) and 7687 (Bolt)
- Build and start the GraphRAG API on port 8000
- Wait for Neo4j to be healthy before starting GraphRAG

3. **Check health:**

```bash
curl http://localhost:8000/health
```

4. **Access Neo4j Browser:**

Open http://localhost:7474 in your browser
- Username: `neo4j`
- Password: `graphrag123`

5. **Ingest documents (optional):**

```bash
docker-compose exec graphrag python scripts/ingest_docs.py
```

6. **Query the API:**

```bash
curl -X POST "http://localhost:8000/query" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What is GraphRAG?",
    "top_k": 5,
    "use_vector": true,
    "use_graph": true
  }'
```

### Stopping Services

```bash
docker-compose down
```

To remove volumes (clears Neo4j data):

```bash
docker-compose down -v
```

## 🔧 Local Development

If you prefer to run locally without Docker:

1. **Install dependencies:**

```bash
pip install -r requirements.txt
```

2. **Set environment variables:**

Create a `.env` file or export:

```bash
export LLM_API_KEY="your-api-key"
export EMBEDDING_API_KEY="your-api-key"
export NEO4J_PASSWORD="your-password"
```

3. **Start Neo4j (if not using Docker):**

```bash
docker run -d \
  --name neo4j \
  -p 7474:7474 -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/password \
  neo4j:5
```

4. **Ingest documents:**

```bash
python scripts/ingest_docs.py
```

5. **Start the API:**

```bash
uvicorn app.api.server:app --reload
```

## 📊 Running Benchmarks

```bash
# Using Docker
docker-compose exec graphrag python scripts/benchmark.py

# Local
python scripts/benchmark.py
```

## 🧪 Running Evaluation

```bash
# Using Docker
docker-compose exec graphrag python scripts/run_eval.py

# Local
python scripts/run_eval.py
```

## 🐛 Troubleshooting

### Neo4j Connection Issues

If GraphRAG can't connect to Neo4j:
- Check Neo4j is running: `docker-compose ps`
- Verify credentials match in `docker-compose.yml`
- Check logs: `docker-compose logs neo4j`

### API Key Issues

- Ensure `LLM_API_KEY` is set
- For Gemini, `EMBEDDING_API_KEY` can be the same as `LLM_API_KEY`
- Check logs: `docker-compose logs graphrag`

### Port Conflicts

If ports 7474, 7687, or 8000 are already in use:
- Change ports in `docker-compose.yml`
- Update `NEO4J_URI` environment variable accordingly

