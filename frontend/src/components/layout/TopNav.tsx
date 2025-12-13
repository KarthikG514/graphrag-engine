// Premium TopNav with search, system health, command palette trigger, and user menu

import { Menu, Search, Globe, User, LogOut, Settings, Database, Network, Server, Command } from 'lucide-react';
import { WorkspaceSwitcher } from '../WorkspaceSwitcher';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { healthApi } from '../../api/health';
import type { SystemHealth } from '../../types';

interface TopNavProps {
  onMenuClick: () => void;
  networkStatus?: 'connected' | 'reconnecting' | 'offline' | 'error';
  onCommandPaletteOpen?: () => void;
}

export function TopNav({ onMenuClick, networkStatus = 'connected', onCommandPaletteOpen }: TopNavProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  // Fetch system health
  const { data: health } = useQuery<SystemHealth>({
    queryKey: ['system-health'],
    queryFn: async () => {
      try {
        const backendHealth = await healthApi.check();
        // TODO: Add Neo4j and Vector DB health checks when endpoints are available
        return {
          backend: {
            status: backendHealth.status === 'ok' ? 'healthy' : 'degraded',
            latency_ms: 0, // TODO: Measure latency
            version: backendHealth.version,
          },
          neo4j: {
            status: 'connected' as const, // TODO: Check Neo4j connection
          },
          vector_db: {
            status: 'connected' as const, // TODO: Check Vector DB connection
          },
        };
      } catch {
        return {
          backend: { status: 'down' as const },
          neo4j: { status: 'disconnected' as const },
          vector_db: { status: 'disconnected' as const },
        };
      }
    },
    refetchInterval: 30000, // Refresh every 30s
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'connected':
        return 'bg-success';
      case 'degraded':
      case 'reconnecting':
        return 'bg-yellow-500';
      case 'down':
      case 'disconnected':
      case 'offline':
      case 'error':
        return 'bg-destructive';
      default:
        return 'bg-muted';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'connected':
        return 'Connected';
      case 'degraded':
        return 'Degraded';
      case 'reconnecting':
        return 'Reconnecting';
      case 'down':
      case 'disconnected':
        return 'Disconnected';
      case 'error':
        return 'Error';
      default:
        return 'Unknown';
    }
  };

  return (
    <header className="sticky top-0 z-30 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-soft">
      <div className="flex h-14 items-center px-4 gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuClick}
          className="lg:hidden"
          aria-label="Toggle sidebar"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <div className="flex-1 flex items-center gap-4">
          {/* Command Palette Trigger */}
          <Button
            variant="outline"
            size="sm"
            onClick={onCommandPaletteOpen}
            className="gap-2 hidden sm:flex"
          >
            <Command className="h-4 w-4" />
            <span className="hidden md:inline">Commands</span>
            <kbd className="hidden lg:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              ⌘K
            </kbd>
          </Button>

          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search conversations, datasets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 rounded-xl bg-background text-foreground"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  navigate(`/app/chat?q=${encodeURIComponent(searchQuery)}`);
                }
                if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                  e.preventDefault();
                  onCommandPaletteOpen?.();
                }
              }}
              onFocus={(e) => {
                if (e.target.value === '') {
                  e.target.placeholder = 'Press ⌘K for commands...';
                }
              }}
              onBlur={(e) => {
                e.target.placeholder = 'Search conversations, datasets...';
              }}
            />
          </div>

          {/* Workspace Switcher */}
          <div className="hidden md:block">
            <WorkspaceSwitcher />
          </div>

          {/* System Health Indicators */}
          <div className="hidden lg:flex items-center gap-3 px-3 py-1.5 rounded-lg bg-muted/50">
            {/* Backend */}
            <div className="flex items-center gap-1.5" title="Backend Status">
              <Server className="h-3.5 w-3.5 text-muted-foreground" />
              <div className={`w-1.5 h-1.5 rounded-full ${getStatusColor(health?.backend?.status || 'unknown')}`} />
            </div>

            {/* Neo4j */}
            <div className="flex items-center gap-1.5" title="Neo4j Status">
              <Network className="h-3.5 w-3.5 text-muted-foreground" />
              <div className={`w-1.5 h-1.5 rounded-full ${getStatusColor(health?.neo4j?.status || 'unknown')}`} />
            </div>

            {/* Vector DB */}
            <div className="flex items-center gap-1.5" title="Vector DB Status">
              <Database className="h-3.5 w-3.5 text-muted-foreground" />
              <div className={`w-1.5 h-1.5 rounded-full ${getStatusColor(health?.vector_db?.status || 'unknown')}`} />
            </div>
          </div>

          {/* Network status indicator (mobile) */}
          <div className="flex items-center gap-2 lg:hidden">
            <div className={`w-2 h-2 rounded-full ${getStatusColor(networkStatus)}`} />
            <span className="text-xs text-muted-foreground">
              {getStatusLabel(networkStatus)}
            </span>
          </div>

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full">
                <User className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/app/settings')}>
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <LogOut className="h-4 w-4 mr-2" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

