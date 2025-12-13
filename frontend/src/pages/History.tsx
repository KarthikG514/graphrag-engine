// History Page - Auditing & Reproducibility
// Purpose: Past queries, strategy used, confidence score, re-execute query, compare answers

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { EmptyState } from '../components/EmptyState';
import { useHistory } from '../store/useHistory';
import { useSettings } from '../store/useSettings';
import { queryApi } from '../api/query';
import { formatRelativeTime, formatConfidence, formatTime } from '../utils/formatting';
import { Trash2, Play, Download, Upload, History as HistoryIcon, GitCompare, Eye, RefreshCw } from 'lucide-react';
import type { HistoryEntry } from '../types';

export function History() {
  const navigate = useNavigate();
  const { items, removeItem, clearHistory } = useHistory();
  const { topK, graphDepth } = useSettings();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [comparing, setComparing] = useState(false);

  const handleReRun = async (query: string, id: string) => {
    setLoadingId(id);
    try {
      const response = await queryApi.query({
        query,
        top_k: topK,
        use_graph: true,
        use_vector: true,
        max_hops: graphDepth,
      });
      
      // Navigate to home with the response
      navigate('/', { state: { query, response } });
    } catch (err) {
      console.error('Failed to re-run query:', err);
    } finally {
      setLoadingId(null);
    }
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(items, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `graphrag-history-${new Date().toISOString()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const imported = JSON.parse(event.target?.result as string);
            imported.forEach((item: any) => {
              useHistory.getState().addItem(item);
            });
            alert('History imported successfully!');
          } catch (err) {
            alert('Failed to import history file');
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  const handleCompare = () => {
    if (selectedItems.size === 2) {
      setComparing(true);
      // Navigate to comparison view
      const selected = Array.from(selectedItems);
      navigate(`/app/history/compare?ids=${selected.join(',')}`);
    }
  };

  const toggleSelection = (id: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      if (newSelected.size < 2) {
        newSelected.add(id);
      }
    }
    setSelectedItems(newSelected);
  };

  const handleViewTrace = (itemId: string) => {
    navigate(`/app/trace?trace_id=${itemId}`);
  };

  return (
    <div className="h-full flex flex-col p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">History</h1>
          <p className="text-sm text-muted-foreground">
            Auditing & reproducibility - View past queries, compare answers, re-execute queries
          </p>
        </div>
        <div className="flex gap-2">
          {selectedItems.size === 2 && (
            <Button variant="default" onClick={handleCompare}>
              <GitCompare className="h-4 w-4 mr-2" />
              Compare ({selectedItems.size})
            </Button>
          )}
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button variant="outline" onClick={handleImport}>
            <Upload className="h-4 w-4 mr-2" />
            Import
          </Button>
          {items.length > 0 && (
            <Button variant="destructive" onClick={clearHistory}>
              <Trash2 className="h-4 w-4 mr-2" />
              Clear All
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <EmptyState
            icon={HistoryIcon}
            title="No Query History"
            description="Your query history will appear here after you run some queries."
          />
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {items.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <Card
                    className={`cursor-pointer transition-all ${
                      selectedItems.has(item.id)
                        ? 'ring-2 ring-primary border-primary'
                        : 'hover:border-primary/50'
                    }`}
                    onClick={() => toggleSelection(item.id)}
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-start gap-2 mb-2">
                            <input
                              type="checkbox"
                              checked={selectedItems.has(item.id)}
                              onChange={() => toggleSelection(item.id)}
                              onClick={(e) => e.stopPropagation()}
                              className="mt-1"
                            />
                            <CardTitle className="text-base flex-1">{item.query}</CardTitle>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="secondary">
                              {formatRelativeTime(
                                typeof item.timestamp === 'string'
                                  ? item.timestamp
                                  : item.timestamp.toISOString()
                              )}
                            </Badge>
                            <Badge
                              variant={
                                item.response.answer.confidence > 0.75
                                  ? 'default'
                                  : item.response.answer.confidence > 0.5
                                  ? 'secondary'
                                  : 'destructive'
                              }
                            >
                              {formatConfidence(item.response.answer.confidence)} confidence
                            </Badge>
                            <Badge variant="outline">
                              Strategy: {item.response.strategy || 'hybrid'}
                            </Badge>
                            <Badge variant="outline">{formatTime(item.response.total_time_ms)}</Badge>
                            {item.response.chunks && (
                              <Badge variant="outline">
                                {item.response.chunks.length} chunks
                              </Badge>
                            )}
                            {item.response.entities && (
                              <Badge variant="outline">
                                {item.response.entities.length} entities
                              </Badge>
                            )}
                            {item.response.paths && (
                              <Badge variant="outline">{item.response.paths.length} paths</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewTrace(item.id);
                            }}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            Trace
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReRun(item.query, item.id);
                            }}
                            disabled={loadingId === item.id}
                          >
                            {loadingId === item.id ? (
                              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                              <Play className="h-4 w-4 mr-2" />
                            )}
                            {loadingId === item.id ? 'Re-running...' : 'Re-run'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeItem(item.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground line-clamp-3 mb-3">
                        {item.response.answer.answer_text}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>
                          Retrieval: {formatTime(item.response.retrieval_time_ms)} • Reasoning:{' '}
                          {formatTime(item.response.reasoning_time_ms)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

