import { apiClient } from './client';
import axios from 'axios';

export interface QueryRequest {
  query: string;
  top_k?: number;
  use_graph?: boolean;
  use_vector?: boolean;
  max_hops?: number;
}

export interface Chunk {
  id: string;
  text: string;
  doc_id: string;
  chunk_index: number;
  score?: number;
  metadata?: Record<string, any>;
}

export interface Entity {
  id: string;
  name: string;
  type: string;
  properties?: Record<string, any>;
}

export interface Relationship {
  type: string;
  start: string;
  end: string;
  properties?: Record<string, any>;
}

export interface Path {
  nodes: Entity[];
  relationships?: Relationship[];
  score?: number;
}

export interface QueryResponse {
  answer: {
    answer_text: string;
    confidence: number;
    reasoning_trace?: string;
    citations?: Array<{
      doc_id: string;
      chunk_id: string;
      note?: string;
    }>;
  };
  chunks?: Chunk[];
  entities?: Entity[];
  paths?: Path[];
  total_time_ms: number;
  retrieval_time_ms: number;
  reasoning_time_ms: number;
}

export const queryApi = {
  query: async (request: QueryRequest, baseURL?: string): Promise<QueryResponse> => {
    const client = baseURL 
      ? axios.create({ ...apiClient.defaults, baseURL })
      : apiClient;
    const response = await client.post<QueryResponse>('/query', request);
    return response.data;
  },
};

