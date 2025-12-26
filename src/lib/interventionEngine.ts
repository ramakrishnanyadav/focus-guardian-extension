// Adaptive Intervention Engine
// Learns optimal intervention timing based on user behavior patterns

export interface InterventionEvent {
  id: string;
  timestamp: number;
  appName: string;
  outcome: 'resisted' | 'proceeded' | 'cancelled';
  contextData: {
    hourOfDay: number;
    dayOfWeek: number;
    streakAtTime: number;
    interventionDelay: number;
    minutesSinceLastCheck: number;
  };
  syncStatus: 'pending' | 'synced' | 'conflict';
  version: number;
}

export interface UserState {
  currentStreak: number;
  longestStreak: number;
  totalResisted: number;
  totalProceeded: number;
  lastUpdated: number;
  version: number;
}

export interface InterventionStrategy {
  delay: number;
  friction: 'low' | 'medium' | 'high' | 'maximum';
  showBreathingExercise: boolean;
  showEncouragement: boolean;
  showPatternWarning: boolean;
  message: string;
  reason: string;
}

// User settings that affect intervention behavior
export interface InterventionSettings {
  friction_level: number; // 0=gentle, 1=moderate, 2=strict
  breathing_enabled: boolean;
  quotes_enabled: boolean;
  adaptive_enabled: boolean;
  language_style: string; // supportive, direct, humorous, minimal
  trigger_opening_app: boolean;
  trigger_during_focus: boolean;
  context_awareness: boolean;
}

export interface HourlyStats {
  hour: number;
  total: number;
  resisted: number;
  successRate: number;
}

export interface PatternAnalysis {
  hourlyStats: HourlyStats[];
  vulnerableHours: number[];
  peakFocusHours: number[];
  averageResistanceStreak: number;
  triggerPatterns: { appName: string; failureRate: number }[];
}

// Generate UUID v4
export const generateId = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// Calculate success rate for a specific hour
export const getSuccessRateForHour = (
  events: InterventionEvent[],
  hour: number
): number => {
  const hourEvents = events.filter((e) => e.contextData.hourOfDay === hour);
  if (hourEvents.length === 0) return 0.5; // Default to 50% for no data
  
  const resisted = hourEvents.filter((e) => e.outcome === 'resisted').length;
  return resisted / hourEvents.length;
};

// Get current resistance streak from events
export const getCurrentResistanceStreak = (events: InterventionEvent[]): number => {
  const sortedEvents = [...events].sort((a, b) => b.timestamp - a.timestamp);
  let streak = 0;
  
  for (const event of sortedEvents) {
    if (event.outcome === 'resisted') {
      streak++;
    } else {
      break;
    }
  }
  
  return streak;
};

// Get minutes since last app open
export const getMinutesSinceLastAppOpen = (
  events: InterventionEvent[],
  appName: string
): number => {
  const appEvents = events
    .filter((e) => e.appName === appName)
    .sort((a, b) => b.timestamp - a.timestamp);
  
  if (appEvents.length === 0) return Infinity;
  
  const lastEvent = appEvents[0];
  return Math.floor((Date.now() - lastEvent.timestamp) / 60000);
};

// Identify vulnerable hours (consecutive hours with <40% resistance)
export const identifyVulnerableHours = (events: InterventionEvent[]): number[] => {
  const vulnerableHours: number[] = [];
  
  for (let hour = 0; hour < 24; hour++) {
    const successRate = getSuccessRateForHour(events, hour);
    if (successRate < 0.4) {
      vulnerableHours.push(hour);
    }
  }
  
  return vulnerableHours;
};

// Identify peak focus hours (>70% resistance)
export const identifyPeakFocusHours = (events: InterventionEvent[]): number[] => {
  const peakHours: number[] = [];
  
  for (let hour = 0; hour < 24; hour++) {
    const successRate = getSuccessRateForHour(events, hour);
    if (successRate > 0.7) {
      peakHours.push(hour);
    }
  }
  
  return peakHours;
};

// Analyze trigger patterns
export const analyzeTriggerPatterns = (
  events: InterventionEvent[]
): { appName: string; failureRate: number }[] => {
  const appStats = new Map<string, { total: number; failed: number }>();
  
  for (const event of events) {
    const current = appStats.get(event.appName) || { total: 0, failed: 0 };
    current.total++;
    if (event.outcome === 'proceeded') {
      current.failed++;
    }
    appStats.set(event.appName, current);
  }
  
  return Array.from(appStats.entries())
    .map(([appName, stats]) => ({
      appName,
      failureRate: stats.failed / stats.total,
    }))
    .sort((a, b) => b.failureRate - a.failureRate);
};

