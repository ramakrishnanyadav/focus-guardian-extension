import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  InterventionEvent,
  InterventionStrategy,
  InterventionSettings,
  PatternAnalysis,
  UserState,
  calculateInterventionStrategy,
  analyzePatterns,
  isNewUser,
  getCommunityAverages,
  filterRecentEvents,
  detectVacationMode,
} from '@/lib/interventionEngine';
import {
  initDatabase,
  getEvents,
  saveInterventionEvent,
  getUserState,
  aggregateDailyStats,
  clearOldEvents,
} from '@/lib/storage';
import { useSettings } from '@/hooks/useSettings';

interface UseInterventionReturn {
  // State
  isLoading: boolean;
  events: InterventionEvent[];
  userState: UserState | null;
  patterns: PatternAnalysis | null;
  
  // Strategy
  getStrategy: (appName: string) => InterventionStrategy;
  
  // Actions
  recordIntervention: (
    appName: string,
    outcome: 'resisted' | 'proceeded' | 'cancelled',
    interventionDelay: number
  ) => Promise<void>;
  
  // Insights
  isVulnerableHour: (hour: number) => boolean;
  isPeakFocusHour: (hour: number) => boolean;
  isVacationMode: boolean;
  successRateForHour: (hour: number) => number;
  getDailyStats: (date: string) => Promise<{
    date: string;
    totalInterventions: number;
    resistanceRate: number;
    topDistraction: string | null;
    vulnerableHours: number[];
    focusMinutes: number;
  }>;
  // Maintenance
  cleanupOldData: () => Promise<number>;
  refreshData: () => Promise<void>;
}

export const useIntervention = (): UseInterventionReturn => {
  const [isLoading, setIsLoading] = useState(true);
  const [events, setEvents] = useState<InterventionEvent[]>([]);
  const [userState, setUserState] = useState<UserState | null>(null);
  const [isVacationMode, setIsVacationMode] = useState(false);
  const { settings } = useSettings();
  
  // Initialize database and load data
  useEffect(() => {
    const init = async () => {
      try {
        await initDatabase();
        await loadData();
      } catch (error) {
        console.error('Failed to initialize intervention system:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    init();
  }, []);
  
  // Load data from IndexedDB
  const loadData = useCallback(async () => {
    try {
      const [loadedEvents, loadedState] = await Promise.all([
        getEvents(),
        getUserState(),
      ]);
      
      // Filter to recent events (90-day window)
      const recentEvents = filterRecentEvents(loadedEvents);
      setEvents(recentEvents);
      setUserState(loadedState);
      setIsVacationMode(detectVacationMode(recentEvents));
    } catch (error) {
      console.error('Failed to load intervention data:', error);
    }
  }, []);
  
  // Analyze patterns (memoized for performance)
  const patterns = useMemo((): PatternAnalysis | null => {
    if (events.length === 0) return null;
    
    // Use community averages for new users
    if (isNewUser(events)) {
      return getCommunityAverages();
    }
    
    return analyzePatterns(events);
  }, [events]);
  
  // Get intervention strategy for a specific app
  const getStrategy = useCallback(
    (appName: string): InterventionStrategy => {
      const currentHour = new Date().getHours();
      const currentStreak = userState?.currentStreak || 0;
      
      // Convert settings to InterventionSettings format
      const interventionSettings: InterventionSettings = {
        friction_level: settings.friction_level,
        breathing_enabled: settings.breathing_enabled,
        quotes_enabled: settings.quotes_enabled,
        adaptive_enabled: settings.adaptive_enabled,
        language_style: settings.language_style,
        trigger_opening_app: settings.trigger_opening_app,
        trigger_during_focus: settings.trigger_during_focus,
        context_awareness: settings.context_awareness,
      };
      
      return calculateInterventionStrategy(events, {
        hour: currentHour,
        appName,
        currentStreak,
      }, interventionSettings);
    },
    [events, userState, settings]
  );
  
  // Record an intervention outcome
  const recordIntervention = useCallback(
    async (
      appName: string,
      outcome: 'resisted' | 'proceeded' | 'cancelled',
      interventionDelay: number
    ) => {
      const now = new Date();
      
      try {
        await saveInterventionEvent({
          timestamp: Date.now(),
          appName,
          outcome,
          contextData: {
            hourOfDay: now.getHours(),
            dayOfWeek: now.getDay(),
            streakAtTime: userState?.currentStreak || 0,
            interventionDelay,
            minutesSinceLastCheck: 0, // Will be calculated on next strategy
          },
        });
        
        // Refresh data after recording
        await loadData();
      } catch (error) {
        console.error('Failed to record intervention:', error);
        throw error;
      }
    },
    [userState, loadData]
  );
  
  // Check if hour is vulnerable
  const isVulnerableHour = useCallback(
    (hour: number): boolean => {
      return patterns?.vulnerableHours.includes(hour) ?? false;
    },
    [patterns]
  );
  
  // Check if hour is peak focus
  const isPeakFocusHour = useCallback(
    (hour: number): boolean => {
      return patterns?.peakFocusHours.includes(hour) ?? false;
    },
    [patterns]
  );
  
  // Get success rate for a specific hour
  const successRateForHour = useCallback(
    (hour: number): number => {
      const hourStats = patterns?.hourlyStats.find((s) => s.hour === hour);
      return hourStats?.successRate ?? 0.5;
    },
    [patterns]
  );
  
  // Get daily stats
  const getDailyStats = useCallback(
    async (date: string) => {
      return aggregateDailyStats(date);
    },
    []
  );
  
  // Cleanup old data
  const cleanupOldData = useCallback(async (): Promise<number> => {
    try {
      const deletedCount = await clearOldEvents();
      await loadData(); // Refresh after cleanup
      return deletedCount;
    } catch (error) {
      console.error('Failed to cleanup old data:', error);
      return 0;
    }
  }, [loadData]);
  
  // Manual refresh
  const refreshData = useCallback(async () => {
    setIsLoading(true);
    await loadData();
    setIsLoading(false);
  }, [loadData]);
  
  return {
    isLoading,
    events,
    userState,
    patterns,
    getStrategy,
    recordIntervention,
    isVulnerableHour,
    isPeakFocusHour,
    isVacationMode,
    successRateForHour,
    getDailyStats,
    cleanupOldData,
    refreshData,
  };
};
