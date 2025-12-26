import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface UserOnboardingData {
  // Step 1: Motivations
  motivations: string[];
  suggestedApps: string[];
  recommendedStyle: 'gentle' | 'moderate' | 'strict';
  
  // Step 2: Distraction Profile
  blockedSites: string[];
  distractionApps: { name: string; domain: string; time: number }[];
  dailyTimeEstimates: Record<string, number>;
  potentialDailySavings: number;
  vulnerableHours: number[];
  
  // Step 3: Focus Identity
  focusIdentity: string | null;
  primaryGoal: string;
  
  // Step 4: Intentions
  focusSchedule: { day: number; hours: number[] }[];
  accountabilityEmail: string;
  joinCommunity: boolean;
  
  // Meta
  onboardingStep: number;
  onboardingStarted: number | null;
  onboardingCompleted: number | null;
}

interface OnboardingContextType {
  userData: UserOnboardingData;
  updateUserData: (data: Partial<UserOnboardingData>) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
  isLoading: boolean;
  isCompleted: boolean;
}

const defaultUserData: UserOnboardingData = {
  motivations: [],
  suggestedApps: [],
  recommendedStyle: 'moderate',
  blockedSites: [],
  distractionApps: [],
  dailyTimeEstimates: {},
  potentialDailySavings: 0,
  vulnerableHours: [],
  focusIdentity: null,
  primaryGoal: '',
  focusSchedule: [],
  accountabilityEmail: '',
  joinCommunity: false,
  onboardingStep: 1,
  onboardingStarted: null,
  onboardingCompleted: null,
};

const STORAGE_KEYS = {
  onboardingData: 'focus-guardian-onboarding-data',
  userConfig: 'focus-guardian-user-config',
  onboardingComplete: 'focus-guardian-onboarding-complete',
  blockedSites: 'focus-guardian-blocked-sites',
  userStats: 'focus-guardian-user-stats',
};

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

export const OnboardingProvider = ({ children }: { children: ReactNode }) => {
  const [userData, setUserData] = useState<UserOnboardingData>(defaultUserData);
  const [isLoading, setIsLoading] = useState(true);
  const [isCompleted, setIsCompleted] = useState(false);

  // Load existing data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const savedData = localStorage.getItem(STORAGE_KEYS.onboardingData);
        const completedFlag = localStorage.getItem(STORAGE_KEYS.onboardingComplete);
        
        if (savedData) {
          const parsed = JSON.parse(savedData);
          setUserData({ ...defaultUserData, ...parsed });
        }
        
        if (completedFlag === 'true') {
          setIsCompleted(true);
        }
      } catch (error) {
        console.error('Failed to load onboarding data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  const updateUserData = async (newData: Partial<UserOnboardingData>) => {
    const updated = { 
      ...userData, 
      ...newData,
      onboardingStarted: userData.onboardingStarted || Date.now(),
    };
    
    setUserData(updated);

    try {
      localStorage.setItem(STORAGE_KEYS.onboardingData, JSON.stringify(updated));
      
      // Sync blocked sites separately for extension access
      if (newData.blockedSites) {
        localStorage.setItem(STORAGE_KEYS.blockedSites, JSON.stringify(newData.blockedSites));
      }
    } catch (error) {
      console.error('Failed to save onboarding data:', error);
    }
  };

  const completeOnboarding = async () => {
    const completed: UserOnboardingData = {
      ...userData,
      onboardingCompleted: Date.now(),
      onboardingStep: -1, // Indicates completed
    };

    setUserData(completed);
    setIsCompleted(true);

    try {
      // Save to multiple keys for easy access
      localStorage.setItem(STORAGE_KEYS.onboardingData, JSON.stringify(completed));
      localStorage.setItem(STORAGE_KEYS.userConfig, JSON.stringify(completed));
      localStorage.setItem(STORAGE_KEYS.onboardingComplete, 'true');
      localStorage.setItem(STORAGE_KEYS.blockedSites, JSON.stringify(completed.blockedSites));
      
      // Initialize user stats
      const initialStats = {
        currentStreak: 0,
        longestStreak: 0,
        totalInterventions: 0,
        totalResisted: 0,
        totalProceeded: 0,
        startDate: Date.now(),
        dailyStats: {},
      };
      localStorage.setItem(STORAGE_KEYS.userStats, JSON.stringify(initialStats));
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
    }
  };

  const resetOnboarding = async () => {
    setUserData(defaultUserData);
    setIsCompleted(false);
    
    try {
      Object.values(STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
      });
    } catch (error) {
      console.error('Failed to reset onboarding:', error);
    }
  };

  return (
    <OnboardingContext.Provider
      value={{
        userData,
        updateUserData,
        completeOnboarding,
        resetOnboarding,
        isLoading,
        isCompleted,
      }}
    >
      {children}
    </OnboardingContext.Provider>
  );
};

export const useOnboarding = () => {
  const context = useContext(OnboardingContext);
  if (!context) {
    throw new Error('useOnboarding must be used within OnboardingProvider');
  }
  return context;
};

// Helper to get motivation suggestions
export const getMotivationSuggestions = (motivationId: string) => {
  const suggestions: Record<string, { apps: string[]; style: 'gentle' | 'moderate' | 'strict' }> = {
    'phone-addiction': {
      apps: ['instagram.com', 'twitter.com', 'facebook.com', 'tiktok.com'],
      style: 'strict',
    },
    'deep-focus': {
      apps: ['youtube.com', 'reddit.com', 'news.ycombinator.com'],
      style: 'moderate',
    },
    'overwhelmed': {
      apps: ['gmail.com', 'slack.com', 'discord.com'],
      style: 'gentle',
    },
    'intentional': {
      apps: [],
      style: 'moderate',
    },
    'habits': {
      apps: ['youtube.com', 'netflix.com'],
      style: 'moderate',
    },
  };
  
  return suggestions[motivationId] || { apps: [], style: 'moderate' as const };
};
