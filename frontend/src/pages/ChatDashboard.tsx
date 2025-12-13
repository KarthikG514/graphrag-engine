// Premium Chat Dashboard with streaming, trace, and graph visualization

import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import type { Message, StreamFrame, TraceStage, GraphNode, GraphEdge, Citation } from '../types';
import { ChatView } from '../components/Chat/ChatView';
import { queryApi } from '../api/query';
import { TracePanel } from '../components/Trace/TracePanel';
import { GraphView } from '../components/Graph/GraphView';
import { chatApi } from '../api/chat';
import { StreamingClient } from '../api/streaming';
import type { NetworkStatus } from '../types';
import { Button } from '../components/ui/button';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { documentApi } from '../api/datasets';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';

interface ChatDashboardProps {
  conversationId?: string;
}

interface OutletContext {
  networkStatus?: NetworkStatus;
  setNetworkStatus?: (status: NetworkStatus) => void;
}

export function ChatDashboard({ conversationId }: ChatDashboardProps) {
  const outletContext = useOutletContext<OutletContext>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>(
    outletContext?.networkStatus || 'offline'
  );
  const [showTracePanel, setShowTracePanel] = useState(true);
  const [showGraphPanel, setShowGraphPanel] = useState(false);
  const [currentTrace, setCurrentTrace] = useState<{ stages: TraceStage[]; nodes?: GraphNode[]; edges?: GraphEdge[] } | null>(null);
  const [currentTiming, setCurrentTiming] = useState<{ total_ms: number; retrieval_ms: number; reasoning_ms: number } | null>(null);
  const [currentConfidence, setCurrentConfidence] = useState<number | undefined>();
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [streamingContent, setStreamingContent] = useState('');
  const streamingClientRef = useRef<StreamingClient | null>(null);

  // Load conversation if ID provided
  const { data: conversation } = useQuery({
    queryKey: ['conversation', conversationId],
    queryFn: () => conversationId ? chatApi.getConversation(conversationId) : null,
    enabled: !!conversationId,
  });

  useEffect(() => {
    if (conversation?.messages) {
      setMessages(conversation.messages);
    }
  }, [conversation]);

  const handleSendMessage = useCallback(async (content: string) => {
    // Add user message
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMessage]);

    // Create assistant message placeholder
    const assistantMessageId = `assistant-${Date.now()}`;
    const assistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, assistantMessage]);

    setIsStreaming(true);
    setStreamingContent('');

    try {
      // Try streaming first
      const client = new StreamingClient();
      streamingClientRef.current = client;

      let accumulatedContent = '';
      let timingData: any = null;
      let confidence: number | undefined;

      client.onStream((frame: StreamFrame) => {
        if (frame.type === 'token' && frame.data) {
          accumulatedContent += frame.data;
          setStreamingContent(accumulatedContent);
        } else if (frame.type === 'meta' && frame.meta) {
          if (frame.meta.trace) {
            setCurrentTrace(frame.meta.trace);
          }
          if (frame.meta.timing) {
            timingData = frame.meta.timing;
            setCurrentTiming(frame.meta.timing);
          }
          if (frame.meta.confidence !== undefined) {
            confidence = frame.meta.confidence;
            setCurrentConfidence(confidence);
          }
        } else if (frame.type === 'done') {
          setIsStreaming(false);
          
          // Update assistant message with final content
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMessageId
                ? {
                    ...msg,
                    content: accumulatedContent,
                    meta: {
                      confidence,
                      citations: frame.meta?.citations,
                      trace_id: frame.meta?.trace?.stages?.[0]?.name,
                      timing: timingData,
                    },
                  }
                : msg
            )
          );
          setStreamingContent('');
          client.disconnect();
        } else if (frame.type === 'error') {
          setIsStreaming(false);
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMessageId
                ? { ...msg, content: `Error: ${frame.data || 'Unknown error'}` }
                : msg
            )
          );
          client.disconnect();
        }
      });

      client.onStatus((status) => {
        setNetworkStatus(status);
        outletContext?.setNetworkStatus?.(status);
      });

      // Fallback to existing query API (non-streaming for now)
      // TODO: Implement WebSocket streaming when backend supports it
      const response = await queryApi.query({
        query: content,
        top_k: 5,
        use_graph: true,
        use_vector: true,
        max_hops: 3,
      });

      // Convert QueryResponse to Message format
      const assistantMessageFinal: Message = {
        id: assistantMessageId,
        role: 'assistant',
        content: response.answer.answer_text,
        created_at: new Date().toISOString(),
        meta: {
          confidence: response.answer.confidence,
          citations: response.answer.citations,
          timing: {
            total_ms: response.total_time_ms,
            retrieval_ms: response.retrieval_time_ms,
            reasoning_ms: response.reasoning_time_ms,
          },
        },
      };

      setIsStreaming(false);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId ? assistantMessageFinal : msg
        )
      );

      // Extract trace data from response
      if (response.paths && response.paths.length > 0) {
        const stages: TraceStage[] = [
          {
            name: 'Intent Identification',
            duration_ms: 0,
            items: [],
            status: 'completed',
          },
          {
            name: 'Vector Retrieval',
            duration_ms: response.retrieval_time_ms,
            items: (response.chunks || []).map((chunk) => ({
              id: chunk.id,
              score: chunk.score || 0.8,
              source_doc_id: chunk.doc_id,
              excerpt: chunk.text.substring(0, 200),
            })),
            status: 'completed',
          },
          {
            name: 'Graph Expansion',
            duration_ms: 0,
            items: (response.entities || []).map((entity) => ({
              id: entity.id,
              score: 0.7,
              node: {
                id: entity.id,
                label: entity.name,
                type: entity.type,
              },
            })),
            status: 'completed',
          },
          {
            name: 'Answer Synthesis',
            duration_ms: response.reasoning_time_ms,
            items: [],
            status: 'completed',
          },
        ];

        setCurrentTrace({ stages });

        // Convert entities and paths to graph nodes/edges
        const nodes: GraphNode[] = (response.entities || []).map((entity) => ({
          id: entity.id,
          label: entity.name,
          type: entity.type,
        }));

        const edges: GraphEdge[] = (response.paths || []).flatMap((path) =>
          (path.relationships || []).map((rel, idx) => ({
            id: `${path.nodes[0]?.id || ''}-${rel.start}-${rel.end}-${idx}`,
            source: rel.start,
            target: rel.end,
            type: rel.type,
          }))
        );

        setCurrentTrace((prev) => ({
          stages: prev?.stages || stages,
          nodes,
          edges,
        }));
      }

      setCurrentTiming({
        total_ms: response.total_time_ms,
        retrieval_ms: response.retrieval_time_ms,
        reasoning_ms: response.reasoning_time_ms,
      });
      setCurrentConfidence(response.answer.confidence);
    } catch (error: any) {
      setIsStreaming(false);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId
            ? { ...msg, content: `Error: ${error.message || 'Failed to get response'}` }
            : msg
        )
      );
    }
  }, [messages, conversationId]);

  const handleStopStream = useCallback(() => {
    if (streamingClientRef.current) {
      streamingClientRef.current.stop();
      setIsStreaming(false);
    }
  }, []);

  // Update streaming content in real-time
  useEffect(() => {
    if (isStreaming && streamingContent) {
      setMessages((prev) => {
        const lastMessage = prev[prev.length - 1];
        if (lastMessage && lastMessage.role === 'assistant') {
          return prev.map((msg) =>
            msg.id === lastMessage.id ? { ...msg, content: streamingContent } : msg
          );
        }
        return prev;
      });
    }
  }, [streamingContent, isStreaming]);

  // Extract graph nodes and edges from trace
  const graphNodes: GraphNode[] = currentTrace?.nodes || [];
  const graphEdges: GraphEdge[] = currentTrace?.edges || [];

  const handleDocumentPreview = async (citation: Citation) => {
    try {
      const doc = await documentApi.getDocument(citation.doc_id);
      setSelectedCitation({ ...citation, title: doc.title, excerpt: doc.content });
    } catch (error) {
      setSelectedCitation(citation);
    }
  };

  // Keyboard shortcuts
  useKeyboardShortcuts({
    'escape': () => {
      setSelectedCitation(null);
      setShowTracePanel(false);
      setShowGraphPanel(false);
    },
  });

  return (
    <div className="flex h-full relative">
      {/* Main chat area */}
      <div className={`flex-1 flex flex-col transition-all duration-300 ${showTracePanel || showGraphPanel ? 'mr-80' : ''}`}>
        <ChatView
          conversationId={conversationId}
          messages={messages}
          onSendMessage={handleSendMessage}
          isStreaming={isStreaming}
          onStopStream={handleStopStream}
          networkStatus={networkStatus}
        />
      </div>

      {/* Right rail - Trace & Graph panels */}
      <AnimatePresence>
        {(showTracePanel || showGraphPanel) && (
          <motion.div
            initial={{ x: 400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 400, opacity: 0 }}
            className="absolute right-0 top-0 bottom-0 w-80 border-l border-border bg-card flex flex-col z-20 shadow-lg"
          >
            {/* Panel tabs */}
            <div className="flex border-b border-border">
              <button
                onClick={() => {
                  setShowTracePanel(true);
                  setShowGraphPanel(false);
                }}
                className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
                  showTracePanel
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:bg-muted'
                }`}
              >
                Trace
              </button>
              <button
                onClick={() => {
                  setShowTracePanel(false);
                  setShowGraphPanel(true);
                }}
                className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
                  showGraphPanel
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:bg-muted'
                }`}
              >
                Graph
              </button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setShowTracePanel(false);
                  setShowGraphPanel(false);
                }}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Panel content */}
            <div className="flex-1 overflow-hidden">
              {showTracePanel && (
                <TracePanel
                  trace={currentTrace || undefined}
                  timing={currentTiming || undefined}
                  confidence={currentConfidence}
                />
              )}
              {showGraphPanel && (
                <div className="h-full p-4">
                  {graphNodes.length > 0 ? (
                    <GraphView
                      nodes={graphNodes}
                      edges={graphEdges}
                      onNodeClick={(node) => {
                        // Handle node click
                        console.log('Node clicked:', node);
                      }}
                      onDocumentPreview={handleDocumentPreview}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      No graph data available
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle buttons when panels are hidden */}
      {!showTracePanel && !showGraphPanel && (
        <div className="absolute bottom-4 right-4 z-10 flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowTracePanel(true)}
            className="shadow-lg"
          >
            Show Trace
          </Button>
          {graphNodes.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowGraphPanel(true)}
              className="shadow-lg"
            >
              Show Graph
            </Button>
          )}
        </div>
      )}

      {/* Document Preview Modal */}
      <AnimatePresence>
        {selectedCitation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedCitation(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card border border-border rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-border flex items-center justify-between">
                <h2 className="text-xl font-semibold">{selectedCitation.title || 'Document Preview'}</h2>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedCitation(null)}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  {selectedCitation.excerpt && (
                    <div className="bg-muted p-4 rounded-lg mb-4">
                      <p className="text-sm">{selectedCitation.excerpt}</p>
                    </div>
                  )}
                  <div className="text-sm text-muted-foreground">
                    <p>Document ID: {selectedCitation.doc_id}</p>
                    <p>Chunk ID: {selectedCitation.chunk_id}</p>
                    {selectedCitation.score !== undefined && (
                      <p>Relevance Score: {Math.round(selectedCitation.score * 100)}%</p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

