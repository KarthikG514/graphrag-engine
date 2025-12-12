import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { QueryResponse } from '../api/query';

export interface HistoryItem {
  id: string;
  query: string;
  response: QueryResponse;
  timestamp: Date | string;
  useGraph: boolean;
  useVector: boolean;
}

interface HistoryStore {
  items: HistoryItem[];
  addItem: (item: HistoryItem) => void;
  removeItem: (id: string) => void;
  clearHistory: () => void;
  getItem: (id: string) => HistoryItem | undefined;
}

export const useHistory = create<HistoryStore>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) =>
        set((state) => ({
          items: [item, ...state.items],
        })),
      removeItem: (id) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        })),
      clearHistory: () =>
        set({
          items: [],
        }),
      getItem: (id) => {
        return get().items.find((item) => item.id === id);
      },
    }),
    {
      name: 'graphrag-history',
    }
  )
);

