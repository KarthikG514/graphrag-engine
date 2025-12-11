#!/bin/bash
# Deployment script for GraphRAG Engine

set -e

echo "🚀 GraphRAG Engine Deployment Script"
echo "======================================"

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if git is initialized
if [ ! -d ".git" ]; then
    echo -e "${YELLOW}⚠️  Git not initialized. Initializing...${NC}"
    git init
fi

# Check for uncommitted changes
if [ -n "$(git status --porcelain)" ]; then
    echo -e "${YELLOW}⚠️  You have uncommitted changes.${NC}"
    read -p "Do you want to commit them? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        git add .
        read -p "Enter commit message: " commit_msg
        git commit -m "${commit_msg:-Deploy GraphRAG Engine}"
    fi
fi

# Check if remote exists
if ! git remote | grep -q "^origin$"; then
    echo -e "${YELLOW}⚠️  No remote 'origin' found.${NC}"
    read -p "Enter your GitHub repository URL: " repo_url
    git remote add origin "$repo_url"
fi

# Get current branch
CURRENT_BRANCH=$(git branch --show-current)
echo -e "${GREEN}✓ Current branch: $CURRENT_BRANCH${NC}"

# Push to GitHub
echo -e "\n${YELLOW}📤 Pushing to GitHub...${NC}"
git push -u origin "$CURRENT_BRANCH" || {
    echo -e "${RED}❌ Failed to push. Make sure you have access to the repository.${NC}"
    exit 1
}

echo -e "${GREEN}✓ Successfully pushed to GitHub!${NC}"

# Check if .env.example exists
if [ ! -f ".env.example" ]; then
    echo -e "${YELLOW}⚠️  Creating .env.example...${NC}"
    cat > .env.example << 'EOF'
# LLM Provider Configuration
LLM_PROVIDER=gemini
LLM_API_KEY=your-api-key-here
EMBEDDING_API_KEY=your-api-key-here

# Neo4j Configuration
NEO4J_URI=neo4j://127.0.0.1:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=your-password-here
EOF
    git add .env.example
    git commit -m "Add .env.example" || true
    git push || true
fi

echo -e "\n${GREEN}✅ Deployment to GitHub complete!${NC}"
echo -e "\n${YELLOW}Next steps:${NC}"
echo "1. Update README.md with your GitHub username and Vercel URL"
echo "2. Deploy frontend: cd frontend && vercel"
echo "3. Run benchmark: python scripts/benchmark.py"
echo "4. Update README.md with actual benchmark numbers"

