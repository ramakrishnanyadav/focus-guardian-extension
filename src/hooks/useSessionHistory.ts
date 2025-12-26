// hooks/useSessionHistory.ts - UPDATED TO READ FROM FIREBASE
import { useState, useEffect, useCallback } from 'react';
import { collection, query, orderBy, limit, onSnapshot, Timestamp } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';

export interface FocusSession {
  id: string;
  startTime: number;
  endTime: number;
  duration: number; // seconds
  distractionCount: number;
  totalDistractionTime: number; // ms
  tabSwitches?: number; // NEW - from extension
  focusScore: number;
  type: 'focus' | 'break';
  source?: 'web' | 'extension'; // NEW - track where it came from
  strictMode?: boolean; // NEW - from extension
  completed: boolean;
}

const STORAGE_KEY = 'focusflow_sessions';

export const useSessionHistory = () => {
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const userId = auth.currentUser?.uid;

  // 🔥 NEW: Load sessions from Firebase + LocalStorage
  useEffect(() => {
    if (!userId) {
      // Load from localStorage only if not authenticated
      loadLocalSessions();
      return;
    }

    // Load Firebase sessions (real-time)
    const sessionsRef = collection(db, `users/${userId}/focusSessions`);
    const q = query(
      sessionsRef,
      orderBy('endedAt', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const firebaseSessions: FocusSession[] = [];
        
        snapshot.forEach((doc) => {
          const data = doc.data();
          
          firebaseSessions.push({
            id: doc.id,
            startTime: data.startedAt instanceof Timestamp 
              ? data.startedAt.toMillis() 
              : data.startedAt || Date.now(),
            endTime: data.endedAt instanceof Timestamp 
              ? data.endedAt.toMillis() 
              : data.endedAt || Date.now(),
            duration: data.duration || 0,
            distractionCount: data.distractionCount || 0,
            tabSwitches: data.tabSwitches || 0,
            totalDistractionTime: data.totalDistractionTime || 0,
            focusScore: data.focusScore || 0,
            type: 'focus',
            source: data.source || 'extension',
            strictMode: data.strictMode || false,
            completed: data.completed !== false,
          });
        });

        // Merge with local storage sessions
        const localSessions = loadLocalSessionsSync();
        
        // Combine and deduplicate by ID
        const combinedMap = new Map<string, FocusSession>();
        
        // Add local sessions first
        localSessions.forEach(s => combinedMap.set(s.id, s));
        
        // Add Firebase sessions (will overwrite duplicates)
        firebaseSessions.forEach(s => combinedMap.set(s.id, s));
        
        // Convert to array and sort
        const combined = Array.from(combinedMap.values())
          .sort((a, b) => b.startTime - a.startTime);
        
        setSessions(combined);
        setIsLoading(false);
      },
      (error) => {
        console.error('Error loading Firebase sessions:', error);
        // Fallback to local storage
        loadLocalSessions();
      }
    );

    return () => unsubscribe();
  }, [userId]);

  // Load from localStorage (sync)
  const loadLocalSessionsSync = (): FocusSession[] => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored) as FocusSession[];
      }
    } catch (err) {
      console.error('Failed to load local sessions:', err);
    }
    return [];
  };

  // Load from localStorage (async for initial load)
  const loadLocalSessions = () => {
    try {
      const sessions = loadLocalSessionsSync();
      setSessions(sessions.sort((a, b) => b.startTime - a.startTime));
    } catch (err) {
      console.error('Failed to load session history:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Save session (only saves to localStorage, Firebase handled by extension)
  const saveSession = useCallback((session: Omit<FocusSession, 'id'>) => {
    const newSession: FocusSession = {
      ...session,
      id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      source: 'web', // Mark as web session
    };

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const current = stored ? (JSON.parse(stored) as FocusSession[]) : [];

      const updated = [newSession, ...current]
        .sort((a, b) => b.startTime - a.startTime)
        .slice(0, 100);

      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setSessions(prev => [newSession, ...prev].slice(0, 100));
    } catch (err) {
      console.error('Failed to save session history:', err);
      setSessions(prev => [newSession, ...prev].slice(0, 100));
    }

    return newSession;
  }, []);

  // Get today's sessions
  const getTodaySessions = useCallback(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStart = today.getTime();
    
    return sessions.filter(s => s.startTime >= todayStart && s.type === 'focus');
  }, [sessions]);

  // Get stats
  const getStats = useCallback(() => {
    const todaySessions = getTodaySessions();
    const completedToday = todaySessions.filter(s => s.completed);
    const extensionSessions = sessions.filter(s => s.source === 'extension');
    const webSessions = sessions.filter(s => s.source === 'web');
    
    return {
      totalSessions: sessions.length,
      todaySessions: todaySessions.length,
      todayCompleted: completedToday.length,
      todayFocusMinutes: Math.round(todaySessions.reduce((sum, s) => sum + s.duration, 0) / 60),
      todayDistractions: todaySessions.reduce((sum, s) => sum + s.distractionCount, 0),
      todayTabSwitches: todaySessions.reduce((sum, s) => sum + (s.tabSwitches || 0), 0),
      averageFocusScore: todaySessions.length > 0 
        ? Math.round(todaySessions.reduce((sum, s) => sum + s.focusScore, 0) / todaySessions.length)
        : 0,
      extensionSessions: extensionSessions.length,
      webSessions: webSessions.length,
    };
  }, [sessions, getTodaySessions]);

  // Clear all history
  const clearHistory = useCallback(() => {
    setSessions([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return {
    sessions,
    isLoading,
    saveSession,
    getTodaySessions,
    getStats,
    clearHistory,
  };
};