import { useState, useEffect, useCallback } from 'react';
import { create } from 'zustand';

// Define TypeScript interfaces matching the backend
interface StreamEvent {
  event_type: 'THOUGHT' | 'ENTITY_EXTRACTED' | 'SOURCE_FOUND' | 'FINAL_ANSWER' | 'ERROR';
  content: string | Record<string, any>;
  timestamp: string; // ISO string
}

interface ReasoningStore {
  events: StreamEvent[];
  isStreaming: boolean;
  error: string | null;
  addEvent: (event: StreamEvent) => void;
  startStreaming: () => void;
  stopStreaming: () => void;
  clearEvents: () => void;
  setError: (error: string | null) => void;
}

// Create Zustand store for reasoning state
export const useReasoningStore = create<ReasoningStore>((set, get) => ({
  events: [],
  isStreaming: false,
  error: null,
  addEvent: (event) => set((state) => ({ events: [...state.events, event] })),
  startStreaming: () => set({ isStreaming: true, error: null }),
  stopStreaming: () => set({ isStreaming: false }),
  clearEvents: () => set({ events: [], error: null }),
  setError: (error) => set({ error }),
}));

// Custom hook for handling streaming
const useStreaming = () => {
  const { events, isStreaming, error, addEvent, startStreaming, stopStreaming, setError, clearEvents } = useReasoningStore();

  const streamQuery = useCallback(async (query: string) => {
    // Clear previous events and start streaming
    clearEvents();
    startStreaming();

    try {
      // Create the request payload
      const requestBody = { query };

      // Use fetch with ReadableStream to handle SSE
      const response = await fetch('/api/v1/query/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      if (!response.body) {
        throw new Error('ReadableStream not supported in this browser');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) {
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          
          // Process each complete line
          const lines = buffer.split('\n');
          buffer = lines.pop() || ''; // Keep last incomplete line in buffer

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const eventData = line.slice(6); // Remove 'data: ' prefix
                if (eventData.trim()) {
                  const event: StreamEvent = JSON.parse(eventData);
                  addEvent(event);
                }
              } catch (parseError) {
                console.error('Error parsing SSE event:', parseError);
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
    } catch (err) {
      console.error('Streaming error:', err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      stopStreaming();
    }
  }, [addEvent, clearEvents, setError, startStreaming, stopStreaming]);

  return {
    events,
    isStreaming,
    error,
    streamQuery,
    clearEvents,
  };
};

export default useStreaming;