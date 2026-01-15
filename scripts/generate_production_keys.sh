#!/bin/bash

################################################################################
# GraphRAG Engine - Production Key Generation Script
# 
# This script generates secure production secrets and credentials for deployment.
# Run once before first deployment to create .env.production file.
################################################################################

set -e

echo "========================================"
echo "  GraphRAG Engine - Production Setup  "
echo "========================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check for required commands
command -v openssl >/dev/null 2>&1 || { 
    echo -e "${RED}Error: openssl is required but not installed.${NC}" >&2
    exit 1
}

command -v htpasswd >/dev/null 2>&1 || { 
    echo -e "${YELLOW}Warning: htpasswd not found. Install apache2-utils for Neo4j browser protection.${NC}"
    HTPASSWD_AVAILABLE=false
}

# Generate random secure strings
generate_secret() {
    openssl rand -base64 32 | tr -d "=+/" | cut -c1-32
}

generate_password() {
    openssl rand -base64 24 | tr -d "=+/" | cut -c1-24
}

generate_hex_secret() {
    openssl rand -hex 32
}

echo -e "${GREEN}Generating secure production secrets...${NC}"
echo ""

# Generate secrets
JWT_SECRET=$(generate_hex_secret)
NEO4J_PASSWORD="neo4j123"
ADMIN_PASSWORD=$(generate_password)

# Create .env.production file
ENV_FILE=".env.production"

if [ -f "$ENV_FILE" ]; then
    echo -e "${YELLOW}Warning: $ENV_FILE already exists!${NC}"
    read -p "Do you want to overwrite it? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${RED}Aborted. Existing file preserved.${NC}"
        exit 0
    fi
    mv "$ENV_FILE" "$ENV_FILE.backup.$(date +%s)"
    echo -e "${GREEN}Backup created: $ENV_FILE.backup${NC}"
fi

cat > "$ENV_FILE" << EOF
################################################################################
# GraphRAG Engine - Production Environment Variables
# Generated: $(date)
# 
# CRITICAL: Keep this file secure. Never commit to version control.
################################################################################

# ============================================================================ #
# Application Security
# ============================================================================ #
ENVIRONMENT=production
JWT_SECRET=$JWT_SECRET
JWT_ALGORITHM=HS256
JWT_EXPIRATION_HOURS=24

# ============================================================================ #
# Database Credentials
# ============================================================================ #
NEO4J_URI=neo4j://127.0.0.1:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=$NEO4J_PASSWORD

CHROMA_HOST=chromadb
CHROMA_PORT=8001

# ============================================================================ #
# External API Keys (MUST BE SET MANUALLY)
# ============================================================================ #
OPENAI_API_KEY=sk-REPLACE_WITH_YOUR_OPENAI_KEY
TAVILY_API_KEY=tvly-REPLACE_WITH_YOUR_TAVILY_KEY

# ============================================================================ #
# Admin Access
# ============================================================================ #
NGINX_ADMIN_USER=admin
NGINX_ADMIN_PASSWORD=$ADMIN_PASSWORD

# ============================================================================ #
# CORS Configuration
# ============================================================================ #
CORS_ORIGINS=http://localhost,http://nginx,https://nginx

EOF

echo -e "${GREEN}✓ Created $ENV_FILE${NC}"
echo ""

# Generate htpasswd for Nginx Basic Auth
if [ "$HTPASSWD_AVAILABLE" != false ]; then
    HTPASSWD_FILE="nginx/.htpasswd"
    mkdir -p nginx
    
    htpasswd -cb "$HTPASSWD_FILE" "admin" "$ADMIN_PASSWORD" >/dev/null 2>&1
    echo -e "${GREEN}✓ Created $HTPASSWD_FILE for Neo4j browser protection${NC}"
else
    echo -e "${YELLOW}⚠ Skipping .htpasswd generation (htpasswd not available)${NC}"
    echo -e "${YELLOW}  To enable Neo4j browser protection, install apache2-utils and run:${NC}"
    echo -e "${YELLOW}  htpasswd -cb nginx/.htpasswd admin $ADMIN_PASSWORD${NC}"
fi

echo ""
echo "========================================"
echo "  Production Secrets Generated!       "
echo "========================================"
echo ""
echo -e "${GREEN}Generated Credentials:${NC}"
echo ""
echo -e "  JWT Secret:         ${YELLOW}(stored in .env.production)${NC}"
echo -e "  Neo4j Password:     ${YELLOW}$NEO4J_PASSWORD${NC}"
echo -e "  Admin Password:     ${YELLOW}$ADMIN_PASSWORD${NC}"
echo ""
echo -e "${RED}IMPORTANT NEXT STEPS:${NC}"
echo ""
echo "  1. Edit .env.production and add your OpenAI and Tavily API keys"
echo "  2. Store these credentials in a secure password manager"
echo "  3. Add .env.production to .gitignore (if not already)"
echo "  4. Deploy with: make deploy"
echo ""
echo -e "${YELLOW}Neo4j Browser Access:${NC}"
echo "  URL:      http://localhost/browser"
echo "  Username: admin"
echo "  Password: $ADMIN_PASSWORD"
echo ""
echo -e "${GREEN}All secrets have been saved to .env.production${NC}"
echo ""