// Count bypasses in last 24 hours
export const countRecentBypasses = (events: InterventionEvent[]): number => {
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  return events.filter(
    (e) => e.timestamp > dayAgo && e.outcome === 'proceeded'
  ).length;
};

// Full pattern analysis
export const analyzePatterns = (events: InterventionEvent[]): PatternAnalysis => {
  const hourlyStats: HourlyStats[] = [];
  
  for (let hour = 0; hour < 24; hour++) {
    const hourEvents = events.filter((e) => e.contextData.hourOfDay === hour);
    const resisted = hourEvents.filter((e) => e.outcome === 'resisted').length;
    
    hourlyStats.push({
      hour,
      total: hourEvents.length,
      resisted,
      successRate: hourEvents.length > 0 ? resisted / hourEvents.length : 0.5,
    });
  }
  
  return {
    hourlyStats,
    vulnerableHours: identifyVulnerableHours(events),
    peakFocusHours: identifyPeakFocusHours(events),
    averageResistanceStreak: getCurrentResistanceStreak(events),
    triggerPatterns: analyzeTriggerPatterns(events),
  };
};

// Main intervention strategy calculator
export const calculateInterventionStrategy = (
  events: InterventionEvent[],
  currentContext: {
    hour: number;
    appName: string;
    currentStreak: number;
  },
  userSettings?: InterventionSettings
): InterventionStrategy => {
  const startTime = performance.now();
  
  // Get base delay from user's friction_level setting
  const frictionLevel = userSettings?.friction_level ?? 1;
  const baseDelay = frictionLevel === 0 ? 3 : frictionLevel === 1 ? 5 : 10;
  const breathingEnabled = userSettings?.breathing_enabled ?? true;
  const adaptiveEnabled = userSettings?.adaptive_enabled ?? true;
  const languageStyle = userSettings?.language_style ?? 'supportive';
  const contextAwareness = userSettings?.context_awareness ?? true;
  
  try {
    const hourSuccessRate = getSuccessRateForHour(events, currentContext.hour);
    const recentStreak = getCurrentResistanceStreak(events);
    const timeSinceLastCheck = getMinutesSinceLastAppOpen(events, currentContext.appName);
    const recentBypasses = countRecentBypasses(events);
    const vulnerableHours = identifyVulnerableHours(events);
    const isVulnerableHour = vulnerableHours.includes(currentContext.hour);
    
    // Check performance requirement (<50ms)
    if (performance.now() - startTime > 40) {
      console.warn('Intervention calculation approaching timeout, using fallback');
      return getDefaultStrategy(baseDelay, breathingEnabled, languageStyle);
    }
    
    // If adaptive is disabled, use simpler logic based on friction level
    if (!adaptiveEnabled) {
      return {
        delay: baseDelay,
        friction: frictionLevel === 0 ? 'low' : frictionLevel === 1 ? 'medium' : 'high',
        showBreathingExercise: breathingEnabled && frictionLevel === 2,
        showPatternWarning: false,
        showEncouragement: false,
        message: getMessageForStyle(languageStyle, 'default'),
        reason: 'Using your preferred friction level',
      };
    }
    
    // Rapid re-checking (checked within 15 minutes)
    if (timeSinceLastCheck < 15 && contextAwareness) {
      return {
        delay: baseDelay + 5,
        friction: 'maximum',
        showBreathingExercise: breathingEnabled,
        showPatternWarning: true,
        showEncouragement: false,
        message: getMessageForStyle(languageStyle, 'rapid', { appName: currentContext.appName, minutes: timeSinceLastCheck }),
        reason: `Based on your pattern: rapid re-checking detected`,
      };
    }
    
    // Very low success rate hour (<30%)
    if (hourSuccessRate < 0.3 && contextAwareness) {
      return {
        delay: baseDelay + 3,
        friction: 'high',
        showBreathingExercise: breathingEnabled,
        showPatternWarning: true,
        showEncouragement: false,
        message: getMessageForStyle(languageStyle, 'vulnerable'),
        reason: `You resist only ${Math.round(hourSuccessRate * 100)}% of interventions at this hour`,
      };
    }
    
    // Strong streak (>5 consecutive resists)
    if (recentStreak > 5) {
      return {
        delay: Math.max(baseDelay - 2, 2),
        friction: 'low',
        showBreathingExercise: false,
        showPatternWarning: false,
        showEncouragement: true,
        message: getMessageForStyle(languageStyle, 'streak', { streak: recentStreak }),
        reason: `You're on a ${recentStreak}-intervention resistance streak`,
      };
    }
    
    // Multiple bypasses in 24hrs (exponential backoff)
    if (recentBypasses >= 3 && adaptiveEnabled) {
      const extraDelay = Math.min(recentBypasses * 2, 10);
      return {
        delay: baseDelay + extraDelay,
        friction: 'high',
        showBreathingExercise: breathingEnabled,
        showPatternWarning: true,
        showEncouragement: false,
        message: getMessageForStyle(languageStyle, 'bypasses', { count: recentBypasses }),
        reason: 'Friction increased due to recent bypasses',
      };
    }
    
    // Moderately vulnerable hour (30-50%)
    if (hourSuccessRate < 0.5 && isVulnerableHour && contextAwareness) {
      return {
        delay: baseDelay + 1,
        friction: 'medium',
        showBreathingExercise: false,
        showPatternWarning: true,
        showEncouragement: false,
        message: getMessageForStyle(languageStyle, 'challenging'),
        reason: `You resist ${Math.round(hourSuccessRate * 100)}% of interventions at this hour`,
      };
    }
    
    // Safe hour (>70%)
    if (hourSuccessRate > 0.7) {
      return {
        delay: Math.max(baseDelay - 1, 2),
        friction: 'low',
        showBreathingExercise: false,
        showPatternWarning: false,
        showEncouragement: true,
        message: getMessageForStyle(languageStyle, 'focused'),
        reason: `You resist ${Math.round(hourSuccessRate * 100)}% of interventions at this hour`,
      };
    }
    
    // Default strategy
    return getDefaultStrategy(baseDelay, breathingEnabled, languageStyle);
  } catch (error) {
    console.error('Error calculating intervention strategy:', error);
    return getDefaultStrategy(baseDelay, breathingEnabled, languageStyle);
  }
};

