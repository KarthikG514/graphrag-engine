// Core data types for the GraphRAG dashboard
// Production-grade type definitions with strict typing

export type MessageRole = 'user' | 'assistant' | 'system';

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  created_at?: string;
  tokens?: number;
  meta?: {
    confidence?: number;
    citations?: Citation[];
    trace_id?: string;
    timing?: {
      total_ms: number;
      retrieval_ms: number;
      reasoning_ms: number;
    };
    strategy?: 'vector' | 'graph' | 'hybrid';
    entities?: Entity[];
    paths?: GraphPath[];
    chunks?: Chunk[];
  };
}

export interface Citation {
  doc_id: string;
  chunk_id: string;
  note?: string;
  score?: number;
  excerpt?: string;
  title?: string;
  relevance_score?: number;
}

export interface TraceStage {
  name: string;
  duration_ms: number;
  items: TraceItem[];
  status: 'pending' | 'running' | 'completed' | 'error';
  error?: string;
  start_time?: number;
  end_time?: number;
}

export interface TraceItem {
  id: string;
  score: number;
  source_doc_id?: string;
  excerpt?: string;
  node?: {
    id: string;
    label: string;
    type?: string;
  };
  edge?: {
    source: string;
    target: string;
    type: string;
  };
}

export interface StreamFrame {
  type: 'token' | 'meta' | 'done' | 'error';
  data?: string;
  meta?: {
    trace?: {
      stages: TraceStage[];
      nodes?: GraphNode[];
      edges?: GraphEdge[];
    };
    confidence?: number;
    citations?: Citation[];
    timing?: {
      total_ms: number;
      retrieval_ms: number;
      reasoning_ms: number;
    };
    strategy?: 'vector' | 'graph' | 'hybrid';
  };
}

export interface GraphNode {
  id: string;
  label: string;
  type?: string;
  properties?: Record<string, any>;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  size?: number;
  color?: string;
  relevance_score?: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  properties?: Record<string, any>;
  weight?: number;
  relevance_score?: number;
}

export interface GraphPath {
  nodes: Entity[];
  relationships?: Relationship[];
  score?: number;
  relevance_score?: number;
}

export interface Entity {
  id: string;
  name: string;
  type: string;
  properties?: Record<string, any>;
  relevance_score?: number;
}

export interface Relationship {
  type: string;
  start: string;
  end: string;
  properties?: Record<string, any>;
}

export interface Chunk {
  id: string;
  text: string;
  doc_id: string;
  chunk_index: number;
  score?: number;
  metadata?: Record<string, any>;
  relevance_score?: number;
}

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
  starred?: boolean;
  dataset_id?: string;
}

export interface Dataset {
  id: string;
  name: string;
  description?: string;
  document_count: number;
  indexed_at?: string;
  status: 'indexing' | 'ready' | 'error';
  created_at: string;
}

export interface Document {
  id: string;
  title: string;
  content: string;
  chunks?: Array<{
    id: string;
    text: string;
    order: number;
    embedding_status?: 'pending' | 'embedded' | 'error';
    token_count?: number;
  }>;
  metadata?: Record<string, any>;
  graph_coverage?: number;
  embedding_status?: 'pending' | 'embedded' | 'error';
  token_count?: number;
}

export type NetworkStatus = 'connected' | 'reconnecting' | 'offline' | 'error';

// Query Response Contract (STRICT)
export interface QueryResponse {
  answer: string;
  confidence: number;
  chunks: Chunk[];
  entities: Entity[];
  paths: GraphPath[];
  timing: {
    retrieval_ms: number;
    reasoning_ms: number;
    total_ms: number;
  };
  strategy: 'vector' | 'graph' | 'hybrid';
  citations?: Citation[];
  reasoning_trace?: string;
}

// Query Plan
export interface QueryPlan {
  intent: string;
  classification: 'factual' | 'analytical' | 'exploratory' | 'comparative';
  strategy: 'vector' | 'graph' | 'hybrid';
  reasoning: string;
  estimated_complexity: 'low' | 'medium' | 'high';
}

// System Health
export interface SystemHealth {
  backend: {
    status: 'healthy' | 'degraded' | 'down';
    latency_ms?: number;
    version?: string;
  };
  neo4j: {
    status: 'connected' | 'disconnected' | 'error';
    node_count?: number;
    relationship_count?: number;
  };
  vector_db: {
    status: 'connected' | 'disconnected' | 'error';
    collection_count?: number;
    document_count?: number;
  };
}

// History Entry
export interface HistoryEntry {
  id: string;
  query: string;
  answer: string;
  confidence: number;
  strategy: 'vector' | 'graph' | 'hybrid';
  timing: {
    total_ms: number;
    retrieval_ms: number;
    reasoning_ms: number;
  };
  created_at: string;
  chunks_count: number;
  entities_count: number;
  paths_count: number;
}

// Settings
export interface AppSettings {
  apiBaseUrl: string;
  llmProvider: 'openai' | 'gemini' | 'anthropic';
  graphDepth: number;
  topK: number;
  theme: 'light' | 'dark' | 'system';
  retrievalMode: 'vector' | 'graph' | 'hybrid' | 'auto';
  maxHops: number;
  enableStreaming: boolean;
  debugMode: boolean;
  rateLimitHandling: 'fail' | 'queue' | 'retry';
}



