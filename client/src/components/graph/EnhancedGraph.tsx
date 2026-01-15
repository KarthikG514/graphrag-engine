'use client';

import { useCallback, useMemo } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  NodeProps,
  EdgeProps,
  getSmoothStepPath,
  EdgeLabelRenderer,
  BackgroundVariant,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { motion } from 'framer-motion';

interface GraphData {
  nodes: Array<{
    id: string;
    label: string;
    type: string;
    confidence?: number;
  }>;
  edges: Array<{
    source: string;
    target: string;
    label?: string;
  }>;
}

interface EnhancedGraphProps {
  data: GraphData;
  className?: string;
}

/**
 * CustomNode - Glass morphism node with confidence indicator
 */
function CustomNode({ data, selected }: NodeProps) {
  const confidence = data.confidence || 0;
  const confidenceColor =
    confidence >= 0.8
      ? 'rgba(34, 197, 94, 0.3)'
      : confidence >= 0.6
      ? 'rgba(250, 204, 21, 0.3)'
      : 'rgba(239, 68, 68, 0.3)';

  return (
    <motion.div
      className="px-4 py-3 rounded-lg glass-panel smooth-transform"
      style={{
        minWidth: '120px',
        border: selected
          ? '1px solid rgba(255, 255, 255, 0.3)'
          : '1px solid rgba(255, 255, 255, 0.1)',
        boxShadow: selected
          ? '0 0 20px rgba(255, 255, 255, 0.1)'
          : 'none',
      }}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex flex-col gap-1">
        {/* Node label */}
        <div className="text-sm font-medium text-white font-inter-tight">
          {data.label}
        </div>

        {/* Node type */}
        <div className="text-xs text-zinc-400">{data.type}</div>

        {/* Confidence indicator */}
        {data.confidence !== undefined && (
          <div className="mt-1 flex items-center gap-2">
            <div className="flex-1 h-1 bg-zinc-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: confidenceColor }}
                initial={{ width: 0 }}
                animate={{ width: `${confidence * 100}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
            <span className="text-[10px] text-zinc-500">
              {Math.round(confidence * 100)}%
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

/**
 * AnimatedEdge - Edge with traveling light packet
 */
function AnimatedEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  markerEnd,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 16,
  });

  return (
    <>
      {/* Base edge path */}
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        strokeWidth={1.5}
        stroke="rgba(255, 255, 255, 0.15)"
        fill="none"
        markerEnd={markerEnd}
      />

      {/* Animated packet */}
      <circle r="3" fill="rgba(99, 102, 241, 0.8)">
        <animateMotion dur="3s" repeatCount="indefinite">
          <mpath href={`#${id}`} />
        </animateMotion>
        <animate
          attributeName="opacity"
          values="0;1;1;0"
          dur="3s"
          repeatCount="indefinite"
        />
      </circle>

      {/* Edge label */}
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
            }}
            className="nodrag nopan"
          >
            <div className="px-2 py-1 text-[10px] text-zinc-400 glass-panel rounded">
              {label}
            </div>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

const nodeTypes = {
  custom: CustomNode,
};

const edgeTypes = {
  animated: AnimatedEdge,
};

/**
 * EnhancedGraph - ReactFlow-based graph with animated edges
 * 
 * Features:
 * - Glass morphism nodes with confidence indicators
 * - Traveling light packets along edges
 * - Smooth animations
 * - Dark theme optimized
 */
export default function EnhancedGraph({ data, className = '' }: EnhancedGraphProps) {
  // Transform data to ReactFlow format
  const initialNodes: Node[] = useMemo(
    () =>
      data.nodes.map((node, index) => ({
        id: node.id,
        type: 'custom',
        position: {
          x: (index % 5) * 200 + 100,
          y: Math.floor(index / 5) * 150 + 100,
        },
        data: {
          label: node.label,
          type: node.type,
          confidence: node.confidence,
        },
      })),
    [data.nodes]
  );

  const initialEdges: Edge[] = useMemo(
    () =>
      data.edges.map((edge, index) => ({
        id: `edge-${index}`,
        source: edge.source,
        target: edge.target,
        type: 'animated',
        label: edge.label,
        animated: true,
        markerEnd: 'arrowclosed',
      })),
    [data.edges]
  );

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  const onInit = useCallback((reactFlowInstance: any) => {
    // Auto-fit view after initialization
    setTimeout(() => {
      reactFlowInstance.fitView({ padding: 0.2 });
    }, 100);
  }, []);

  return (
    <div className={`relative w-full h-full ${className}`}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onInit={onInit}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        attributionPosition="bottom-left"
        className="smooth-transform"
        style={{
          background: 'transparent',
        }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="rgba(255, 255, 255, 0.05)"
        />
        <Controls
          className="glass-panel"
          style={{
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        />
      </ReactFlow>
    </div>
  );
}
