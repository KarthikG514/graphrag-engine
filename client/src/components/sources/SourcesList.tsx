'use client';

import { FileText, Globe, Database } from 'lucide-react';

export default function SourcesList() {
  // Placeholder sources - in production, these would come from the backend
  const sources = [
    { id: 1, name: 'Company Overview', type: 'document', icon: FileText },
    { id: 2, name: 'Latest Research', type: 'web', icon: Globe },
    { id: 3, name: 'Knowledge Base', type: 'database', icon: Database },
  ];

  return (
    <div className="calm-container">
      <div className="space-y-1">
        {sources.map((source) => {
          const Icon = source.icon;
          return (
            <button
              key={source.id}
              className="w-full px-2 py-1.5 flex items-center gap-2 text-left hover:bg-background-subtle rounded transition-colors"
            >
              <Icon className="w-4 h-4 text-foreground-muted flex-shrink-0" />
              <span className="text-sm text-foreground-muted truncate">{source.name}</span>
            </button>
          );
        })}
      </div>
      
      <div className="mt-3 pt-2 border-t border-border">
        <p className="text-xs text-foreground-subtle px-2">
          {sources.length} sources available
        </p>
      </div>
    </div>
  );
}
