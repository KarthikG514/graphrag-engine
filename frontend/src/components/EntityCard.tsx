import { motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import type { Entity } from '../api/query';
import { getEntityTypeColor } from '../utils/graph';

interface EntityCardProps {
  entity: Entity;
  index?: number;
  onQuery?: (entityId: string) => void;
}

export function EntityCard({ entity, index = 0, onQuery }: EntityCardProps) {
  const color = getEntityTypeColor(entity.type);

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <h4 className="font-medium truncate">{entity.name}</h4>
              </div>
              <Badge variant="outline" className="text-xs">
                {entity.type}
              </Badge>
              {entity.properties && Object.keys(entity.properties).length > 0 && (
                <div className="mt-2 pt-2 border-t border-border">
                  <p className="text-xs text-muted-foreground mb-1">Properties:</p>
                  <div className="space-y-1">
                    {Object.entries(entity.properties)
                      .slice(0, 3)
                      .map(([key, value]) => (
                        <div key={key} className="text-xs">
                          <span className="font-medium">{key}:</span>{' '}
                          <span className="text-muted-foreground">
                            {String(value).slice(0, 50)}
                            {String(value).length > 50 ? '...' : ''}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
            {onQuery && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onQuery(entity.id)}
                className="shrink-0"
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

