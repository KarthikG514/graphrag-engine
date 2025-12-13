// Source citation card with document preview

import type { Citation } from '../../types';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { ExternalLink, Copy, FileText } from 'lucide-react';
import { useState } from 'react';

interface SourceCardProps {
  citation: Citation;
  onPreview?: (citation: Citation) => void;
}

export function SourceCard({ citation, onPreview }: SourceCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = citation.excerpt || citation.note || '';
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="p-3 hover:bg-muted/50 transition-colors group">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <span className="text-sm font-medium truncate">
              {citation.title || `Document ${citation.doc_id.slice(0, 8)}`}
            </span>
            {citation.score !== undefined && (
              <Badge variant="outline" className="text-xs">
                {Math.round(citation.score * 100)}%
              </Badge>
            )}
          </div>

          {citation.excerpt && (
            <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
              {citation.excerpt}
            </p>
          )}

          {citation.note && (
            <p className="text-xs text-muted-foreground italic">
              {citation.note}
            </p>
          )}

          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs text-muted-foreground">
              Chunk: {citation.chunk_id.slice(0, 8)}...
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="h-7 w-7 p-0"
            title="Copy excerpt"
          >
            <Copy className="h-3 w-3" />
          </Button>
          {onPreview && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onPreview(citation)}
              className="h-7 w-7 p-0"
              title="Preview document"
            >
              <ExternalLink className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}



