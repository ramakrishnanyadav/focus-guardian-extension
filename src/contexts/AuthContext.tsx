// src/contexts/AuthContext.tsx - Complete Firebase Version
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile as firebaseUpdateProfile
} from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, setDoc, getDoc, updateDoc, Timestamp } from 'firebase/firestore';

// Extended user profile type
export interface UserProfile {
  email: string;
  displayName: string;
  photoURL?: string | null;
  currentStreak: number;
  longestStreak: number;
  totalFocusMinutes: number;
  onboardingComplete: boolean;
  subscription?: {
    tier: 'free' | 'pro' | 'team';
    status: string;
  };
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  isLoading: boolean; // Alias for compatibility
  isAuthenticated: boolean;
  session: User | null; // Alias for compatibility
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  updateProfile: (updates: { displayName?: string; photoURL?: string }) => Promise<void>;
  refreshUserProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch user profile from Firestore
  const fetchUserProfile = async (userId: string): Promise<UserProfile | null> => {
    try {
      const profileRef = doc(db, 'users', userId, 'profile', 'data');
      const profileSnap = await getDoc(profileRef);
      
      if (profileSnap.exists()) {
        return profileSnap.data() as UserProfile;
      }
      return null;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      return null;
    }
  };

  // Create or update user profile
  const createOrUpdateProfile = async (firebaseUser: User) => {
    try {
      const profileRef = doc(db, 'users', firebaseUser.uid, 'profile', 'data');
      const profileSnap = await getDoc(profileRef);

      if (!profileSnap.exists()) {
        // Create new profile
        const newProfile: UserProfile = {
          email: firebaseUser.email || '',
          displayName: firebaseUser.displayName || 'Focus Warrior',
          photoURL: firebaseUser.photoURL || null,
          currentStreak: 0,
          longestStreak: 0,
          totalFocusMinutes: 0,
          onboardingComplete: false,
          subscription: {
            tier: 'free',
            status: 'active'
          },
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now()
        };
        
        await setDoc(profileRef, newProfile);
        setUserProfile(newProfile);
      } else {
        // Update existing profile with latest auth data
        await updateDoc(profileRef, {
          email: firebaseUser.email || profileSnap.data().email,
          displayName: firebaseUser.displayName || profileSnap.data().displayName,
          photoURL: firebaseUser.photoURL || profileSnap.data().photoURL,
          updatedAt: Timestamp.now()
        });
        
        const profile = await fetchUserProfile(firebaseUser.uid);
        setUserProfile(profile);
      }
    } catch (error) {
      console.error('Error creating/updating profile:', error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      
      if (firebaseUser) {
        await createOrUpdateProfile(firebaseUser);
      } else {
        setUserProfile(null);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUp = async (email: string, password: string) => {
    await createUserWithEmailAndPassword(auth, email, password);
  };

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setUserProfile(null);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const completeOnboarding = async () => {
    if (!user) return;

    try {
      const profileRef = doc(db, 'users', user.uid, 'profile', 'data');
      await updateDoc(profileRef, {
        onboardingComplete: true,
        updatedAt: Timestamp.now()
      });

      // Update local state
      if (userProfile) {
        setUserProfile({
          ...userProfile,
          onboardingComplete: true
        });
      }
    } catch (error) {
      console.error('Error completing onboarding:', error);
      throw error;
    }
  };

  const updateProfile = async (updates: { displayName?: string; photoURL?: string }) => {
    if (!user) throw new Error('Not authenticated');

    try {
      // Update Firebase Auth profile
      await firebaseUpdateProfile(user, updates);

      // Update Firestore profile
      const profileRef = doc(db, 'users', user.uid, 'profile', 'data');
      await updateDoc(profileRef, {
        displayName: updates.displayName || userProfile?.displayName,
        photoURL: updates.photoURL !== undefined ? updates.photoURL : userProfile?.photoURL,
        updatedAt: Timestamp.now()
      });

      // Refresh local state
      await refreshUserProfile();
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  };

  const refreshUserProfile = async () => {
    if (!user) return;
    const profile = await fetchUserProfile(user.uid);
    setUserProfile(profile);
  };

  const value: AuthContextType = {
    user,
    userProfile,
    loading,
    isLoading: loading,
    isAuthenticated: !!user,
    session: user,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    resetPassword,
    completeOnboarding,
    updateProfile,
    refreshUserProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}