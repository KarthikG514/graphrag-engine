// Query Forensics & Audit Trail
// Full query replay, decision tree visualization, audit logs

import { useState, useMemo } from 'react';
import { useHistory } from '../store/useHistory';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import {
  Search,
  Download,
  FileText,
  GitBranch,
  Clock,
  Database,
  Brain,
  Zap,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { formatTime } from '../lib/utils';

export function QueryForensics() {
  const { items: historyItems } = useHistory();
  const [selectedQueryId, setSelectedQueryId] = useState<string | null>(
    historyItems[0]?.id || null
  );
  const [exportFormat, setExportFormat] = useState<'json' | 'pdf'>('json');

  const selectedQuery = useMemo(
    () => historyItems.find((item) => item.id === selectedQueryId),
    [historyItems, selectedQueryId]
  );

  // Build decision tree
  const decisionTree = useMemo(() => {
    if (!selectedQuery) return null;

    return {
      root: {
        type: 'query',
        label: selectedQuery.query,
        timestamp: selectedQuery.timestamp,
      },
      retrieval: {
        type: 'retrieval',
        strategy: selectedQuery.response.strategy,
        chunks: selectedQuery.response.chunks?.length || 0,
        entities: selectedQuery.response.entities?.length || 0,
        duration: selectedQuery.response.retrieval_time_ms,
      },
      reasoning: {
        type: 'reasoning',
        confidence: selectedQuery.response.answer.confidence,
        duration: selectedQuery.response.reasoning_time_ms,
        tokens: 890, // Mock
      },
      output: {
        type: 'output',
        answer: selectedQuery.response.answer.answer_text,
        citations: selectedQuery.response.answer.citations?.length || 0,
      },
    };
  }, [selectedQuery]);

  const handleExport = () => {
    if (!selectedQuery) return;

    if (exportFormat === 'json') {
      const data = {
        query: selectedQuery.query,
        timestamp: selectedQuery.timestamp,
        response: selectedQuery.response,
        decisionTree,
        auditTrail: {
          input: selectedQuery.query,
          retrieval: {
            strategy: selectedQuery.response.strategy,
            chunks: selectedQuery.response.chunks,
            entities: selectedQuery.response.entities,
            paths: selectedQuery.response.paths,
          },
          reasoning: {
            confidence: selectedQuery.response.answer.confidence,
            timing: {
              retrieval: selectedQuery.response.retrieval_time_ms,
              reasoning: selectedQuery.response.reasoning_time_ms,
              total: selectedQuery.response.total_time_ms,
            },
          },
          output: {
            answer: selectedQuery.response.answer.answer_text,
            citations: selectedQuery.response.answer.citations,
          },
        },
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `query-forensics-${selectedQuery.id}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } else {
      // PDF export would require a library like jsPDF
      alert('PDF export coming soon');
    }
  };

  const tokenCost = useMemo(() => {
    if (!selectedQuery) return { input: 0, output: 0, total: 0 };
    // Mock calculation
    const inputTokens = Math.ceil(selectedQuery.query.length / 4);
    const outputTokens = Math.ceil(selectedQuery.response.answer.answer_text.length / 4);
    return {
      input: inputTokens,
      output: outputTokens,
      total: inputTokens + outputTokens,
    };
  }, [selectedQuery]);

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Query Forensics & Audit Trail</h1>
          <p className="text-sm text-muted-foreground">
            Full query replay, decision tree visualization, and exportable audit logs
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={exportFormat} onValueChange={(v) => setExportFormat(v as 'json' | 'pdf')}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="json">JSON</SelectItem>
              <SelectItem value="pdf">PDF</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleExport} disabled={!selectedQuery}>
            <Download className="h-4 w-4 mr-2" />
            Export Audit Log
          </Button>
        </div>
      </div>

      {/* Query Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Select Query for Forensics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Select
              value={selectedQueryId || ''}
              onValueChange={setSelectedQueryId}
            >
              <SelectTrigger className="pl-9">
                <SelectValue placeholder="Select a query..." />
              </SelectTrigger>
              <SelectContent>
                {historyItems.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    <div className="flex items-center justify-between w-full">
                      <span className="truncate max-w-md">{item.query}</span>
                      <Badge variant="outline" className="ml-2">
                        {new Date(item.timestamp).toLocaleDateString()}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {selectedQuery && decisionTree && (
        <>
          {/* Decision Tree Visualization */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="h-5 w-5" />
                Decision Tree
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Root - Query */}
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="border-2 border-primary rounded-lg p-4 bg-primary/5"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <Search className="h-5 w-5 text-primary" />
                    <div className="font-semibold">Input Query</div>
                  </div>
                  <div className="text-sm text-muted-foreground mb-2">
                    {decisionTree.root.label}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(decisionTree.root.timestamp).toLocaleString()}
                  </div>
                </motion.div>

                {/* Arrow */}
                <div className="flex justify-center">
                  <div className="h-8 w-0.5 bg-border" />
                </div>

                {/* Retrieval Stage */}
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="border rounded-lg p-4 bg-card"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <Database className="h-5 w-5 text-primary" />
                    <div className="font-semibold">Retrieval Stage</div>
                    <Badge variant="outline">{decisionTree.retrieval.strategy}</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Chunks</div>
                      <div className="font-semibold">{decisionTree.retrieval.chunks}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Entities</div>
                      <div className="font-semibold">{decisionTree.retrieval.entities}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Duration</div>
                      <div className="font-semibold">{formatTime(decisionTree.retrieval.duration)}</div>
                    </div>
                  </div>
                </motion.div>

                {/* Arrow */}
                <div className="flex justify-center">
                  <div className="h-8 w-0.5 bg-border" />
                </div>

                {/* Reasoning Stage */}
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="border rounded-lg p-4 bg-card"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <Brain className="h-5 w-5 text-primary" />
                    <div className="font-semibold">Reasoning Stage</div>
                    <Badge
                      variant={
                        decisionTree.reasoning.confidence > 0.75
                          ? 'default'
                          : decisionTree.reasoning.confidence > 0.5
                          ? 'secondary'
                          : 'destructive'
                      }
                    >
                      {Math.round(decisionTree.reasoning.confidence * 100)}% confidence
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Duration</div>
                      <div className="font-semibold">{formatTime(decisionTree.reasoning.duration)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Tokens</div>
                      <div className="font-semibold">{decisionTree.reasoning.tokens}</div>
                    </div>
                  </div>
                </motion.div>

                {/* Arrow */}
                <div className="flex justify-center">
                  <div className="h-8 w-0.5 bg-border" />
                </div>

                {/* Output Stage */}
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="border-2 border-success rounded-lg p-4 bg-success/5"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <CheckCircle2 className="h-5 w-5 text-success" />
                    <div className="font-semibold">Output</div>
                    <Badge variant="outline">{decisionTree.output.citations} citations</Badge>
                  </div>
                  <div className="text-sm text-muted-foreground line-clamp-3">
                    {decisionTree.output.answer}
                  </div>
                </motion.div>
              </div>
            </CardContent>
          </Card>

          {/* Cost & Latency Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5" />
                  Token Cost Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Input Tokens</span>
                    <span className="font-semibold">{tokenCost.input.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Output Tokens</span>
                    <span className="font-semibold">{tokenCost.output.toLocaleString()}</span>
                  </div>
                  <div className="border-t pt-3 flex items-center justify-between">
                    <span className="font-medium">Total Tokens</span>
                    <span className="font-bold text-lg">{tokenCost.total.toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Latency Root-Cause Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-muted-foreground">Retrieval</span>
                      <span className="font-semibold">
                        {formatTime(selectedQuery.response.retrieval_time_ms)}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full"
                        style={{
                          width: `${
                            (selectedQuery.response.retrieval_time_ms /
                              selectedQuery.response.total_time_ms) *
                            100
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-muted-foreground">Reasoning</span>
                      <span className="font-semibold">
                        {formatTime(selectedQuery.response.reasoning_time_ms)}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full"
                        style={{
                          width: `${
                            (selectedQuery.response.reasoning_time_ms /
                              selectedQuery.response.total_time_ms) *
                            100
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="border-t pt-3 flex items-center justify-between">
                    <span className="font-medium">Total Latency</span>
                    <span className="font-bold text-lg">
                      {formatTime(selectedQuery.response.total_time_ms)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

