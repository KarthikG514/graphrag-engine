import { motion } from 'framer-motion';
import { Brain, Search, Network, Merge, Sparkles, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import type { Path } from '../api/query';

interface ReasoningTimelineProps {
  paths?: Path[];
  reasoningTrace?: string;
}

interface ReasoningStep {
  id: number;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  completed: boolean;
}

export function ReasoningTimeline({ paths = [], reasoningTrace }: ReasoningTimelineProps) {
  // Parse reasoning steps from trace or infer from paths
  const steps: ReasoningStep[] = [
    {
      id: 1,
      name: 'Intent Identification',
      description: 'Analyzing query intent and extracting key entities',
      icon: Brain,
      completed: true,
    },
    {
      id: 2,
      name: 'Vector Retrieval',
      description: 'Searching semantic similarity in vector space',
      icon: Search,
      completed: true,
    },
    {
      id: 3,
      name: 'Graph Expansion',
      description: 'Traversing knowledge graph relationships',
      icon: Network,
      completed: paths.length > 0,
    },
    {
      id: 4,
      name: 'Hybrid Merge',
      description: 'Combining vector and graph results',
      icon: Merge,
      completed: paths.length > 0,
    },
    {
      id: 5,
      name: 'Answer Synthesis',
      description: 'Generating final answer from retrieved context',
      icon: Sparkles,
      completed: true,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Brain className="h-5 w-5 text-primary" />
          Reasoning Process
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Steps Timeline */}
          <div className="relative">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isLast = index === steps.length - 1;

              return (
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="relative pl-8 pb-6"
                >
                  {!isLast && (
                    <div className="absolute left-3 top-8 bottom-0 w-0.5 bg-border" />
                  )}
                  
                  <div className="absolute left-0 top-0">
                    <div
                      className={`
                        w-6 h-6 rounded-full flex items-center justify-center
                        ${step.completed
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                        }
                      `}
                    >
                      {step.completed ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-sm">{step.name}</h4>
                      {step.completed && (
                        <span className="text-xs text-muted-foreground">✓</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{step.description}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Paths Display */}
          {paths.length > 0 && (
            <div className="pt-4 border-t border-border">
              <h4 className="text-sm font-medium mb-3">Graph Paths ({paths.length})</h4>
              <div className="space-y-3">
                {paths.map((path, pathIndex) => (
                  <motion.div
                    key={pathIndex}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: pathIndex * 0.05 }}
                    className="p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      {path.nodes.map((node, nodeIndex) => (
                        <div key={nodeIndex} className="flex items-center gap-2">
                          <div className="px-2 py-1 rounded bg-background text-sm font-medium">
                            {node.name}
                          </div>
                          {nodeIndex < path.nodes.length - 1 && (
                            <span className="text-muted-foreground">→</span>
                          )}
                        </div>
                      ))}
                    </div>
                    {path.score !== undefined && (
                      <div className="text-xs text-muted-foreground mt-2">
                        Score: {(path.score * 100).toFixed(1)}%
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Reasoning Trace */}
          {reasoningTrace && (
            <div className="pt-4 border-t border-border">
              <h4 className="text-sm font-medium mb-2">Detailed Trace</h4>
              <pre className="text-xs bg-muted p-3 rounded overflow-x-auto">
                {reasoningTrace}
              </pre>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

