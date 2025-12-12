import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { DocumentCard } from '../components/DocumentCard';
import { EmptyState } from '../components/EmptyState';
import { Input } from '../components/ui/input';
import { useHistory } from '../store/useHistory';
import { Search, FileText } from 'lucide-react';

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

  return (
    <div className="h-full flex flex-col p-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Document Explorer</h1>
        <p className="text-sm text-muted-foreground">
          Browse all documents and chunks retrieved from queries
        </p>
      </div>

      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search documents or chunks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filteredDocuments.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={searchQuery ? 'No documents match your search' : 'No documents available'}
            description={
              searchQuery
                ? 'Try a different search query'
                : 'Run some queries first to see retrieved documents and chunks.'
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredDocuments.map((doc, index) => (
              <motion.div
                key={doc.docId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
              >
                <DocumentCard
                  docId={doc.docId}
                  chunks={doc.chunks}
                  onChunkClick={(chunkId) => {
                    console.log('Chunk clicked:', chunkId);
                  }}
                />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

