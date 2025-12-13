# GraphRAG Engine Setup Guide

This guide will help you set up and run the GraphRAG Engine without Docker.

## Prerequisites

1. **Python 3.11+** - Make sure Python is installed
2. **Node.js 18+** - For the frontend
3. **Neo4j Database** - Install and run Neo4j locally or use a cloud instance
4. **API Keys**:
   - Google AI Studio API key (for Gemini) OR
   - OpenAI API key (for OpenAI)

## Step 1: Install Python Dependencies

```bash
pip install -r requirements.txt
```

## Step 2: Set Up Environment Variables

1. Copy the example environment file:
   ```bash
   copy env.example.txt .env
   ```
   (On Linux/Mac: `cp env.example.txt .env`)

2. Edit `.env` and fill in your API keys:
   ```env
   LLM_API_KEY=your_google_ai_studio_api_key_here
   EMBEDDING_API_KEY=your_google_ai_studio_api_key_here
   ```

3. Configure Neo4j connection (if using local Neo4j):
   ```env
   NEO4J_URI=neo4j://127.0.0.1:7687
   NEO4J_USER=neo4j
   NEO4J_PASSWORD=your_neo4j_password
   ```

## Step 3: Set Up Neo4j

### Option A: Local Neo4j Installation

1. Download and install Neo4j from https://neo4j.com/download/
2. Start Neo4j Desktop or Neo4j service
3. Create a new database (default password is usually `neo4j`)
4. Update your `.env` file with the correct credentials

### Option B: Neo4j Aura (Cloud)

1. Sign up at https://neo4j.com/cloud/aura/
2. Create a free instance
3. Copy the connection URI and credentials
4. Update your `.env` file:
   ```env
   NEO4J_URI=neo4j+s://your-instance.databases.neo4j.io
   NEO4J_USER=neo4j
   NEO4J_PASSWORD=your_password
   ```

## Step 4: Install Frontend Dependencies

```bash
npm install
# or
npm run install:frontend
```

## Step 5: Run the Application

### Option A: Run Backend and Frontend Separately

**Terminal 1 - Backend:**
```bash
python run_backend.py
# or
python main.py
# or
uvicorn app.api.server:app --host 0.0.0.0 --port 8000 --reload
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

### Option B: Run Both Together (requires concurrently)

First install concurrently:
```bash
npm install
```

Then run:
```bash
npm run dev:all
```

## Step 6: Access the Application

- **Frontend**: http://localhost:5173 (or the port shown in terminal)
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

## Troubleshooting

### Backend won't start

1. **Check Neo4j connection**: Make sure Neo4j is running and accessible
   ```bash
   # Test connection
   python -c "from app.config import get_neo4j_driver; get_neo4j_driver()"
   ```

2. **Check API keys**: Verify your `.env` file has valid API keys

3. **Check Python dependencies**: Make sure all packages are installed
   ```bash
   pip install -r requirements.txt
   ```

### Frontend can't connect to backend

1. Make sure the backend is running on port 8000
2. Check the browser console for CORS errors
3. Verify `frontend/vite.config.ts` has the proxy configuration

### ChromaDB issues

- ChromaDB will be automatically initialized in `./chroma_db`
- If you have permission issues, check the `CHROMA_PERSIST_DIR` in `.env`

## Data Ingestion

To ingest documents into the system:

```bash
python scripts/ingest_docs.py
```

This will:
1. Load documents from `data/raw/`
2. Chunk the documents
3. Extract entities and relations
4. Index chunks in ChromaDB
5. Build the knowledge graph in Neo4j

## Next Steps

- Check `docs/QUICKSTART.md` for usage examples
- Review `docs/architecture.md` for system architecture
- See `README.md` for more information

