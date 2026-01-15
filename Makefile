# ============================================================================ #
# GraphRAG Engine - Makefile
# Production deployment and development utilities
# ============================================================================ #

.PHONY: help dev prod deploy stop clean logs health keys

# Default target
.DEFAULT_GOAL := help

# ============================================================================ #
# Help
# ============================================================================ #
help: ## Show this help message
	@echo "=========================================="
	@echo "  GraphRAG Engine - Makefile Commands"
	@echo "=========================================="
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'
	@echo ""

# ============================================================================ #
# Development
# ============================================================================ #
dev: ## Start development environment
	@echo "Starting development environment..."
	docker-compose up --build

dev-bg: ## Start development environment in background
	@echo "Starting development environment in background..."
	docker-compose up --build -d
	@echo "✓ Development environment started"
	@echo "Frontend: http://localhost:3000"
	@echo "Backend:  http://localhost:8000"
	@echo "Neo4j:    http://localhost:7474"

# ============================================================================ #
# Production Deployment
# ============================================================================ #
keys: ## Generate production secrets
	@echo "Generating production secrets..."
	@bash scripts/generate_production_keys.sh

deploy: ## Deploy production environment (REQUIRES: make keys first)
	@if [ ! -f .env.production ]; then \
		echo "❌ Error: .env.production not found."; \
		echo "Run 'make keys' first to generate production secrets."; \
		exit 1; \
	fi
	@echo "Deploying GraphRAG Engine to production..."
	docker-compose -f docker-compose.prod.yml up --build -d
	@echo ""
	@echo "=========================================="
	@echo "  ✓ Production Deployment Complete!"
	@echo "=========================================="
	@echo ""
	@echo "Services:"
	@echo "  Frontend:     http://localhost"
	@echo "  Backend API:  http://localhost/api"
	@echo "  Neo4j Browser: http://localhost/browser"
	@echo ""
	@echo "Check status: make health"
	@echo "View logs:    make logs"
	@echo ""

redeploy: stop deploy ## Stop and redeploy production environment

# ============================================================================ #
# Container Management
# ============================================================================ #
stop: ## Stop all containers
	@echo "Stopping all containers..."
	docker-compose down
	docker-compose -f docker-compose.prod.yml down
	@echo "✓ All containers stopped"

restart: ## Restart all containers (production)
	@echo "Restarting production containers..."
	docker-compose -f docker-compose.prod.yml restart
	@echo "✓ Containers restarted"

# ============================================================================ #
# Monitoring
# ============================================================================ #
logs: ## View logs from all containers
	docker-compose -f docker-compose.prod.yml logs -f

logs-client: ## View frontend logs
	docker-compose -f docker-compose.prod.yml logs -f client

logs-server: ## View backend logs
	docker-compose -f docker-compose.prod.yml logs -f server

logs-neo4j: ## View Neo4j logs
	docker-compose -f docker-compose.prod.yml logs -f neo4j

logs-nginx: ## View Nginx logs
	docker-compose -f docker-compose.prod.yml logs -f nginx

ps: ## List running containers
	docker-compose -f docker-compose.prod.yml ps

health: ## Check health of all services
	@echo "Checking service health..."
	@echo ""
	@echo "Nginx Gateway:"
	@curl -sf http://localhost/health && echo "  ✓ Healthy" || echo "  ✗ Unhealthy"
	@echo ""
	@echo "Backend API:"
	@curl -sf http://localhost/api/health && echo "  ✓ Healthy" || echo "  ✗ Unhealthy"
	@echo ""
	@echo "Frontend:"
	@curl -sf http://localhost && echo "  ✓ Healthy" || echo "  ✗ Unhealthy"
	@echo ""

# ============================================================================ #
# Cleanup
# ============================================================================ #
clean: ## Stop containers and remove volumes
	@echo "⚠️  Warning: This will remove all data volumes!"
	@read -p "Are you sure? [y/N]: " confirm && [ "$$confirm" = "y" ] || exit 1
	docker-compose down -v
	docker-compose -f docker-compose.prod.yml down -v
	@echo "✓ Cleanup complete"

clean-images: ## Remove all GraphRAG Docker images
	@echo "Removing GraphRAG Docker images..."
	docker rmi -f $$(docker images -q 'graphrag*' 2>/dev/null) 2>/dev/null || echo "No images to remove"
	@echo "✓ Images removed"

# ============================================================================ #
# Database Management
# ============================================================================ #
backup-neo4j: ## Backup Neo4j database
	@echo "Creating Neo4j backup..."
	docker exec graphrag_neo4j neo4j-admin database dump neo4j --to-path=/backups
	@echo "✓ Backup complete"

backup-chroma: ## Backup ChromaDB data
	@echo "Creating ChromaDB backup..."
	docker cp graphrag_chromadb:/chroma/chroma ./backups/chroma-$$(date +%Y%m%d-%H%M%S)
	@echo "✓ Backup complete"

# ============================================================================ #
# Testing
# ============================================================================ #
test-api: ## Test API endpoints
	@echo "Testing API endpoints..."
	@echo ""
	@echo "Health endpoint:"
	@curl -s http://localhost/api/health | jq '.' || echo "Failed"
	@echo ""

shell-server: ## Open shell in backend container
	docker exec -it graphrag_server bash

shell-client: ## Open shell in frontend container
	docker exec -it graphrag_client sh

shell-neo4j: ## Open Cypher shell in Neo4j
	docker exec -it graphrag_neo4j cypher-shell -u neo4j -p $$(grep NEO4J_PASSWORD .env.production | cut -d '=' -f2)

# ============================================================================ #
# Development Utilities
# ============================================================================ #
install-client: ## Install frontend dependencies
	cd client && npm install

install-server: ## Install backend dependencies
	cd server && pip install -r requirements.txt

lint-client: ## Lint frontend code
	cd client && npm run lint

format-server: ## Format backend code with black
	cd server && black .

# ============================================================================ #
# Updates
# ============================================================================ #
pull: ## Pull latest images
	docker-compose -f docker-compose.prod.yml pull

rebuild: ## Rebuild all images without cache
	docker-compose -f docker-compose.prod.yml build --no-cache
