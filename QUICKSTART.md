# GraphRAG Engine - Quick Start Guide

## 🚀 Starting with Docker

### Option 1: Development Mode (Recommended for first-time setup)

This starts all services with hot-reload enabled:

```powershell
# Start all services in development mode
docker-compose up --build
```

**Access Points:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs
- Neo4j Browser: http://localhost:7474

**Note:** You'll need to set environment variables for API keys. Create a `.env` file in the root directory:

```env
OPENAI_API_KEY=sk-your-key-here
TAVILY_API_KEY=tvly-your-key-here
NEO4J_PASSWORD=graphrag_password
```

### Option 2: Production Mode

For production deployment:

```powershell
# 1. Generate production secrets (one-time setup)
make keys

# 2. Edit .env.production and add your API keys
# OPENAI_API_KEY=sk-your-key-here
# TAVILY_API_KEY=tvly-your-key-here

# 3. Deploy
make deploy
```

**Access Points:**
- Frontend: http://localhost
- Backend API: http://localhost/api
- Neo4j Browser: http://localhost/browser (Basic Auth protected)

## 📋 Services Included

1. **Neo4j** - Graph database (ports 7474, 7687)
2. **ChromaDB** - Vector database (port 8001)
3. **FastAPI Backend** - Python API server (port 8000)
4. **Next.js Frontend** - React frontend (port 3000)
5. **Nginx** - Reverse proxy (production only, port 80)

## 🔑 Required API Keys

- **OpenAI API Key**: Get from https://platform.openai.com/api-keys
- **Tavily API Key**: Get from https://tavily.com/

## 🛠️ Useful Commands

```powershell
# View logs
docker-compose logs -f

# Stop all containers
docker-compose down

# Stop and remove volumes (clean slate)
docker-compose down -v

# Check container status
docker-compose ps
```

## 🐛 Troubleshooting

**Port already in use?**
- Check if ports 3000, 8000, 7474, 7687, 8001 are available
- Stop conflicting services or change ports in docker-compose.yml

**Containers won't start?**
- Check logs: `docker-compose logs`
- Ensure Docker Desktop is running
- Verify you have enough disk space and memory

**API keys not working?**
- Verify keys are set correctly in `.env` or `.env.production`
- Check backend logs for authentication errors

