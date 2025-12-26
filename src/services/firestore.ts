// services/firestore.ts - Complete with proper TypeScript types

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  DocumentSnapshot,
  QuerySnapshot,
  DocumentData,
  onSnapshot,
  Unsubscribe,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';

// ============================================
// TYPES & INTERFACES
// ============================================

export interface UserProfile {
  id?: string;
  email: string;
  displayName: string;
  currentStreak: number;
  longestStreak: number;
  totalFocusMinutes: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface FocusSession {
  id?: string;
  userId: string;
  startTime: Timestamp;
  endTime: Timestamp | null;
  duration: number; // minutes
  focusScore: number;
  distractions: number;
  websitesBlocked: string[];
  completed: boolean;
  createdAt: Timestamp;
}

export interface BlockedWebsite {
  id?: string;
  userId: string;
  url: string;
  category: string;
  addedAt: Timestamp;
  timesBlocked: number;
}

export interface DailyStats {
  id?: string;
  userId: string;
  date: string; // YYYY-MM-DD
  totalFocusMinutes: number;
  sessionsCompleted: number;
  distractionsCount: number;
  focusScore: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Achievement {
  id?: string;
  userId: string;
  type: string;
  title: string;
  description: string;
  unlockedAt: Timestamp;
  icon: string;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function getUserId(): string {
  const user = auth.currentUser;
  if (!user) throw new Error('User not authenticated');
  return user.uid;
}

function getUserRef(userId: string) {
  return doc(db, 'users', userId);
}

function getUserCollection(userId: string, collectionName: string) {
  return collection(db, 'users', userId, collectionName);
}

// ============================================
// USER PROFILE FUNCTIONS
// ============================================

export async function createUserProfile(
  userId: string,
  profile: Partial<UserProfile>
): Promise<void> {
  const profileRef = doc(db, 'users', userId, 'profile', 'data');
  await setDoc(profileRef, {
    email: profile.email || '',
    displayName: profile.displayName || 'Focus Warrior',
    currentStreak: 0,
    longestStreak: 0,
    totalFocusMinutes: 0,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    ...profile
  });
}

export async function getUserProfile(userId?: string): Promise<UserProfile | null> {
  const uid = userId || getUserId();
  const profileRef = doc(db, 'users', uid, 'profile', 'data');
  const profileSnap = await getDoc(profileRef);
  
  if (profileSnap.exists()) {
    return { id: profileSnap.id, ...profileSnap.data() } as UserProfile;
  }
  return null;
}

export async function updateUserProfile(
  updates: Partial<UserProfile>
): Promise<void> {
  const userId = getUserId();
  const profileRef = doc(db, 'users', userId, 'profile', 'data');
  await updateDoc(profileRef, {
    ...updates,
    updatedAt: Timestamp.now()
  });
}

export async function updateStreak(
  currentStreak: number,
  longestStreak?: number
): Promise<void> {
  const userId = getUserId();
  const profileRef = doc(db, 'users', userId, 'profile', 'data');
  
  const updates: any = {
    currentStreak,
    updatedAt: Timestamp.now()
  };
  
  if (longestStreak !== undefined) {
    updates.longestStreak = longestStreak;
  }
  
  await updateDoc(profileRef, updates);
}

// ============================================
// FOCUS SESSION FUNCTIONS
// ============================================

export async function createFocusSession(
  sessionData: Omit<FocusSession, 'id' | 'userId' | 'createdAt'>
): Promise<string> {
  const userId = getUserId();
  const sessionsRef = getUserCollection(userId, 'sessions');
  
  const docRef = await addDoc(sessionsRef, {
    userId,
    ...sessionData,
    createdAt: Timestamp.now()
  });
  
  return docRef.id;
}

export async function updateFocusSession(
  sessionId: string,
  updates: Partial<FocusSession>
): Promise<void> {
  const userId = getUserId();
  const sessionRef = doc(db, 'users', userId, 'sessions', sessionId);
  await updateDoc(sessionRef, updates);
}

export async function endFocusSession(
  sessionId: string,
  duration: number,
  focusScore: number,
  distractions: number
): Promise<void> {
  const userId = getUserId();
  const sessionRef = doc(db, 'users', userId, 'sessions', sessionId);
  
  await updateDoc(sessionRef, {
    endTime: Timestamp.now(),
    duration,
    focusScore,
    distractions,
    completed: true
  });
  
  // Update user's total focus minutes
  const profile = await getUserProfile(userId);
  if (profile) {
    await updateUserProfile({
      totalFocusMinutes: (profile.totalFocusMinutes || 0) + duration
    });
  }
}

export async function getFocusSessions(
  limitCount: number = 10
): Promise<FocusSession[]> {
  const userId = getUserId();
  const sessionsRef = getUserCollection(userId, 'sessions');
  const q = query(
    sessionsRef,
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc: DocumentSnapshot<DocumentData>) => ({
    id: doc.id,
    ...doc.data()
  } as FocusSession));
}

export async function getTodaysSessions(): Promise<FocusSession[]> {
  const userId = getUserId();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const sessionsRef = getUserCollection(userId, 'sessions');
  const q = query(
    sessionsRef,
    where('startTime', '>=', Timestamp.fromDate(today)),
    orderBy('startTime', 'desc')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc: DocumentSnapshot<DocumentData>) => ({
    id: doc.id,
    ...doc.data()
  } as FocusSession));
}

export async function getSessionById(sessionId: string): Promise<FocusSession | null> {
  const userId = getUserId();
  const sessionRef = doc(db, 'users', userId, 'sessions', sessionId);
  const sessionSnap = await getDoc(sessionRef);
  
  if (sessionSnap.exists()) {
    return { id: sessionSnap.id, ...sessionSnap.data() } as FocusSession;
  }
  return null;
}

// ============================================
// BLOCKED WEBSITES FUNCTIONS
// ============================================

export async function addBlockedWebsite(
  url: string,
  category: string = 'social'
): Promise<string> {
  const userId = getUserId();
  const blockedRef = getUserCollection(userId, 'blockedWebsites');
  
  const docRef = await addDoc(blockedRef, {
    userId,
    url,
    category,
    addedAt: Timestamp.now(),
    timesBlocked: 0
  });
  
  return docRef.id;
}

export async function removeBlockedWebsite(websiteId: string): Promise<void> {
  const userId = getUserId();
  const websiteRef = doc(db, 'users', userId, 'blockedWebsites', websiteId);
  await deleteDoc(websiteRef);
}

export async function getBlockedWebsites(): Promise<BlockedWebsite[]> {
  const userId = getUserId();
  const blockedRef = getUserCollection(userId, 'blockedWebsites');
  const snapshot = await getDocs(blockedRef);
  
  return snapshot.docs.map((doc: DocumentSnapshot<DocumentData>) => ({
    id: doc.id,
    ...doc.data()
  } as BlockedWebsite));
}

export async function incrementBlockCount(websiteId: string): Promise<void> {
  const userId = getUserId();
  const websiteRef = doc(db, 'users', userId, 'blockedWebsites', websiteId);
  const websiteSnap = await getDoc(websiteRef);
  
  if (websiteSnap.exists()) {
    const currentCount = websiteSnap.data().timesBlocked || 0;
    await updateDoc(websiteRef, {
      timesBlocked: currentCount + 1
    });
  }
}

// ============================================
// DAILY STATS FUNCTIONS
// ============================================

export async function updateDailyStats(
  date: string,
  stats: Partial<DailyStats>
): Promise<void> {
  const userId = getUserId();
  const statsRef = doc(db, 'users', userId, 'dailyStats', date);
  
  const statsSnap = await getDoc(statsRef);
  
  if (statsSnap.exists()) {
    await updateDoc(statsRef, {
      ...stats,
      updatedAt: Timestamp.now()
    });
  } else {
    await setDoc(statsRef, {
      userId,
      date,
      totalFocusMinutes: 0,
      sessionsCompleted: 0,
      distractionsCount: 0,
      focusScore: 0,
      ...stats,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
  }
}

export async function getDailyStats(date: string): Promise<DailyStats | null> {
  const userId = getUserId();
  const statsRef = doc(db, 'users', userId, 'dailyStats', date);
  const statsSnap = await getDoc(statsRef);
  
  if (statsSnap.exists()) {
    return { id: statsSnap.id, ...statsSnap.data() } as DailyStats;
  }
  return null;
}

export async function getWeeklyStats(startDate: string, endDate: string): Promise<DailyStats[]> {
  const userId = getUserId();
  const statsRef = getUserCollection(userId, 'dailyStats');
  const q = query(
    statsRef,
    where('date', '>=', startDate),
    where('date', '<=', endDate),
    orderBy('date', 'asc')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc: DocumentSnapshot<DocumentData>) => ({
    id: doc.id,
    ...doc.data()
  } as DailyStats));
}

// ============================================
// ACHIEVEMENTS FUNCTIONS
// ============================================

export async function unlockAchievement(
  type: string,
  title: string,
  description: string,
  icon: string
): Promise<string> {
  const userId = getUserId();
  const achievementsRef = getUserCollection(userId, 'achievements');
  
  // Check if achievement already exists
  const q = query(achievementsRef, where('type', '==', type));
  const snapshot = await getDocs(q);
  
  if (!snapshot.empty) {
    return snapshot.docs[0].id;
  }
  
  const docRef = await addDoc(achievementsRef, {
    userId,
    type,
    title,
    description,
    icon,
    unlockedAt: Timestamp.now()
  });
  
  return docRef.id;
}

export async function getAchievements(): Promise<Achievement[]> {
  const userId = getUserId();
  const achievementsRef = getUserCollection(userId, 'achievements');
  const q = query(achievementsRef, orderBy('unlockedAt', 'desc'));
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc: DocumentSnapshot<DocumentData>) => ({
    id: doc.id,
    ...doc.data()
  } as Achievement));
}

