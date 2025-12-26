import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, RotateCcw, Coffee, Brain, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useActiveSession } from '@/hooks/useActiveSession';

interface FocusTimerProps {
  onSessionComplete?: (session: any) => void;
  onStateChange?: (state: 'idle' | 'focus' | 'break') => void;
}

const FOCUS_TIME = 25 * 60; // 25 minutes
const BREAK_TIME = 5 * 60; // 5 minutes

export const FocusTimer = ({ onSessionComplete, onStateChange }: FocusTimerProps) => {
  const [timeLeft, setTimeLeft] = useState(FOCUS_TIME);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  
  // 🔥 NEW: Connect to Firebase session management
  const { activeSession, startSession, endSession } = useActiveSession();
  
  const totalTime = mode === 'focus' ? FOCUS_TIME : BREAK_TIME;
  const progress = ((totalTime - timeLeft) / totalTime) * 100;
  const circumference = 2 * Math.PI * 140;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 🔥 UPDATED: Start session in Firebase
  const handleStart = useCallback(async () => {
    setIsRunning(true);
    onStateChange?.(mode);
    
    // Create session in Firebase
    try {
      await startSession(mode);
      console.log('✅ Focus session started');
    } catch (error) {
      console.error('❌ Failed to start session:', error);
    }
  }, [mode, onStateChange, startSession]);

  // 🔥 UPDATED: Pause (but don't end session)
  const handlePause = useCallback(() => {
    setIsRunning(false);
    onStateChange?.('idle');
    // Note: We don't end the session here, just pause the timer
  }, [onStateChange]);

  // 🔥 UPDATED: Reset timer and end session
  const handleReset = useCallback(async () => {
    setIsRunning(false);
    setTimeLeft(mode === 'focus' ? FOCUS_TIME : BREAK_TIME);
    onStateChange?.('idle');
    
    // End the active session if exists
    if (activeSession) {
      try {
        const completedSession = await endSession();
        if (completedSession && onSessionComplete) {
          onSessionComplete(completedSession);
        }
      } catch (error) {
        console.error('❌ Failed to end session:', error);
      }
    }
  }, [mode, onStateChange, activeSession, endSession, onSessionComplete]);

  // 🔥 UPDATED: Switch mode and end current session
  const switchMode = useCallback(async (newMode: 'focus' | 'break') => {
    // End current session if active
    if (activeSession && isRunning) {
      try {
        const completedSession = await endSession();
        if (completedSession && onSessionComplete) {
          onSessionComplete(completedSession);
        }
      } catch (error) {
        console.error('❌ Failed to end session:', error);
      }
    }
    
    setMode(newMode);
    setTimeLeft(newMode === 'focus' ? FOCUS_TIME : BREAK_TIME);
    setIsRunning(false);
    onStateChange?.('idle');
  }, [activeSession, isRunning, endSession, onSessionComplete, onStateChange]);

  // Timer countdown logic
  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      // Session complete
      setIsRunning(false);
      
      // End session in Firebase
      (async () => {
        if (activeSession) {
          try {
            const completedSession = await endSession();
            if (completedSession && onSessionComplete) {
              onSessionComplete(completedSession);
            }
          } catch (error) {
            console.error('❌ Failed to complete session:', error);
          }
        }
      })();
      
      if (mode === 'focus') {
        setSessionsCompleted(prev => prev + 1);
        // Auto-switch to break
        switchMode('break');
      } else {
        // Auto-switch back to focus
        switchMode('focus');
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, timeLeft, mode, activeSession, endSession, onSessionComplete, switchMode]);

  // 🔥 NEW: Sync with active session from Firebase
  useEffect(() => {
    if (activeSession && !isRunning) {
      // If there's an active session but timer isn't running, resume it
      const elapsed = Math.floor((Date.now() - activeSession.startedAt) / 1000);
      const targetTime = activeSession.mode === 'focus' ? FOCUS_TIME : BREAK_TIME;
      const remaining = Math.max(0, targetTime - elapsed);
      
      setMode(activeSession.mode);
      setTimeLeft(remaining);
      
      if (remaining > 0) {
        setIsRunning(true);
        onStateChange?.(activeSession.mode);
      }
    } else if (!activeSession && isRunning) {
      // Session was ended externally, stop the timer
      setIsRunning(false);
      onStateChange?.('idle');
    }
  }, [activeSession]); // Only run when activeSession changes

  return (
    <Card className="glass-card p-6 relative overflow-hidden">
      {/* Background glow effect */}
      <motion.div
        className="absolute inset-0 opacity-20"
        animate={{
          background: isRunning
            ? mode === 'focus'
              ? ['radial-gradient(circle at 50% 50%, hsl(var(--primary)) 0%, transparent 70%)',
                 'radial-gradient(circle at 50% 50%, hsl(var(--success)) 0%, transparent 70%)']
              : ['radial-gradient(circle at 50% 50%, hsl(var(--success)) 0%, transparent 70%)',
                 'radial-gradient(circle at 50% 50%, hsl(var(--primary)) 0%, transparent 70%)']
            : 'radial-gradient(circle at 50% 50%, transparent 0%, transparent 70%)'
        }}
        transition={{ duration: 2, repeat: Infinity, repeatType: 'reverse' }}
      />

      <div className="relative z-10">
        {/* Mode tabs */}
        <div className="flex justify-center gap-2 mb-6">
          <Button
            variant={mode === 'focus' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => switchMode('focus')}
            className="gap-2"
            disabled={isRunning}
          >
            <Brain className="w-4 h-4" />
            Focus
          </Button>
          <Button
            variant={mode === 'break' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => switchMode('break')}
            className="gap-2"
            disabled={isRunning}
          >
            <Coffee className="w-4 h-4" />
            Break
          </Button>
        </div>

        {/* Timer ring */}
        <div className="relative w-80 h-80 mx-auto">
          {/* Background ring */}
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="160"
              cy="160"
              r="140"
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth="8"
              opacity="0.3"
            />
            {/* Progress ring */}
            <motion.circle
              cx="160"
              cy="160"
              r="140"
              fill="none"
              stroke={mode === 'focus' ? 'hsl(var(--primary))' : 'hsl(var(--success))'}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              initial={false}
              animate={{ strokeDashoffset }}
              transition={{ duration: 0.5, ease: 'linear' }}
            />
          </svg>

          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="text-center"
              >
                {/* Mode icon */}
                <motion.div
                  className={`mx-auto mb-2 w-12 h-12 rounded-full flex items-center justify-center ${
                    mode === 'focus' ? 'bg-primary/20' : 'bg-success/20'
                  }`}
                  animate={isRunning ? { scale: [1, 1.1, 1] } : {}}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  {mode === 'focus' ? (
                    <Zap className="w-6 h-6 text-primary" />
                  ) : (
                    <Coffee className="w-6 h-6 text-success" />
                  )}
                </motion.div>

                {/* Time display */}
                <motion.span
                  className="text-6xl font-bold text-foreground tracking-tight"
                  animate={isRunning && timeLeft <= 10 ? { scale: [1, 1.05, 1] } : {}}
                  transition={{ duration: 0.5, repeat: Infinity }}
                >
                  {formatTime(timeLeft)}
                </motion.span>

                {/* Status text */}
                <p className="text-muted-foreground mt-2 text-sm">
                  {isRunning
                    ? mode === 'focus'
                      ? 'Deep focus mode active...'
                      : 'Recharging...'
                    : 'Ready to focus'}
                </p>
                
                {/* 🔥 NEW: Show Firebase sync status */}
                {activeSession && (
                  <p className="text-xs text-success mt-1 flex items-center justify-center gap-1">
                    <span className="w-1.5 h-1.5 bg-success rounded-full animate-pulse" />
                    Synced with Firebase
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Animated particles when running */}
          {isRunning && (
            <div className="absolute inset-0 pointer-events-none">
              {[...Array(6)].map((_, i) => (
                <motion.div
                  key={i}
                  className={`absolute w-2 h-2 rounded-full ${
                    mode === 'focus' ? 'bg-primary' : 'bg-success'
                  }`}
                  initial={{
                    x: 160,
                    y: 160,
                    scale: 0,
                    opacity: 0.8,
                  }}
                  animate={{
                    x: 160 + Math.cos((i / 6) * Math.PI * 2) * 120,
                    y: 160 + Math.sin((i / 6) * Math.PI * 2) * 120,
                    scale: [0, 1, 0],
                    opacity: [0.8, 0.4, 0],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    delay: i * 0.3,
                    ease: 'easeOut',
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex justify-center gap-4 mt-6">
          <Button
            variant="outline"
            size="icon"
            onClick={handleReset}
            className="w-12 h-12 rounded-full"
            disabled={!isRunning && !activeSession}
          >
            <RotateCcw className="w-5 h-5" />
          </Button>
          
          <Button
            size="lg"
            onClick={isRunning ? handlePause : handleStart}
            className={`w-16 h-16 rounded-full ${
              mode === 'focus'
                ? 'bg-primary hover:bg-primary/90'
                : 'bg-success hover:bg-success/90'
            }`}
          >
            {isRunning ? (
              <Pause className="w-6 h-6" />
            ) : (
              <Play className="w-6 h-6 ml-1" />
            )}
          </Button>
        </div>

        {/* Sessions completed */}
        <div className="flex justify-center items-center gap-2 mt-6">
          <span className="text-muted-foreground text-sm">Sessions today:</span>
          <div className="flex gap-1">
            {[...Array(4)].map((_, i) => (
              <motion.div
                key={i}
                className={`w-3 h-3 rounded-full ${
                  i < sessionsCompleted ? 'bg-primary' : 'bg-muted'
                }`}
                initial={false}
                animate={i < sessionsCompleted ? { scale: [1, 1.3, 1] } : {}}
                transition={{ delay: i * 0.1 }}
              />
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
};