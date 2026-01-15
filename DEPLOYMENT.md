# GraphRAG Engine - Production Deployment Guide

## 🚀 Quick Start (One-Click Deployment)

Deploy the entire GraphRAG Engine stack in 3 commands:

```bash
# 1. Generate production secrets
make keys

# 2. Add your API keys to .env.production
# Edit the file and add OPENAI_API_KEY and TAVILY_API_KEY

# 3. Deploy
make deploy
```

**That's it!** Your application is now running at:
- **Frontend**: http://localhost
- **Backend API**: http://localhost/api
- **Neo4j Browser**: http://localhost/browser (Basic Auth protected)

---

## 📋 Prerequisites

### Required Software
- Docker (v24.0+)
- Docker Compose (v2.20+)
- Bash (for key generation script)
- OpenSSL (for secure key generation)

### Required API Keys
- **OpenAI API Key**: Get from [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
- **Tavily API Key**: Get from [tavily.com](https://tavily.com/)

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                         Nginx Gateway                        │
│                    (Reverse Proxy Layer)                     │
│  - Port 80/443                                              │
│  - SSL/TLS Termination                                      │
│  - Rate Limiting                                            │
│  - Security Headers                                         │
└──────────────┬──────────────────┬─────────────┬────────────┘
               │                  │             │
       ┌───────▼───────┐  ┌──────▼──────┐ ┌───▼─────────┐
       │  Next.js      │  │  FastAPI    │ │   Neo4j     │
       │  Frontend     │  │  Backend    │ │   Browser   │
       │  (Port 3000)  │  │ (Port 8000) │ │ (Port 7474) │
       └───────────────┘  └──────┬──────┘ └─────────────┘
                                 │
                    ┌────────────┴───────────┐
                    │                        │
            ┌───────▼────────┐      ┌───────▼────────┐
            │    Neo4j       │      │   ChromaDB     │
            │ Graph Database │      │ Vector Store   │
            │  (Port 7687)   │      │  (Port 8001)   │
            └────────────────┘      └────────────────┘
```

---

## 📦 What Gets Deployed

### Services

1. **Nginx (Alpine)** - Reverse proxy and API gateway
   - Routes: `/` → Frontend, `/api` → Backend, `/browser` → Neo4j
   - Gzip compression enabled
   - Security headers (HSTS, X-Frame-Options, CSP)
   - Rate limiting: 30 req/s (API), 5 req/s (Auth)

2. **Next.js Frontend (Node 20 Alpine)** - Production build
   - Standalone output (optimized size)
   - Memory: 256-512MB
   - Non-root user for security

3. **FastAPI Backend (Python 3.11 Slim)** - Multi-worker setup
   - 4 Uvicorn workers with uvloop
   - Memory: 1-2GB
   - CPU: 1-2 cores

4. **Neo4j (Enterprise 5.13)** - Graph database
   - APOC and GDS plugins enabled
   - Heap: 512MB-2GB
   - Pagecache: 512MB
   - Persistent volumes

5. **ChromaDB (Latest)** - Vector database
   - Persistent storage enabled
   - Telemetry disabled

---

## 🔐 Security Features

### Implemented
✅ **Non-root containers** - All services run as unprivileged users  
✅ **JWT authentication** - Secure API access  
✅ **Basic Auth for Neo4j** - Admin panel protection  
✅ **Security headers** - HSTS, CSP, X-Frame-Options, etc.  
✅ **Rate limiting** - DDoS protection  
✅ **Secret isolation** - .env.production never committed  
✅ **Health checks** - Automatic container restart on failure  

### Recommended for Production
⚠️ **SSL/TLS** - Enable HTTPS (see SSL Configuration below)  
⚠️ **Firewall** - Restrict ports (only 80/443 public)  
⚠️ **Backup strategy** - Regular database backups  
⚠️ **Monitoring** - Add Prometheus/Grafana  

---

## 🛠️ Step-by-Step Setup

### Step 1: Generate Production Secrets

```bash
make keys
```

This script generates:
- `JWT_SECRET` - 32-byte hex secret for token signing
- `NEO4J_PASSWORD` - Secure database password
- `NGINX_ADMIN_PASSWORD` - Basic auth for Neo4j browser
- `nginx/.htpasswd` - Password file for Nginx

**Output**: `.env.production` file with all secrets

### Step 2: Add External API Keys

Edit `.env.production` and replace placeholders:

```bash
# Replace these lines:
OPENAI_API_KEY=sk-your-openai-api-key-here
TAVILY_API_KEY=tvly-your-tavily-api-key-here
```

### Step 3: Deploy

```bash
make deploy
```

This command:
1. Validates `.env.production` exists
2. Builds optimized Docker images
3. Starts all services in detached mode
4. Runs health checks

**Expected output**:
```
✓ Production Deployment Complete!

Services:
  Frontend:      http://localhost
  Backend API:   http://localhost/api
  Neo4j Browser: http://localhost/browser
```

---

## 🔍 Verification

### Check Service Health

```bash
make health
```

Expected output:
```
Nginx Gateway:  ✓ Healthy
Backend API:    ✓ Healthy
Frontend:       ✓ Healthy
```

### View Logs

```bash
# All services
make logs

# Specific service
make logs-server
make logs-client
make logs-neo4j
make logs-nginx
```

### List Running Containers

```bash
make ps
```

---

## 📊 Monitoring and Maintenance

### View Logs in Real-Time

```bash
docker-compose -f docker-compose.prod.yml logs -f
```

### Restart Services

```bash
# Graceful restart (zero downtime for stateless services)
make restart

# Full redeploy
make redeploy
```

### Access Container Shells

```bash
# Backend Python shell
make shell-server

# Frontend Node shell
make shell-client

# Neo4j Cypher shell
make shell-neo4j
```

---

## 💾 Backup and Restore

### Neo4j Backup

```bash
make backup-neo4j
```

Creates backup at: `neo4j_data:/backups`

### ChromaDB Backup

```bash
make backup-chroma
```

Creates timestamped backup in `./backups/`

### Manual Backup

```bash
# Neo4j
docker exec graphrag_neo4j neo4j-admin database dump neo4j --to-path=/backups/manual-backup

# ChromaDB (copy volume)
docker cp graphrag_chromadb:/chroma/chroma ./backups/chroma-backup
```

---

## 🔒 SSL/TLS Configuration

### Option 1: Let's Encrypt (Recommended)

1. **Install Certbot**:
```bash
sudo apt-get install certbot
```

2. **Generate certificates**:
```bash
sudo certbot certonly --standalone -d your-domain.com
```

3. **Copy certificates**:
```bash
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem nginx/ssl/cert.pem
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem nginx/ssl/key.pem
```

4. **Uncomment SSL block in nginx/nginx.conf**:
```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
    # ... rest of config
}
```

5. **Restart Nginx**:
```bash
make restart
```

### Option 2: Self-Signed (Development Only)

```bash
mkdir -p nginx/ssl
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx/ssl/key.pem \
  -out nginx/ssl/cert.pem \
  -subj "/CN=localhost"
```

---

## 🚨 Troubleshooting

### Issue: Containers won't start

**Check logs**:
```bash
make logs
```

**Common causes**:
- Port conflicts (80, 443, 7687, 8000, 3000 already in use)
- Missing `.env.production` file
- Invalid API keys

**Solution**:
```bash
# Check port usage
netstat -tuln | grep -E '(80|443|7687|8000|3000)'

# Verify .env.production exists
ls -la .env.production

# Restart with clean state
make stop
make deploy
```

### Issue: Neo4j unhealthy

**Symptoms**: `neo4j` service fails health check

**Check logs**:
```bash
make logs-neo4j
```

**Common causes**:
- Insufficient memory
- Corrupted database
- Password mismatch

**Solution**:
```bash
# Increase Neo4j memory in docker-compose.prod.yml
NEO4J_dbms_memory_heap_max__size=4G

# Or reset database (WARNING: deletes data)
make clean
make deploy
```

### Issue: Frontend shows "API connection failed"

**Check**:
1. Backend is running: `curl http://localhost/api/health`
2. CORS configuration: Check `CORS_ORIGINS` in `.env.production`
3. Nginx routing: `make logs-nginx`

**Solution**:
```bash
# Test backend directly
curl http://localhost:8000/health

# Restart backend
docker-compose -f docker-compose.prod.yml restart server
```

### Issue: Out of disk space

**Check disk usage**:
```bash
docker system df
```

**Cleanup**:
```bash
# Remove unused images
docker image prune -a

# Remove stopped containers
docker container prune

# Remove unused volumes (WARNING: deletes data)
docker volume prune
```

---

## 🎯 Performance Tuning

### Frontend Optimization

Edit `docker-compose.prod.yml`:
```yaml
client:
  deploy:
    resources:
      limits:
        cpus: '2.0'
        memory: 1G
```

### Backend Scaling

Edit `server/Dockerfile.prod`:
```dockerfile
# Increase workers for high traffic
CMD ["uvicorn", "main:app", "--workers", "8"]
```

### Neo4j Memory Tuning

Edit `docker-compose.prod.yml`:
```yaml
neo4j:
  environment:
    - NEO4J_dbms_memory_heap_max__size=4G
    - NEO4J_dbms_memory_pagecache_size=2G
```

---

## 🧹 Cleanup and Uninstall

### Stop all services

```bash
make stop
```

### Remove all data (including volumes)

```bash
make clean
```

### Remove Docker images

```bash
make clean-images
```

### Complete removal

```bash
make stop
make clean
make clean-images
rm -rf .env.production nginx/.htpasswd
```

---

## 📚 Make Commands Reference

| Command | Description |
|---------|-------------|
| `make help` | Show all available commands |
| `make keys` | Generate production secrets |
| `make deploy` | Deploy production environment |
| `make redeploy` | Stop and redeploy |
| `make stop` | Stop all containers |
| `make restart` | Restart containers |
| `make logs` | View all logs |
| `make logs-[service]` | View specific service logs |
| `make health` | Check service health |
| `make ps` | List running containers |
| `make clean` | Remove all data |
| `make backup-neo4j` | Backup Neo4j database |
| `make backup-chroma` | Backup ChromaDB data |
| `make shell-[service]` | Access container shell |

---

## 🌐 Production Checklist

Before going live, ensure:

- [ ] SSL/TLS certificates installed
- [ ] Firewall configured (ports 80/443 only)
- [ ] Strong passwords in `.env.production`
- [ ] API keys validated and working
- [ ] Health checks passing
- [ ] Backup strategy implemented
- [ ] Monitoring configured
- [ ] Domain name configured
- [ ] CORS origins updated
- [ ] Rate limits tested
- [ ] Load testing completed
- [ ] Security headers verified
- [ ] Neo4j browser access restricted

---

## 📖 Additional Resources

- **Neo4j Documentation**: https://neo4j.com/docs/
- **ChromaDB Documentation**: https://docs.trychroma.com/
- **Next.js Deployment**: https://nextjs.org/docs/deployment
- **FastAPI Deployment**: https://fastapi.tiangolo.com/deployment/
- **Docker Best Practices**: https://docs.docker.com/develop/dev-best-practices/

---

## 🆘 Support

If you encounter issues:

1. Check the troubleshooting section above
2. Review logs: `make logs`
3. Verify configuration: `cat .env.production`
4. Test individual services: `curl http://localhost/api/health`

---

**Built with ❤️ for Enterprise-Grade GraphRAG**