// ============================================
// REAL-TIME LISTENERS
// ============================================

export function subscribeToSessions(
  callback: (sessions: FocusSession[]) => void,
  limitCount: number = 10
): Unsubscribe {
  const userId = getUserId();
  const sessionsRef = getUserCollection(userId, 'sessions');
  const q = query(
    sessionsRef,
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );
  
  return onSnapshot(q, (snapshot: QuerySnapshot<DocumentData>) => {
    const sessions = snapshot.docs.map((doc: DocumentSnapshot<DocumentData>) => ({
      id: doc.id,
      ...doc.data()
    } as FocusSession));
    callback(sessions);
  });
}

export function subscribeToProfile(
  callback: (profile: UserProfile | null) => void
): Unsubscribe {
  const userId = getUserId();
  const profileRef = doc(db, 'users', userId, 'profile', 'data');
  
  return onSnapshot(profileRef, (snapshot: DocumentSnapshot<DocumentData>) => {
    if (snapshot.exists()) {
      callback({ id: snapshot.id, ...snapshot.data() } as UserProfile);
    } else {
      callback(null);
    }
  });
}

export function subscribeToBlockedWebsites(
  callback: (websites: BlockedWebsite[]) => void
): Unsubscribe {
  const userId = getUserId();
  const blockedRef = getUserCollection(userId, 'blockedWebsites');
  
  return onSnapshot(blockedRef, (snapshot: QuerySnapshot<DocumentData>) => {
    const websites = snapshot.docs.map((doc: DocumentSnapshot<DocumentData>) => ({
      id: doc.id,
      ...doc.data()
    } as BlockedWebsite));
    callback(websites);
  });
}

