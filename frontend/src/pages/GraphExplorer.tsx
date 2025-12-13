// Graph Explorer - Visualize knowledge, not text
// Force-directed graph with filtering, animations, and live updates

import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { GraphView } from '../components/Graph/GraphView';
import { EmptyState } from '../components/EmptyState';
import { useHistory } from '../store/useHistory';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { 
  ArrowLeft, 
  Network, 
  Filter, 
  Layers, 
  GitBranch,
  Search,
  RefreshCw,
} from 'lucide-react';
import type { GraphNode, GraphEdge } from '../types';
import { Input } from '../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

export function GraphExplorer() {
  const navigate = useNavigate();
  const { items } = useHistory();
  const [maxDepth, setMaxDepth] = useState<number>(3);
  const [relationFilter, setRelationFilter] = useState<string>('all');
  const [nodeTypeFilter, setNodeTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Get entities and paths from latest history item
  const latestItem = items[0];
  const allEntities = latestItem?.response?.entities || [];
  const allPaths = latestItem?.response?.paths || [];

  // Convert entities and paths to graph nodes and edges
  const { nodes, edges, relationTypes, nodeTypes } = useMemo(() => {
    // Extract unique relation types
    const relations = new Set<string>();
    const nodeTypesSet = new Set<string>();

    // Build nodes from entities
    const graphNodes: GraphNode[] = allEntities.map((entity) => {
      nodeTypesSet.add(entity.type || 'Unknown');
      return {
        id: entity.id,
        label: entity.name,
        type: entity.type,
        properties: entity.properties,
        relevance_score: entity.relevance_score,
        size: entity.relevance_score ? entity.relevance_score * 10 + 5 : 8,
      };
    });

    // Build edges from paths
    const graphEdges: GraphEdge[] = [];
    allPaths.forEach((path) => {
      if (path.relationships) {
        path.relationships.forEach((rel, idx) => {
          relations.add(rel.type);
          graphEdges.push({
            id: `${rel.start}-${rel.end}-${idx}`,
            source: rel.start,
            target: rel.end,
            type: rel.type,
            properties: rel.properties,
            weight: path.relevance_score || 1,
            relevance_score: path.relevance_score,
          });
        });
      }
    });

    return {
      nodes: graphNodes,
      edges: graphEdges,
      relationTypes: Array.from(relations),
      nodeTypes: Array.from(nodeTypesSet),
    };
  }, [allEntities, allPaths]);

  // Filter nodes and edges
  const filteredData = useMemo(() => {
    let filteredNodes = nodes;
    let filteredEdges = edges;

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filteredNodes = filteredNodes.filter(
        (node) =>
          node.label.toLowerCase().includes(query) ||
          node.type?.toLowerCase().includes(query)
      );
      const nodeIds = new Set(filteredNodes.map((n) => n.id));
      filteredEdges = filteredEdges.filter(
        (edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target)
      );
    }

    // Node type filter
    if (nodeTypeFilter !== 'all') {
      filteredNodes = filteredNodes.filter((node) => node.type === nodeTypeFilter);
      const nodeIds = new Set(filteredNodes.map((n) => n.id));
      filteredEdges = filteredEdges.filter(
        (edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target)
      );
    }

    // Relation type filter
    if (relationFilter !== 'all') {
      filteredEdges = filteredEdges.filter((edge) => edge.type === relationFilter);
      const connectedNodeIds = new Set<string>();
      filteredEdges.forEach((edge) => {
        connectedNodeIds.add(edge.source);
        connectedNodeIds.add(edge.target);
      });
      filteredNodes = filteredNodes.filter((node) => connectedNodeIds.has(node.id));
    }

    return { nodes: filteredNodes, edges: filteredEdges };
  }, [nodes, edges, searchQuery, relationFilter, nodeTypeFilter]);

  const handleNodeClick = (node: GraphNode) => {
    console.log('Node clicked:', node);
    // Could navigate to a detail page or show more info
  };

  const handleRefresh = () => {
    // Refresh graph data
    window.location.reload();
  };

  return (
    <div className="h-full flex flex-col p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/app/chat')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Graph Explorer</h1>
            <p className="text-sm text-muted-foreground">
              Visualize knowledge, not text - Interactive entity and relationship exploration
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-2">
            <Network className="h-3 w-3" />
            {filteredData.nodes.length} nodes
          </Badge>
          <Badge variant="outline" className="gap-2">
            <GitBranch className="h-3 w-3" />
            {filteredData.edges.length} edges
          </Badge>
        </div>
      </div>

      {/* Filters and Controls */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Filters:</span>
          </div>

          {/* Search */}
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search nodes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Node Type Filter */}
          <Select value={nodeTypeFilter} onValueChange={setNodeTypeFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Node Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {nodeTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Relation Type Filter */}
          <Select value={relationFilter} onValueChange={setRelationFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Relation Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Relations</SelectItem>
              {relationTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Depth Filter */}
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-muted-foreground" />
            <Input
              type="number"
              min="1"
              max="10"
              value={maxDepth}
              onChange={(e) => setMaxDepth(Number(e.target.value))}
              className="w-20"
            />
            <span className="text-sm text-muted-foreground">Max Depth</span>
          </div>

          {/* Refresh Button */}
          <Button variant="outline" size="sm" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </Card>

      {/* Graph Visualization */}
      <div className="flex-1 min-h-0 border border-border rounded-2xl overflow-hidden bg-card">
        {filteredData.nodes.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <EmptyState
              icon={Network}
              title="No Graph Data Available"
              description="Run a query first to see the knowledge graph visualization, or adjust your filters."
              action={{
                label: 'Go to Chat',
                onClick: () => navigate('/app/chat'),
              }}
            />
          </div>
        ) : (
          <GraphView
            nodes={filteredData.nodes}
            edges={filteredData.edges}
            onNodeClick={handleNodeClick}
          />
        )}
      </div>
    </div>
  );
}

