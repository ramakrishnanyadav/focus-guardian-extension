// src/hooks/useProfile.ts - Firebase Version (Fixed Imports)
import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { auth } from '@/lib/firebase';
import { 
  getUserProfile, 
  updateUserProfile, 
  subscribeToProfile,
  type UserProfile as FirestoreUserProfile
} from '../services/firestore'; // Fixed path - services is at root
import { 
  updatePassword,
  deleteUser,
  signOut
} from 'firebase/auth';
import { doc, deleteDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface UserProfile {
  id: string;
  displayName: string | null;
  avatarUrl: string | null;
  email: string;
  currentStreak: number;
  longestStreak: number;
  totalFocusMinutes: number;
  createdAt: any;
  updatedAt: any;
}

export function useProfile() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const fetchProfile = useCallback(async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        setLoading(false);
        return;
      }

      const profileData = await getUserProfile(user.uid);
      
      if (profileData) {
        setProfile({
          id: user.uid,
          displayName: profileData.displayName || null,
          avatarUrl: (profileData as any).avatarUrl || null,
          email: profileData.email,
          currentStreak: profileData.currentStreak,
          longestStreak: profileData.longestStreak,
          totalFocusMinutes: profileData.totalFocusMinutes,
          createdAt: profileData.createdAt,
          updatedAt: profileData.updatedAt,
        });
      }
    } catch (error) {
      console.error('Error in fetchProfile:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const user = auth.currentUser;
    
    if (!user) {
      setLoading(false);
      return;
    }

    // Subscribe to real-time profile updates
    const unsubscribe = subscribeToProfile((profileData) => {
      if (profileData) {
        setProfile({
          id: user.uid,
          displayName: profileData.displayName || null,
          avatarUrl: (profileData as any).avatarUrl || null,
          email: profileData.email,
          currentStreak: profileData.currentStreak,
          longestStreak: profileData.longestStreak,
          totalFocusMinutes: profileData.totalFocusMinutes,
          createdAt: profileData.createdAt,
          updatedAt: profileData.updatedAt,
        });
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const updateProfile = useCallback(async (updates: Partial<UserProfile>) => {
    setSaving(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      // Convert display name fields to match Firestore
      const firestoreUpdates: any = {};
      if (updates.displayName !== undefined) {
        firestoreUpdates.displayName = updates.displayName;
      }
      if ((updates as any).avatarUrl !== undefined) {
        firestoreUpdates.avatarUrl = (updates as any).avatarUrl;
      }

      await updateUserProfile(firestoreUpdates);

      setProfile(prev => prev ? { ...prev, ...updates } : null);
      toast({
        title: "Profile updated",
        description: "Your changes have been saved.",
      });
      return true;
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: "Error saving profile",
        description: "Your changes couldn't be saved. Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setSaving(false);
    }
  }, [toast]);

  const uploadAvatar = useCallback(async (file: File): Promise<string | null> => {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      // Validate file
      if (!file.type.startsWith('image/')) {
        throw new Error('Please upload an image file');
      }
      if (file.size > 2 * 1024 * 1024) {
        throw new Error('Image must be less than 2MB');
      }

      // Convert to base64 (you can later upgrade to Firebase Storage)
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = async (e) => {
          const base64 = e.target?.result as string;
          
          try {
            await updateUserProfile({ avatarUrl: base64 } as any);
            setProfile(prev => prev ? { ...prev, avatarUrl: base64 } : null);
            resolve(base64);
          } catch (error) {
            reject(error);
          }
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
    } catch (error) {
      console.error('Error uploading avatar:', error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Couldn't upload avatar. Please try again.",
        variant: "destructive",
      });
      return null;
    }
  }, [toast]);

  const deleteAccount = useCallback(async () => {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      // Delete all user data from Firestore
      const userRef = doc(db, 'users', user.uid);
      
      // Delete all subcollections
      const subcollections = ['sessions', 'blockedWebsites', 'dailyStats', 'achievements', 'settings', 'profile'];
      
      for (const subcollection of subcollections) {
        const collectionRef = collection(db, 'users', user.uid, subcollection);
        const snapshot = await getDocs(collectionRef);
        const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
        await Promise.all(deletePromises);
      }

      // Delete user document
      await deleteDoc(userRef);

      // Delete Firebase Auth user
      await deleteUser(user);

      toast({
        title: "Account deleted",
        description: "Your account and all data have been deleted.",
      });
      return true;
    } catch (error) {
      console.error('Error deleting account:', error);
      toast({
        title: "Deletion failed",
        description: "Couldn't delete your account. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  }, [toast]);

  const changePassword = useCallback(async (newPassword: string) => {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      await updatePassword(user, newPassword);

      toast({
        title: "Password updated",
        description: "Your password has been changed successfully.",
      });
      return true;
    } catch (error) {
      console.error('Error changing password:', error);
      toast({
        title: "Password change failed",
        description: error instanceof Error ? error.message : "Couldn't change password. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  }, [toast]);

  return {
    profile,
    loading,
    saving,
    updateProfile,
    uploadAvatar,
    deleteAccount,
    changePassword,
    refetch: fetchProfile,
  };
}