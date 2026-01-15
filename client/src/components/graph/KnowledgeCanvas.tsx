'use client';

import { useMemo } from 'react';
import EnhancedGraph from './EnhancedGraph';

/**
 * KnowledgeCanvas - Wrapper for EnhancedGraph with sample data
 * 
 * This component has been upgraded to use the new ReactFlow-based
 * EnhancedGraph with animated edges and glass morphism nodes.
 */
export default function KnowledgeCanvas() {
  // Sample graph data - replace with real data from backend
  const graphData = useMemo(() => ({
    nodes: [
      { id: '1', label: 'GraphRAG', type: 'Organization', confidence: 0.95 },
      { id: '2', label: 'AI Reasoning', type: 'Concept', confidence: 0.88 },
      { id: '3', label: 'Vector Search', type: 'Technology', confidence: 0.75 },
      { id: '4', label: 'Knowledge Graph', type: 'Concept', confidence: 0.92 },
    ],
    edges: [
      { source: '1', target: '2', label: 'ENABLES' },
      { source: '1', target: '4', label: 'USES' },
      { source: '2', target: '3', label: 'REQUIRES' },
      { source: '3', target: '4', label: 'INDEXES' },
    ],
  }), []);

  return (
    <div className="w-full h-full relative">
      <EnhancedGraph data={graphData} />
    </div>
  );
}
