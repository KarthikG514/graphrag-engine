import { motion } from 'framer-motion';
import { Brain, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import type { Path } from '../api/query';

interface ReasoningPathTimelineProps {
  paths: Path[];
}

export function ReasoningPathTimeline({ paths }: ReasoningPathTimelineProps) {
  if (!paths || paths.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Brain className="h-5 w-5 text-primary" />
          Reasoning Paths
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {paths.map((path, pathIndex) => (
            <motion.div
              key={pathIndex}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: pathIndex * 0.1 }}
              className="relative pl-6 border-l-2 border-primary/20"
            >
              <div className="absolute -left-2 top-0 w-4 h-4 rounded-full bg-primary border-2 border-background" />
              
              <div className="space-y-2 pb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  {path.nodes.map((node, nodeIndex) => (
                    <div key={nodeIndex} className="flex items-center gap-2">
                      <div className="px-3 py-1 rounded-full bg-primary/10 text-sm font-medium">
                        {node.name}
                        {node.type && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            ({node.type})
                          </span>
                        )}
                      </div>
                      {nodeIndex < path.nodes.length - 1 && (
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  ))}
                </div>
                
                {path.relationships && path.relationships.length > 0 && (
                  <div className="pl-4 space-y-1">
                    {path.relationships.map((rel, relIndex) => (
                      <div
                        key={relIndex}
                        className="text-xs text-muted-foreground flex items-center gap-2"
                      >
                        <span className="font-medium">{rel.type}</span>
                        <span>→</span>
                        <span>{rel.end}</span>
                      </div>
                    ))}
                  </div>
                )}
                
                {path.score !== undefined && (
                  <div className="text-xs text-muted-foreground">
                    Score: {(path.score * 100).toFixed(1)}%
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

