import { create } from 'zustand';
import type { Entity, Path, Chunk } from '../api/query';
import type { GraphData } from '../utils/graph';

interface GraphCacheStore {
  cachedChunks: Map<string, Chunk[]>;
  cachedEntities: Map<string, Entity[]>;
  cachedPaths: Map<string, Path[]>;
  cachedGraphData: Map<string, GraphData>;
  
  cacheChunks: (query: string, chunks: Chunk[]) => void;
  cacheEntities: (query: string, entities: Entity[]) => void;
  cachePaths: (query: string, paths: Path[]) => void;
  cacheGraphData: (query: string, graphData: GraphData) => void;
  
  getChunks: (query: string) => Chunk[] | undefined;
  getEntities: (query: string) => Entity[] | undefined;
  getPaths: (query: string) => Path[] | undefined;
  getGraphData: (query: string) => GraphData | undefined;
  
  clearCache: () => void;
}

export const useGraphCache = create<GraphCacheStore>()((set, get) => ({
  cachedChunks: new Map(),
  cachedEntities: new Map(),
  cachedPaths: new Map(),
  cachedGraphData: new Map(),

  cacheChunks: (query, chunks) =>
    set((state) => {
      const newCache = new Map(state.cachedChunks);
      newCache.set(query, chunks);
      return { cachedChunks: newCache };
    }),

  cacheEntities: (query, entities) =>
    set((state) => {
      const newCache = new Map(state.cachedEntities);
      newCache.set(query, entities);
      return { cachedEntities: newCache };
    }),

  cachePaths: (query, paths) =>
    set((state) => {
      const newCache = new Map(state.cachedPaths);
      newCache.set(query, paths);
      return { cachedPaths: newCache };
    }),

  cacheGraphData: (query, graphData) =>
    set((state) => {
      const newCache = new Map(state.cachedGraphData);
      newCache.set(query, graphData);
      return { cachedGraphData: newCache };
    }),

  getChunks: (query) => get().cachedChunks.get(query),
  getEntities: (query) => get().cachedEntities.get(query),
  getPaths: (query) => get().cachedPaths.get(query),
  getGraphData: (query) => get().cachedGraphData.get(query),

  clearCache: () =>
    set({
      cachedChunks: new Map(),
      cachedEntities: new Map(),
      cachedPaths: new Map(),
      cachedGraphData: new Map(),
    }),
}));

