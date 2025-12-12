# Frontend Project Structure

This document describes the complete frontend project structure as built.

## Directory Structure

```
src/
├── api/                    # API client modules
│   ├── client.ts          # Axios instance and configuration
│   ├── health.ts          # Health check API
│   └── query.ts           # Query API and types
│
├── components/            # React components
│   ├── ui/               # Base UI components (ShadCN/UI)
│   │   ├── badge.tsx
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   └── textarea.tsx
│   │
│   ├── layout/          # Layout components
│   │   ├── MainLayout.tsx
│   │   ├── Sidebar.tsx
│   │   └── TopNav.tsx
│   │
│   ├── ChunkCard.tsx           # Chunk display with highlighting
│   ├── EntityCard.tsx          # Entity display card
│   ├── ReasoningTimeline.tsx   # Step-by-step reasoning display
│   ├── GraphVisualizer.tsx     # Cytoscape.js graph visualization
│   ├── QueryInput.tsx          # Auto-resizing query input
│   ├── ChatBubble.tsx          # Chat message bubbles
│   ├── DocumentCard.tsx        # Document browser card
│   ├── LoadingSkeleton.tsx     # Loading state skeletons
│   ├── EmptyState.tsx           # Empty state component
│   └── ErrorState.tsx           # Error state component
│
├── pages/                # Page components
│   ├── Home.tsx         # Main query interface
│   ├── GraphExplorer.tsx # Graph visualization page
│   ├── Documents.tsx    # Document explorer page
│   ├── History.tsx      # Query history page
│   └── Settings.tsx     # Settings page
│
├── store/               # Zustand state management
│   ├── useSettings.ts   # User settings store
│   ├── useHistory.ts    # Query history store
│   ├── useGraphCache.ts # Graph data cache store
│   └── useTheme.ts      # Theme management store
│
├── utils/               # Utility functions
│   ├── markdown.ts      # Markdown rendering utilities
│   ├── graph.ts         # Graph data manipulation
│   └── formatting.ts    # Text formatting utilities
│
├── App.tsx              # Main app component with routing
├── main.tsx             # Entry point
└── index.css            # Global styles with Tailwind
```

## Key Features

### API Layer (`api/`)
- **client.ts**: Centralized Axios instance with interceptors
- **health.ts**: Health check endpoint
- **query.ts**: Query endpoint with TypeScript types

### Components

#### Core Components
- **QueryInput**: Auto-resizing textarea with send button
- **ChatBubble**: User/system message bubbles with markdown support
- **ChunkCard**: Collapsible chunk display with query term highlighting
- **EntityCard**: Entity display with type colors
- **ReasoningTimeline**: Step-by-step reasoning process visualization
- **GraphVisualizer**: Interactive Cytoscape.js graph with:
  - Physics-based layout (cose)
  - Node filtering by type
  - Node search
  - Hover highlighting
  - Click for metadata

#### UI Components
- Base components from ShadCN/UI pattern
- Fully typed with TypeScript
- Accessible (Radix UI primitives)

#### State Components
- **LoadingSkeleton**: Various skeleton loaders
- **EmptyState**: Empty state with icon and action
- **ErrorState**: Error display with retry

### Pages

#### Home (`/`)
- Chat-like query interface
- Real-time query processing
- Displays chunks, entities, reasoning paths
- Markdown answer rendering
- Performance metrics

#### GraphExplorer (`/graph`)
- Full-screen graph visualization
- Interactive node exploration
- Query from nodes
- Filter and search capabilities

#### Documents (`/documents`)
- Browse all retrieved documents
- Search functionality
- Expandable document cards
- Chunk detail view

#### History (`/history`)
- View all past queries
- Re-run queries
- Export/import JSON
- Delete history items

#### Settings (`/settings`)
- API configuration
- Query parameters (top_k, graph_depth)
- LLM provider selection
- Theme switching

### State Management

#### useSettings
- API base URL
- Query parameters
- LLM provider
- Theme preference
- Persisted to localStorage

#### useHistory
- Query history items
- Add/remove/clear operations
- Persisted to localStorage

#### useGraphCache
- Cache chunks, entities, paths
- Graph data caching
- In-memory only (not persisted)

#### useTheme
- Theme state management
- DOM class toggling
- System preference detection

### Utilities

#### markdown.ts
- MarkdownRenderer component
- Syntax highlighting (Prism)
- Table, code block, citation support
- Query term highlighting

#### graph.ts
- buildGraphData: Convert entities/paths to graph format
- getEntityTypeColor: Type-based colors
- filterGraphByType: Filter by entity types
- searchGraphNodes: Search nodes by name

#### formatting.ts
- cn: Class name utility (clsx + tailwind-merge)
- formatTime: Time formatting
- formatDate: Date formatting
- formatConfidence: Confidence percentage
- formatScore: Similarity score

## Styling

- **Tailwind CSS** with custom theme variables
- **Dark/Light mode** support
- **Glassmorphism** and **Neumorphism** effects
- **Responsive design** (mobile, tablet, desktop)
- **Framer Motion** animations throughout

## Animations

- Page transitions
- Sidebar open/close
- Chat bubbles appearing
- Graph node focus transitions
- Card hover effects
- Loading states

## Running the Application

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Environment Variables

Create a `.env` file:

```env
VITE_API_BASE_URL=http://localhost:8000
```

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers

