import { useEffect, useRef, useState } from 'react';
import cytoscape, { type Core } from 'cytoscape';
// @ts-ignore - cytoscape-dagre doesn't have types
import dagre from 'cytoscape-dagre';
import { motion, AnimatePresence } from 'framer-motion';
import { ZoomIn, ZoomOut, RotateCcw, Search, Filter, X } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import type { Entity } from '../api/query';
import { buildGraphData, getEntityTypeColor, filterGraphByType, searchGraphNodes, type GraphData } from '../utils/graph';

// Register dagre layout
cytoscape.use(dagre);

interface GraphVisualizerProps {
  entities?: Entity[];
  paths?: Array<{
    nodes: Entity[];
    relationships?: Array<{
      type: string;
      start: string;
      end: string;
    }>;
    score?: number;
  }>;
  onNodeClick?: (entity: Entity) => void;
  onQueryFromNode?: (entityId: string) => void;
}

export function GraphVisualizer({
  entities = [],
  paths = [],
  onNodeClick,
  onQueryFromNode,
}: GraphVisualizerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const [selectedNode, setSelectedNode] = useState<Entity | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Build graph data
  const graphData = buildGraphData(entities, paths);
  
  // Get unique entity types
  const entityTypes = Array.from(new Set(entities.map(e => e.type)));

  // Filter graph data
  let filteredGraphData: GraphData = graphData;
  if (selectedTypes.length > 0) {
    filteredGraphData = filterGraphByType(filteredGraphData, selectedTypes);
  }
  if (searchQuery.trim()) {
    filteredGraphData = searchGraphNodes(filteredGraphData, searchQuery);
  }

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize Cytoscape with physics-based layout
    const cy = cytoscape({
      container: containerRef.current,
      style: [
        {
          selector: 'node',
          style: {
            'background-color': 'data(color)',
            'label': 'data(label)',
            'width': 'mapData(weight, 0, 100, 30, 70)',
            'height': 'mapData(weight, 0, 100, 30, 70)',
            'font-size': '12px',
            'color': '#fff',
            'text-valign': 'center',
            'text-halign': 'center',
            'text-wrap': 'wrap',
            'text-max-width': '120px',
            'border-width': 2,
            'border-color': '#fff',
            'shape': 'round-rectangle',
          },
        },
        {
          selector: 'node:selected',
          style: {
            'border-width': 4,
            'border-color': '#a78bfa',
            'background-color': 'data(color)',
          },
        },
        {
          selector: 'node:hover',
          style: {
            'border-width': 3,
            'border-color': '#c4b5fd',
          },
        },
        {
          selector: 'edge',
          style: {
            'width': 2,
            'line-color': '#94a3b8',
            'target-arrow-color': '#94a3b8',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            'label': 'data(label)',
            'font-size': '10px',
            'text-rotation': 'autorotate',
            'text-margin-y': -10,
            'opacity': 0.6,
          },
        },
        {
          selector: 'edge:selected',
          style: {
            'opacity': 1,
            'line-color': '#6366f1',
            'target-arrow-color': '#6366f1',
          },
        },
      ],
      layout: {
        name: 'cose', // Physics-based layout
        idealEdgeLength: 100,
        nodeOverlap: 20,
        refresh: 20,
        fit: true,
        padding: 30,
        randomize: false,
        componentSpacing: 40,
        nodeRepulsion: 4500,
        edgeElasticity: 100,
        nestingFactor: 5,
        gravity: 0.25,
        numIter: 1000,
        initialTemp: 200,
        coolingFactor: 0.95,
        minTemp: 1.0,
      },
    });

    cyRef.current = cy;

    // Handle node click
    cy.on('tap', 'node', (evt) => {
      const node = evt.target;
      const entity = entities.find((e) => e.id === node.id());
      if (entity) {
        setSelectedNode(entity);
        onNodeClick?.(entity);
        
        // Highlight neighbors
        const neighbors = node.neighborhood('node');
        cy.elements().removeClass('highlighted');
        node.addClass('highlighted');
        neighbors.addClass('highlighted');
        neighbors.connectedEdges().addClass('highlighted');
      }
    });

    // Handle background click to deselect
    cy.on('tap', (evt) => {
      if (evt.target === cy) {
        setSelectedNode(null);
        cy.elements().removeClass('highlighted selected');
      }
    });

    // Add hover effects
    cy.on('mouseover', 'node', (evt) => {
      const node = evt.target;
      const neighbors = node.neighborhood('node');
      cy.elements().removeClass('hover');
      node.addClass('hover');
      neighbors.addClass('hover');
      neighbors.connectedEdges().addClass('hover');
    });

    cy.on('mouseout', 'node', () => {
      cy.elements().removeClass('hover');
    });

    return () => {
      cy.destroy();
    };
  }, [entities, onNodeClick]);

  useEffect(() => {
    if (!cyRef.current) return;

    const cy = cyRef.current;
    const nodes: Array<{ data: any }> = [];
    const edges: Array<{ data: any }> = [];

    // Add filtered nodes
    filteredGraphData.nodes.forEach((node) => {
      nodes.push({
        data: {
          id: node.id,
          label: node.label,
          type: node.type,
          weight: node.weight || 50,
          color: getEntityTypeColor(node.type),
          ...node.properties,
        },
      });
    });

    // Add filtered edges
    filteredGraphData.edges.forEach((edge) => {
      edges.push({
        data: {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          label: edge.label,
          weight: edge.weight || 0.5,
        },
      });
    });

    cy.elements().remove();
    cy.add([...nodes, ...edges]);
    
    // Use physics-based layout
    cy.layout({
      name: 'cose',
      idealEdgeLength: 100,
      nodeOverlap: 20,
      refresh: 20,
      fit: true,
      padding: 30,
      randomize: false,
      componentSpacing: 40,
      nodeRepulsion: 4500,
      edgeElasticity: 100,
      nestingFactor: 5,
      gravity: 0.25,
      numIter: 1000,
      initialTemp: 200,
      coolingFactor: 0.95,
      minTemp: 1.0,
    }).run();

    setIsLoading(false);
  }, [filteredGraphData]);

  const handleZoomIn = () => {
    cyRef.current?.zoom(cyRef.current.zoom() * 1.2);
  };

  const handleZoomOut = () => {
    cyRef.current?.zoom(cyRef.current.zoom() * 0.8);
  };

  const handleReset = () => {
    cyRef.current?.fit();
    cyRef.current?.center();
  };

  const toggleTypeFilter = (type: string) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  return (
    <div className="relative w-full h-full flex flex-col">
      {/* Controls */}
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={handleZoomIn}
            className="bg-background/90 backdrop-blur-sm"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={handleZoomOut}
            className="bg-background/90 backdrop-blur-sm"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={handleReset}
            className="bg-background/90 backdrop-blur-sm"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="absolute top-4 left-4 z-10 w-80 space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search nodes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-background/90 backdrop-blur-sm"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSearchQuery('')}
              className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6"
            >
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>
        
        {entityTypes.length > 0 && (
          <Card className="bg-background/90 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Filter by Type
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex flex-wrap gap-2">
                {entityTypes.map((type) => (
                  <Badge
                    key={type}
                    variant={selectedTypes.includes(type) ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => toggleTypeFilter(type)}
                    style={{
                      backgroundColor: selectedTypes.includes(type)
                        ? getEntityTypeColor(type)
                        : undefined,
                    }}
                  >
                    {type}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Graph Container */}
      <div
        ref={containerRef}
        className="flex-1 w-full border border-border rounded-lg bg-background"
        style={{ minHeight: '500px' }}
      />

      {/* Node Info Sidebar */}
      <AnimatePresence>
        {selectedNode && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="absolute bottom-4 right-4 z-10 w-80"
          >
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: getEntityTypeColor(selectedNode.type) }}
                    />
                    {selectedNode.name}
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSelectedNode(null)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div>
                    <span className="text-sm font-medium">Type: </span>
                    <Badge variant="outline">{selectedNode.type}</Badge>
                  </div>
                  {selectedNode.properties && Object.keys(selectedNode.properties).length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-1">Properties:</p>
                      <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">
                        {JSON.stringify(selectedNode.properties, null, 2)}
                      </pre>
                    </div>
                  )}
                  {onQueryFromNode && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onQueryFromNode(selectedNode.id)}
                      className="w-full mt-2"
                    >
                      Query from this node
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm">
          <div className="text-muted-foreground">Loading graph...</div>
        </div>
      )}
    </div>
  );
}
