import { motion } from 'framer-motion';
import { Trophy, Clock, Eye, Zap, X } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { FocusSession } from '@/hooks/useSessionHistory';

interface SessionSummaryProps {
  session: FocusSession;
  onClose: () => void;
}

export const SessionSummary = ({ session, onClose }: SessionSummaryProps) => {
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const getScoreEmoji = (score: number) => {
    if (score >= 90) return '🏆';
    if (score >= 70) return '🎯';
    if (score >= 50) return '💪';
    return '📈';
  };

  const getScoreMessage = (score: number, distractions: number) => {
    if (score >= 90 && distractions === 0) {
      return "Perfect session! You maintained laser focus throughout.";
    }
    if (score >= 90) {
      return "Excellent work! Your focus was outstanding.";
    }
    if (score >= 70) {
      return "Good session! A few distractions but you stayed on track.";
    }
    if (score >= 50) {
      return "Decent effort! Try to minimize tab switches next time.";
    }
    return "Keep practicing! Each session helps build your focus muscle.";
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 20 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
    >
      <Card className="w-full max-w-md p-6 relative">
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="absolute top-4 right-4"
        >
          <X className="w-4 h-4" />
        </Button>

        <div className="text-center mb-6">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', delay: 0.2 }}
            className="text-6xl mb-4"
          >
            {getScoreEmoji(session.focusScore)}
          </motion.div>
          <h2 className="text-2xl font-bold text-foreground mb-2">
            {session.completed ? 'Session Complete!' : 'Session Ended'}
          </h2>
          <p className="text-muted-foreground text-sm">
            {getScoreMessage(session.focusScore, session.distractionCount)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* Duration */}
          <div className="bg-muted/50 rounded-lg p-4 text-center">
            <Clock className="w-5 h-5 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{formatDuration(session.duration)}</p>
            <p className="text-xs text-muted-foreground">Duration</p>
          </div>

          {/* Focus Score */}
          <div className="bg-muted/50 rounded-lg p-4 text-center">
            <Zap className="w-5 h-5 text-success mx-auto mb-2" />
            <p className={`text-2xl font-bold ${
              session.focusScore >= 70 ? 'text-success' : 
              session.focusScore >= 50 ? 'text-warning' : 'text-danger'
            }`}>
              {session.focusScore}%
            </p>
            <p className="text-xs text-muted-foreground">Focus Score</p>
          </div>

          {/* Distractions */}
          <div className="bg-muted/50 rounded-lg p-4 text-center">
            <Eye className="w-5 h-5 text-warning mx-auto mb-2" />
            <p className={`text-2xl font-bold ${session.distractionCount === 0 ? 'text-success' : 'text-danger'}`}>
              {session.distractionCount}
            </p>
            <p className="text-xs text-muted-foreground">Distractions</p>
          </div>

          {/* Time Lost */}
          <div className="bg-muted/50 rounded-lg p-4 text-center">
            <Trophy className="w-5 h-5 text-danger mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">
              {Math.round(session.totalDistractionTime / 1000)}s
            </p>
            <p className="text-xs text-muted-foreground">Time Lost</p>
          </div>
        </div>

        <Button onClick={onClose} className="w-full" size="lg">
          Continue
        </Button>
      </Card>
    </motion.div>
  );
};
