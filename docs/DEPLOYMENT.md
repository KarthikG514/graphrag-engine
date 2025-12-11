# Deployment Guide

## GitHub Deployment

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: GraphRAG Engine"
git remote add origin https://github.com/yourusername/graphrag-engine.git
git push -u origin main
```

### 2. Update README with Your URLs

After pushing, update `README.md`:
- Replace `yourusername` with your GitHub username
- Replace `your-vercel-url.vercel.app` with your actual Vercel URL

### 3. Deploy Frontend to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy frontend
cd frontend
vercel

# Follow prompts:
# - Link to existing project? No
# - Project name: graphrag-frontend
# - Directory: ./
# - Override settings? No

# Copy the deployment URL (e.g., https://graphrag-frontend.vercel.app)
```

### 4. Update README Badge

In `README.md`, replace:
```markdown
[![Demo](https://img.shields.io/badge/Live_Demo-🚀-green)](https://your-vercel-url.vercel.app)
```

With your actual Vercel URL.

### 5. Run Benchmark and Update Numbers

```bash
# Run benchmark locally
python scripts/benchmark.py

# Update README.md with actual benchmark numbers
# Replace placeholder numbers with real results
```

## Docker Hub Deployment (Optional)

### Build and Push Docker Image

```bash
# Build
docker build -t yourusername/graphrag-engine:latest .

# Push to Docker Hub
docker push yourusername/graphrag-engine:latest
```

### Update docker-compose.yml

For production, update `docker-compose.yml`:

```yaml
graphrag:
  image: yourusername/graphrag-engine:latest  # Use pre-built image
  # ... rest of config
```

## Environment Variables

Create `.env` file from `.env.example`:

```bash
cp .env.example .env
# Edit .env with your actual API keys
```

**Important**: Never commit `.env` file to Git!

## CI/CD Status Badge

Add to README.md after first CI run:

```markdown
[![CI](https://github.com/yourusername/graphrag-engine/workflows/CI/badge.svg)](https://github.com/yourusername/graphrag-engine/actions)
```

## Production Checklist

- [ ] Update GitHub username in README
- [ ] Deploy frontend to Vercel
- [ ] Update Vercel URL in README
- [ ] Run benchmark and update numbers
- [ ] Add CI status badge
- [ ] Set up environment variables
- [ ] Test Docker Compose deployment
- [ ] Add project description to GitHub repo
- [ ] Add topics: `rag`, `graphrag`, `knowledge-graph`, `neo4j`, `chromadb`, `fastapi`
- [ ] Create GitHub release with changelog

