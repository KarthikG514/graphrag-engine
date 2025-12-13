// Enhanced Command Palette (⌘+K) with fuzzy search
// Search across pages, queries, documents, entities, and graph nodes
// Inspired by Linear, Vercel, and modern productivity tools

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  MessageSquare,
  Network,
  FileText,
  History,
  Settings,
  Home,
  X,
  ArrowRight,
  Database,
  TrendingUp,
  User,
  Building,
  MapPin,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { fuzzySearch, highlightMatches, type SearchableItem } from '../lib/fuzzySearch';
import { useHistory } from '../store/useHistory';
import { documentApi } from '../api/datasets';

interface CommandPaletteProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CommandPalette({ open: controlledOpen, onOpenChange }: CommandPaletteProps = {}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();
  const { items: historyItems } = useHistory();

  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = (value: boolean) => {
    if (controlledOpen === undefined) {
      setInternalOpen(value);
    } else {
      onOpenChange?.(value);
    }
  };

  // Fetch documents for search
  const { data: documents } = useQuery({
    queryKey: ['documents-search'],
    queryFn: () => documentApi.listDocuments().catch(() => []),
    enabled: open,
  });

  // Build searchable items
  const searchableItems = useMemo<SearchableItem[]>(() => {
    const items: SearchableItem[] = [];

    // Navigation commands
    const navCommands = [
      {
        id: 'nav-chat',
        label: 'Go to Chat',
        description: 'Start a new conversation',
        icon: MessageSquare,
        path: '/app/chat',
        keywords: ['chat', 'conversation', 'query', 'ask'],
        category: 'Navigation',
      },
      {
        id: 'nav-graph',
        label: 'Graph Explorer',
        description: 'Visualize knowledge graph',
        icon: Network,
        path: '/app/graph',
        keywords: ['graph', 'visualize', 'network', 'entities'],
        category: 'Navigation',
      },
      {
        id: 'nav-trace',
        label: 'Trace & Explainability',
        description: 'View query traces and reasoning',
        icon: FileText,
        path: '/app/trace',
        keywords: ['trace', 'explain', 'debug', 'reasoning'],
        category: 'Navigation',
      },
      {
        id: 'nav-documents',
        label: 'Documents',
        description: 'Manage corpus and documents',
        icon: Database,
        path: '/app/documents',
        keywords: ['documents', 'corpus', 'files', 'knowledge'],
        category: 'Navigation',
      },
      {
        id: 'nav-analytics',
        label: 'Analytics & Insights',
        description: 'View metrics and trends',
        icon: TrendingUp,
        path: '/app/analytics',
        keywords: ['analytics', 'metrics', 'insights', 'trends'],
        category: 'Navigation',
      },
      {
        id: 'nav-history',
        label: 'History',
        description: 'View past queries',
        icon: History,
        path: '/app/history',
        keywords: ['history', 'past', 'queries', 'audit'],
        category: 'Navigation',
      },
      {
        id: 'nav-settings',
        label: 'Settings',
        description: 'Configure system settings',
        icon: Settings,
        path: '/app/settings',
        keywords: ['settings', 'config', 'preferences'],
        category: 'Navigation',
      },
      {
        id: 'nav-home',
        label: 'Landing Page',
        description: 'Return to landing page',
        icon: Home,
        path: '/',
        keywords: ['home', 'landing'],
        category: 'Navigation',
      },
    ];

    navCommands.forEach((cmd) => {
      items.push({
        id: cmd.id,
        label: cmd.label,
        description: cmd.description,
        keywords: cmd.keywords,
        category: cmd.category,
        data: { type: 'navigation', path: cmd.path, icon: cmd.icon },
      });
    });

    // History queries
    historyItems.forEach((item) => {
      items.push({
        id: `query-${item.id}`,
        label: item.query,
        description: `Query from ${new Date(item.timestamp).toLocaleDateString()}`,
        keywords: item.query.split(' '),
        category: 'Recent Queries',
        data: { type: 'query', query: item.query, id: item.id },
      });
    });

    // Documents
    documents?.forEach((doc) => {
      items.push({
        id: `doc-${doc.id}`,
        label: doc.title,
        description: `${doc.chunks?.length || 0} chunks`,
        keywords: [doc.title, ...(doc.metadata?.tags || [])],
        category: 'Documents',
        data: { type: 'document', id: doc.id },
      });
    });

    // Extract entities from history (mock for now)
    const entities = new Set<string>();
    historyItems.forEach((item) => {
      item.response?.entities?.forEach((entity) => {
        if (!entities.has(entity.id)) {
          entities.add(entity.id);
          const iconMap: Record<string, any> = {
            PERSON: User,
            ORGANIZATION: Building,
            LOCATION: MapPin,
          };
          items.push({
            id: `entity-${entity.id}`,
            label: entity.name,
            description: `Entity: ${entity.type}`,
            keywords: [entity.name, entity.type],
            category: 'Entities',
            data: { type: 'entity', entity, icon: iconMap[entity.type] || Network },
          });
        }
      });
    });

    return items;
  }, [historyItems, documents]);

  // Perform fuzzy search
  const searchResults = useMemo(() => {
    if (!query.trim()) {
      // Show recent items when no query
      return searchableItems
        .filter((item) => item.category === 'Recent Queries')
        .slice(0, 5)
        .map((item) => ({ item, score: 0, matches: [] }));
    }

    return fuzzySearch(searchableItems, query, 20);
  }, [searchableItems, query]);

  // Group results by category
  const groupedResults = useMemo(() => {
    const grouped: Record<string, typeof searchResults> = {};
    searchResults.forEach((result) => {
      const category = result.item.category || 'Other';
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(result);
    });
    return grouped;
  }, [searchResults]);

  // Handle selection and navigation
  const handleSelect = useCallback(
    (item: SearchableItem) => {
      const data = item.data as any;
      if (data?.type === 'navigation') {
        navigate(data.path);
        setOpen(false);
        setQuery('');
      } else if (data?.type === 'query') {
        navigate('/app/chat', { state: { query: data.query } });
        setOpen(false);
        setQuery('');
      } else if (data?.type === 'document') {
        navigate(`/app/documents?id=${data.id}`);
        setOpen(false);
        setQuery('');
      } else if (data?.type === 'entity') {
        navigate(`/app/graph?entity=${data.entity.id}`);
        setOpen(false);
        setQuery('');
      }
    },
    [navigate]
  );

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, searchResults.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (searchResults[selectedIndex]) {
          handleSelect(searchResults[selectedIndex].item);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, searchResults, selectedIndex, handleSelect]);

  // Reset selection when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Keyboard shortcut: Cmd+K or Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close on Escape
  useEffect(() => {
    if (open) {
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setOpen(false);
          setQuery('');
        }
      };
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [open]);

  // Focus input when opened
  useEffect(() => {
    if (open) {
      const input = document.getElementById('command-input');
      input?.focus();
    }
  }, [open]);

  const getIcon = (item: SearchableItem) => {
    const data = item.data as any;
    if (data?.icon) {
      const Icon = data.icon;
      return <Icon className="h-5 w-5 text-muted-foreground" />;
    }
    return <Search className="h-5 w-5 text-muted-foreground" />;
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setOpen(false);
              setQuery('');
            }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
          />

          {/* Palette */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl z-50"
          >
            <div className="bg-card border border-border rounded-2xl shadow-2xl overflow-hidden">
              {/* Search Input */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
                <Search className="h-5 w-5 text-muted-foreground" />
                <input
                  id="command-input"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search commands, queries, documents, entities..."
                  className="flex-1 bg-transparent outline-none text-foreground placeholder:text-muted-foreground"
                />
                <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                  ESC
                </kbd>
              </div>

              {/* Results */}
              <div className="max-h-96 overflow-y-auto">
                {Object.keys(groupedResults).length === 0 ? (
                  <div className="px-4 py-8 text-center text-muted-foreground">
                    {query ? 'No results found' : 'Start typing to search...'}
                  </div>
                ) : (
                  Object.entries(groupedResults).map(([category, results]) => (
                    <div key={category} className="py-2">
                      <div className="px-4 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        {category}
                      </div>
                      {results.map((result, idx) => {
                        const globalIndex = searchResults.indexOf(result);
                        const isSelected = globalIndex === selectedIndex;
                        return (
                          <motion.button
                            key={result.item.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.01 }}
                            onClick={() => handleSelect(result.item)}
                            className={cn(
                              'w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted transition-colors',
                              isSelected && 'bg-muted'
                            )}
                          >
                            {getIcon(result.item)}
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate">
                                {query
                                  ? highlightMatches(result.item.label, result.matches)
                                  : result.item.label}
                              </div>
                              {result.item.description && (
                                <div className="text-sm text-muted-foreground truncate">
                                  {result.item.description}
                                </div>
                              )}
                            </div>
                            <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                          </motion.button>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>

              {/* Footer */}
              <div className="px-4 py-2 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <kbd className="h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium">
                      ↑↓
                    </kbd>
                    <span>Navigate</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <kbd className="h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium">
                      ↵
                    </kbd>
                    <span>Select</span>
                  </div>
                </div>
                <div className="text-xs">
                  {searchResults.length} result{searchResults.length !== 1 ? 's' : ''}
                </div>
                <button
                  onClick={() => {
                    setOpen(false);
                    setQuery('');
                  }}
                  className="hover:text-foreground transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
