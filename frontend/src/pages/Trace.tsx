// Trace & Explainability Page
// This page makes GraphRAG superior - full observability and explainability

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  GitBranch,
  Database,
  Brain,
  FileText,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { TraceStage, QueryPlan } from '../types';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { formatTime } from '../lib/utils';

interface TracePageProps {
  traceId?: string;
}

export function Trace({ traceId: propTraceId }: TracePageProps) {
  const [searchParams] = useSearchParams();
  const traceId = propTraceId || searchParams.get('trace_id') || undefined;
  const [selectedStage, setSelectedStage] = useState<string | null>(null);

  // TODO: Replace with actual API call
  const { data: traceData, isLoading } = useQuery({
    queryKey: ['trace', traceId],
    queryFn: async () => {
      // Mock data for now
      await new Promise((resolve) => setTimeout(resolve, 500));
      return {
        query_plan: {
          intent: 'Find information about FastAPI routing',
          classification: 'factual' as const,
          strategy: 'hybrid' as const,
          reasoning: 'Query requires both semantic similarity (vector) and entity relationships (graph)',
          estimated_complexity: 'medium' as const,
        },
        stages: [
          {
            name: 'Intent Identification',
            duration_ms: 45,
            status: 'completed' as const,
            items: [],
            start_time: Date.now() - 5000,
            end_time: Date.now() - 4955,
          },
          {
            name: 'Vector Retrieval',
            duration_ms: 234,
            status: 'completed' as const,
            items: [
              {
                id: 'chunk-1',
                score: 0.92,
                source_doc_id: 'doc-1',
                excerpt: 'FastAPI uses decorators to define routes...',
              },
              {
                id: 'chunk-2',
                score: 0.87,
                source_doc_id: 'doc-1',
                excerpt: 'Route parameters can be extracted from the path...',
              },
              {
                id: 'chunk-3',
                score: 0.81,
                source_doc_id: 'doc-2',
                excerpt: 'The @app.get() decorator creates a GET endpoint...',
              },
            ],
            start_time: Date.now() - 4955,
            end_time: Date.now() - 4721,
          },
          {
            name: 'Graph Expansion',
            duration_ms: 156,
            status: 'completed' as const,
            items: [
              {
                id: 'entity-1',
                score: 0.89,
                node: {
                  id: 'fastapi',
                  label: 'FastAPI',
                  type: 'Framework',
                },
              },
              {
                id: 'entity-2',
                score: 0.85,
                node: {
                  id: 'routing',
                  label: 'Routing',
                  type: 'Concept',
                },
              },
            ],
            start_time: Date.now() - 4721,
            end_time: Date.now() - 4565,
          },
          {
            name: 'Answer Synthesis',
            duration_ms: 1234,
            status: 'completed' as const,
            items: [],
            start_time: Date.now() - 4565,
            end_time: Date.now() - 3331,
          },
        ],
        timing: {
          total_ms: 1669,
          retrieval_ms: 390,
          reasoning_ms: 1234,
        },
        confidence: 0.87,
        failures: [],
        fallbacks: [],
      };
    },
    enabled: !!traceId,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!traceData) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <FileText className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-2xl font-semibold">No Trace Data</h2>
        <p className="text-muted-foreground">Execute a query to see trace information</p>
      </div>
    );
  }

  const { query_plan, stages, timing, confidence, failures, fallbacks } = traceData;

  const getStageIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-5 w-5 text-success" />;
      case 'running':
        return <Loader2 className="h-5 w-5 animate-spin text-primary" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-destructive" />;
      case 'pending':
        return <Clock className="h-5 w-5 text-muted-foreground" />;
      default:
        return <AlertCircle className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getStageColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'border-success/50 bg-success/5';
      case 'running':
        return 'border-primary/50 bg-primary/5';
      case 'error':
        return 'border-destructive/50 bg-destructive/5';
      default:
        return 'border-border bg-card';
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Trace & Explainability</h1>
          <p className="text-muted-foreground">
            Full observability into query execution and reasoning
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="gap-2">
            <Clock className="h-3 w-3" />
            {formatTime(timing.total_ms)}
          </Badge>
          <Badge variant="outline" className="gap-2">
            <TrendingUp className="h-3 w-3" />
            {Math.round(confidence * 100)}% confidence
          </Badge>
        </div>
      </div>

      {/* Query Plan */}
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <Brain className="h-6 w-6 text-primary" />
          <h2 className="text-xl font-semibold">Query Plan</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-muted-foreground mb-1">Intent</div>
            <div className="font-medium">{query_plan.intent}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">Classification</div>
            <Badge>{query_plan.classification}</Badge>
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">Strategy</div>
            <Badge variant="outline">{query_plan.strategy}</Badge>
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">Complexity</div>
            <Badge variant="outline">{query_plan.estimated_complexity}</Badge>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-border">
          <div className="text-sm text-muted-foreground mb-1">Reasoning</div>
          <div className="text-sm">{query_plan.reasoning}</div>
        </div>
      </Card>

      {/* Execution Timeline */}
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <GitBranch className="h-6 w-6 text-primary" />
          <h2 className="text-xl font-semibold">Execution Timeline</h2>
        </div>

        <div className="space-y-4">
          {stages.map((stage, idx) => (
            <motion.div
              key={stage.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
            >
              <div
                className={`border rounded-lg p-4 cursor-pointer transition-all ${getStageColor(
                  stage.status
                )} ${selectedStage === stage.name ? 'ring-2 ring-primary' : ''}`}
                onClick={() => setSelectedStage(selectedStage === stage.name ? null : stage.name)}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {getStageIcon(stage.status)}
                    <h3 className="font-semibold">{stage.name}</h3>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge variant="outline" className="gap-1">
                      <Clock className="h-3 w-3" />
                      {formatTime(stage.duration_ms)}
                    </Badge>
                    {stage.items.length > 0 && (
                      <Badge variant="outline">{stage.items.length} items</Badge>
                    )}
                  </div>
                </div>

                {/* Stage Items */}
                {selectedStage === stage.name && stage.items.length > 0 && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="mt-4 space-y-2 pt-4 border-t border-border"
                  >
                    {stage.items.map((item) => (
                      <div
                        key={item.id}
                        className="bg-background rounded-lg p-3 border border-border"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="text-sm font-medium">Item {item.id}</div>
                          <Badge variant="outline" className="gap-1">
                            <TrendingUp className="h-3 w-3" />
                            {Math.round(item.score * 100)}%
                          </Badge>
                        </div>
                        {item.excerpt && (
                          <div className="text-sm text-muted-foreground line-clamp-2">
                            {item.excerpt}
                          </div>
                        )}
                        {item.node && (
                          <div className="mt-2 text-sm">
                            <span className="text-muted-foreground">Node: </span>
                            <span className="font-medium">{item.node.label}</span>
                            <span className="text-muted-foreground"> ({item.node.type})</span>
                          </div>
                        )}
                        {item.source_doc_id && (
                          <div className="mt-1 text-xs text-muted-foreground">
                            Source: {item.source_doc_id}
                          </div>
                        )}
                      </div>
                    ))}
                  </motion.div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </Card>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3 mb-2">
            <Database className="h-5 w-5 text-primary" />
            <div className="text-sm text-muted-foreground">Retrieval</div>
          </div>
          <div className="text-2xl font-bold">{formatTime(timing.retrieval_ms)}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {Math.round((timing.retrieval_ms / timing.total_ms) * 100)}% of total
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3 mb-2">
            <Brain className="h-5 w-5 text-primary" />
            <div className="text-sm text-muted-foreground">Reasoning</div>
          </div>
          <div className="text-2xl font-bold">{formatTime(timing.reasoning_ms)}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {Math.round((timing.reasoning_ms / timing.total_ms) * 100)}% of total
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3 mb-2">
            <Zap className="h-5 w-5 text-primary" />
            <div className="text-sm text-muted-foreground">Total</div>
          </div>
          <div className="text-2xl font-bold">{formatTime(timing.total_ms)}</div>
          <div className="text-xs text-muted-foreground mt-1">End-to-end latency</div>
        </Card>
      </div>

      {/* Failures & Fallbacks */}
      {(failures.length > 0 || fallbacks.length > 0) && (
        <Card className="p-6 border-destructive/50">
          <div className="flex items-center gap-3 mb-4">
            <AlertCircle className="h-6 w-6 text-destructive" />
            <h2 className="text-xl font-semibold">Failures & Fallbacks</h2>
          </div>
          {failures.length > 0 && (
            <div className="mb-4">
              <div className="text-sm font-medium text-destructive mb-2">Failures:</div>
              <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                {failures.map((failure: string, idx: number) => (
                  <li key={idx}>{failure}</li>
                ))}
              </ul>
            </div>
          )}
          {fallbacks.length > 0 && (
            <div>
              <div className="text-sm font-medium text-yellow-600 dark:text-yellow-500 mb-2">
                Fallbacks:
              </div>
              <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                {fallbacks.map((fallback: string, idx: number) => (
                  <li key={idx}>{fallback}</li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

