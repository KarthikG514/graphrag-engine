// Premium Composer with markdown, file upload, and slash commands

import { useState, useRef, useCallback } from 'react';
import type { KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { Textarea } from '../ui/textarea';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Send, StopCircle, Paperclip, Code, X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ComposerProps {
  onSend: (content: string) => void;
  isStreaming?: boolean;
  onStop?: () => void;
  disabled?: boolean;
}

const SLASH_COMMANDS = [
  { command: '/search', description: 'Search documents' },
  { command: '/tool sql', description: 'SQL query tool' },
  { command: '/tool code', description: 'Code execution' },
  { command: '/clear', description: 'Clear conversation' },
];

export function Composer({ onSend, isStreaming = false, onStop, disabled = false }: ComposerProps) {
  const [input, setInput] = useState('');
  const [showCommands, setShowCommands] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const estimatedTokens = Math.ceil(input.length / 4); // Rough estimate

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl+Enter or Cmd+Enter to send
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
    // Shift+Enter for newline
    else if (e.shiftKey && e.key === 'Enter') {
      // Allow default behavior (newline)
      return;
    }
    // Slash command detection
    else if (e.key === '/' && input.length === 0) {
      setShowCommands(true);
    }
    // Escape to close commands
    else if (e.key === 'Escape') {
      setShowCommands(false);
    }
  };

  const handleSend = useCallback(() => {
    if (!input.trim() || disabled || isStreaming) return;

    onSend(input.trim());
    setInput('');
    setAttachedFiles([]);
    setShowCommands(false);
    textareaRef.current?.focus();
  }, [input, disabled, isStreaming, onSend]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setAttachedFiles((prev) => [...prev, ...files]);
  };

  const removeFile = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const insertCommand = (command: string) => {
    setInput(command + ' ');
    setShowCommands(false);
    textareaRef.current?.focus();
  };

  return (
    <div className="p-4 space-y-3">
      {/* Attached files */}
      {attachedFiles.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {attachedFiles.map((file, index) => (
            <Badge key={index} variant="secondary" className="gap-2">
              <Paperclip className="h-3 w-3" />
              <span className="max-w-[200px] truncate">{file.name}</span>
              <button
                onClick={() => removeFile(index)}
                className="ml-1 hover:bg-destructive/20 rounded"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      {/* Slash commands dropdown */}
      {showCommands && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-full left-4 mb-2 w-64 bg-card border border-border rounded-lg shadow-lg p-2 z-10"
        >
          <div className="text-xs text-muted-foreground mb-2 px-2">Commands</div>
          {SLASH_COMMANDS.map((cmd) => (
            <button
              key={cmd.command}
              onClick={() => insertCommand(cmd.command)}
              className="w-full text-left px-3 py-2 rounded-md hover:bg-muted transition-colors flex items-center justify-between"
            >
              <div>
                <div className="text-sm font-medium">{cmd.command}</div>
                <div className="text-xs text-muted-foreground">{cmd.description}</div>
              </div>
            </button>
          ))}
        </motion.div>
      )}

      {/* Input area */}
      <div className="relative flex items-end gap-2">
        {/* Toolbar */}
        <div className="flex items-center gap-1">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={handleFileSelect}
            accept=".pdf,.txt,.md,.doc,.docx,.png,.jpg,.jpeg"
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
            className="h-9 w-9"
            title="Attach file"
          >
            <Paperclip className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => insertCommand('/tool code')}
            disabled={disabled}
            className="h-9 w-9"
            title="Code block"
          >
            <Code className="h-4 w-4" />
          </Button>
        </div>

        {/* Textarea */}
        <div className="flex-1 relative">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question... (Ctrl+Enter to send, / for commands)"
            disabled={disabled || isStreaming}
            className={cn(
              "min-h-[60px] max-h-[200px] resize-none rounded-2xl pr-20",
              "focus:ring-2 focus:ring-primary/20",
              "text-foreground placeholder:text-muted-foreground"
            )}
            rows={1}
          />

          {/* Token estimate */}
          {estimatedTokens > 0 && (
            <div className="absolute bottom-2 right-14 text-xs text-muted-foreground">
              ~{estimatedTokens} tokens
            </div>
          )}
        </div>

        {/* Send/Stop button */}
        <Button
          onClick={isStreaming ? onStop : handleSend}
          disabled={disabled || (!isStreaming && !input.trim())}
          size="icon"
          className="h-10 w-10 rounded-full shrink-0"
        >
          {isStreaming ? (
            <StopCircle className="h-5 w-5" />
          ) : (
            <Send className="h-5 w-5" />
          )}
        </Button>
      </div>

      {/* Helper text */}
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span>Markdown supported</span>
        <span>Ctrl+Enter to send • Shift+Enter for newline</span>
      </div>
    </div>
  );
}



