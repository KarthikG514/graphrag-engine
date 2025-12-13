// Chat API with streaming and non-streaming support

import { apiClient } from './client';
import type { Message, Conversation } from '../types';
import { StreamingClient } from './streaming';

export interface ChatRequest {
  conversation_id?: string;
  messages: Message[];
  dataset_id?: string;
  params?: {
    temperature?: number;
    max_tokens?: number;
    top_k?: number;
    use_graph?: boolean;
    use_vector?: boolean;
    max_hops?: number;
  };
}

export interface ChatResponse {
  message: Message;
  conversation_id: string;
  trace?: {
    stages: Array<{
      name: string;
      duration_ms: number;
      items: Array<{
        id: string;
        score: number;
        source_doc_id?: string;
        excerpt?: string;
      }>;
    }>;
  };
}

export const chatApi = {
  // Non-streaming chat
  async sendMessage(request: ChatRequest): Promise<ChatResponse> {
    const response = await apiClient.post<ChatResponse>('/api/v1/chat', request);
    return response.data;
  },

  // Streaming chat
  createStreamingClient(): StreamingClient {
    return new StreamingClient();
  },

  // Get conversations
  async getConversations(): Promise<Conversation[]> {
    const response = await apiClient.get<Conversation[]>('/api/v1/conversations');
    return response.data;
  },

  // Get conversation by ID
  async getConversation(id: string): Promise<Conversation & { messages: Message[] }> {
    const response = await apiClient.get<Conversation & { messages: Message[] }>(`/api/v1/conversations/${id}`);
    return response.data;
  },

  // Create conversation
  async createConversation(title: string, datasetId?: string): Promise<Conversation> {
    const response = await apiClient.post<Conversation>('/api/v1/conversations', {
      title,
      dataset_id: datasetId,
    });
    return response.data;
  },

  // Update conversation
  async updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation> {
    const response = await apiClient.patch<Conversation>(`/api/v1/conversations/${id}`, updates);
    return response.data;
  },

  // Delete conversation
  async deleteConversation(id: string): Promise<void> {
    await apiClient.delete(`/api/v1/conversations/${id}`);
  },
};



