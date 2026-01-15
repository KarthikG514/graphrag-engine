'use client';

import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import ChatInterface from '@/components/chat/ChatInterface';
import ReasoningLog from '@/components/chat/ReasoningLog';
import KnowledgeCanvas from '@/components/graph/KnowledgeCanvas';
import SourcesList from '@/components/sources/SourcesList';
import { PageTransition } from '@/components/ui/SharedLayout';
import SpotlightBorder from '@/components/ui/SpotlightBorder';
import MagneticButton from '@/components/ui/MagneticButton';

export default function ConsolePage() {
  const [leftPaneOpen, setLeftPaneOpen] = useState(true);

  return (
    <PageTransition className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Left Pane: Sources & Documents (Optional/Collapsible) */}
      <AnimatePresence mode="wait">
        {leftPaneOpen && (
          <SpotlightBorder
            className="w-[320px] flex-shrink-0 overflow-hidden rounded-none"
          >
            <div className="h-screen flex flex-col">
              {/* Header */}
              <div className="px-3 py-2 border-b border-border flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">Sources</h2>
                <MagneticButton
                  onClick={() => setLeftPaneOpen(false)}
                  className="p-1"
                >
                  <PanelLeftClose className="w-4 h-4 text-foreground-muted" />
                </MagneticButton>
              </div>

              {/* Sources List */}
              <div className="flex-1 overflow-y-auto">
                <SourcesList />
              </div>
            </div>
          </SpotlightBorder>
        )}
      </AnimatePresence>

      {/* Center Pane: Chat Interface (Primary) */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header with toggle */}
        <div className="px-3 py-2 border-b border-border flex items-center gap-2">
          {!leftPaneOpen && (
            <MagneticButton
              onClick={() => setLeftPaneOpen(true)}
              className="p-1"
            >
              <PanelLeftOpen className="w-4 h-4 text-foreground-muted" />
            </MagneticButton>
          )}
          <h1 className="text-sm font-semibold text-foreground">GraphRAG Engine</h1>
          <div className="flex-1" />
          <div className="text-xs text-foreground-muted">Console</div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-hidden">
          <ChatInterface />
        </div>
      </main>

      {/* Right Pane: Knowledge Graph & Reasoning Log (Contextual) */}
      <aside className="w-[400px] flex-shrink-0 flex flex-col overflow-hidden">
        {/* Tabbed Interface */}
        <div className="flex-1 flex flex-col min-h-0 gap-4 p-4">
          {/* Knowledge Graph */}
          <SpotlightBorder className="h-1/2 rounded-2xl overflow-hidden">
            <div className="h-full flex flex-col">
              <div className="px-4 py-3 border-b border-white/10">
                <h2 className="text-sm font-semibold text-foreground">Knowledge Graph</h2>
              </div>
              <div className="flex-1 overflow-hidden">
                <KnowledgeCanvas />
              </div>
            </div>
          </SpotlightBorder>

          {/* Reasoning Log */}
          <SpotlightBorder className="h-1/2 rounded-2xl overflow-hidden">
            <div className="h-full flex flex-col">
              <div className="px-4 py-3 border-b border-white/10">
                <h2 className="text-sm font-semibold text-foreground">Reasoning Log</h2>
              </div>
              <div className="flex-1 overflow-y-auto">
                <ReasoningLog />
              </div>
            </div>
          </SpotlightBorder>
        </div>
      </aside>
    </PageTransition>
  );
}
