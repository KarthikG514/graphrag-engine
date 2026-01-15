'use client';

import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Loader2, AlertCircle, Sparkles } from 'lucide-react';

type IslandState = 'idle' | 'typing' | 'thinking' | 'error' | 'success';

interface InputIslandProps {
  onSubmit: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

/**
 * InputIsland - Floating "Dynamic Island" style input with state morphing
 * 
 * Features:
 * - Morphs size/shape based on state (idle → typing → thinking → error)
 * - Physics-based shake animation on error
 * - Pulsing inner shadow during AI processing
 * - Spring transitions with stiffness 400
 * - Respects prefers-reduced-motion
 */
export default function InputIsland({
  onSubmit,
  disabled = false,
  placeholder = 'Ask anything...',
  className = ''
}: InputIslandProps) {
  const [value, setValue] = useState('');
  const [state, setState] = useState<IslandState>('idle');
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const shakeTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Update state based on input
  useEffect(() => {
    if (disabled) {
      setState('thinking');
    } else if (value.trim().length > 0) {
      setState('typing');
    } else {
      setState('idle');
    }
  }, [value, disabled]);

  const handleSubmit = () => {
    if (!value.trim() || disabled) return;

    onSubmit(value.trim());
    setValue('');
    setState('thinking');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const triggerError = () => {
    setState('error');
    if (shakeTimeoutRef.current) {
      clearTimeout(shakeTimeoutRef.current);
    }
    shakeTimeoutRef.current = setTimeout(() => {
      setState('idle');
    }, 2000);
  };

  // Cleanup
  useEffect(() => {
    return () => {
      if (shakeTimeoutRef.current) {
        clearTimeout(shakeTimeoutRef.current);
      }
    };
  }, []);

  // State-based styling
  const getStateStyles = () => {
    switch (state) {
      case 'typing':
        return {
          width: '100%',
          maxWidth: '720px',
          height: 'auto',
          minHeight: '56px',
        };
      case 'thinking':
        return {
          width: '100%',
          maxWidth: '720px',
          height: '56px',
          boxShadow: 'inset 0 0 20px rgba(99, 102, 241, 0.3)',
        };
      case 'error':
        return {
          width: '100%',
          maxWidth: '720px',
          height: '56px',
          boxShadow: 'inset 0 0 20px rgba(239, 68, 68, 0.3)',
        };
      case 'success':
        return {
          width: '100%',
          maxWidth: '720px',
          height: '56px',
          boxShadow: 'inset 0 0 20px rgba(34, 197, 94, 0.3)',
        };
      default:
        return {
          width: '100%',
          maxWidth: '560px',
          height: '56px',
        };
    }
  };

  const getIconColor = () => {
    switch (state) {
      case 'thinking':
        return 'text-indigo-400';
      case 'error':
        return 'text-red-400';
      case 'success':
        return 'text-green-400';
      default:
        return 'text-zinc-400';
    }
  };

  return (
    <motion.div
      className={`relative ${className}`}
      style={{
        perspective: 1000,
      }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
    >
      <motion.div
        className="relative mx-auto"
        animate={{
          ...getStateStyles(),
          ...(state === 'error' && !prefersReducedMotion
            ? {
                x: [0, -10, 10, -10, 10, 0],
                transition: {
                  duration: 0.4,
                  ease: 'easeInOut',
                },
              }
            : {}),
        }}
        transition={{
          type: 'spring',
          stiffness: 400,
          damping: 30,
        }}
        style={{
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          background: 'rgba(24, 24, 27, 0.8)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '16px',
        }}
      >
        {/* Pulsing indicator during thinking */}
        <AnimatePresence>
          {state === 'thinking' && (
            <motion.div
              className="absolute inset-0 rounded-[16px] pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{
                opacity: [0.3, 0.6, 0.3],
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{
                background:
                  'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)',
              }}
            />
          )}
        </AnimatePresence>

        <div className="relative flex items-center gap-3 px-4 py-3">
          {/* State icon */}
          <div className={`flex-shrink-0 ${getIconColor()}`}>
            <AnimatePresence mode="wait">
              {state === 'thinking' && (
                <motion.div
                  key="thinking"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1, rotate: 360 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{
                    rotate: {
                      duration: 2,
                      repeat: Infinity,
                      ease: 'linear',
                    },
                  }}
                >
                  <Loader2 size={20} />
                </motion.div>
              )}
              {state === 'error' && (
                <motion.div
                  key="error"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                >
                  <AlertCircle size={20} />
                </motion.div>
              )}
              {(state === 'idle' || state === 'typing') && (
                <motion.div
                  key="sparkles"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                >
                  <Sparkles size={20} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Input field */}
          <textarea
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            rows={1}
            className="flex-1 bg-transparent border-none outline-none text-white placeholder:text-zinc-500 resize-none font-['Inter'] text-[15px] leading-relaxed"
            style={{
              letterSpacing: '-0.02em',
              maxHeight: '120px',
            }}
          />

          {/* Submit button */}
          <motion.button
            onClick={handleSubmit}
            disabled={!value.trim() || disabled}
            className="flex-shrink-0 p-2 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            whileHover={{ scale: disabled || !value.trim() ? 1 : 1.1 }}
            whileTap={{ scale: disabled || !value.trim() ? 1 : 0.95 }}
          >
            <Send
              size={18}
              className={
                value.trim() && !disabled
                  ? 'text-white'
                  : 'text-zinc-600'
              }
            />
          </motion.button>
        </div>
      </motion.div>

      {/* Helper text */}
      <AnimatePresence>
        {state === 'error' && (
          <motion.p
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="text-center text-sm text-red-400 mt-2"
          >
            Something went wrong. Please try again.
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
