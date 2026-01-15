'use client';

import { useState } from 'react';
import { ThumbsUp, ThumbsDown } from 'lucide-react';
import { motion } from 'framer-motion';

interface FeedbackButtonsProps {
  queryId: string;
  sources: string[];
  onFeedback?: (rating: number) => void;
}

export default function FeedbackButtons({ queryId, sources, onFeedback }: FeedbackButtonsProps) {
  const [feedback, setFeedback] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleFeedback = async (rating: number) => {
    if (submitting || feedback !== null) return;

    setSubmitting(true);
    try {
      const response = await fetch('/api/v1/admin/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query_id: queryId,
          rating: rating,
          sources_used: sources
        })
      });

      if (response.ok) {
        setFeedback(rating);
        onFeedback?.(rating);
      }
    } catch (error) {
      console.error('Error submitting feedback:', error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex items-center gap-1">
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => handleFeedback(1)}
        disabled={submitting || feedback !== null}
        className={`p-1.5 rounded transition-colors ${
          feedback === 1
            ? 'bg-permanent text-white'
            : 'hover:bg-background-subtle text-foreground-muted'
        }`}
        aria-label="Thumbs up"
      >
        <ThumbsUp className="w-4 h-4" />
      </motion.button>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => handleFeedback(-1)}
        disabled={submitting || feedback !== null}
        className={`p-1.5 rounded transition-colors ${
          feedback === -1
            ? 'bg-red-500 text-white'
            : 'hover:bg-background-subtle text-foreground-muted'
        }`}
        aria-label="Thumbs down"
      >
        <ThumbsDown className="w-4 h-4" />
      </motion.button>
    </div>
  );
}
