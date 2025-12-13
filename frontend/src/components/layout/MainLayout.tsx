import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { EnhancedSidebar } from './EnhancedSidebar';
import { TopNav } from './TopNav';
import { CommandPalette } from '../CommandPalette';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';

export function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [networkStatus, setNetworkStatus] = useState<'connected' | 'reconnecting' | 'offline' | 'error'>('connected');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Keyboard shortcuts
  useKeyboardShortcuts({
    'ctrl+b': () => setSidebarOpen((prev) => !prev),
  });

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <EnhancedSidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopNav 
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
          networkStatus={networkStatus}
          onCommandPaletteOpen={() => setCommandPaletteOpen(true)}
        />
        
        <main className="flex-1 overflow-hidden" role="main">
          <Outlet context={{ networkStatus, setNetworkStatus }} />
        </main>
      </div>

      {/* Command Palette */}
      <CommandPalette open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen} />
    </div>
  );
}

