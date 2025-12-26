import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Timer, Eye, Target, TrendingUp, Zap } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface FocusMetricsProps {
  focusState: 'idle' | 'focus' | 'break';
  isActive: boolean;
  distractionCount: number;
  totalDistractionTime: number;
  sessionStartTime?: number;
}

export const FocusMetrics = ({ 
  focusState, 
  isActive, 
  distractionCount, 
  totalDistractionTime,
  sessionStartTime 
}: FocusMetricsProps) => {
  const [elapsedTime, setElapsedTime] = useState(0);
  const [productivityScore, setProductivityScore] = useState(100);

  // Track elapsed time
  useEffect(() => {
    if (!isActive || !sessionStartTime) {
      setElapsedTime(0);
      return;
    }

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - sessionStartTime) / 1000);
      setElapsedTime(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive, sessionStartTime]);

  // Calculate productivity score based on real data
  useEffect(() => {
    if (!isActive || elapsedTime === 0) {
      setProductivityScore(100);
      return;
    }

    // Productivity = time focused / total time * 100
    // Penalize for each distraction and time lost
    const focusedTime = elapsedTime - (totalDistractionTime / 1000);
    const baseScore = (focusedTime / elapsedTime) * 100;
    const distractionPenalty = distractionCount * 5; // -5% per distraction
    
    const score = Math.max(0, Math.min(100, baseScore - distractionPenalty));
    setProductivityScore(Math.round(score));
  }, [elapsedTime, distractionCount, totalDistractionTime, isActive]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-success';
    if (score >= 70) return 'text-warning';
    return 'text-danger';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 50) return 'Fair';
    return 'Needs Improvement';
  };

  return (
    <Card className="glass-card p-4">
      <div className="flex items-center gap-2 mb-4">
        <Target className="w-5 h-5 text-primary" />
        <span className="text-sm font-semibold text-foreground">Live Focus Metrics</span>
        {isActive && (
          <motion.span
            className="ml-auto text-xs bg-success/20 text-success px-2 py-0.5 rounded-full flex items-center gap-1"
            animate={{ opacity: [1, 0.5, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <span className="w-1.5 h-1.5 bg-success rounded-full" />
            Recording
          </motion.span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Session Duration - REAL */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <Timer className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs text-muted-foreground">Session Time</span>
          </div>
          <motion.p
            key={elapsedTime}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
            className="text-2xl font-bold text-foreground"
          >
            {formatTime(elapsedTime)}
          </motion.p>
          <p className="text-[10px] text-muted-foreground">Actual elapsed time</p>
        </div>

        {/* Tab Switches - REAL */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-warning" />
            <span className="text-xs text-muted-foreground">Tab Switches</span>
          </div>
          <motion.p
            key={distractionCount}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
            className={`text-2xl font-bold ${distractionCount === 0 ? 'text-success' : 'text-danger'}`}
          >
            {distractionCount}
          </motion.p>
          <p className="text-[10px] text-muted-foreground">Times you left this tab</p>
        </div>

        {/* Time Lost - REAL */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-danger" />
            <span className="text-xs text-muted-foreground">Time Lost</span>
          </div>
          <p className="text-2xl font-bold text-foreground">
            {Math.round(totalDistractionTime / 1000)}s
          </p>
          <p className="text-[10px] text-muted-foreground">Seconds outside app</p>
        </div>

        {/* Productivity Score - CALCULATED from real data */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-success" />
            <span className="text-xs text-muted-foreground">Focus Score</span>
          </div>
          <motion.p
            key={productivityScore}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
            className={`text-2xl font-bold ${getScoreColor(productivityScore)}`}
          >
            {productivityScore}%
          </motion.p>
          <p className="text-[10px] text-muted-foreground">{getScoreLabel(productivityScore)}</p>
        </div>
      </div>

      {/* Progress bar showing focus ratio */}
      <div className="mt-4 pt-3 border-t border-border/50">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="text-muted-foreground">Focus Quality</span>
          <span className={getScoreColor(productivityScore)}>{productivityScore}%</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <motion.div
            className={`h-full rounded-full ${
              productivityScore >= 90 ? 'bg-success' : 
              productivityScore >= 70 ? 'bg-warning' : 'bg-danger'
            }`}
            initial={false}
            animate={{ width: `${productivityScore}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
        <p className="text-[10px] text-muted-foreground/70 mt-2 text-center">
          All metrics are calculated from your actual behavior in this session
        </p>
      </div>
    </Card>
  );
};
