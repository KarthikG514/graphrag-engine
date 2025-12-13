// Premium ChatView with streaming support

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Message } from '../../types';
import { ChatBubble } from './ChatBubble';
import { Composer } from './Composer';
import { ScrollArea } from '../ui/scroll-area';
import { Button } from '../ui/button';
import { ArrowDown, Loader2 } from 'lucide-react';

interface ChatViewProps {
  conversationId?: string;
  messages: Message[];
  onSendMessage: (content: string) => void;
  isStreaming?: boolean;
  onStopStream?: () => void;
  networkStatus?: 'connected' | 'reconnecting' | 'offline' | 'error';
  onRegenerate?: (messageId: string, strategy: 'vector' | 'graph' | 'hybrid') => void;
}

export function ChatView({
  conversationId,
  messages,
  onSendMessage,
  isStreaming = false,
  onStopStream,
  networkStatus = 'connected',
  onRegenerate,
}: ChatViewProps) {
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [userHasScrolled, setUserHasScrolled] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback((smooth = true) => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({
        behavior: smooth ? 'smooth' : 'auto',
        block: 'end',
      });
    }
  }, []);

  const handleScroll = useCallback(() => {
    if (!scrollAreaRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } = scrollAreaRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
    
    setUserHasScrolled(!isNearBottom);
    setShowScrollButton(!isNearBottom);
  }, []);

  // Auto-scroll on new messages unless user has scrolled up
  useEffect(() => {
    if (!userHasScrolled && messages.length > 0) {
      scrollToBottom(true);
    }
  }, [messages, userHasScrolled, scrollToBottom]);

  // Reset scroll tracking when conversation changes
  useEffect(() => {
    setUserHasScrolled(false);
    scrollToBottom(false);
  }, [conversationId, scrollToBottom]);

  return (
    <div className="flex flex-col h-full relative">
      {/* Network status indicator */}
      {networkStatus !== 'connected' && (
        <div className="absolute top-2 left-1/2 transform -translate-x-1/2 z-10">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="px-4 py-2 rounded-full glass text-sm"
          >
            {networkStatus === 'reconnecting' && (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Reconnecting...
              </span>
            )}
            {networkStatus === 'offline' && (
              <span className="text-destructive">Offline - Check your connection</span>
            )}
            {networkStatus === 'error' && (
              <span className="text-destructive">Connection error</span>
            )}
          </motion.div>
        </div>
      )}

      {/* Messages area */}
      <ScrollArea
        ref={scrollAreaRef}
        className="flex-1 px-4"
        onScrollCapture={handleScroll}
      >
        <div className="space-y-4 py-4">
          <AnimatePresence mode="popLayout">
            {messages.map((message, index) => (
              <motion.div
                key={message.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                <ChatBubble
                  message={message}
                  isStreaming={isStreaming && index === messages.length - 1}
                  onRegenerate={
                    onRegenerate
                      ? (strategy) => onRegenerate(message.id, strategy)
                      : undefined
                  }
                />
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Loading indicator */}
          {isStreaming && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 text-muted-foreground text-sm px-4"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Streaming response...</span>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Scroll to bottom button */}
      <AnimatePresence>
        {showScrollButton && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute bottom-20 left-1/2 transform -translate-x-1/2 z-10"
          >
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                scrollToBottom(true);
                setUserHasScrolled(false);
              }}
              className="rounded-full shadow-lg"
            >
              <ArrowDown className="h-4 w-4 mr-2" />
              New messages
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Composer */}
      <div className="border-t border-border bg-card/50 backdrop-blur-sm">
        <Composer
          onSend={onSendMessage}
          isStreaming={isStreaming}
          onStop={onStopStream}
          disabled={networkStatus === 'offline'}
        />
      </div>
    </div>
  );
}



