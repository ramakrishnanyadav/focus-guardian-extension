// hooks/useStats.ts - COMPATIBLE VERSION
import { useState, useEffect, useCallback } from 'react';
import { collection, query, orderBy, limit, getDocs, where, Timestamp } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';

interface DailyStats {
  date: string;
  totalSessions: number;
  completedSessions: number;
  totalFocusMinutes: number;
  averageFocusScore: number;
  totalDistractions: number;
  totalTabSwitches: number;
}

interface StatsSnapshot {
  totalSessions: number;
  completedSessions: number;
  totalFocusMinutes: number;
  averageFocusScore: number;
  totalDistractions: number;
  totalTabSwitches: number;
  currentStreak: number;
  longestStreak: number;
}

interface UseStatsReturn {
  stats: StatsSnapshot | null; // ✅ Added for compatibility
  todayStats: DailyStats | null;
  weeklyStats: DailyStats[]; // Changed from dailyStats
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function useStats(): UseStatsReturn {
  const [stats, setStats] = useState<StatsSnapshot | null>(null);
  const [todayStats, setTodayStats] = useState<DailyStats | null>(null);
  const [weeklyStats, setWeeklyStats] = useState<DailyStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const userId = auth.currentUser?.uid;

  const calculateDailyStats = async (dateStr: string): Promise<DailyStats> => {
    if (!userId) {
      return {
        date: dateStr,
        totalSessions: 0,
        completedSessions: 0,
        totalFocusMinutes: 0,
        averageFocusScore: 0,
        totalDistractions: 0,
        totalTabSwitches: 0,
      };
    }

    try {
      const date = new Date(dateStr);
      const startOfDay = new Date(date.setHours(0, 0, 0, 0)).getTime();
      const endOfDay = new Date(date.setHours(23, 59, 59, 999)).getTime();

      const sessionsRef = collection(db, `users/${userId}/focusSessions`);
      const q = query(
        sessionsRef,
        where('startedAt', '>=', startOfDay),
        where('startedAt', '<=', endOfDay),
        orderBy('startedAt', 'desc')
      );

      const snapshot = await getDocs(q);
      const sessions = snapshot.docs.map(doc => doc.data());
      const completed = sessions.filter(s => s.completed !== false);

      return {
        date: dateStr,
        totalSessions: sessions.length,
        completedSessions: completed.length,
        totalFocusMinutes: Math.round(
          completed.reduce((sum, s) => sum + (s.duration || 0), 0) / 60
        ),
        averageFocusScore: completed.length > 0
          ? Math.round(completed.reduce((sum, s) => sum + (s.focusScore || 0), 0) / completed.length)
          : 0,
        totalDistractions: completed.reduce((sum, s) => sum + (s.distractionCount || 0), 0),
        totalTabSwitches: completed.reduce((sum, s) => sum + (s.tabSwitches || 0), 0),
      };
    } catch (err) {
      console.error('Error calculating daily stats:', err);
      return {
        date: dateStr,
        totalSessions: 0,
        completedSessions: 0,
        totalFocusMinutes: 0,
        averageFocusScore: 0,
        totalDistractions: 0,
        totalTabSwitches: 0,
      };
    }
  };

  const calculateOverallStats = async (): Promise<StatsSnapshot> => {
    if (!userId) {
      return {
        totalSessions: 0,
        completedSessions: 0,
        totalFocusMinutes: 0,
        averageFocusScore: 0,
        totalDistractions: 0,
        totalTabSwitches: 0,
        currentStreak: 0,
        longestStreak: 0,
      };
    }

    try {
      // Get all sessions (limited to last 100 for performance)
      const sessionsRef = collection(db, `users/${userId}/focusSessions`);
      const q = query(sessionsRef, orderBy('startedAt', 'desc'), limit(100));
      const snapshot = await getDocs(q);
      
      const allSessions = snapshot.docs.map(doc => doc.data());
      const completed = allSessions.filter(s => s.completed !== false);

      return {
        totalSessions: allSessions.length,
        completedSessions: completed.length,
        totalFocusMinutes: Math.round(
          completed.reduce((sum, s) => sum + (s.duration || 0), 0) / 60
        ),
        averageFocusScore: completed.length > 0
          ? Math.round(completed.reduce((sum, s) => sum + (s.focusScore || 0), 0) / completed.length)
          : 0,
        totalDistractions: completed.reduce((sum, s) => sum + (s.distractionCount || 0), 0),
        totalTabSwitches: completed.reduce((sum, s) => sum + (s.tabSwitches || 0), 0),
        currentStreak: 0, // TODO: Calculate from daily completion
        longestStreak: 0,  // TODO: Calculate from history
      };
    } catch (err) {
      console.error('Error calculating overall stats:', err);
      return {
        totalSessions: 0,
        completedSessions: 0,
        totalFocusMinutes: 0,
        averageFocusScore: 0,
        totalDistractions: 0,
        totalTabSwitches: 0,
        currentStreak: 0,
        longestStreak: 0,
      };
    }
  };

  const refresh = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];

      // Calculate all stats in parallel
      const [overallStats, todayData, ...weeklyData] = await Promise.all([
        calculateOverallStats(),
        calculateDailyStats(todayStr),
        ...Array.from({ length: 7 }, (_, i) => {
          const date = new Date(today);
          date.setDate(date.getDate() - i);
          return calculateDailyStats(date.toISOString().split('T')[0]);
        }),
      ]);

      setStats(overallStats);
      setTodayStats(todayData);
      setWeeklyStats(weeklyData.reverse());

    } catch (err) {
      console.error('Failed to load stats:', err);
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { 
    stats, // ✅ Now included
    todayStats, 
    weeklyStats, // Use this instead of dailyStats
    loading, 
    error, 
    refresh 
  };
}

// Hook for quick today stats
export function useTodayStats() {
  const [stats, setStats] = useState({
    focusMinutes: 0,
    sessionsCompleted: 0,
    distractionsBlocked: 0,
    averageFocusScore: 0,
  });
  const [loading, setLoading] = useState(true);

  const userId = auth.currentUser?.uid;

  useEffect(() => {
    const loadStats = async () => {
      if (!userId) {
        setLoading(false);
        return;
      }

      try {
        const today = new Date();
        const startOfDay = new Date(today.setHours(0, 0, 0, 0)).getTime();

        const sessionsRef = collection(db, `users/${userId}/focusSessions`);
        const q = query(
          sessionsRef,
          where('startedAt', '>=', startOfDay),
          orderBy('startedAt', 'desc')
        );

        const snapshot = await getDocs(q);
        const sessions = snapshot.docs.map(doc => doc.data());
        const completed = sessions.filter(s => s.completed !== false);

        setStats({
          focusMinutes: Math.round(completed.reduce((sum, s) => sum + (s.duration || 0), 0) / 60),
          sessionsCompleted: completed.length,
          distractionsBlocked: completed.reduce((sum, s) => sum + (s.distractionCount || 0), 0),
          averageFocusScore: completed.length > 0
            ? Math.round(completed.reduce((sum, s) => sum + (s.focusScore || 0), 0) / completed.length)
            : 0,
        });
      } catch (err) {
        console.error('Failed to load today stats:', err);
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, [userId]);

  return { ...stats, loading };
}