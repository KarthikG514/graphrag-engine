// Advanced Skeleton Loaders with Shimmer Effects
// Production-grade loading states for all components

import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-muted', className)}
      {...props}
    />
  );
}

export function ShimmerSkeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <motion.div
      className={cn('relative overflow-hidden rounded-md bg-muted', className)}
      {...props}
    >
      <motion.div
        className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent"
        animate={{
          x: ['100%', '200%'],
        }}
        transition={{
          repeat: Infinity,
          duration: 2,
          ease: 'linear',
        }}
      />
    </motion.div>
  );
}

export function ChatBubbleSkeleton() {
  return (
    <div className="flex gap-4 p-4">
      <ShimmerSkeleton className="h-10 w-10 rounded-full" />
      <div className="flex-1 space-y-2">
        <ShimmerSkeleton className="h-4 w-3/4" />
        <ShimmerSkeleton className="h-4 w-1/2" />
        <ShimmerSkeleton className="h-20 w-full rounded-lg" />
      </div>
    </div>
  );
}

export function GraphSkeleton() {
  return (
    <div className="h-full w-full relative">
      <ShimmerSkeleton className="absolute inset-0 rounded-2xl" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center space-y-2">
          <ShimmerSkeleton className="h-8 w-8 rounded-full mx-auto" />
          <ShimmerSkeleton className="h-4 w-32 mx-auto" />
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex gap-4 pb-2 border-b">
        <ShimmerSkeleton className="h-4 w-24" />
        <ShimmerSkeleton className="h-4 w-32" />
        <ShimmerSkeleton className="h-4 w-20" />
        <ShimmerSkeleton className="h-4 w-16" />
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 py-2">
          <ShimmerSkeleton className="h-4 w-24" />
          <ShimmerSkeleton className="h-4 w-32" />
          <ShimmerSkeleton className="h-4 w-20" />
          <ShimmerSkeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="border rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between">
        <ShimmerSkeleton className="h-6 w-32" />
        <ShimmerSkeleton className="h-4 w-16" />
      </div>
      <ShimmerSkeleton className="h-4 w-full" />
      <ShimmerSkeleton className="h-4 w-3/4" />
      <div className="flex gap-2">
        <ShimmerSkeleton className="h-6 w-20 rounded-full" />
        <ShimmerSkeleton className="h-6 w-20 rounded-full" />
      </div>
    </div>
  );
}

