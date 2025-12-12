import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QueryInput } from '../components/QueryInput';
import { ChatBubble } from '../components/ChatBubble';
import { ChunkCard } from '../components/ChunkCard';
import { EntityCard } from '../components/EntityCard';
import { ReasoningTimeline } from '../components/ReasoningTimeline';
import { MarkdownRenderer } from '../utils/markdown';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { ChatSkeleton } from '../components/LoadingSkeleton';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { useHistory } from '../store/useHistory';
import { useSettings } from '../store/useSettings';
import { useGraphCache } from '../store/useGraphCache';
import { queryApi, type QueryResponse } from '../api/query';
import { Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { formatTime, formatConfidence } from '../utils/formatting';

export function Home() {
  const { addItem } = useHistory();
  const { topK, graphDepth } = useSettings();
  const { cacheChunks, cacheEntities, cachePaths } = useGraphCache();
  
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState<QueryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showChunks, setShowChunks] = useState(true);
  const [showEntities, setShowEntities] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [response]);

  const handleQuery = async (queryText: string) => {
    setQuery(queryText);
    setError(null);
    setIsLoading(true);
    setResponse(null);

    try {
      const result = await queryApi.query({
        query: queryText,
        top_k: topK,
        use_graph: true,
        use_vector: true,
        max_hops: graphDepth,
      });

      setResponse(result);
      
      // Cache results
      if (result.chunks) cacheChunks(queryText, result.chunks);
      if (result.entities) cacheEntities(queryText, result.entities);
      if (result.paths) cachePaths(queryText, result.paths);
      
      // Add to history
      addItem({
        id: Date.now().toString(),
        query: queryText,
        response: result,
        timestamp: new Date().toISOString(),
        useGraph: true,
        useVector: true,
      });
    } catch (err: any) {
      setError(err.message || 'Failed to process query');
      setResponse(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-full">
      {/* Main chat area */}
      <div className="flex-1 flex flex-col">
        {/* Messages area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!query && !response && (
            <EmptyState
              icon={Sparkles}
              title="Welcome to GraphRAG Engine"
              description="Ask questions to explore your knowledge graph and get intelligent answers powered by hybrid RAG."
            />
          )}

          <AnimatePresence>
            {query && (
              <ChatBubble message={query} isUser />
            )}
            
            {isLoading && (
              <div className="space-y-2">
                <ChatSkeleton />
                <ChatSkeleton />
              </div>
            )}
            
            {error && (
              <ErrorState
                message={error}
                onRetry={() => query && handleQuery(query)}
              />
            )}
            
            {response && (
              <>
                <div className="space-y-4">
                  {/* Answer */}
                  <Card>
                    <CardContent className="p-6">
                      <MarkdownRenderer content={response.answer.answer_text} />
                    </CardContent>
                  </Card>

                  {/* Metrics */}
                  <div className="flex gap-2 flex-wrap">
                    <Badge variant="secondary">
                      Total: {formatTime(response.total_time_ms)}
                    </Badge>
                    <Badge variant="secondary">
                      Retrieval: {formatTime(response.retrieval_time_ms)}
                    </Badge>
                    <Badge variant="secondary">
                      Reasoning: {formatTime(response.reasoning_time_ms)}
                    </Badge>
                    <Badge variant="default">
                      Confidence: {formatConfidence(response.answer.confidence)}
                    </Badge>
                  </div>

                  {/* Chunks section */}
                  {response.chunks && response.chunks.length > 0 && (
                    <Card>
                      <CardHeader
                        className="cursor-pointer"
                        onClick={() => setShowChunks(!showChunks)}
                      >
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">
                            Retrieved Chunks ({response.chunks.length})
                          </CardTitle>
                          {showChunks ? (
                            <ChevronUp className="h-5 w-5" />
                          ) : (
                            <ChevronDown className="h-5 w-5" />
                          )}
                        </div>
                      </CardHeader>
                      <AnimatePresence>
                        {showChunks && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                          >
                            <CardContent className="space-y-2">
                              {response.chunks.map((chunk, index) => (
                                <ChunkCard
                                  key={chunk.id}
                                  chunk={chunk}
                                  index={index}
                                  type="vector"
                                  query={query}
                                />
                              ))}
                            </CardContent>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </Card>
                  )}

                  {/* Reasoning Timeline */}
                  <ReasoningTimeline
                    paths={response.paths}
                    reasoningTrace={response.answer.reasoning_trace}
                  />
                </div>
              </>
            )}
          </AnimatePresence>

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <QueryInput onSubmit={handleQuery} isLoading={isLoading} />
      </div>

      {/* Side panel for entities */}
      {response?.entities && response.entities.length > 0 && (
        <motion.div
          initial={{ x: 300, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="w-80 border-l border-border bg-card p-4 overflow-y-auto"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Entities ({response.entities.length})</h3>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowEntities(!showEntities)}
            >
              {showEntities ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
          </div>
          <AnimatePresence>
            {showEntities && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-2"
              >
                {response.entities.map((entity, index) => (
                  <EntityCard key={entity.id} entity={entity} index={index} />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}

