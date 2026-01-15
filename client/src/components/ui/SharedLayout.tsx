'use client';

import { ReactNode } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';

interface SharedLayoutWrapperProps {
  children: ReactNode;
  layoutId: string;
  className?: string;
}

/**
 * SharedLayoutWrapper - Enables morphing transitions between components
 * 
 * Features:
 * - layoutId-based shared element transitions
 * - Smooth morphing animations
 * - Spring physics (stiffness: 400)
 * - Works with AnimatePresence
 * 
 * Usage:
 * ```tsx
 * // Source element (e.g., citation chip)
 * <SharedLayoutWrapper layoutId="source-123">
 *   <CitationChip />
 * </SharedLayoutWrapper>
 * 
 * // Target element (e.g., expanded source card)
 * <SharedLayoutWrapper layoutId="source-123">
 *   <SourceCard />
 * </SharedLayoutWrapper>
 * ```
 */
export function SharedLayoutWrapper({
  children,
  layoutId,
  className = '',
}: SharedLayoutWrapperProps) {
  return (
    <motion.div
      layoutId={layoutId}
      className={className}
      transition={{
        type: 'spring',
        stiffness: 400,
        damping: 30,
      }}
    >
      {children}
    </motion.div>
  );
}

interface ExpandableCardProps {
  isExpanded: boolean;
  onToggle: () => void;
  layoutId: string;
  previewContent: ReactNode;
  expandedContent: ReactNode;
  className?: string;
}

/**
 * ExpandableCard - Card that morphs from preview to expanded state
 * 
 * Example use case:
 * - Citation chip → Full source card
 * - Entity tag → Entity details panel
 */
export function ExpandableCard({
  isExpanded,
  onToggle,
  layoutId,
  previewContent,
  expandedContent,
  className = '',
}: ExpandableCardProps) {
  return (
    <motion.div
      layoutId={layoutId}
      onClick={onToggle}
      className={`cursor-pointer ${className}`}
      style={{
        borderRadius: isExpanded ? '16px' : '8px',
      }}
      transition={{
        type: 'spring',
        stiffness: 400,
        damping: 30,
      }}
    >
      <AnimatePresence mode="wait">
        {isExpanded ? (
          <motion.div
            key="expanded"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {expandedContent}
          </motion.div>
        ) : (
          <motion.div
            key="preview"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {previewContent}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

interface StaggeredListProps {
  children: ReactNode[];
  staggerDelay?: number;
  className?: string;
}

/**
 * StaggeredList - Animates list items with cascading entrance
 */
export function StaggeredList({
  children,
  staggerDelay = 0.05,
  className = '',
}: StaggeredListProps) {
  return (
    <div className={className}>
      {children.map((child, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.4,
            delay: index * staggerDelay,
            ease: [0.23, 1, 0.32, 1],
          }}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
}

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

/**
 * PageTransition - Smooth page entry animation
 */
export function PageTransition({ children, className = '' }: PageTransitionProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{
        duration: 0.4,
        ease: [0.23, 1, 0.32, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

/**
 * LayoutGroupProvider - Wrap components that share layout animations
 */
export function LayoutGroupProvider({ children }: { children: ReactNode }) {
  return <LayoutGroup>{children}</LayoutGroup>;
}
