# Quick Start Guide

Get the GraphRAG Engine up and running in minutes!

## Prerequisites Check

- [ ] Python 3.11+ installed
- [ ] Node.js 18+ installed  
- [ ] Neo4j running (local or cloud)
- [ ] API keys ready (Google AI Studio or OpenAI)

## 5-Minute Setup

### 1. Install Dependencies

```bash
# Python dependencies
pip install -r requirements.txt

# Frontend dependencies
npm install
```

### 2. Configure Environment

```bash
# Copy example env file
copy env.example.txt .env  # Windows
# or
cp env.example.txt .env    # Linux/Mac

# Edit .env and add your API keys
# LLM_API_KEY=your_key_here
# EMBEDDING_API_KEY=your_key_here
```

### 3. Start Neo4j

**Local Neo4j:**
- Start Neo4j Desktop or service
- Default: `neo4j://127.0.0.1:7687`
- Username: `neo4j`
- Set your password in `.env`

**Neo4j Aura (Cloud):**
- Get connection URI from Neo4j Aura dashboard
- Update `NEO4J_URI` in `.env`

### 4. Run the Application

**Option 1: Run separately (recommended for first time)**

Terminal 1 - Backend:
```bash
python run_backend.py
```

Terminal 2 - Frontend:
```bash
npm run dev
```

**Option 2: Run together**
```bash
npm run dev:all
```

### 5. Access the App

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

## First Query

1. Open http://localhost:5173
2. Type a question in the input box
3. Click send or press Enter
4. Wait for the answer!

## Troubleshooting

**Backend won't start?**
- Check Neo4j is running: `python -c "from app.config import get_neo4j_driver; get_neo4j_driver()"`
- Verify `.env` has valid API keys
- Check port 8000 is not in use

**Frontend can't connect?**
- Ensure backend is running on port 8000
- Check browser console for errors
- Verify CORS settings in `app/api/server.py`

**No data?**
- Run ingestion: `python scripts/ingest_docs.py`
- This loads documents from `data/raw/` into the system

## Next Steps

- See `SETUP.md` for detailed setup instructions
- Check `docs/QUICKSTART.md` for usage examples
- Review `README.md` for architecture details

