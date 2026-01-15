'use client';

import { motion } from 'framer-motion';
import { Brain, FileSearch, Globe, CheckCircle, AlertCircle } from 'lucide-react';
import { useReasoningStore } from '@/hooks/useStreaming';

export default function ReasoningLog() {
  const { events } = useReasoningStore();

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'THOUGHT':
        return Brain;
      case 'ENTITY_EXTRACTED':
        return FileSearch;
      case 'SOURCE_FOUND':
        return Globe;
      case 'FINAL_ANSWER':
        return CheckCircle;
      case 'ERROR':
        return AlertCircle;
      default:
        return Brain;
    }
  };

  const getEventColor = (eventType: string) => {
    switch (eventType) {
      case 'THOUGHT':
        return 'text-accent';
      case 'ENTITY_EXTRACTED':
        return 'text-permanent';
      case 'SOURCE_FOUND':
        return 'text-temporary';
      case 'FINAL_ANSWER':
        return 'text-foreground';
      case 'ERROR':
        return 'text-red-500';
      default:
        return 'text-foreground-muted';
    }
  };

  if (events.length === 0) {
    return (
      <div className="calm-container flex items-center justify-center h-full">
        <div className="text-center text-foreground-subtle">
          <Brain className="w-6 h-6 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No reasoning activity yet</p>
        </div>
      </div>
    );
  }

  return (
    <div className="calm-container">
      <div className="space-y-2 relative">
        {/* Timeline line */}
        <div className="absolute left-[13px] top-2 bottom-2 w-px bg-border" />

        {events.map((event, index) => {
          const Icon = getEventIcon(event.event_type);
          const colorClass = getEventColor(event.event_type);

          return (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: index * 0.05 }}
              className="relative pl-6"
            >
              {/* Timeline node */}
              <div className={`absolute left-0 top-1 ${colorClass}`}>
                <div className="relative">
                  <div className="absolute inset-0 bg-background rounded-full" />
                  <Icon className="w-5 h-5 relative" />
                </div>
              </div>

              {/* Event content */}
              <div className="calm-card">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <span className="text-xs font-medium text-foreground capitalize">
                    {event.event_type.replace(/_/g, ' ').toLowerCase()}
                  </span>
                  <span className="text-xs text-foreground-subtle">
                    {new Date(event.timestamp).toLocaleTimeString()}
                  </span>
                </div>

                {/* Content based on event type */}
                {typeof event.content === 'string' ? (
                  <p className="text-sm text-foreground-muted">{event.content}</p>
                ) : (
                  <div className="text-sm text-foreground-muted">
                    {event.event_type === 'SOURCE_FOUND' && (
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 bg-background-subtle rounded text-xs">
                          {event.content.source || 'Unknown'}
                        </span>
                        {event.content.url && (
                          <span className="text-xs text-foreground-subtle truncate">
                            {event.content.url}
                          </span>
                        )}
                      </div>
                    )}
                    {event.event_type === 'ENTITY_EXTRACTED' && (
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 bg-permanent/10 text-permanent rounded text-xs">
                          {event.content.name || 'Entity'}
                        </span>
                        <span className="text-xs text-foreground-subtle">
                          {event.content.type || 'Unknown type'}
                        </span>
                      </div>
                    )}
                    {event.event_type === 'FINAL_ANSWER' && (
                      <div className="space-y-1">
                        <p className="text-sm text-foreground">
                          {event.content.answer || 'Response generated'}
                        </p>
                        {event.content.confidence && (
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1 bg-background-subtle rounded-full overflow-hidden">
                              <div
                                className="h-full bg-accent transition-all"
                                style={{ width: `${event.content.confidence * 100}%` }}
                              />
                            </div>
                            <span className="text-xs text-foreground-subtle">
                              {Math.round(event.content.confidence * 100)}%
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
