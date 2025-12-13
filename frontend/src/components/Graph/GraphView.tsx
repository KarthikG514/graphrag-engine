// Premium Graph View with force-directed layout using force-graph

import { useEffect, useRef, useState, useCallback } from 'react';
import ForceGraph2D from 'force-graph';
import { motion, AnimatePresence } from 'framer-motion';
import type { GraphNode, GraphEdge, Citation } from '../../types';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { ZoomIn, ZoomOut, RotateCcw, X, FileText } from 'lucide-react';

interface GraphViewProps {
  nodes?: GraphNode[];
  edges?: GraphEdge[];
  onNodeClick?: (node: GraphNode) => void;
  onNodeHover?: (node: GraphNode | null) => void;
  onDocumentPreview?: (citation: Citation) => void;
}

export function GraphView({
  nodes = [],
  edges = [],
  onNodeClick,
  onNodeHover,
  onDocumentPreview,
}: GraphViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<any>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const graph = ForceGraph2D()(containerRef.current)
      .nodeId('id')
      .nodeLabel('label')
      .nodeColor((node: any) => {
        // Color by type or default
        const type = (node as GraphNode).type;
        return getNodeColor(type || 'default');
      })
      .nodeVal('weight')
      .nodeCanvasObjectMode(() => 'after')
      .nodeCanvasObject((node: any, ctx: CanvasRenderingContext2D) => {
        const label = (node as GraphNode).label;
        const fontSize = 12;
        ctx.font = `${fontSize}px Sans-Serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillText(label, node.x || 0, (node.y || 0) + 8);
      })
      .linkSource('source')
      .linkTarget('target')
      .linkLabel('type')
      .linkColor(() => 'rgba(148, 163, 184, 0.6)')
      .linkWidth(2)
      .onNodeClick((node: any) => {
        const graphNode = node as GraphNode;
        setSelectedNode(graphNode);
        onNodeClick?.(graphNode);
      })
      .onNodeHover((node: any) => {
        const graphNode = node as GraphNode;
        setHoveredNode(graphNode);
        onNodeHover?.(graphNode || null);
      })
      .onNodeDragEnd((node: any) => {
        // Fix node position after drag
        (node as GraphNode).fx = node.x;
        (node as GraphNode).fy = node.y;
      });

    graphRef.current = graph;

    return () => {
      graph.destroy?.();
    };
  }, [onNodeClick, onNodeHover]);

  useEffect(() => {
    if (!graphRef.current) return;

    const graph = graphRef.current;
    graph.graphData({ nodes, links: edges });
  }, [nodes, edges]);

  const handleZoomIn = () => {
    if (graphRef.current) {
      const currentZoom = graphRef.current.zoom() || 1;
      graphRef.current.zoom(currentZoom * 1.2);
    }
  };

  const handleZoomOut = () => {
    if (graphRef.current) {
      const currentZoom = graphRef.current.zoom() || 1;
      graphRef.current.zoom(currentZoom * 0.8);
    }
  };

  const handleReset = () => {
    if (graphRef.current) {
      graphRef.current.zoomToFit(400, 20);
      graphRef.current.centerAt(0, 0, 1000);
    }
  };

  const getNodeColor = (type?: string): string => {
    const colors: Record<string, string> = {
      PERSON: '#8b5cf6',
      ORGANIZATION: '#3b82f6',
      LOCATION: '#10b981',
      CONCEPT: '#f59e0b',
      EVENT: '#ef4444',
      default: '#6366f1',
    };
    return colors[type || 'default'] || colors.default;
  };

  return (
    <div className="relative w-full h-full flex flex-col">
      {/* Controls */}
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        <Button
          variant="outline"
          size="icon"
          onClick={handleZoomIn}
          className="bg-background/90 backdrop-blur-sm shadow-soft"
        >
          <ZoomIn className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={handleZoomOut}
          className="bg-background/90 backdrop-blur-sm shadow-soft"
        >
          <ZoomOut className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={handleReset}
          className="bg-background/90 backdrop-blur-sm shadow-soft"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
      </div>

      {/* Graph Container */}
      <div
        ref={containerRef}
        className="flex-1 w-full border border-border rounded-2xl bg-background overflow-hidden"
        style={{ minHeight: '400px' }}
      />

      {/* Node Info Panel */}
      <AnimatePresence>
        {selectedNode && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-4 right-4 z-10 w-80"
          >
            <Card className="shadow-lg glass">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: getNodeColor(selectedNode.type) }}
                    />
                    {selectedNode.label}
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSelectedNode(null)}
                    className="h-7 w-7"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {selectedNode.type && (
                  <div>
                    <span className="text-sm text-muted-foreground">Type: </span>
                    <Badge variant="outline">{selectedNode.type}</Badge>
                  </div>
                )}
                {selectedNode.properties && Object.keys(selectedNode.properties).length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-1">Properties:</p>
                    <div className="text-xs bg-muted p-2 rounded overflow-x-auto">
                      <pre>{JSON.stringify(selectedNode.properties, null, 2)}</pre>
                    </div>
                  </div>
                )}
                {onDocumentPreview && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      // Create citation from node
                      const citation: Citation = {
                        doc_id: selectedNode.id,
                        chunk_id: selectedNode.id,
                        title: selectedNode.label,
                        note: `Node: ${selectedNode.type || 'Entity'}`,
                      };
                      onDocumentPreview(citation);
                    }}
                    className="w-full"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    View Documents
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hover tooltip */}
      <AnimatePresence>
        {hoveredNode && !selectedNode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute top-4 left-4 z-10"
          >
            <Card className="p-2 shadow-lg">
              <div className="text-sm font-medium">{hoveredNode.label}</div>
              {hoveredNode.type && (
                <Badge variant="outline" className="text-xs mt-1">
                  {hoveredNode.type}
                </Badge>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}



