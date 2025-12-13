// Documents Page - Corpus Management
// Purpose: Document list, chunk breakdown, embedding status, token count, graph coverage

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { DocumentCard } from '../components/DocumentCard';
import { EmptyState } from '../components/EmptyState';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { useHistory } from '../store/useHistory';
import { documentApi } from '../api/datasets';
import { Database } from 'lucide-react';
import { Search, FileText, Database, CheckCircle2, Clock, AlertCircle, Upload, Download } from 'lucide-react';
import type { Document } from '../types';

export function Documents() {
  const { items } = useHistory();
  const [searchQuery, setSearchQuery] = useState('');

  // Extract all documents and chunks from history
  const documents = useMemo(() => {
    const docMap = new Map<string, Array<{
      id: string;
      text: string;
      chunk_index: number;
      metadata?: Record<string, any>;
    }>>();

    items.forEach((item) => {
      item.response.chunks?.forEach((chunk) => {
        if (!docMap.has(chunk.doc_id)) {
          docMap.set(chunk.doc_id, []);
        }
        docMap.get(chunk.doc_id)!.push({
          id: chunk.id,
          text: chunk.text,
          chunk_index: chunk.chunk_index,
          metadata: chunk.metadata,
        });
      });
    });

    return Array.from(docMap.entries()).map(([docId, chunks]) => ({
      docId,
      chunks: chunks.sort((a, b) => a.chunk_index - b.chunk_index),
    }));
  }, [items]);

  const filteredDocuments = useMemo(() => {
    if (!searchQuery.trim()) return documents;

    const query = searchQuery.toLowerCase();
    return documents.filter((doc) =>
      doc.docId.toLowerCase().includes(query) ||
      doc.chunks.some((chunk) => chunk.text.toLowerCase().includes(query))
    );
  }, [documents, searchQuery]);

  // Fetch all documents
  const { data: allDocuments, isLoading } = useQuery<Document[]>({
    queryKey: ['documents'],
    queryFn: async () => {
      // TODO: Replace with actual API call
      return documentApi.listDocuments().catch(() => []);
    },
  });

  // Calculate statistics
  const stats = useMemo(() => {
    const totalDocs = allDocuments?.length || 0;
    const embeddedDocs = allDocuments?.filter((d) => d.embedding_status === 'embedded').length || 0;
    const totalChunks = allDocuments?.reduce((sum, doc) => sum + (doc.chunks?.length || 0), 0) || 0;
    const totalTokens = allDocuments?.reduce((sum, doc) => sum + (doc.token_count || 0), 0) || 0;
    const avgGraphCoverage = allDocuments?.length
      ? allDocuments.reduce((sum, doc) => sum + (doc.graph_coverage || 0), 0) / allDocuments.length
      : 0;

    return {
      totalDocs,
      embeddedDocs,
      totalChunks,
      totalTokens,
      avgGraphCoverage,
    };
  }, [allDocuments]);

  // Combine with history documents
  const combinedDocuments = useMemo(() => {
    const historyDocs = documents.map((doc) => ({
      id: doc.docId,
      title: `Document ${doc.docId}`,
      content: doc.chunks.map((c) => c.text).join('\n\n'),
      chunks: doc.chunks.map((c) => ({
        id: c.id,
        text: c.text,
        order: c.chunk_index,
      })),
      graph_coverage: 0.75, // Mock
      embedding_status: 'embedded' as const,
      token_count: doc.chunks.reduce((sum, c) => sum + Math.ceil(c.text.length / 4), 0),
    }));

    return [...(allDocuments || []), ...historyDocs];
  }, [allDocuments, documents]);

  const filteredCombined = useMemo(() => {
    if (!searchQuery.trim()) return combinedDocuments;

    const query = searchQuery.toLowerCase();
    return combinedDocuments.filter(
      (doc) =>
        doc.title.toLowerCase().includes(query) ||
        doc.content.toLowerCase().includes(query) ||
        doc.chunks?.some((chunk) => chunk.text.toLowerCase().includes(query))
    );
  }, [combinedDocuments, searchQuery]);

  return (
    <div className="h-full flex flex-col p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Documents</h1>
          <p className="text-sm text-muted-foreground">
            Corpus management - View documents, chunks, embedding status, and graph coverage
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Upload className="h-4 w-4 mr-2" />
            Upload
          </Button>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <div className="text-sm text-muted-foreground">Total Documents</div>
          </div>
          <div className="text-2xl font-bold">{stats.totalDocs}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <div className="text-sm text-muted-foreground">Embedded</div>
          </div>
          <div className="text-2xl font-bold">{stats.embeddedDocs}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <Database className="h-4 w-4 text-muted-foreground" />
            <div className="text-sm text-muted-foreground">Total Chunks</div>
          </div>
          <div className="text-2xl font-bold">{stats.totalChunks}</div>
        </Card>
        <Card className="p-4">
          <div className="text-sm text-muted-foreground mb-1">Total Tokens</div>
          <div className="text-2xl font-bold">{stats.totalTokens.toLocaleString()}</div>
        </Card>
        <Card className="p-4">
          <div className="text-sm text-muted-foreground mb-1">Avg Graph Coverage</div>
          <div className="text-2xl font-bold">{Math.round(stats.avgGraphCoverage * 100)}%</div>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search documents or chunks..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Document List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-muted-foreground">Loading documents...</div>
          </div>
        ) : filteredCombined.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={searchQuery ? 'No documents match your search' : 'No documents available'}
            description={
              searchQuery
                ? 'Try a different search query'
                : 'Upload documents or run queries to see documents and chunks.'
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredCombined.map((doc, index) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
              >
                <Card className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold mb-1">{doc.title}</h3>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="gap-1">
                          {doc.chunks?.length || 0} chunks
                        </Badge>
                        {doc.token_count && (
                          <Badge variant="outline">{doc.token_count.toLocaleString()} tokens</Badge>
                        )}
                        {doc.embedding_status && (
                          <Badge
                            variant={
                              doc.embedding_status === 'embedded'
                                ? 'default'
                                : doc.embedding_status === 'pending'
                                ? 'secondary'
                                : 'destructive'
                            }
                            className="gap-1"
                          >
                            {doc.embedding_status === 'embedded' ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : doc.embedding_status === 'pending' ? (
                              <Clock className="h-3 w-3" />
                            ) : (
                              <AlertCircle className="h-3 w-3" />
                            )}
                            {doc.embedding_status}
                          </Badge>
                        )}
                        {doc.graph_coverage !== undefined && (
                          <Badge variant="outline">
                            {Math.round(doc.graph_coverage * 100)}% graph coverage
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">
                      View Details
                    </Button>
                  </div>
                  {doc.chunks && doc.chunks.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-border">
                      <div className="text-sm text-muted-foreground mb-2">Preview:</div>
                      <div className="text-sm line-clamp-2">{doc.chunks[0].text}</div>
                    </div>
                  )}
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