// Message templates based on language style
const getMessageForStyle = (
  style: string, 
  type: string, 
  data?: { appName?: string; minutes?: number; streak?: number; count?: number }
): string => {
  const messages: Record<string, Record<string, string>> = {
    supportive: {
      default: 'Take a moment to consider your intention',
      rapid: `You just checked ${data?.appName} ${data?.minutes} minutes ago. Let's pause together.`,
      vulnerable: 'This is your vulnerable hour - take a breath with me',
      streak: `Amazing! Don't break your ${data?.streak}-intervention streak now!`,
      bypasses: `I notice you've bypassed ${data?.count} interventions today. Let's slow down.`,
      challenging: 'Be mindful - this is often a challenging time for you',
      focused: "You're usually focused at this hour - keep up the great work!",
    },
    direct: {
      default: 'Consider your intention',
      rapid: `Checked ${data?.appName} ${data?.minutes}min ago. Wait.`,
      vulnerable: 'Vulnerable hour. Pause.',
      streak: `${data?.streak} streak. Don't break it.`,
      bypasses: `${data?.count} bypasses today. Slow down.`,
      challenging: 'Challenging hour. Be mindful.',
      focused: 'Good hour. Stay focused.',
    },
    humorous: {
      default: 'Plot twist: do you actually need this? 🤔',
      rapid: `Back so soon? ${data?.appName} missed you... or did it? 😅`,
      vulnerable: 'Danger zone alert! Your willpower is taking a coffee break ☕',
      streak: `${data?.streak} in a row! You're basically a focus ninja 🥷`,
      bypasses: `${data?.count} bypasses? Your future self is giving you side-eye 👀`,
      challenging: 'Tricky hour detected. Proceed with caution (or don\'t proceed at all) 🚧',
      focused: 'You\'re in the zone! Don\'t let the distraction gremlins win 💪',
    },
    minimal: {
      default: '',
      rapid: `${data?.minutes}m ago`,
      vulnerable: '',
      streak: `${data?.streak}`,
      bypasses: `${data?.count}`,
      challenging: '',
      focused: '',
    },
  };
  
  return messages[style]?.[type] ?? messages.supportive[type] ?? messages.supportive.default;
};

