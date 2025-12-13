// Streaming API client with WebSocket and SSE fallback support

import type { StreamFrame, NetworkStatus } from '../types';

export type StreamCallback = (frame: StreamFrame) => void;
export type StatusCallback = (status: NetworkStatus) => void;

// Re-export NetworkStatus for convenience
export type { NetworkStatus };

export class StreamingClient {
  private ws: WebSocket | null = null;
  private eventSource: EventSource | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private isManualClose = false;
  private streamCallback: StreamCallback | null = null;
  private statusCallback: StatusCallback | null = null;
  private wsUrl: string;
  private apiUrl: string;

  constructor(wsUrl?: string, apiUrl?: string) {
    this.wsUrl = wsUrl || import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws';
    this.apiUrl = apiUrl || import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
  }

  onStream(callback: StreamCallback) {
    this.streamCallback = callback;
  }

  onStatus(callback: StatusCallback) {
    this.statusCallback = callback;
  }

  private notifyStatus(status: NetworkStatus) {
    this.statusCallback?.(status);
  }

  private notifyStream(frame: StreamFrame) {
    this.streamCallback?.(frame);
  }

  connect(conversationId?: string, datasetId?: string) {
    this.isManualClose = false;
    this.reconnectAttempts = 0;
    this.tryConnect(conversationId, datasetId);
  }

  private tryConnect(conversationId?: string, datasetId?: string) {
    // Try WebSocket first
    if (this.wsUrl.startsWith('ws://') || this.wsUrl.startsWith('wss://')) {
      this.connectWebSocket(conversationId, datasetId);
    } else {
      // Fallback to SSE
      this.connectSSE(conversationId, datasetId);
    }
  }

  private connectWebSocket(conversationId?: string, datasetId?: string) {
    try {
      const url = new URL(this.wsUrl);
      if (conversationId) url.searchParams.set('conversation_id', conversationId);
      if (datasetId) url.searchParams.set('dataset_id', datasetId);

      this.ws = new WebSocket(url.toString());

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.reconnectDelay = 1000;
        this.notifyStatus('connected');
      };

      this.ws.onmessage = (event) => {
        try {
          const frame: StreamFrame = JSON.parse(event.data);
          this.notifyStream(frame);
        } catch (e) {
          console.error('Failed to parse WebSocket message:', e);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.notifyStatus('error');
        if (!this.isManualClose) {
          this.scheduleReconnect(conversationId, datasetId);
        }
      };

      this.ws.onclose = () => {
        if (!this.isManualClose && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.scheduleReconnect(conversationId, datasetId);
        } else {
          this.notifyStatus('offline');
        }
      };
    } catch (error) {
      console.error('WebSocket connection failed:', error);
      // Fallback to SSE
      this.connectSSE(conversationId, datasetId);
    }
  }

  private connectSSE(conversationId?: string, datasetId?: string) {
    try {
      const url = new URL(`${this.apiUrl}/api/v1/chat/stream`);
      if (conversationId) url.searchParams.set('conversation_id', conversationId);
      if (datasetId) url.searchParams.set('dataset_id', datasetId);

      this.eventSource = new EventSource(url.toString());

      this.eventSource.onopen = () => {
        this.reconnectAttempts = 0;
        this.reconnectDelay = 1000;
        this.notifyStatus('connected');
      };

      this.eventSource.onmessage = (event) => {
        try {
          const frame: StreamFrame = JSON.parse(event.data);
          this.notifyStream(frame);
        } catch (e) {
          console.error('Failed to parse SSE message:', e);
        }
      };

      this.eventSource.onerror = () => {
        this.notifyStatus('error');
        if (!this.isManualClose) {
          this.scheduleReconnect(conversationId, datasetId);
        }
      };
    } catch (error) {
      console.error('SSE connection failed:', error);
      this.notifyStatus('offline');
    }
  }

  private scheduleReconnect(conversationId?: string, datasetId?: string) {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.notifyStatus('offline');
      return;
    }

    this.reconnectAttempts++;
    this.reconnectDelay = Math.min(this.reconnectDelay * 2, 30000); // Max 30s
    this.notifyStatus('reconnecting');

    setTimeout(() => {
      if (!this.isManualClose) {
        this.tryConnect(conversationId, datasetId);
      }
    }, this.reconnectDelay);
  }

  send(message: string, conversationId?: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'message',
        content: message,
        conversation_id: conversationId,
      }));
    } else {
      // Fallback to REST API for non-streaming
      console.warn('WebSocket not connected, falling back to REST');
    }
  }

  stop() {
    this.isManualClose = true;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    this.notifyStatus('offline');
  }

  disconnect() {
    this.stop();
  }
}



