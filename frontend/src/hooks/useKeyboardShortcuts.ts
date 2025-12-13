// Keyboard shortcuts hook for premium UX

import { useEffect } from 'react';

export interface KeyboardShortcuts {
  'ctrl+enter'?: () => void;
  'shift+enter'?: () => void;
  'ctrl+k'?: () => void; // Command palette
  'ctrl+b'?: () => void; // Toggle sidebar
  'escape'?: () => void; // Close modals
  'ctrl+/'?: () => void; // Show shortcuts help
}

export function useKeyboardShortcuts(shortcuts: KeyboardShortcuts) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;
      const shift = e.shiftKey;

      // Ctrl+Enter
      if (ctrl && key === 'enter' && shortcuts['ctrl+enter']) {
        e.preventDefault();
        shortcuts['ctrl+enter']();
      }
      // Shift+Enter (allow default for newline)
      else if (shift && key === 'enter' && shortcuts['shift+enter']) {
        shortcuts['shift+enter']();
      }
      // Ctrl+K (command palette)
      else if (ctrl && key === 'k' && shortcuts['ctrl+k']) {
        e.preventDefault();
        shortcuts['ctrl+k']();
      }
      // Ctrl+B (toggle sidebar)
      else if (ctrl && key === 'b' && shortcuts['ctrl+b']) {
        e.preventDefault();
        shortcuts['ctrl+b']();
      }
      // Escape
      else if (key === 'escape' && shortcuts['escape']) {
        shortcuts['escape']();
      }
      // Ctrl+/ (help)
      else if (ctrl && key === '/') {
        e.preventDefault();
        shortcuts['ctrl/']?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
}