// Default fallback strategy
const getDefaultStrategy = (
  baseDelay: number = 5,
  breathingEnabled: boolean = true,
  languageStyle: string = 'supportive'
): InterventionStrategy => ({
  delay: baseDelay,
  friction: 'medium',
  showBreathingExercise: breathingEnabled && baseDelay >= 5,
  showPatternWarning: false,
  showEncouragement: false,
  message: getMessageForStyle(languageStyle, 'default'),
  reason: 'Default intervention - building your personalized profile',
});

// Community averages for new users (first 7 days)
export const getCommunityAverages = (): PatternAnalysis => ({
  hourlyStats: [
    { hour: 0, total: 100, resisted: 45, successRate: 0.45 },
    { hour: 1, total: 50, resisted: 30, successRate: 0.6 },
    { hour: 2, total: 30, resisted: 20, successRate: 0.67 },
    { hour: 3, total: 20, resisted: 15, successRate: 0.75 },
    { hour: 4, total: 15, resisted: 12, successRate: 0.8 },
    { hour: 5, total: 20, resisted: 18, successRate: 0.9 },
    { hour: 6, total: 50, resisted: 40, successRate: 0.8 },
    { hour: 7, total: 100, resisted: 75, successRate: 0.75 },
    { hour: 8, total: 150, resisted: 110, successRate: 0.73 },
    { hour: 9, total: 200, resisted: 140, successRate: 0.7 },
    { hour: 10, total: 180, resisted: 120, successRate: 0.67 },
    { hour: 11, total: 200, resisted: 120, successRate: 0.6 },
    { hour: 12, total: 250, resisted: 125, successRate: 0.5 },
    { hour: 13, total: 200, resisted: 100, successRate: 0.5 },
    { hour: 14, total: 180, resisted: 80, successRate: 0.44 },
    { hour: 15, total: 200, resisted: 80, successRate: 0.4 },
    { hour: 16, total: 220, resisted: 90, successRate: 0.41 },
    { hour: 17, total: 200, resisted: 90, successRate: 0.45 },
    { hour: 18, total: 180, resisted: 80, successRate: 0.44 },
    { hour: 19, total: 200, resisted: 80, successRate: 0.4 },
    { hour: 20, total: 250, resisted: 90, successRate: 0.36 },
    { hour: 21, total: 300, resisted: 100, successRate: 0.33 },
    { hour: 22, total: 250, resisted: 100, successRate: 0.4 },
    { hour: 23, total: 150, resisted: 60, successRate: 0.4 },
  ],
  vulnerableHours: [14, 15, 16, 19, 20, 21],
  peakFocusHours: [5, 6, 7, 8, 9],
  averageResistanceStreak: 3,
  triggerPatterns: [
    { appName: 'Instagram', failureRate: 0.65 },
    { appName: 'Twitter', failureRate: 0.58 },
    { appName: 'TikTok', failureRate: 0.72 },
    { appName: 'YouTube', failureRate: 0.55 },
    { appName: 'Reddit', failureRate: 0.48 },
  ],
});

// Check if user is a new user (less than 7 days of data)
export const isNewUser = (events: InterventionEvent[]): boolean => {
  if (events.length === 0) return true;
  
  const oldestEvent = Math.min(...events.map((e) => e.timestamp));
  const daysSinceFirst = (Date.now() - oldestEvent) / (1000 * 60 * 60 * 24);
  
  return daysSinceFirst < 7;
};

// Filter events to last 90 days (sliding window)
export const filterRecentEvents = (
  events: InterventionEvent[]
): InterventionEvent[] => {
  const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
  return events.filter((e) => e.timestamp > ninetyDaysAgo);
};

// Detect vacation mode (unusual patterns)
export const detectVacationMode = (events: InterventionEvent[]): boolean => {
  const recentEvents = events.filter(
    (e) => e.timestamp > Date.now() - 7 * 24 * 60 * 60 * 1000
  );
  const olderEvents = events.filter(
    (e) =>
      e.timestamp > Date.now() - 30 * 24 * 60 * 60 * 1000 &&
      e.timestamp <= Date.now() - 7 * 24 * 60 * 60 * 1000
  );
  
  if (olderEvents.length < 10) return false;
  
  const recentAvgPerDay = recentEvents.length / 7;
  const olderAvgPerDay = olderEvents.length / 23;
  
  // Significant decrease in activity
  return recentAvgPerDay < olderAvgPerDay * 0.3;
};
