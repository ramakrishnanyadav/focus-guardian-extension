// pages/Index.tsx - FIREBASE VERSION WITH EXTENSION SYNC
import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ParticleBackground } from '@/components/ParticleBackground';
import { FocusTimer } from '@/components/FocusTimer';
import { FocusMetrics } from '@/components/FocusMetrics';
import { VoiceControl } from '@/components/VoiceControl';
import { AICoach } from '@/components/AICoach';
import { HeroStreak } from '@/components/HeroStreak';
import { SessionSummary } from '@/components/SessionSummary';
import { SessionHistory } from '@/components/SessionHistory';
import { Sidebar } from '@/components/Sidebar';
import { MobileNav } from '@/components/MobileNav';
import { SyncStatusIndicator } from '@/components/SyncStatusIndicator';
import { useStats } from '@/hooks/useStats';
import { useActiveSession } from '@/hooks/useActiveSession';
import { useSessionHistory } from '@/hooks/useSessionHistory';
import { useSettings } from '@/hooks/useSettings';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { AlertTriangle, Shield, ShieldOff, Zap } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { FocusSession } from '@/hooks/useSessionHistory';

const Index = () => {
  const { user } = useAuth();
  
  // State
  const [showSummary, setShowSummary] = useState(false);
  const [lastSession, setLastSession] = useState<FocusSession | null>(null);
  
  // Hooks
  const { stats, todayStats, weeklyStats, loading: statsLoading, refresh } = useStats();
  const { activeSession, isLoading: sessionLoading, startSession, endSession } = useActiveSession();
  const { sessions, getStats, clearHistory } = useSessionHistory();
  const { settings, updateSettings } = useSettings();

  // Get session stats
  const sessionStats = getStats();

  // Determine focus state from active session
  const focusState = activeSession ? 'focus' : 'idle';
  const isSessionActive = !!activeSession;

  // Get focus mode type from settings
  const focusModeType = (settings.focus_mode_type as 'flexible' | 'strict') || 'flexible';

  // Calculate elapsed time for active session
  const [elapsedTime, setElapsedTime] = useState(0);
  useEffect(() => {
    if (!activeSession) {
      setElapsedTime(0);
      return;
    }

    const updateElapsed = () => {
      const elapsed = Math.floor((Date.now() - activeSession.startedAt) / 1000);
      setElapsedTime(elapsed);
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);
    return () => clearInterval(interval);
  }, [activeSession]);

  // Handle session start
  const handleSessionStart = useCallback(async (type: 'focus' | 'break', strictMode: boolean = false) => {
    try {
      await startSession(type, strictMode);
      toast.success(`${type === 'focus' ? '🔥 Focus' : '☕ Break'} session started!`);
    } catch (error: any) {
      toast.error('Failed to start session: ' + error.message);
    }
  }, [startSession]);

  // Handle session end
  const handleSessionEnd = useCallback(async () => {
    if (!activeSession) return;

    try {
      const completedSession = await endSession();
      
      if (completedSession) {
        // Convert to FocusSession format for summary
        const session: FocusSession = {
          id: `session_${completedSession.endedAt}`,
          startTime: completedSession.startedAt,
          endTime: completedSession.endedAt,
          duration: completedSession.duration,
          distractionCount: completedSession.distractionCount,
          tabSwitches: completedSession.tabSwitches || 0,
          totalDistractionTime: completedSession.totalDistractionTime,
          focusScore: completedSession.focusScore,
          type: 'focus',
          source: completedSession.source,
          strictMode: completedSession.strictMode,
          completed: true,
        };

        setLastSession(session);
        setShowSummary(true);
        
        toast.success(`Session completed! Focus score: ${completedSession.focusScore}%`);
        refresh(); // Refresh stats
      }
    } catch (error: any) {
      toast.error('Failed to end session: ' + error.message);
    }
  }, [activeSession, endSession, refresh]);

  // Handle timer completion (from FocusTimer component)
  const handleSessionComplete = useCallback(async (session: any) => {
    if (session?.type === 'focus') {
      await handleSessionEnd();
    } else {
      toast.success('Break complete! Ready for another focus session?');
    }
  }, [handleSessionEnd]);

  // Handle state change (from FocusTimer component)
  const handleStateChange = useCallback(async (state: 'idle' | 'focus' | 'break') => {
    if (state === 'focus') {
      await handleSessionStart('focus', focusModeType === 'strict');
    } else if (state === 'idle' && isSessionActive) {
      await handleSessionEnd();
    }
  }, [handleSessionStart, handleSessionEnd, isSessionActive, focusModeType]);

  // Voice commands
  const handleVoiceCommand = useCallback(async (command: string) => {
    switch (command) {
      case 'start':
        await handleSessionStart('focus', focusModeType === 'strict');
        toast.success('Starting focus session via voice command');
        break;
      case 'stop':
      case 'pause':
        if (isSessionActive) {
          await handleSessionEnd();
        }
        break;
      case 'status':
        if (isSessionActive && activeSession) {
          const elapsed = Math.floor((Date.now() - activeSession.startedAt) / 1000);
          const mins = Math.floor(elapsed / 60);
          toast.info(`Current session: ${mins} minutes, ${activeSession.distractionCount} distractions`);
        } else {
          toast.info('No active session');
        }
        break;
      case 'help':
        toast.info('Voice commands: start focus, pause, stop, check status');
        break;
    }
  }, [handleSessionStart, handleSessionEnd, isSessionActive, activeSession, focusModeType]);

  // Current stats for voice control and AI coach
  const currentStats = {
    streak: stats?.currentStreak ?? 0,
    sessionsToday: sessionStats.todaySessions,
    focusMinutes: sessionStats.todayFocusMinutes,
  };

  // Show sync status based on active session source
  const sessionSource = activeSession?.source;
  const isExtensionSession = sessionSource === 'extension';

  return (
    <div className="min-h-screen animated-gradient-bg relative overflow-hidden">
      <ParticleBackground />
      
      {/* Session Summary Modal */}
      <AnimatePresence>
        {showSummary && lastSession && (
          <SessionSummary
            session={lastSession}
            onClose={() => setShowSummary(false)}
          />
        )}
      </AnimatePresence>
      
      <div className="relative z-10 flex min-h-screen">
        <Sidebar />
        <MobileNav />
        
        <main className="flex-1 p-4 lg:p-6 lg:ml-64 pt-20 lg:pt-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            {/* Mobile header with sync status */}
            <header className="lg:hidden flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg gradient-danger flex items-center justify-center">
                  <Zap className="w-5 h-5 text-foreground" />
                </div>
                <h1 className="text-xl font-bold text-foreground">Focus Flame</h1>
              </div>
              <SyncStatusIndicator />
            </header>

            {/* Desktop sync status */}
            <div className="hidden lg:flex justify-end mb-4">
              <SyncStatusIndicator />
            </div>

            {/* Extension Session Banner */}
            {isExtensionSession && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4"
              >
                <Card className="p-3 border-success bg-success/10">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-success flex items-center gap-2">
                      <Zap className="w-4 h-4" />
                      Session started from browser extension (synced)
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {activeSession.strictMode ? 'Strict Mode' : 'Flexible Mode'}
                    </span>
                  </div>
                </Card>
              </motion.div>
            )}

            {/* Focus Mode Toggle */}
            <Card className="glass-card p-3 mb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {focusModeType === 'strict' ? (
                    <Shield className="w-5 h-5 text-warning" />
                  ) : (
                    <ShieldOff className="w-5 h-5 text-muted-foreground" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {focusModeType === 'strict' ? 'Strict Mode' : 'Flexible Mode'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {focusModeType === 'strict' 
                        ? 'Tab switches tracked as distractions' 
                        : 'Free to browse productive sites'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => updateSettings({ 
                    focus_mode_type: focusModeType === 'strict' ? 'flexible' : 'strict' 
                  })}
                  disabled={isSessionActive}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    isSessionActive
                      ? 'opacity-50 cursor-not-allowed bg-muted'
                      : focusModeType === 'strict'
                      ? 'bg-warning/20 text-warning hover:bg-warning/30'
                      : 'bg-primary/20 text-primary hover:bg-primary/30'
                  }`}
                >
                  {isSessionActive ? 'In Session' : `Switch to ${focusModeType === 'strict' ? 'Flexible' : 'Strict'}`}
                </button>
              </div>
            </Card>

            {/* Active Session Warning */}
            {isSessionActive && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4"
              >
                <Card className="p-3 border-primary bg-primary/10">
                  <p className="text-sm text-center text-primary">
                    🎯 Focus session active — stay focused or end the session to save your progress
                  </p>
                </Card>
              </motion.div>
            )}

            {/* Hero streak */}
            <section className="text-center mb-6">
              <HeroStreak />
            </section>

            {/* Today's Stats Summary */}
            {sessionStats.todaySessions > 0 && (
              <Card className="glass-card p-4 mb-6">
                <div className="grid grid-cols-4 gap-4 text-center">
                  <div>
                    <p className="text-2xl font-bold text-primary">{sessionStats.todaySessions}</p>
                    <p className="text-xs text-muted-foreground">Sessions</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-success">{sessionStats.todayFocusMinutes}m</p>
                    <p className="text-xs text-muted-foreground">Focus Time</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-warning">
                      {sessionStats.todayDistractions + sessionStats.todayTabSwitches}
                    </p>
                    <p className="text-xs text-muted-foreground">Interruptions</p>
                  </div>
                  <div>
                    <p className={`text-2xl font-bold ${sessionStats.averageFocusScore >= 70 ? 'text-success' : 'text-warning'}`}>
                      {sessionStats.averageFocusScore}%
                    </p>
                    <p className="text-xs text-muted-foreground">Avg Score</p>
                  </div>
                </div>
              </Card>
            )}

            {/* Main grid: Timer + Sidebar content */}
            <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6">
              {/* Left column: Timer and metrics */}
              <div className="space-y-6">
                {/* Focus Timer */}
                <FocusTimer
                  onSessionComplete={handleSessionComplete}
                  onStateChange={handleStateChange}
                />

                {/* Real Focus Metrics */}
                <FocusMetrics
                  focusState={focusState}
                  isActive={isSessionActive}
                  distractionCount={activeSession?.distractionCount || 0}
                  totalDistractionTime={activeSession?.totalDistractionTime || 0}
                  sessionStartTime={activeSession?.startedAt}
                />

                {/* Session History */}
                <SessionHistory
                  sessions={sessions}
                  onClear={clearHistory}
                />

                {/* Voice Control */}
                <Card className="glass-card p-6">
                  <h3 className="text-sm font-medium text-muted-foreground text-center mb-4">Voice Control</h3>
                  <VoiceControl
                    onCommand={handleVoiceCommand}
                    isTimerRunning={isSessionActive}
                    currentStats={currentStats}
                  />
                </Card>
              </div>

              {/* Right column: AI Coach and info */}
              <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
                {/* AI Focus Coach */}
                <AICoach
                  streak={stats?.currentStreak ?? 0}
                  sessionsToday={sessionStats.todaySessions}
                  focusMinutes={sessionStats.todayFocusMinutes}
                  successRate={sessionStats.averageFocusScore || 85}
                />

                {/* How it works card */}
                <Card className="glass-card p-4">
                  <h3 className="font-semibold text-foreground mb-3">How It Works</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <span className="text-primary font-bold">1.</span>
                      Start sessions from website or extension
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary font-bold">2.</span>
                      Sessions sync automatically across devices
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary font-bold">3.</span>
                      Extension tracks distractions and tab switches
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary font-bold">4.</span>
                      View detailed analytics and history
                    </li>
                  </ul>
                </Card>

                {/* Extension Info */}
                <Card className="glass-card p-4 bg-primary/5 border-primary/20">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                      <Zap className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground mb-1">Browser Extension</h4>
                      <p className="text-xs text-muted-foreground mb-2">
                        Install the extension to block distracting sites and track focus in real-time
                      </p>
                      <span className="text-xs text-primary">
                        {isExtensionSession ? '✓ Extension Active' : 'Install from Chrome Web Store'}
                      </span>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Index;