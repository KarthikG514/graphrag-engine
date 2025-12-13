// Confidence Meter Component - Visual indicator of answer confidence

import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { Badge } from '../ui/badge';

interface ConfidenceMeterProps {
  confidence: number;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function ConfidenceMeter({ confidence, showLabel = true, size = 'md' }: ConfidenceMeterProps) {
  const getConfidenceLevel = (conf: number): 'low' | 'medium' | 'high' => {
    if (conf < 0.5) return 'low';
    if (conf < 0.75) return 'medium';
    return 'high';
  };

  const level = getConfidenceLevel(confidence);
  const percentage = Math.round(confidence * 100);

  const sizeClasses = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-3',
  };

  const getColor = () => {
    switch (level) {
      case 'high':
        return 'bg-success';
      case 'medium':
        return 'bg-yellow-500';
      case 'low':
        return 'bg-destructive';
    }
  };

  const getIcon = () => {
    switch (level) {
      case 'high':
        return <CheckCircle2 className="h-4 w-4 text-success" />;
      case 'medium':
        return <Info className="h-4 w-4 text-yellow-500" />;
      case 'low':
        return <AlertTriangle className="h-4 w-4 text-destructive" />;
    }
  };

  const getLabel = () => {
    switch (level) {
      case 'high':
        return 'High Confidence';
      case 'medium':
        return 'Medium Confidence';
      case 'low':
        return 'Low Confidence';
    }
  };

  return (
    <div className="flex items-center gap-2">
      {getIcon()}
      <div className="flex-1">
        <div className="flex items-center justify-between mb-1">
          {showLabel && (
            <span className="text-xs font-medium text-muted-foreground">{getLabel()}</span>
          )}
          <span className="text-xs font-semibold">{percentage}%</span>
        </div>
        <div className="w-full bg-muted rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className={`${sizeClasses[size]} ${getColor()} rounded-full`}
          />
        </div>
      </div>
    </div>
  );
}

