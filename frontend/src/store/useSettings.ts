import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Settings {
  apiBaseUrl: string;
  llmProvider: 'openai' | 'gemini';
  graphDepth: number;
  topK: number;
  theme: 'light' | 'dark' | 'system';
}

const defaultSettings: Settings = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  llmProvider: 'openai',
  graphDepth: 3,
  topK: 5,
  theme: 'system',
};

export const useSettings = create<Settings>()(
  persist(
    () => ({
      ...defaultSettings,
    }),
    {
      name: 'graphrag-settings',
    }
  )
);

export const updateSettings = (updates: Partial<Settings>) => {
  useSettings.setState(updates);
};

