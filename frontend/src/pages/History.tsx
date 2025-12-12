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
import { Trash2, Play, Download, Upload, History as HistoryIcon } from 'lucide-react';

export function History() {
  const navigate = useNavigate();
  const { items, removeItem, clearHistory } = useHistory();
  const { topK, graphDepth } = useSettings();
  const [loadingId, setLoadingId] = useState<string | null>(null);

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

  return (
    <div className="h-full flex flex-col p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold mb-2">Query History</h1>
          <p className="text-sm text-muted-foreground">
            View and manage your query history
          </p>
        </div>
        <div className="flex gap-2">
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
                  <Card>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-base mb-2">{item.query}</CardTitle>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="secondary">
                              {formatRelativeTime(typeof item.timestamp === 'string' ? item.timestamp : item.timestamp.toISOString())}
                            </Badge>
                            <Badge variant="outline">
                              Confidence: {formatConfidence(item.response.answer.confidence)}
                            </Badge>
                            <Badge variant="outline">
                              {formatTime(item.response.total_time_ms)}
                            </Badge>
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
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleReRun(item.query, item.id)}
                            disabled={loadingId === item.id}
                          >
                            <Play className="h-4 w-4 mr-2" />
                            {loadingId === item.id ? 'Loading...' : 'Re-run'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeItem(item.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {item.response.answer.answer_text}
                      </p>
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

