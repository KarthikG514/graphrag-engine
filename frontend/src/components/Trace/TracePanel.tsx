// Premium Trace Panel with timeline visualization

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { TraceStage, TraceItem } from '../../types';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { ChevronDown, ChevronRight, Clock, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { formatTime } from '../../utils/formatting';

interface TracePanelProps {
  trace?: {
    stages: TraceStage[];
    nodes?: Array<{ id: string; label: string; type?: string }>;
    edges?: Array<{ source: string; target: string; type: string }>;
  };
  timing?: {
    total_ms: number;
    retrieval_ms: number;
    reasoning_ms: number;
  };
  confidence?: number;
}

export function TracePanel({ trace, timing, confidence }: TracePanelProps) {
  const [expandedStages, setExpandedStages] = useState<Set<string>>(new Set());

  const toggleStage = (stageName: string) => {
    setExpandedStages((prev) => {
      const next = new Set(prev);
      if (next.has(stageName)) {
        next.delete(stageName);
      } else {
        next.add(stageName);
      }
      return next;
    });
  };

  const getStageIcon = (status: TraceStage['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-success" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-destructive" />;
      case 'running':
        return <Loader2 className="h-4 w-4 animate-spin text-primary" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  if (!trace && !timing) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Trace & Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No trace data available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="border-b">
        <CardTitle className="text-lg">Trace & Insights</CardTitle>
        {confidence !== undefined && (
          <div className="mt-2">
            <Badge
              variant={confidence > 0.7 ? 'default' : confidence > 0.4 ? 'secondary' : 'destructive'}
              className="text-sm"
            >
              Confidence: {Math.round(confidence * 100)}%
            </Badge>
          </div>
        )}
      </CardHeader>

      <CardContent className="flex-1 overflow-y-auto p-4">
        {/* Timing summary */}
        {timing && (
          <div className="mb-6 p-3 bg-muted/50 rounded-lg space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Total Time</span>
              <span className="font-medium">{formatTime(timing.total_ms)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Retrieval</span>
              <span className="font-medium">{formatTime(timing.retrieval_ms)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Reasoning</span>
              <span className="font-medium">{formatTime(timing.reasoning_ms)}</span>
            </div>
          </div>
        )}

        {/* Pipeline timeline */}
        {trace && trace.stages.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold mb-3">Pipeline Stages</h3>
            {trace.stages.map((stage, index) => {
              const isExpanded = expandedStages.has(stage.name);
              return (
                <motion.div
                  key={stage.name}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="overflow-hidden">
                    <CardHeader
                      className="cursor-pointer hover:bg-muted/50 transition-colors p-3"
                      onClick={() => toggleStage(stage.name)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          )}
                          {getStageIcon(stage.status)}
                          <CardTitle className="text-sm font-medium">{stage.name}</CardTitle>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">
                            {formatTime(stage.duration_ms)}
                          </Badge>
                          {stage.items.length > 0 && (
                            <Badge variant="secondary" className="text-xs">
                              {stage.items.length} items
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>

                    <AnimatePresence>
                      {isExpanded && stage.items.length > 0 && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                        >
                          <CardContent className="p-3 pt-0 space-y-2">
                            {stage.items.map((item, itemIndex) => (
                              <TraceItemCard key={item.id || itemIndex} item={item} />
                            ))}
                          </CardContent>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function TraceItemCard({ item }: { item: TraceItem }) {
  return (
    <div className="p-2 bg-muted/30 rounded-md text-sm">
      <div className="flex items-center justify-between mb-1">
        <span className="font-medium text-xs">Item {item.id.slice(0, 8)}</span>
        {item.score !== undefined && (
          <Badge variant="outline" className="text-xs">
            {Math.round(item.score * 100)}%
          </Badge>
        )}
      </div>
      {item.excerpt && (
        <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
          {item.excerpt}
        </p>
      )}
      {item.node && (
        <div className="mt-1 text-xs">
          <span className="text-muted-foreground">Node: </span>
          <span className="font-medium">{item.node.label}</span>
          {item.node.type && (
            <Badge variant="secondary" className="ml-2 text-xs">
              {item.node.type}
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}



