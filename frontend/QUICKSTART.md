# Quick Start Guide

## Prerequisites

1. **Backend Running**: Make sure your GraphRAG Engine backend is running on `http://localhost:8000` (or configure a different URL in settings)

2. **Node.js**: Ensure you have Node.js 18+ installed

## Setup Steps

1. **Install Dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Configure Environment** (Optional)
   Create a `.env` file:
   ```env
   VITE_API_BASE_URL=http://localhost:8000
   ```

3. **Start Development Server**
   ```bash
   npm run dev
   ```

4. **Open Browser**
   Navigate to `http://localhost:5173`

## First Steps

1. **Test Connection**: Go to Settings and click "Test Connection" to verify the backend is reachable

2. **Run a Query**: 
   - Go to the Home page
   - Type a question in the input box
   - Press Enter or click Send
   - View the answer, retrieved chunks, and reasoning paths

3. **Explore Graph**: 
   - Click "Graph Explorer" in the sidebar
   - Visualize entities and relationships
   - Click nodes to see metadata
   - Use zoom controls to navigate

4. **View History**: 
   - Check the History page to see all past queries
   - Re-run queries or export history

## Features Overview

- **Home Page**: Main query interface with chat-like UI
- **Graph Explorer**: Interactive graph visualization
- **Document Explorer**: Browse all documents and chunks
- **History**: View and manage query history
- **Settings**: Configure API, query parameters, and appearance

## Troubleshooting

### Backend Connection Issues
- Verify the backend is running: `curl http://localhost:8000/health`
- Check the API URL in Settings
- Ensure CORS is enabled on the backend

### Build Issues
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Check Node.js version: `node --version` (should be 18+)

### Graph Not Rendering
- Check browser console for errors
- Ensure entities and paths are returned from the query
- Try refreshing the page

## Production Build

```bash
npm run build
npm run preview
```

The built files will be in the `dist` directory.

