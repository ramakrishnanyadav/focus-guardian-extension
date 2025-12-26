// Storage System with IndexedDB and Conflict Resolution
// Offline-first with sync queue

import { InterventionEvent, UserState, generateId } from './interventionEngine';

const DB_NAME = 'FocusGuardDB';
const DB_VERSION = 1;
const EVENTS_STORE = 'interventionEvents';
const STATE_STORE = 'userState';
const SYNC_QUEUE_STORE = 'syncQueue';

let db: IDBDatabase | null = null;

// Initialize IndexedDB
export const initDatabase = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;

      // Events store with indexes
      if (!database.objectStoreNames.contains(EVENTS_STORE)) {
        const eventsStore = database.createObjectStore(EVENTS_STORE, {
          keyPath: 'id',
        });
        eventsStore.createIndex('timestamp', 'timestamp', { unique: false });
        eventsStore.createIndex('appName', 'appName', { unique: false });
        eventsStore.createIndex('syncStatus', 'syncStatus', { unique: false });
        eventsStore.createIndex('hourOfDay', 'contextData.hourOfDay', {
          unique: false,
        });
      }

      // User state store
      if (!database.objectStoreNames.contains(STATE_STORE)) {
        database.createObjectStore(STATE_STORE, { keyPath: 'id' });
      }

      // Sync queue store
      if (!database.objectStoreNames.contains(SYNC_QUEUE_STORE)) {
        const syncStore = database.createObjectStore(SYNC_QUEUE_STORE, {
          keyPath: 'id',
        });
        syncStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };
  });
};

// Get database instance
const getDB = async (): Promise<IDBDatabase> => {
  if (!db) {
    db = await initDatabase();
  }
  return db;
};

// Save intervention event with optimistic update
export const saveInterventionEvent = async (
  event: Omit<InterventionEvent, 'id' | 'syncStatus' | 'version'>
): Promise<InterventionEvent> => {
  const database = await getDB();

  const fullEvent: InterventionEvent = {
    ...event,
    id: generateId(),
    syncStatus: 'pending',
    version: 1,
  };

  return new Promise((resolve, reject) => {
    const transaction = database.transaction([EVENTS_STORE], 'readwrite');
    const store = transaction.objectStore(EVENTS_STORE);
    const request = store.add(fullEvent);

    request.onsuccess = () => {
      // Async: add to sync queue without blocking
      addToSyncQueue(fullEvent).catch(console.error);
      // Async: update user stats
      updateUserStats(fullEvent).catch(console.error);
      resolve(fullEvent);
    };

    request.onerror = () => reject(request.error);
  });
};

// Get all events (with optional filtering)
export const getEvents = async (options?: {
  limit?: number;
  since?: number;
  appName?: string;
}): Promise<InterventionEvent[]> => {
  const database = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction([EVENTS_STORE], 'readonly');
    const store = transaction.objectStore(EVENTS_STORE);
    const request = store.getAll();

    request.onsuccess = () => {
      let events = request.result as InterventionEvent[];

      // Apply filters
      if (options?.since) {
        events = events.filter((e) => e.timestamp >= options.since!);
      }
      if (options?.appName) {
        events = events.filter((e) => e.appName === options.appName);
      }

      // Sort by timestamp descending
      events.sort((a, b) => b.timestamp - a.timestamp);

      // Apply limit
      if (options?.limit) {
        events = events.slice(0, options.limit);
      }

      resolve(events);
    };

    request.onerror = () => reject(request.error);
  });
};

// Get events by date range
export const getEventsByDateRange = async (
  startDate: number,
  endDate: number
): Promise<InterventionEvent[]> => {
  const events = await getEvents();
  return events.filter((e) => e.timestamp >= startDate && e.timestamp <= endDate);
};

