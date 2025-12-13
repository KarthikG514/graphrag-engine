# GraphRAG Engine - Premium Dashboard UI

## Overview

This is a premium, enterprise-quality chat dashboard for the GraphRAG Engine. It features streaming responses, trace visualization, graph exploration, and comprehensive dataset management.

## Features

### ✨ Premium UI/UX
- **Dark-first theme** with optional light mode
- **Glassmorphism effects** with soft shadows
- **2xl rounded corners** and spacious padding
- **Micro-interactions** using Framer Motion
- **Responsive design** for all screen sizes

### 💬 Chat Features
- **Streaming responses** with real-time token display
- **Stop/continue** streaming controls
- **Markdown support** with syntax highlighting
- **File upload** (drag & drop)
- **Slash commands** (/search, /tool sql, etc.)
- **Keyboard shortcuts** (Ctrl+Enter to send, Shift+Enter for newline)

### 🔍 Trace & Insights
- **Pipeline timeline** showing all stages
- **Expandable stages** with detailed items
- **Timing breakdown** (total, retrieval, reasoning)
- **Confidence scores** with color-coded badges
- **Source citations** with document preview

### 📊 Graph Visualization
- **Force-directed layout** using force-graph
- **Interactive nodes** (click to view details)
- **Pan & zoom** controls
- **Node filtering** by type
- **Search nodes** functionality

### 📁 Dataset Management
- **Create/edit datasets**
- **Upload documents** (PDF, TXT, MD, etc.)
- **Index status** monitoring
- **Document preview** with highlighting

### 💾 Conversation History
- **Save conversations** automatically
- **Rename & star** important exchanges
- **Export** (JSON & Markdown)
- **Recent conversations** sidebar

### ♿ Accessibility
- **Keyboard navigation** throughout
- **ARIA roles** and semantic HTML
- **Focus management**
- **High contrast** mode support

### 🌐 Network Resilience
- **WebSocket** with SSE fallback
- **Auto-reconnection** with exponential backoff
- **Offline detection**
- **Network status** indicator

## Tech Stack

- **React 19** + **TypeScript**
- **Vite** for build tooling
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **TanStack Query** for data fetching
- **Zustand** for state management
- **force-graph** for graph visualization
- **react-markdown** for markdown rendering

## Installation

```bash
cd frontend
npm install
```

## Development

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

## Environment Variables

Create a `.env` file in the `frontend` directory:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000/ws
```

## Keyboard Shortcuts

- `Ctrl/Cmd + Enter` - Send message
- `Shift + Enter` - New line
- `Ctrl/Cmd + B` - Toggle sidebar
- `Ctrl/Cmd + K` - Command palette (coming soon)
- `Escape` - Close modals/panels
- `/` - Show slash commands

## Project Structure

```
frontend/src/
├── api/              # API clients (REST, streaming)
├── components/
│   ├── Chat/        # Chat components (ChatView, Composer, ChatBubble)
│   ├── Trace/       # Trace visualization
│   ├── Graph/       # Graph visualization
│   ├── Datasets/    # Dataset management
│   ├── Modals/      # Modal dialogs
│   └── ui/          # Base UI components
├── hooks/           # Custom React hooks
├── pages/           # Page components
├── store/           # State management (Zustand)
├── types/           # TypeScript types
└── utils/           # Utility functions
```

## API Integration

The dashboard expects the following backend endpoints:

- `POST /api/v1/chat` - Non-streaming chat
- `POST /api/v1/chat/stream` - Streaming chat (SSE/WebSocket)
- `GET /api/v1/conversations` - List conversations
- `GET /api/v1/conversations/:id` - Get conversation
- `GET /api/v1/datasets` - List datasets
- `GET /api/v1/documents/:id` - Get document

Currently, the dashboard uses the existing `/query` endpoint and will automatically upgrade to the new API structure when available.

## Building for Production

```bash
npm run build
```

Output will be in `frontend/dist/`

## Deployment

The built static files can be deployed to:
- **Vercel** - Automatic deployment
- **Netlify** - Drag & drop `dist/` folder
- **Docker** - Use nginx to serve static files

## Testing

```bash
npm run test
```

## Linting

```bash
npm run lint
```

## Next Steps

1. **Backend API Updates**: Update backend to support `/api/v1/*` endpoints
2. **WebSocket Streaming**: Implement WebSocket support in backend
3. **Dataset CRUD**: Complete dataset management UI
4. **Export Features**: Implement conversation export
5. **Command Palette**: Add `/` command palette
6. **Tests**: Add comprehensive test coverage



