'use client';

import { useState, useRef, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import useStreaming from '@/hooks/useStreaming';
import InputIsland from '@/components/ui/InputIsland';

export default function ChatInterface() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { events, isStreaming, streamQuery, clearEvents } = useStreaming();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, events]);

  const handleSubmit = async (message: string) => {
    if (isStreaming) return;

    setMessages(prev => [...prev, { role: 'user', content: message }]);
    clearEvents();

    try {
      await streamQuery(message);
      
      // Extract final answer from events
      const finalEvent = events.find(e => e.event_type === 'FINAL_ANSWER');
      if (finalEvent && typeof finalEvent.content === 'object' && finalEvent.content !== null && 'answer' in finalEvent.content) {
        setMessages(prev => [...prev, { 
          role: 'assistant', 
          content: (finalEvent.content as { answer?: string }).answer || 'No response generated' 
        }]);
      }
    } catch (error) {
      console.error('Error streaming query:', error);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center max-w-md">
              <h2 className="text-lg font-semibold text-foreground mb-2">
                GraphRAG Engine
              </h2>
              <p className="text-sm text-foreground-muted">
                Ask questions and explore relationships in your knowledge graph
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 max-w-3xl mx-auto">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`rounded-lg px-3 py-2 max-w-[80%] ${
                    message.role === 'user'
                      ? 'bg-accent text-white'
                      : 'calm-card'
                  }`}
                >
                  {message.role === 'assistant' ? (
                    <div className="prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {message.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-sm">{message.content}</p>
                  )}
                </div>
              </div>
            ))}

            {isStreaming && (
              <div className="flex justify-start">
                <div className="calm-card flex items-center gap-2 px-3 py-2">
                  <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  <span className="text-sm text-foreground-muted">Reasoning...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-border px-6 py-6">
        <div className="max-w-3xl mx-auto">
          <InputIsland
            onSubmit={handleSubmit}
            disabled={isStreaming}
            placeholder="Ask a question..."
            className="relative z-50"
          />
        </div>
      </div>
    </div>
  );
}
