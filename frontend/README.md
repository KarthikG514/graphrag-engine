# GraphRAG Engine Frontend

A modern, production-ready React frontend for the GraphRAG Engine backend.

## Features

- 🎨 **Modern UI**: Beautiful, animated interface with glassmorphism and neumorphism effects
- 🌓 **Dark/Light Theme**: System-aware theme switching
- 💬 **Chat Interface**: ChatGPT-like query interface
- 📊 **Graph Visualization**: Interactive Cytoscape.js graph explorer
- 📚 **Document Explorer**: Browse all retrieved documents and chunks
- 📜 **Query History**: Save, re-run, and export query history
- ⚙️ **Settings**: Configure API endpoints, query parameters, and appearance
- 🎭 **Animations**: Smooth Framer Motion transitions throughout
- 📱 **Responsive**: Works on mobile, tablet, and desktop

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS** with dark/light themes
- **ShadCN/UI** components (Radix UI primitives)
- **Zustand** for state management
- **TanStack Query** for data fetching
- **Axios** for API client
- **Framer Motion** for animations
- **Cytoscape.js** for graph visualization
- **React Markdown** + **Prism** for answer formatting
- **Lucide Icons** for icons
- **React Router** for routing

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- GraphRAG Engine backend running (default: http://localhost:8000)

### Installation

```bash
cd frontend
npm install
```

### Environment Setup

Create a `.env` file in the `frontend` directory:

```env
VITE_API_BASE_URL=http://localhost:8000
```

### Development

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Build

```bash
npm run build
```

The production build will be in the `dist` directory.

### Preview Production Build

```bash
npm run preview
```

## Project Structure

```
frontend/
├── src/
│   ├── components/          # React components
│   │   ├── ui/             # Base UI components (Button, Card, etc.)
│   │   ├── layout/         # Layout components (Sidebar, TopNav)
│   │   ├── QueryInput.tsx
│   │   ├── ChatBubble.tsx
│   │   ├── RetrievedChunkCard.tsx
│   │   ├── GraphVisualizer.tsx
│   │   └── ...
│   ├── pages/              # Page components
│   │   ├── HomePage.tsx
│   │   ├── GraphExplorerPage.tsx
│   │   ├── DocumentExplorerPage.tsx
│   │   ├── HistoryPage.tsx
│   │   └── SettingsPage.tsx
│   ├── store/              # Zustand stores
│   │   ├── useQueryStore.ts
│   │   ├── useSettingsStore.ts
│   │   └── useThemeStore.ts
│   ├── lib/                # Utilities and API client
│   │   ├── api.ts
│   │   └── utils.ts
│   ├── App.tsx             # Main app component with routing
│   └── main.tsx            # Entry point
├── index.html
├── tailwind.config.js
├── vite.config.ts
└── package.json
```

## Pages

### Home Page (`/`)
- Main query interface
- Chat-like UI for asking questions
- Displays retrieved chunks, reasoning paths, and final answer
- Shows entities in side panel

### Graph Explorer (`/graph`)
- Full-screen interactive graph visualization
- Zoom, pan, and drag nodes
- Click nodes to view metadata
- Query from selected nodes

### Document Explorer (`/documents`)
- Browse all documents and chunks
- Search functionality
- View chunk details and metadata

### History (`/history`)
- View all past queries
- Re-run queries
- Export/import history
- Delete individual or all history items

### Settings (`/settings`)
- Configure API base URL
- Set default query parameters (top_k, graph_depth)
- Choose LLM provider display
- Switch themes

## API Integration

The frontend communicates with the backend through:

- `GET /health` - Health check endpoint
- `POST /query` - Query endpoint with:
  ```typescript
  {
    query: string;
    top_k?: number;
    use_graph?: boolean;
    use_vector?: boolean;
    max_hops?: number;
  }
  ```

## State Management

- **useQueryStore**: Manages query history, current query/response, loading states, and caches
- **useSettingsStore**: Persists user settings (API URL, query params, theme preference)
- **useThemeStore**: Manages theme state and DOM class toggling

## Styling

- Tailwind CSS with custom theme variables
- Dark/light mode support
- Glassmorphism and neumorphism effects
- Responsive design with mobile-first approach

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers

## License

Same as the main GraphRAG Engine project.
