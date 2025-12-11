# ⚡ Quick Deployment Guide

Get your GraphRAG Engine deployed in 5 minutes!

## Step 1: Prepare (1 min)

```bash
# Run deployment checker
python scripts/prepare_deployment.py
```

Fix any issues it finds (especially Git initialization).

## Step 2: Update README (1 min)

**Option A: Use the script**
```bash
python scripts/update_readme.py --github-username YOUR_USERNAME
```

**Option B: Manual edit**
- Open `README.md`
- Find and replace `yourusername` with your GitHub username
- (Vercel URL will be updated after frontend deployment)

## Step 3: Push to GitHub (1 min)

**Windows:**
```powershell
.\scripts\deploy.ps1
```

**Linux/Mac:**
```bash
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

**Or manually:**
```bash
git init  # if not already done
git add .
git commit -m "Deploy GraphRAG Engine"
git remote add origin https://github.com/YOUR_USERNAME/graphrag-engine.git
git push -u origin main
```

## Step 4: Deploy Frontend (2 min)

```bash
# Install Vercel CLI (if not installed)
npm install -g vercel

# Deploy
cd frontend
vercel

# Follow prompts:
# - Set up and deploy? Yes
# - Link to existing project? No  
# - Project name: graphrag-frontend
# - Directory: ./
# - Deploy? Yes
```

Copy the Vercel URL (e.g., `https://graphrag-frontend.vercel.app`)

## Step 5: Update README with Vercel URL (30 sec)

```bash
python scripts/update_readme.py --vercel-url https://your-app.vercel.app
```

Or manually edit `README.md` and replace `your-vercel-url.vercel.app`

## Step 6: Push Updated README (30 sec)

```bash
git add README.md
git commit -m "Update deployment URLs"
git push
```

## ✅ Done!

Your GraphRAG Engine is now:
- ✅ On GitHub with CI/CD
- ✅ Frontend deployed on Vercel
- ✅ README updated with live links

## Optional: Add Benchmark Numbers

After running benchmarks:

```bash
python scripts/benchmark.py
python scripts/run_eval.py

# Update README with results
python scripts/update_readme.py \
  --vector-p50 245 --vector-p95 380 --vector-acc 62 \
  --graphrag-p50 320 --graphrag-p95 520 --graphrag-acc 87
```

## Troubleshooting

**Git not initialized?**
```bash
git init
git add .
git commit -m "Initial commit"
```

**Can't push to GitHub?**
- Make sure you've created the repository on GitHub first
- Check your GitHub credentials: `git config --global user.name` and `git config --global user.email`

**Vercel deployment fails?**
- Make sure you're in the `frontend` directory
- Check that `index.html` exists
- Verify Node.js/npm is installed: `npm --version`

**Need more help?**
See `DEPLOYMENT_CHECKLIST.md` for detailed step-by-step guide.

