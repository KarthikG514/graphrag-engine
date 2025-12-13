// Global Workspace System
// Multi-workspace architecture for Research, Legal, Enterprise, Dev

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type WorkspaceType = 'research' | 'legal' | 'enterprise' | 'dev';

export interface Workspace {
  id: string;
  name: string;
  type: WorkspaceType;
  description?: string;
  createdAt: string;
  documentCount?: number;
  queryCount?: number;
  settings?: {
    defaultStrategy?: 'vector' | 'graph' | 'hybrid' | 'auto';
    confidenceThreshold?: number;
    maxHops?: number;
    topK?: number;
  };
}

interface WorkspaceStore {
  workspaces: Workspace[];
  currentWorkspaceId: string | null;
  currentWorkspace: Workspace | null;
  setCurrentWorkspace: (id: string) => void;
  addWorkspace: (workspace: Omit<Workspace, 'id' | 'createdAt'>) => string;
  updateWorkspace: (id: string, updates: Partial<Workspace>) => void;
  deleteWorkspace: (id: string) => void;
}

const defaultWorkspaces: Workspace[] = [
  {
    id: 'research',
    name: 'Research Lab',
    type: 'research',
    description: 'Academic research and exploration',
    createdAt: new Date().toISOString(),
    settings: {
      defaultStrategy: 'hybrid',
      confidenceThreshold: 0.7,
      maxHops: 5,
      topK: 10,
    },
  },
  {
    id: 'legal',
    name: 'Legal Analysis',
    type: 'legal',
    description: 'Legal document analysis and case research',
    createdAt: new Date().toISOString(),
    settings: {
      defaultStrategy: 'graph',
      confidenceThreshold: 0.85,
      maxHops: 3,
      topK: 5,
    },
  },
  {
    id: 'enterprise',
    name: 'Enterprise Knowledge',
    type: 'enterprise',
    description: 'Corporate knowledge base and documentation',
    createdAt: new Date().toISOString(),
    settings: {
      defaultStrategy: 'hybrid',
      confidenceThreshold: 0.75,
      maxHops: 3,
      topK: 7,
    },
  },
  {
    id: 'dev',
    name: 'Development',
    type: 'dev',
    description: 'Development and testing workspace',
    createdAt: new Date().toISOString(),
    settings: {
      defaultStrategy: 'auto',
      confidenceThreshold: 0.6,
      maxHops: 4,
      topK: 8,
    },
  },
];

export const useWorkspace = create<WorkspaceStore>()(
  persist(
    (set, get) => ({
      workspaces: defaultWorkspaces,
      currentWorkspaceId: defaultWorkspaces[0].id,
      get currentWorkspace() {
        const id = get().currentWorkspaceId;
        return get().workspaces.find((w) => w.id === id) || null;
      },
      setCurrentWorkspace: (id: string) => {
        set({ currentWorkspaceId: id });
      },
      addWorkspace: (workspace) => {
        const id = `workspace-${Date.now()}`;
        const newWorkspace: Workspace = {
          ...workspace,
          id,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          workspaces: [...state.workspaces, newWorkspace],
        }));
        return id;
      },
      updateWorkspace: (id, updates) => {
        set((state) => ({
          workspaces: state.workspaces.map((w) =>
            w.id === id ? { ...w, ...updates } : w
          ),
        }));
      },
      deleteWorkspace: (id) => {
        set((state) => ({
          workspaces: state.workspaces.filter((w) => w.id !== id),
          currentWorkspaceId:
            state.currentWorkspaceId === id
              ? state.workspaces.find((w) => w.id !== id)?.id || null
              : state.currentWorkspaceId,
        }));
      },
    }),
    {
      name: 'graphrag-workspaces',
    }
  )
);

