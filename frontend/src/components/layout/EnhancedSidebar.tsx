// Enhanced Sidebar with datasets, conversations, and settings

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  Home,
  Network,
  FileText,
  History,
  Settings,
  X,
  MessageSquare,
  Database,
  Plus,
  ChevronRight,
  Star,
  MoreVertical,
  TrendingUp,
  Brain,
  Shield,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { useTheme } from '../../store/useTheme';
import { chatApi } from '../../api/chat';
import { datasetApi } from '../../api/datasets';
import type { Conversation, Dataset } from '../../types';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';

interface EnhancedSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

const navItems = [
  { path: '/app/chat', label: 'Chat', icon: MessageSquare },
  { path: '/app/graph', label: 'Graph Explorer', icon: Network },
  { path: '/app/trace', label: 'Trace', icon: FileText },
  { path: '/app/reasoning-lab', label: 'Reasoning Lab', icon: Brain },
  { path: '/app/documents', label: 'Documents', icon: Database },
  { path: '/app/analytics', label: 'Analytics', icon: TrendingUp },
  { path: '/app/trust', label: 'Trust Center', icon: Shield },
  { path: '/app/history', label: 'History', icon: History },
  { path: '/app/settings', label: 'Settings', icon: Settings },
];

export function EnhancedSidebar({ isOpen, onToggle }: EnhancedSidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  // Fetch conversations
  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ['conversations'],
    queryFn: () => chatApi.getConversations(),
  });

  // Fetch datasets
  const { data: datasets = [] } = useQuery<Dataset[]>({
    queryKey: ['datasets'],
    queryFn: () => datasetApi.getDatasets(),
  });

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={onToggle}
        />
      )}

      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{
          x: isOpen ? 0 : -280,
        }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className={cn(
          'fixed lg:static inset-y-0 left-0 z-50 w-64 bg-card border-r border-border flex flex-col',
          'lg:translate-x-0 shadow-soft'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
            GraphRAG Engine
          </h1>
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className="lg:hidden h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <ScrollArea className="flex-1">
          {/* Navigation */}
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;

              return (
                <Link key={item.path} to={item.path} onClick={() => window.innerWidth < 1024 && onToggle()}>
                  <motion.div
                    whileHover={{ x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 rounded-xl transition-colors',
                      isActive
                        ? 'bg-primary text-primary-foreground shadow-soft'
                        : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="font-medium">{item.label}</span>
                  </motion.div>
                </Link>
              );
            })}
          </nav>

          {/* Datasets Section */}
          <div className="px-4 py-2">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Datasets
              </h2>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => navigate('/datasets/new')}
                title="Create dataset"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-1">
              {datasets.slice(0, 5).map((dataset) => (
                <motion.button
                  key={dataset.id}
                  whileHover={{ x: 2 }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-muted transition-colors flex items-center justify-between group"
                  onClick={() => navigate(`/datasets/${dataset.id}`)}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Database className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm truncate">{dataset.name}</span>
                  </div>
                  <Badge variant="outline" className="text-xs flex-shrink-0">
                    {dataset.document_count}
                  </Badge>
                </motion.button>
              ))}
              {datasets.length > 5 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => navigate('/datasets')}
                >
                  View all ({datasets.length})
                </Button>
              )}
            </div>
          </div>

          {/* Recent Conversations */}
          <div className="px-4 py-2">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Recent
              </h2>
            </div>
            <div className="space-y-1">
              {conversations.slice(0, 5).map((conv) => (
                <motion.button
                  key={conv.id}
                  whileHover={{ x: 2 }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-muted transition-colors flex items-center justify-between group"
                  onClick={() => navigate(`/?conversation=${conv.id}`)}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <MessageSquare className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm truncate">{conv.title}</span>
                  </div>
                  {conv.starred && (
                    <Star className="h-3 w-3 text-yellow-500 fill-yellow-500 flex-shrink-0" />
                  )}
                </motion.button>
              ))}
              {conversations.length === 0 && (
                <p className="text-xs text-muted-foreground px-3 py-2">
                  No conversations yet
                </p>
              )}
            </div>
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="p-4 border-t border-border space-y-2">
          <Button
            variant="outline"
            onClick={toggleTheme}
            className="w-full"
          >
            {theme === 'dark' ? '☀️' : '🌙'} {theme === 'dark' ? 'Light' : 'Dark'} Mode
          </Button>
        </div>
      </motion.aside>
    </>
  );
}



