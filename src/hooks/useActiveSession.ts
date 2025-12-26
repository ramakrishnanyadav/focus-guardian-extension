// hooks/useActiveSession.ts - FIXED VERSION
import { useState, useEffect, useCallback } from 'react';
import { doc, setDoc, deleteDoc, onSnapshot, updateDoc, Timestamp } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';

export interface ActiveSession {
  startedAt: number;
  mode: 'focus' | 'break';
  source: 'web' | 'extension';
  status: 'active';
  strictMode?: boolean;
  distractionCount: number;
  tabSwitches: number;
  totalDistractionTime: number;
}

export interface CompletedSession {
  startedAt: number;
  endedAt: number;
  duration: number;
  mode: 'focus' | 'break';
  source: 'web' | 'extension';
  strictMode?: boolean;
  distractionCount: number;
  tabSwitches: number;
  totalDistractionTime: number;
  focusScore: number;
  completed: boolean;
}

export const useActiveSession = () => {
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const userId = auth.currentUser?.uid;

  // Listen to active session changes
  useEffect(() => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    console.log('🔄 Setting up active session listener for:', userId);
    const sessionRef = doc(db, `users/${userId}/activeSession/current`);

    const unsubscribe = onSnapshot(
      sessionRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          
          // Convert Firestore data to match extension format
          const session: ActiveSession = {
            startedAt: data.startedAt instanceof Timestamp 
              ? data.startedAt.toMillis() 
              : data.startedAt || Date.now(),
            mode: data.mode || 'focus',
            source: data.source || 'extension',
            status: 'active',
            strictMode: data.strictMode || false,
            distractionCount: data.distractionCount || 0,
            tabSwitches: data.tabSwitches || 0,
            totalDistractionTime: data.totalDistractionTime || 0,
          };
          
          console.log('✅ Active session detected:', session);
          setActiveSession(session);
        } else {
          console.log('ℹ️ No active session');
          setActiveSession(null);
        }
        setIsLoading(false);
      },
      (error) => {
        console.error('❌ Error listening to active session:', error);
        setIsLoading(false);
      }
    );

    return () => {
      console.log('🔌 Cleaning up session listener');
      unsubscribe();
    };
  }, [userId]);

  // Start a new focus session
  const startSession = useCallback(async (mode: 'focus' | 'break', strictMode: boolean = false) => {
    if (!userId) throw new Error('User not authenticated');

    const sessionRef = doc(db, `users/${userId}/activeSession/current`);
    const now = Date.now();

    const newSession = {
      startedAt: now, // Use milliseconds like extension
      mode,
      source: 'web' as const,
      status: 'active' as const,
      strictMode,
      distractionCount: 0,
      tabSwitches: 0,
      totalDistractionTime: 0,
    };

    await setDoc(sessionRef, newSession);
    console.log('✅ Session started from website');
  }, [userId]);

  // End the current session
  const endSession = useCallback(async (): Promise<CompletedSession | null> => {
    if (!userId || !activeSession) return null;

    const now = Date.now();
    const duration = Math.floor((now - activeSession.startedAt) / 1000); // seconds

    // Calculate focus score (same logic as extension)
    const totalDistractionMs = activeSession.totalDistractionTime || 0;
    const focusedTime = duration - (totalDistractionMs / 1000);
    const baseScore = focusedTime > 0 ? (focusedTime / duration) * 100 : 0;
    const distractionPenalty = (activeSession.distractionCount + activeSession.tabSwitches) * 5;
    const focusScore = Math.max(0, Math.min(100, Math.round(baseScore - distractionPenalty)));

    const completedSession: CompletedSession = {
      startedAt: activeSession.startedAt,
      endedAt: now,
      duration,
      mode: activeSession.mode,
      source: activeSession.source,
      strictMode: activeSession.strictMode,
      distractionCount: activeSession.distractionCount,
      tabSwitches: activeSession.tabSwitches,
      totalDistractionTime: activeSession.totalDistractionTime,
      focusScore,
      completed: true,
    };

    // Save to focusSessions collection (match extension structure)
    const sessionsRef = doc(db, `users/${userId}/focusSessions/${now}`);
    await setDoc(sessionsRef, completedSession);

    // Delete active session
    const activeRef = doc(db, `users/${userId}/activeSession/current`);
    await deleteDoc(activeRef);

    console.log('✅ Session completed from website:', {
      duration: `${duration}s`,
      focusScore: `${focusScore}%`,
      distractions: activeSession.distractionCount
    });

    return completedSession;
  }, [userId, activeSession]);

  return {
    activeSession,
    isLoading,
    isActive: !!activeSession,
    startSession,
    endSession,
  };
};