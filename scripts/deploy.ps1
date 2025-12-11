# PowerShell deployment script for GraphRAG Engine

Write-Host "🚀 GraphRAG Engine Deployment Script" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan

# Check if git is initialized
if (-not (Test-Path ".git")) {
    Write-Host "⚠️  Git not initialized. Initializing..." -ForegroundColor Yellow
    git init
}

# Check for uncommitted changes
$status = git status --porcelain
if ($status) {
    Write-Host "⚠️  You have uncommitted changes." -ForegroundColor Yellow
    $commit = Read-Host "Do you want to commit them? (y/n)"
    if ($commit -eq "y" -or $commit -eq "Y") {
        git add .
        $commitMsg = Read-Host "Enter commit message"
        if (-not $commitMsg) {
            $commitMsg = "Deploy GraphRAG Engine"
        }
        git commit -m $commitMsg
    }
}

# Check if remote exists
$remotes = git remote
if ($remotes -notcontains "origin") {
    Write-Host "⚠️  No remote 'origin' found." -ForegroundColor Yellow
    $repoUrl = Read-Host "Enter your GitHub repository URL"
    git remote add origin $repoUrl
}

# Get current branch
$currentBranch = git branch --show-current
Write-Host "✓ Current branch: $currentBranch" -ForegroundColor Green

# Push to GitHub
Write-Host "`n📤 Pushing to GitHub..." -ForegroundColor Yellow
try {
    git push -u origin $currentBranch
    Write-Host "✓ Successfully pushed to GitHub!" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed to push. Make sure you have access to the repository." -ForegroundColor Red
    exit 1
}

# Check if .env.example exists
if (-not (Test-Path ".env.example")) {
    Write-Host "⚠️  Creating .env.example..." -ForegroundColor Yellow
    @"
# LLM Provider Configuration
LLM_PROVIDER=gemini
LLM_API_KEY=your-api-key-here
EMBEDDING_API_KEY=your-api-key-here

# Neo4j Configuration
NEO4J_URI=neo4j://127.0.0.1:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=your-password-here
"@ | Out-File -FilePath ".env.example" -Encoding utf8
    git add .env.example
    git commit -m "Add .env.example" 2>$null
    git push 2>$null
}

Write-Host "`n✅ Deployment to GitHub complete!" -ForegroundColor Green
Write-Host "`nNext steps:" -ForegroundColor Yellow
Write-Host "1. Update README.md with your GitHub username and Vercel URL"
Write-Host "2. Deploy frontend: cd frontend; vercel"
Write-Host "3. Run benchmark: python scripts/benchmark.py"
Write-Host "4. Update README.md with actual benchmark numbers"