// ============================================
// ANALYTICS & CALCULATIONS
// ============================================

export async function calculateTodayStats(): Promise<{
  totalMinutes: number;
  sessionsCompleted: number;
  averageFocusScore: number;
  totalDistractions: number;
}> {
  const sessions = await getTodaysSessions();
  
  const totalMinutes = sessions.reduce((sum, s) => sum + (s.duration || 0), 0);
  const sessionsCompleted = sessions.filter(s => s.completed).length;
  const totalDistractions = sessions.reduce((sum, s) => sum + (s.distractions || 0), 0);
  const averageFocusScore = sessionsCompleted > 0
    ? sessions.reduce((sum, s) => sum + (s.focusScore || 0), 0) / sessionsCompleted
    : 0;
  
  return {
    totalMinutes,
    sessionsCompleted,
    averageFocusScore: Math.round(averageFocusScore),
    totalDistractions
  };
}

export async function calculateWeeklyAverage(): Promise<number> {
  const today = new Date();
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);
  
  const startDate = weekAgo.toISOString().split('T')[0];
  const endDate = today.toISOString().split('T')[0];
  
  const weeklyStats = await getWeeklyStats(startDate, endDate);
  
  if (weeklyStats.length === 0) return 0;
  
  const totalMinutes = weeklyStats.reduce(
    (sum, stat) => sum + (stat.totalFocusMinutes || 0),
    0
  );
  
  return Math.round(totalMinutes / 7);
}

// ============================================
// EXPORT ALL
// ============================================

export default {
  // Profile
  createUserProfile,
  getUserProfile,
  updateUserProfile,
  updateStreak,
  
  // Sessions
  createFocusSession,
  updateFocusSession,
  endFocusSession,
  getFocusSessions,
  getTodaysSessions,
  getSessionById,
  
  // Blocked Websites
  addBlockedWebsite,
  removeBlockedWebsite,
  getBlockedWebsites,
  incrementBlockCount,
  
  // Daily Stats
  updateDailyStats,
  getDailyStats,
  getWeeklyStats,
  
  // Achievements
  unlockAchievement,
  getAchievements,
  
  // Listeners
  subscribeToSessions,
  subscribeToProfile,
  subscribeToBlockedWebsites,
  
  // Analytics
  calculateTodayStats,
  calculateWeeklyAverage
};