# GraphRAG Frontend Demo

A simple, elegant web interface for testing the GraphRAG Engine.

## Features

- 🎨 **Modern UI**: Clean, gradient design with smooth animations
- 🔍 **Three Modes**: Test Vector-only, Graph-only, or Hybrid retrieval
- ⚡ **Real-time Metrics**: See confidence scores, latency, and timing breakdowns
- 📚 **Citations**: View source documents and chunks
- 🧠 **Reasoning Trace**: Expandable reasoning process details
- ⌨️ **Keyboard Support**: Press Enter to query

## Usage

### Option 1: Direct File Open

Simply open `index.html` in your browser after starting the API:

```bash
# Start the API
uvicorn app.api.server:app --reload

# Open index.html in your browser
# File path: frontend/index.html
```

### Option 2: Simple HTTP Server

```bash
# Python 3
cd frontend
python -m http.server 8080

# Then open http://localhost:8080 in your browser
```

### Option 3: Docker (with API)

If using Docker Compose, you can serve the frontend through nginx or add it to docker-compose.yml.

## API Configuration

The frontend connects to `http://localhost:8000/query` by default.

To change the API URL, edit the `API_URL` constant in `index.html`:

```javascript
const API_URL = 'http://your-api-url:8000/query';
```

## Browser Compatibility

- ✅ Chrome/Edge (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Mobile browsers

## Features Explained

### Query Modes

- **Vector Only**: Uses semantic search only (fastest, good for factoid queries)
- **Graph Only**: Uses knowledge graph patterns only (best for relation queries)
- **Hybrid**: Combines both approaches (most accurate, slightly slower)

### Metrics Displayed

- **Confidence**: LLM confidence score (0-1)
- **Total Time**: End-to-end query processing time
- **Retrieval Time**: Time spent retrieving chunks/graph paths
- **Reasoning Time**: Time spent synthesizing the answer

