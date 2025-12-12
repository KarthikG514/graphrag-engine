import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, FileText, Hash } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import type { Chunk } from '../api/query';
import { cn } from '../lib/utils';

interface RetrievedChunkCardProps {
  chunk: Chunk;
  index: number;
  type?: 'vector' | 'graph';
}

export function RetrievedChunkCard({ chunk, index, type = 'vector' }: RetrievedChunkCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <Card className="overflow-hidden hover:shadow-md transition-shadow">
        <CardHeader
          className="cursor-pointer"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                {type === 'vector' ? (
                  <FileText className="h-4 w-4 text-primary" />
                ) : (
                  <Hash className="h-4 w-4 text-primary" />
                )}
                <span className="truncate">Chunk {chunk.chunk_index}</span>
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1 truncate">
                Doc: {chunk.doc_id}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {chunk.score !== undefined && (
                <Badge variant="secondary" className="text-xs">
                  {(chunk.score * 100).toFixed(1)}%
                </Badge>
              )}
              <ChevronDown
                className={cn(
                  'h-4 w-4 text-muted-foreground transition-transform',
                  isExpanded && 'rotate-180'
                )}
              />
            </div>
          </div>
        </CardHeader>
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <CardContent className="pt-0">
                <div className="space-y-2">
                  <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                    {chunk.text}
                  </p>
                  {chunk.metadata && Object.keys(chunk.metadata).length > 0 && (
                    <div className="pt-2 border-t border-border">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Metadata:</p>
                      <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">
                        {JSON.stringify(chunk.metadata, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}