// Add to sync queue for later processing
const addToSyncQueue = async (event: InterventionEvent): Promise<void> => {
  const database = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction([SYNC_QUEUE_STORE], 'readwrite');
    const store = transaction.objectStore(SYNC_QUEUE_STORE);
    const request = store.add({
      id: generateId(),
      eventId: event.id,
      type: 'intervention',
      timestamp: Date.now(),
      data: event,
    });

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

// Get pending sync items
export const getPendingSyncItems = async (): Promise<unknown[]> => {
  const database = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction([SYNC_QUEUE_STORE], 'readonly');
    const store = transaction.objectStore(SYNC_QUEUE_STORE);
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

// Clear sync queue item
export const clearSyncItem = async (id: string): Promise<void> => {
  const database = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction([SYNC_QUEUE_STORE], 'readwrite');
    const store = transaction.objectStore(SYNC_QUEUE_STORE);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

// Get user state
export const getUserState = async (): Promise<UserState> => {
  const database = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction([STATE_STORE], 'readonly');
    const store = transaction.objectStore(STATE_STORE);
    const request = store.get('userState');

    request.onsuccess = () => {
      resolve(
        request.result || {
          currentStreak: 0,
          longestStreak: 0,
          totalResisted: 0,
          totalProceeded: 0,
          lastUpdated: Date.now(),
          version: 1,
        }
      );
    };

    request.onerror = () => reject(request.error);
  });
};

// Update user stats after intervention
const updateUserStats = async (event: InterventionEvent): Promise<void> => {
  const database = await getDB();
  const currentState = await getUserState();

  const isResisted = event.outcome === 'resisted';
  const newStreak = isResisted ? currentState.currentStreak + 1 : 0;

  const updatedState: UserState & { id: string } = {
    id: 'userState',
    currentStreak: newStreak,
    longestStreak: Math.max(currentState.longestStreak, newStreak),
    totalResisted: currentState.totalResisted + (isResisted ? 1 : 0),
    totalProceeded:
      currentState.totalProceeded + (event.outcome === 'proceeded' ? 1 : 0),
    lastUpdated: Date.now(),
    version: currentState.version + 1,
  };

  return new Promise((resolve, reject) => {
    const transaction = database.transaction([STATE_STORE], 'readwrite');
    const store = transaction.objectStore(STATE_STORE);
    const request = store.put(updatedState);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

// Conflict resolution
export const resolveConflict = (
  localData: UserState,
  remoteData: UserState
): { resolved: UserState; action: 'accept-remote' | 'keep-local' | 'merged' } => {
  if (remoteData.version > localData.version) {
    return { resolved: remoteData, action: 'accept-remote' };
  } else if (localData.version > remoteData.version) {
    return { resolved: localData, action: 'keep-local' };
  } else {
    // Same version, merge intelligently
    return {
      resolved: {
        currentStreak: Math.max(localData.currentStreak, remoteData.currentStreak),
        longestStreak: Math.max(localData.longestStreak, remoteData.longestStreak),
        totalResisted: Math.max(localData.totalResisted, remoteData.totalResisted),
        totalProceeded: Math.max(
          localData.totalProceeded,
          remoteData.totalProceeded
        ),
        lastUpdated: Math.max(localData.lastUpdated, remoteData.lastUpdated),
        version: localData.version + 1,
      },
      action: 'merged',
    };
  }
};

// Aggregate daily stats
export const aggregateDailyStats = async (
  date: string
): Promise<{
  date: string;
  totalInterventions: number;
  resistanceRate: number;
  topDistraction: string | null;
  vulnerableHours: number[];
  focusMinutes: number;
}> => {
  const startOfDay = new Date(date).setHours(0, 0, 0, 0);
  const endOfDay = new Date(date).setHours(23, 59, 59, 999);

  const events = await getEventsByDateRange(startOfDay, endOfDay);

  const resisted = events.filter((e) => e.outcome === 'resisted').length;

  // Find top distraction
  const appCounts = new Map<string, number>();
  for (const event of events) {
    appCounts.set(event.appName, (appCounts.get(event.appName) || 0) + 1);
  }
  const topDistraction =
    Array.from(appCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  // Find vulnerable hours
  const hourFailures = new Map<number, number>();
  const hourTotals = new Map<number, number>();
  for (const event of events) {
    const hour = event.contextData.hourOfDay;
    hourTotals.set(hour, (hourTotals.get(hour) || 0) + 1);
    if (event.outcome === 'proceeded') {
      hourFailures.set(hour, (hourFailures.get(hour) || 0) + 1);
    }
  }
  const vulnerableHours = Array.from(hourTotals.entries())
    .filter(([hour, total]) => (hourFailures.get(hour) || 0) / total > 0.6)
    .map(([hour]) => hour);

  return {
    date,
    totalInterventions: events.length,
    resistanceRate: events.length > 0 ? resisted / events.length : 0,
    topDistraction,
    vulnerableHours,
    focusMinutes: resisted * 15, // Estimate 15 min saved per resist
  };
};

// Batch save events (for efficiency)
export const batchSaveEvents = async (
  events: Omit<InterventionEvent, 'id' | 'syncStatus' | 'version'>[]
): Promise<void> => {
  const database = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction([EVENTS_STORE], 'readwrite');
    const store = transaction.objectStore(EVENTS_STORE);

    for (const event of events) {
      const fullEvent: InterventionEvent = {
        ...event,
        id: generateId(),
        syncStatus: 'pending',
        version: 1,
      };
      store.add(fullEvent);
    }

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
};

// Clear old events (sliding window - 90 days)
export const clearOldEvents = async (): Promise<number> => {
  const database = await getDB();
  const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;

  const events = await getEvents();
  const oldEvents = events.filter((e) => e.timestamp < ninetyDaysAgo);

  return new Promise((resolve, reject) => {
    const transaction = database.transaction([EVENTS_STORE], 'readwrite');
    const store = transaction.objectStore(EVENTS_STORE);

    for (const event of oldEvents) {
      store.delete(event.id);
    }

    transaction.oncomplete = () => resolve(oldEvents.length);
    transaction.onerror = () => reject(transaction.error);
  });
};

// Export all data (for user data export)
export const exportAllData = async (): Promise<{
  events: InterventionEvent[];
  state: UserState;
  exportedAt: string;
}> => {
  const events = await getEvents();
  const state = await getUserState();

  return {
    events,
    state,
    exportedAt: new Date().toISOString(),
  };
};

// Clear all data
export const clearAllData = async (): Promise<void> => {
  const database = await getDB();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      [EVENTS_STORE, STATE_STORE, SYNC_QUEUE_STORE],
      'readwrite'
    );

    transaction.objectStore(EVENTS_STORE).clear();
    transaction.objectStore(STATE_STORE).clear();
    transaction.objectStore(SYNC_QUEUE_STORE).clear();

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
};

// Data validation
export const validateStorageData = (
  data: unknown
): InterventionEvent | null => {
  try {
    const parsed = data as InterventionEvent;

    if (!parsed.id || !parsed.timestamp) {
      throw new Error('Invalid data structure');
    }

    return {
      id: String(parsed.id).slice(0, 100),
      timestamp: Number(parsed.timestamp) || Date.now(),
      appName: String(parsed.appName || 'Unknown').slice(0, 100),
      outcome: ['resisted', 'proceeded', 'cancelled'].includes(parsed.outcome)
        ? parsed.outcome
        : 'proceeded',
      contextData: {
        hourOfDay: Math.min(23, Math.max(0, Number(parsed.contextData?.hourOfDay) || 0)),
        dayOfWeek: Math.min(6, Math.max(0, Number(parsed.contextData?.dayOfWeek) || 0)),
        streakAtTime: Number(parsed.contextData?.streakAtTime) || 0,
        interventionDelay: Number(parsed.contextData?.interventionDelay) || 5,
        minutesSinceLastCheck: Number(parsed.contextData?.minutesSinceLastCheck) || 0,
      },
      syncStatus: parsed.syncStatus || 'pending',
      version: Number(parsed.version) || 1,
    };
  } catch (error) {
    console.error('Data validation failed:', error);
    return null;
  }
};
