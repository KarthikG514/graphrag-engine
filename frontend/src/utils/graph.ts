import type { Entity, Path } from '../api/query';

export interface GraphNode {
  id: string;
  label: string;
  type: string;
  properties?: Record<string, any>;
  weight?: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  type: string;
  weight?: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export function buildGraphData(entities: Entity[] = [], paths: Path[] = []): GraphData {
  const nodeMap = new Map<string, GraphNode>();
  const edgeMap = new Map<string, GraphEdge>();

  // Add all entities as nodes
  entities.forEach((entity) => {
    if (!nodeMap.has(entity.id)) {
      nodeMap.set(entity.id, {
        id: entity.id,
        label: entity.name,
        type: entity.type,
        properties: entity.properties,
        weight: 50,
      });
    }
  });

  // Add paths as edges
  paths.forEach((path) => {
    path.nodes.forEach((node, nodeIndex) => {
      if (nodeIndex < path.nodes.length - 1) {
        const nextNode = path.nodes[nodeIndex + 1];
        const relationship = path.relationships?.[nodeIndex];
        
        const edgeId = `${node.id}-${nextNode.id}`;
        if (!edgeMap.has(edgeId)) {
          edgeMap.set(edgeId, {
            id: edgeId,
            source: node.id,
            target: nextNode.id,
            label: relationship?.type || 'RELATED_TO',
            type: relationship?.type || 'RELATED_TO',
            weight: path.score || 0.5,
          });
        }
      }
    });
  });

  return {
    nodes: Array.from(nodeMap.values()),
    edges: Array.from(edgeMap.values()),
  };
}

export function getEntityTypeColor(type: string): string {
  const colors: Record<string, string> = {
    Person: '#3b82f6',      // blue
    Organization: '#10b981', // green
    Location: '#f59e0b',     // amber
    Concept: '#8b5cf6',      // purple
    Event: '#ef4444',        // red
    Document: '#06b6d4',     // cyan
    default: '#6366f1',      // indigo
  };
  
  return colors[type] || colors.default;
}

export function filterGraphByType(
  graphData: GraphData,
  allowedTypes: string[]
): GraphData {
  if (allowedTypes.length === 0) return graphData;

  const allowedNodeIds = new Set(
    graphData.nodes
      .filter(node => allowedTypes.includes(node.type))
      .map(node => node.id)
  );

  return {
    nodes: graphData.nodes.filter(node => allowedNodeIds.has(node.id)),
    edges: graphData.edges.filter(
      edge => allowedNodeIds.has(edge.source) && allowedNodeIds.has(edge.target)
    ),
  };
}

export function searchGraphNodes(
  graphData: GraphData,
  searchQuery: string
): GraphData {
  if (!searchQuery.trim()) return graphData;

  const query = searchQuery.toLowerCase();
  const matchingNodeIds = new Set(
    graphData.nodes
      .filter(node => node.label.toLowerCase().includes(query))
      .map(node => node.id)
  );

  // Include connected nodes
  const connectedNodeIds = new Set(matchingNodeIds);
  graphData.edges.forEach(edge => {
    if (matchingNodeIds.has(edge.source)) {
      connectedNodeIds.add(edge.target);
    }
    if (matchingNodeIds.has(edge.target)) {
      connectedNodeIds.add(edge.source);
    }
  });

  return {
    nodes: graphData.nodes.filter(node => connectedNodeIds.has(node.id)),
    edges: graphData.edges.filter(
      edge => connectedNodeIds.has(edge.source) && connectedNodeIds.has(edge.target)
    ),
  };
}

