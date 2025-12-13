// Enhanced ChatBubble with streaming support, citations, confidence meter, and expandable sections

import { motion, AnimatePresence } from 'framer-motion';
import type { Message } from '../../types';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Copy, Pin, ChevronDown, ChevronUp, AlertTriangle, Network, FileText, GitBranch } from 'lucide-react';
import { useState } from 'react';
import { SourceCard } from './SourceCard';
import { ConfidenceMeter } from './ConfidenceMeter';
import { RegenerateButton } from './RegenerateButton';

interface ChatBubbleProps {
  message: Message;
  isStreaming?: boolean;
  onRegenerate?: (strategy: 'vector' | 'graph' | 'hybrid') => void;
}

export function ChatBubble({ message, isStreaming = false, onRegenerate }: ChatBubbleProps) {
  const [showCitations, setShowCitations] = useState(false);
  const [showChunks, setShowChunks] = useState(false);
  const [showEntities, setShowEntities] = useState(false);
  const [showPaths, setShowPaths] = useState(false);
  const [copied, setCopied] = useState(false);

  const isUser = message.role === 'user';
  const citations = message.meta?.citations || [];
  const chunks = message.meta?.chunks || [];
  const entities = message.meta?.entities || [];
  const paths = message.meta?.paths || [];
  const confidence = message.meta?.confidence;
  const strategy = message.meta?.strategy || 'hybrid';
  
  // Calculate hallucination risk (low confidence = high risk)
  const hallucinationRisk = confidence !== undefined ? (1 - confidence) : undefined;
  const isHighRisk = hallucinationRisk !== undefined && hallucinationRisk > 0.3;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}
    >
      <div className={`max-w-3xl ${isUser ? 'order-2' : 'order-1'}`}>
        <Card
          className={`p-4 rounded-2xl shadow-soft ${
            isUser
              ? 'bg-primary text-primary-foreground'
              : 'bg-card border border-border'
          }`}
        >
          {/* Message content */}
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown
              components={{
                code({ node, className, children, ...props }: any) {
                  const match = /language-(\w+)/.exec(className || '');
                  const isInline = !match;
                  return !isInline && match ? (
                    <SyntaxHighlighter
                      style={vscDarkPlus as any}
                      language={match[1]}
                      PreTag="div"
                      {...props}
                    >
                      {String(children).replace(/\n$/, '')}
                    </SyntaxHighlighter>
                  ) : (
                    <code className={className} {...props}>
                      {children}
                    </code>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
            {isStreaming && (
              <motion.span
                animate={{ opacity: [1, 0.5, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="inline-block w-2 h-4 bg-current ml-1"
              />
            )}
          </div>

          {/* Citations */}
          {citations.length > 0 && (
            <div className="mt-4 pt-4 border-t border-border/50">
              <button
                onClick={() => setShowCitations(!showCitations)}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {showCitations ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
                <span>{citations.length} source{citations.length !== 1 ? 's' : ''}</span>
              </button>

              {showCitations && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mt-2 space-y-2"
                >
                  {citations.map((citation, index) => (
                    <SourceCard key={index} citation={citation} />
                  ))}
                </motion.div>
              )}
            </div>
          )}

          {/* Confidence Meter & Hallucination Risk */}
          {confidence !== undefined && (
            <div className="mt-4 pt-4 border-t border-border/50">
              <ConfidenceMeter confidence={confidence} size="sm" />
              {isHighRisk && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 flex items-center gap-2 p-2 rounded-lg bg-destructive/10 border border-destructive/20"
                >
                  <AlertTriangle className="h-4 w-4 text-destructive flex-shrink-0" />
                  <span className="text-xs text-destructive font-medium">
                    High hallucination risk - verify sources carefully
                  </span>
                </motion.div>
              )}
            </div>
          )}

          {/* Expandable Sections */}
          {!isUser && (
            <div className="mt-4 space-y-2">
              {/* Chunks */}
              {chunks.length > 0 && (
                <div className="border border-border rounded-lg overflow-hidden">
                  <button
                    onClick={() => setShowChunks(!showChunks)}
                    className="w-full flex items-center justify-between p-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Retrieved Chunks</span>
                      <Badge variant="outline" className="text-xs">
                        {chunks.length}
                      </Badge>
                    </div>
                    {showChunks ? (
                      <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                  </button>
                  <AnimatePresence>
                    {showChunks && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-border"
                      >
                        <div className="p-3 space-y-2 max-h-64 overflow-y-auto">
                          {chunks.map((chunk, idx) => (
                            <div
                              key={chunk.id || idx}
                              className="p-2 rounded bg-muted/50 text-sm"
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-xs text-muted-foreground">
                                  Chunk {chunk.chunk_index + 1}
                                </span>
                                {chunk.relevance_score !== undefined && (
                                  <Badge variant="outline" className="text-xs">
                                    {Math.round(chunk.relevance_score * 100)}%
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs line-clamp-3">{chunk.text}</p>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Entities */}
              {entities.length > 0 && (
                <div className="border border-border rounded-lg overflow-hidden">
                  <button
                    onClick={() => setShowEntities(!showEntities)}
                    className="w-full flex items-center justify-between p-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Network className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Entities Involved</span>
                      <Badge variant="outline" className="text-xs">
                        {entities.length}
                      </Badge>
                    </div>
                    {showEntities ? (
                      <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                  </button>
                  <AnimatePresence>
                    {showEntities && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-border"
                      >
                        <div className="p-3 space-y-2 max-h-64 overflow-y-auto">
                          {entities.map((entity, idx) => (
                            <div
                              key={entity.id || idx}
                              className="flex items-center justify-between p-2 rounded bg-muted/50"
                            >
                              <div>
                                <span className="text-sm font-medium">{entity.name}</span>
                                <span className="text-xs text-muted-foreground ml-2">
                                  ({entity.type})
                                </span>
                              </div>
                              {entity.relevance_score !== undefined && (
                                <Badge variant="outline" className="text-xs">
                                  {Math.round(entity.relevance_score * 100)}%
                                </Badge>
                              )}
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Graph Paths */}
              {paths.length > 0 && (
                <div className="border border-border rounded-lg overflow-hidden">
                  <button
                    onClick={() => setShowPaths(!showPaths)}
                    className="w-full flex items-center justify-between p-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <GitBranch className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Graph Paths Used</span>
                      <Badge variant="outline" className="text-xs">
                        {paths.length}
                      </Badge>
                    </div>
                    {showPaths ? (
                      <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                  </button>
                  <AnimatePresence>
                    {showPaths && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-border"
                      >
                        <div className="p-3 space-y-2 max-h-64 overflow-y-auto">
                          {paths.map((path, idx) => (
                            <div
                              key={idx}
                              className="p-2 rounded bg-muted/50 text-sm"
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-xs text-muted-foreground">
                                  Path {idx + 1}
                                </span>
                                {path.relevance_score !== undefined && (
                                  <Badge variant="outline" className="text-xs">
                                    {Math.round(path.relevance_score * 100)}%
                                  </Badge>
                                )}
                              </div>
                              <div className="text-xs">
                                {path.nodes.map((node, i) => (
                                  <span key={node.id || i}>
                                    {node.name}
                                    {i < path.nodes.length - 1 && (
                                      <span className="text-muted-foreground mx-1">→</span>
                                    )}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          )}

          {/* Metadata */}
          {message.meta && (
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              {strategy && (
                <Badge variant="outline" className="text-xs">
                  Strategy: {strategy}
                </Badge>
              )}
              {message.tokens && (
                <Badge variant="outline" className="text-xs">
                  {message.tokens} tokens
                </Badge>
              )}
              {message.meta.timing && (
                <Badge variant="outline" className="text-xs">
                  {Math.round(message.meta.timing.total_ms)}ms
                </Badge>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-2 opacity-0 hover:opacity-100 transition-opacity group">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopy}
                className="h-7 text-xs"
              >
                <Copy className="h-3 w-3 mr-1" />
                {copied ? 'Copied!' : 'Copy'}
              </Button>
              <Button variant="ghost" size="sm" className="h-7 text-xs">
                <Pin className="h-3 w-3 mr-1" />
                Pin
              </Button>
            </div>
            {!isUser && onRegenerate && (
              <RegenerateButton
                onRegenerate={onRegenerate}
                currentStrategy={strategy}
                disabled={isStreaming}
              />
            )}
          </div>
        </Card>

        {/* Timestamp */}
        {message.created_at && (
          <div className={`text-xs text-muted-foreground mt-1 ${isUser ? 'text-right' : 'text-left'}`}>
            {new Date(message.created_at).toLocaleTimeString()}
          </div>
        )}
      </div>
    </motion.div>
  );
}

