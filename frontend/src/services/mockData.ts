// Mock Data Layer - For offline demo mode and testing
// Provides realistic mock data when backend is unavailable

import type {
  QueryResponse,
  Document,
  GraphNode,
  GraphEdge,
  Entity,
  Chunk,
  GraphPath,
  SystemHealth,
  HistoryEntry,
} from '../types';

// Mock query responses
export const mockQueryResponses: Record<string, QueryResponse> = {
  'fastapi-routing': {
    answer: 'FastAPI uses decorators like @app.get() and @app.post() to define routes. Route parameters can be extracted from the path using path parameters, and query parameters can be accessed via function arguments.',
    confidence: 0.92,
    chunks: [
      {
        id: 'chunk-1',
        text: 'FastAPI uses decorators to define routes. The @app.get() decorator creates a GET endpoint, while @app.post() creates a POST endpoint.',
        doc_id: 'doc-fastapi',
        chunk_index: 0,
        score: 0.95,
        relevance_score: 0.95,
      },
      {
        id: 'chunk-2',
        text: 'Route parameters can be extracted from the path using curly braces, e.g., /users/{user_id}. Query parameters are automatically parsed from the URL.',
        doc_id: 'doc-fastapi',
        chunk_index: 1,
        score: 0.88,
        relevance_score: 0.88,
      },
    ],
    entities: [
      {
        id: 'entity-fastapi',
        name: 'FastAPI',
        type: 'Framework',
        relevance_score: 0.93,
      },
      {
        id: 'entity-routing',
        name: 'Routing',
        type: 'Concept',
        relevance_score: 0.89,
      },
    ],
    paths: [
      {
        nodes: [
          { id: 'entity-fastapi', name: 'FastAPI', type: 'Framework' },
          { id: 'entity-routing', name: 'Routing', type: 'Concept' },
        ],
        relationships: [
          {
            type: 'HAS_FEATURE',
            start: 'entity-fastapi',
            end: 'entity-routing',
          },
        ],
        score: 0.87,
        relevance_score: 0.87,
      },
    ],
    timing: {
      retrieval_ms: 234,
      reasoning_ms: 1234,
      total_ms: 1468,
    },
    strategy: 'hybrid',
    citations: [
      {
        doc_id: 'doc-fastapi',
        chunk_id: 'chunk-1',
        score: 0.95,
        title: 'FastAPI Documentation',
      },
    ],
  },
};

// Mock documents
export const mockDocuments: Document[] = [
  {
    id: 'doc-fastapi',
    title: 'FastAPI Documentation',
    content: 'FastAPI is a modern web framework for building APIs with Python...',
    chunks: [
      {
        id: 'chunk-1',
        text: 'FastAPI uses decorators to define routes...',
        order: 0,
        embedding_status: 'embedded',
        token_count: 45,
      },
      {
        id: 'chunk-2',
        text: 'Route parameters can be extracted...',
        order: 1,
        embedding_status: 'embedded',
        token_count: 38,
      },
    ],
    graph_coverage: 0.85,
    embedding_status: 'embedded',
    token_count: 83,
  },
];

// Mock system health
export const mockSystemHealth: SystemHealth = {
  backend: {
    status: 'healthy',
    latency_ms: 12,
    version: '1.0.0',
  },
  neo4j: {
    status: 'connected',
    node_count: 1250,
    relationship_count: 3420,
  },
  vector_db: {
    status: 'connected',
    collection_count: 3,
    document_count: 250,
  },
};

// Mock history entries
export const mockHistoryEntries: HistoryEntry[] = [
  {
    id: 'hist-1',
    query: 'How does FastAPI handle routing?',
    answer: 'FastAPI uses decorators...',
    confidence: 0.92,
    strategy: 'hybrid',
    timing: {
      total_ms: 1468,
      retrieval_ms: 234,
      reasoning_ms: 1234,
    },
    created_at: new Date(Date.now() - 3600000).toISOString(),
    chunks_count: 2,
    entities_count: 2,
    paths_count: 1,
  },
];

// Mock adapter - simulates API calls
export class MockDataAdapter {
  private delay(ms: number = 500): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async query(query: string): Promise<QueryResponse> {
    await this.delay(800);
    
    // Simple keyword matching for demo
    const lowerQuery = query.toLowerCase();
    if (lowerQuery.includes('fastapi') || lowerQuery.includes('routing')) {
      return mockQueryResponses['fastapi-routing'];
    }

    // Default response
    return {
      answer: `This is a mock response to: "${query}". In a real implementation, this would query the GraphRAG backend.`,
      confidence: 0.75,
      chunks: [],
      entities: [],
      paths: [],
      timing: {
        retrieval_ms: 150,
        reasoning_ms: 800,
        total_ms: 950,
      },
      strategy: 'hybrid',
    };
  }

  async getDocuments(): Promise<Document[]> {
    await this.delay(300);
    return mockDocuments;
  }

  async getDocument(id: string): Promise<Document> {
    await this.delay(200);
    const doc = mockDocuments.find((d) => d.id === id);
    if (!doc) {
      throw new Error(`Document ${id} not found`);
    }
    return doc;
  }

  async getSystemHealth(): Promise<SystemHealth> {
    await this.delay(100);
    return mockSystemHealth;
  }

  async getHistory(): Promise<HistoryEntry[]> {
    await this.delay(200);
    return mockHistoryEntries;
  }
}

// Singleton instance
export const mockAdapter = new MockDataAdapter();

// Check if backend is available
export async function isBackendAvailable(baseURL?: string): Promise<boolean> {
  try {
    const url = baseURL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
    const response = await fetch(`${url}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(2000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

// Get appropriate adapter (real API or mock)
export async function getDataAdapter(baseURL?: string) {
  const available = await isBackendAvailable(baseURL);
  if (available) {
    // Return real API adapter (imported dynamically)
    return null; // Real API will be used via apiClient
  }
  return mockAdapter;
}

