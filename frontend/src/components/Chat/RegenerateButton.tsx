// Regenerate Button with Strategy Selection

import { useState } from 'react';
import { RefreshCw, ChevronDown } from 'lucide-react';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { Badge } from '../ui/badge';

type Strategy = 'vector' | 'graph' | 'hybrid';

interface RegenerateButtonProps {
  onRegenerate: (strategy: Strategy) => void;
  currentStrategy?: Strategy;
  disabled?: boolean;
}

export function RegenerateButton({
  onRegenerate,
  currentStrategy = 'hybrid',
  disabled = false,
}: RegenerateButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  const strategies: { value: Strategy; label: string; description: string }[] = [
    {
      value: 'vector',
      label: 'Vector Only',
      description: 'Use semantic similarity search',
    },
    {
      value: 'graph',
      label: 'Graph Only',
      description: 'Use knowledge graph traversal',
    },
    {
      value: 'hybrid',
      label: 'Hybrid',
      description: 'Combine vector and graph (recommended)',
    },
  ];

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled} className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Regenerate
          <ChevronDown className="h-3 w-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Select Strategy</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {strategies.map((strategy) => (
          <DropdownMenuItem
            key={strategy.value}
            onClick={() => {
              onRegenerate(strategy.value);
              setIsOpen(false);
            }}
            className="flex flex-col items-start gap-1"
          >
            <div className="flex items-center justify-between w-full">
              <span className="font-medium">{strategy.label}</span>
              {currentStrategy === strategy.value && (
                <Badge variant="outline" className="text-xs">
                  Current
                </Badge>
              )}
            </div>
            <span className="text-xs text-muted-foreground">{strategy.description}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

