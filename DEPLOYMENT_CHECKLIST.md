# 🚀 Deployment Checklist

Follow these steps to deploy your GraphRAG Engine to production.

## Pre-Deployment

### 1. Verify All Files ✅

```bash
python scripts/prepare_deployment.py
```

This will check:
- [x] All critical files exist
- [x] Git is initialized
- [x] Environment files are configured
- [x] README placeholders are identified

### 2. Update Configuration

- [ ] Create `.env` file (copy from `.env.example`)
- [ ] Add your `LLM_API_KEY`
- [ ] Add your `EMBEDDING_API_KEY`
- [ ] Set `NEO4J_PASSWORD`
- [ ] Verify `.env` is in `.gitignore` (never commit secrets!)

### 3. Test Locally

```bash
# Test imports
python scripts/test_imports.py

# Test Docker build
docker build -t graphrag-engine:test .

# Test docker-compose
docker-compose up -d
curl http://localhost:8000/health
docker-compose down
```

## GitHub Deployment

### 4. Update README Placeholders

**Option A: Manual Edit**
- Open `README.md`
- Replace `yourusername` with your GitHub username
- Replace `your-vercel-url.vercel.app` with your Vercel URL (after deployment)

**Option B: Use Script**
```bash
python scripts/update_readme.py \
  --github-username YOUR_USERNAME \
  --vercel-url https://your-app.vercel.app
```

### 5. Initialize Git (if not done)

```bash
git init
git add .
git commit -m "Initial commit: GraphRAG Engine"
```

### 6. Create GitHub Repository

1. Go to https://github.com/new
2. Repository name: `graphrag-engine`
3. Description: "Production-grade GraphRAG: Neo4j Knowledge Graph + Chroma Vector Search"
4. Visibility: Public (for portfolio) or Private
5. **Don't** initialize with README (you already have one)
6. Click "Create repository"

### 7. Push to GitHub

**Option A: Use Deployment Script**
```bash
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

**Option B: Manual Push**
```bash
git remote add origin https://github.com/YOUR_USERNAME/graphrag-engine.git
git branch -M main
git push -u origin main
```

### 8. Verify GitHub Actions

1. Go to your repository on GitHub
2. Click "Actions" tab
3. Verify CI workflow runs successfully
4. Add CI badge to README (if desired):
   ```markdown
   [![CI](https://github.com/YOUR_USERNAME/graphrag-engine/workflows/CI/badge.svg)](https://github.com/YOUR_USERNAME/graphrag-engine/actions)
   ```

## Frontend Deployment (Vercel)

### 9. Install Vercel CLI

```bash
npm install -g vercel
# Or
npm i -g vercel
```

### 10. Deploy Frontend

```bash
cd frontend
vercel

# Follow prompts:
# - Set up and deploy? Yes
# - Link to existing project? No
# - Project name: graphrag-frontend (or your choice)
# - Directory: ./
# - Override settings? No
# - Deploy? Yes
```

### 11. Update Frontend API URL (if needed)

If your API is not on `localhost:8000`, update `frontend/index.html`:

```javascript
const API_URL = 'https://your-api-url.com/query';
```

### 12. Copy Vercel URL

After deployment, Vercel will show:
```
✅ Production: https://your-app.vercel.app
```

Copy this URL and update README.md.

## Benchmark & Metrics

### 13. Run Benchmark

```bash
# Make sure API is running
uvicorn app.api.server:app --reload

# In another terminal
python scripts/benchmark.py
```

### 14. Update README with Real Numbers

**Option A: Manual Edit**
- Open `README.md`
- Find benchmark table
- Replace placeholder numbers with actual results

**Option B: Use Script**
```bash
python scripts/update_readme.py \
  --vector-p50 245 \
  --vector-p95 380 \
  --vector-acc 62 \
  --graphrag-p50 320 \
  --graphrag-p95 520 \
  --graphrag-acc 87
```

### 15. Run Evaluation (Optional)

```bash
python scripts/run_eval.py
```

Update README accuracy numbers if different from benchmarks.

## Final Steps

### 16. Update Repository Settings

1. Go to repository Settings
2. Add description: "Production-grade GraphRAG: Neo4j Knowledge Graph + Chroma Vector Search"
3. Add topics: `rag`, `graphrag`, `knowledge-graph`, `neo4j`, `chromadb`, `fastapi`, `python`, `docker`
4. Add website URL (Vercel frontend URL)

### 17. Create GitHub Release

1. Go to repository → Releases → "Create a new release"
2. Tag: `v1.0.0`
3. Title: "🚀 Initial Release: GraphRAG Engine"
4. Description:
   ```markdown
   ## Features
   - Hybrid retrieval (Vector + Graph)
   - LLM-based query planning
   - Neo4j knowledge graph integration
   - ChromaDB vector search
   - Docker deployment
   - Web demo interface
   
   ## Benchmarks
   - GraphRAG: 87% accuracy vs Vector RAG: 62%
   - See README.md for full metrics
   ```
5. Publish release

### 18. Share Your Project

- [ ] Update LinkedIn with project link
- [ ] Add to portfolio website
- [ ] Share on Twitter/X
- [ ] Update resume with GitHub link

## Verification Checklist

Before considering deployment complete:

- [ ] GitHub repository is public and accessible
- [ ] CI workflow passes all checks
- [ ] README.md has correct URLs (no placeholders)
- [ ] Frontend is deployed and accessible
- [ ] Frontend can connect to API (if API is public)
- [ ] Benchmark numbers are updated in README
- [ ] Docker Compose works locally
- [ ] All documentation links work
- [ ] License file is present
- [ ] .env.example exists (without secrets)

## Troubleshooting

### CI Fails

- Check GitHub Actions logs
- Ensure `requirements.txt` is up to date
- Verify Python version matches (3.11)

### Frontend Can't Connect

- Check CORS settings in `app/api/server.py`
- Verify API URL in `frontend/index.html`
- Ensure API is running and accessible

### Docker Build Fails

- Check Dockerfile syntax
- Verify all dependencies in `requirements.txt`
- Test locally: `docker build -t test .`

## Need Help?

- Check `docs/DEPLOYMENT.md` for detailed guide
- Review `docs/QUICKSTART.md` for setup help
- Check GitHub Actions logs for CI issues

---

**🎉 Congratulations! Your GraphRAG Engine is now deployed!**

