// components/SessionHistory.tsx - Example with SessionBadge integration
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FocusSession } from '@/hooks/useSessionHistory';
import { SessionBadge } from '@/components/ui/SessionBadge';
import { Clock, Target, AlertCircle, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface SessionHistoryProps {
  sessions: FocusSession[];
  onClear: () => void;
}

export const SessionHistory = ({ sessions, onClear }: SessionHistoryProps) => {
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const getFocusScoreColor = (score: number) => {
    if (score >= 80) return 'text-success';
    if (score >= 60) return 'text-warning';
    return 'text-danger';
  };

  if (sessions.length === 0) {
    return (
      <Card className="glass-card p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Session History</h3>
        <p className="text-sm text-muted-foreground text-center py-8">
          No sessions yet. Complete a focus session to see your history!
        </p>
      </Card>
    );
  }

  return (
    <Card className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Session History</h3>
        {sessions.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="text-danger hover:text-danger hover:bg-danger/10"
          >
            <Trash2 className="w-4 h-4 mr-1" />
            Clear
          </Button>
        )}
      </div>

      <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
        {sessions.map((session, index) => (
          <motion.div
            key={session.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`p-4 rounded-lg border ${
              session.completed 
                ? 'bg-success/5 border-success/20' 
                : 'bg-warning/5 border-warning/20'
            }`}
          >
            {/* Header with time and badges */}
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="w-4 h-4" />
                {formatTime(session.startTime)}
              </div>
              
              {/* Session Source Badges */}
              <SessionBadge
                source={session.source}
                strictMode={session.strictMode}
                tabSwitches={session.tabSwitches}
              />
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-3 text-center">
              {/* Duration */}
              <div>
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Clock className="w-3 h-3 text-primary" />
                  <span className="text-xs text-muted-foreground">Duration</span>
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {formatDuration(session.duration)}
                </p>
              </div>

              {/* Distractions */}
              <div>
                <div className="flex items-center justify-center gap-1 mb-1">
                  <AlertCircle className="w-3 h-3 text-warning" />
                  <span className="text-xs text-muted-foreground">
                    {session.strictMode && session.source === 'extension' ? 'Tabs' : 'Distractions'}
                  </span>
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {session.strictMode && session.source === 'extension' 
                    ? session.tabSwitches || 0 
                    : session.distractionCount}
                </p>
              </div>

              {/* Focus Score */}
              <div>
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Target className="w-3 h-3 text-success" />
                  <span className="text-xs text-muted-foreground">Score</span>
                </div>
                <p className={`text-sm font-semibold ${getFocusScoreColor(session.focusScore)}`}>
                  {session.focusScore}%
                </p>
              </div>
            </div>

            {/* Status Badge */}
            {!session.completed && (
              <div className="mt-2 pt-2 border-t border-border/50">
                <span className="text-xs text-warning">⚠️ Incomplete Session</span>
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </Card>
  );
};