// src/hooks/useSettings.ts - Firebase Version
import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';

export interface UserSettings {
  id?: string;
  userId?: string;
  // Intervention settings
  intervention_intensity: number;
  breathing_enabled: boolean;
  quotes_enabled: boolean;
  reflection_enabled: boolean;
  adaptive_enabled: boolean;
  friction_level: number;
  trigger_opening_app: boolean;
  trigger_scrolling_past: boolean;
  trigger_during_focus: boolean;
  trigger_extended_session: boolean;
  trigger_procrastination: boolean;
  app_frequency: string;
  time_limit: number;
  focus_strictness: string;
  break_after: number;
  context_awareness: boolean;
  language_style: string;
  // Analytics settings
  detailed_tracking: boolean;
  anonymous_contribution: boolean;
  pattern_detection: boolean;
  pattern_temporal: boolean;
  pattern_trigger: boolean;
  pattern_effectiveness: boolean;
  // Notification settings
  notifications_enabled: boolean;
  browser_push: boolean;
  email_digest: boolean;
  email_frequency: string;
  sms_enabled: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  // Schedule settings
  schedule_enabled: boolean;
  work_start: string;
  work_end: string;
  work_days: string[];
  break_reminders_enabled: boolean;
  break_frequency: number;
  break_type: string;
  break_strictness: string;
  wind_down_enabled: boolean;
  wind_down_time: string;
  focus_blocks: Record<string, number[]>;
  // Appearance settings
  theme: string;
  accent_color: string;
  animation_level: number;
  celebrations_enabled: boolean;
  dashboard_density: string;
  dashboard_widgets: string[];
  // Sharing settings
  weekly_partner: boolean;
  partner_email: string | null;
  public_leaderboard: boolean;
  leaderboard_name: string | null;
  // Focus mode settings
  focus_mode_type: 'strict' | 'flexible';
  productive_sites: string[];
  distracting_sites: string[];
}

const defaultSettings: UserSettings = {
  intervention_intensity: 5,
  breathing_enabled: true,
  quotes_enabled: true,
  reflection_enabled: true,
  adaptive_enabled: true,
  friction_level: 1,
  trigger_opening_app: true,
  trigger_scrolling_past: true,
  trigger_during_focus: true,
  trigger_extended_session: false,
  trigger_procrastination: false,
  app_frequency: 'every-time',
  time_limit: 15,
  focus_strictness: 'warn',
  break_after: 45,
  context_awareness: true,
  language_style: 'supportive',
  detailed_tracking: true,
  anonymous_contribution: false,
  pattern_detection: true,
  pattern_temporal: true,
  pattern_trigger: true,
  pattern_effectiveness: true,
  notifications_enabled: true,
  browser_push: true,
  email_digest: false,
  email_frequency: 'weekly',
  sms_enabled: false,
  quiet_hours_enabled: false,
  quiet_hours_start: '22:00',
  quiet_hours_end: '07:00',
  schedule_enabled: true,
  work_start: '09:00',
  work_end: '17:00',
  work_days: ['mon', 'tue', 'wed', 'thu', 'fri'],
  break_reminders_enabled: true,
  break_frequency: 60,
  break_type: 'micro',
  break_strictness: 'gentle',
  wind_down_enabled: true,
  wind_down_time: '21:00',
  focus_blocks: {},
  theme: 'dark',
  accent_color: 'blue',
  animation_level: 80,
  celebrations_enabled: true,
  dashboard_density: 'comfortable',
  dashboard_widgets: ['streak', 'charts', 'insights', 'upcoming', 'wins'],
  weekly_partner: false,
  partner_email: null,
  public_leaderboard: false,
  leaderboard_name: null,
  focus_mode_type: 'flexible',
  productive_sites: ['leetcode.com', 'github.com', 'stackoverflow.com', 'docs.google.com', 'notion.so', 'figma.com', 'codepen.io', 'replit.com', 'codesandbox.io', 'medium.com', 'dev.to', 'coursera.org', 'udemy.com', 'khanacademy.org'],
  distracting_sites: ['twitter.com', 'x.com', 'facebook.com', 'instagram.com', 'tiktok.com', 'youtube.com', 'reddit.com', 'netflix.com', 'twitch.tv', 'discord.com'],
};

export function useSettings() {
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const fetchSettings = useCallback(async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        setLoading(false);
        return;
      }

      const settingsRef = doc(db, 'users', user.uid, 'settings', 'data');
      const settingsSnap = await getDoc(settingsRef);

      if (settingsSnap.exists()) {
        setSettings(settingsSnap.data() as UserSettings);
      } else {
        // Create default settings for user
        await setDoc(settingsRef, {
          userId: user.uid,
          ...defaultSettings
        });
        setSettings(defaultSettings);
      }
    } catch (error) {
      console.error('Error in fetchSettings:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const updateSettings = useCallback(async (updates: Partial<UserSettings>) => {
    setSaving(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      const settingsRef = doc(db, 'users', user.uid, 'settings', 'data');
      await updateDoc(settingsRef, updates);

      setSettings(prev => ({ ...prev, ...updates }));
      return true;
    } catch (error) {
      console.error('Error updating settings:', error);
      toast({
        title: "Error saving settings",
        description: "Your changes couldn't be saved. Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setSaving(false);
    }
  }, [toast]);

  const resetSettings = useCallback(async () => {
    setSaving(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      const resetData = { ...defaultSettings };
      delete (resetData as Partial<UserSettings>).id;
      delete (resetData as Partial<UserSettings>).userId;

      const settingsRef = doc(db, 'users', user.uid, 'settings', 'data');
      await updateDoc(settingsRef, resetData);

      setSettings(prev => ({ ...prev, ...resetData }));
      toast({
        title: "Settings reset",
        description: "All settings have been restored to defaults.",
      });
      return true;
    } catch (error) {
      console.error('Error resetting settings:', error);
      toast({
        title: "Error resetting settings",
        description: "Your settings couldn't be reset. Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setSaving(false);
    }
  }, [toast]);

  const exportData = useCallback(async (format: 'json' | 'pdf') => {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      // Collect all user data from Firestore
      const userData: any = {};

      // Get profile
      const profileRef = doc(db, 'users', user.uid, 'profile', 'data');
      const profileSnap = await getDoc(profileRef);
      if (profileSnap.exists()) {
        userData.profile = profileSnap.data();
      }

      // Get settings
      const settingsRef = doc(db, 'users', user.uid, 'settings', 'data');
      const settingsSnap = await getDoc(settingsRef);
      if (settingsSnap.exists()) {
        userData.settings = settingsSnap.data();
      }

      // Get sessions
      const sessionsRef = collection(db, 'users', user.uid, 'sessions');
      const sessionsSnap = await getDocs(sessionsRef);
      userData.sessions = sessionsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Get daily stats
      const statsRef = collection(db, 'users', user.uid, 'dailyStats');
      const statsSnap = await getDocs(statsRef);
      userData.dailyStats = statsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Get achievements
      const achievementsRef = collection(db, 'users', user.uid, 'achievements');
      const achievementsSnap = await getDocs(achievementsRef);
      userData.achievements = achievementsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      if (format === 'json') {
        // Download JSON file
        const blob = new Blob([JSON.stringify(userData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `focus-flame-export-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        // Create a simple HTML report for PDF
        const html = `
          <!DOCTYPE html>
          <html>
            <head>
              <title>Focus Flame Data Export</title>
              <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                h1 { color: #333; }
                .section { margin-bottom: 30px; }
                table { border-collapse: collapse; width: 100%; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background-color: #f2f2f2; }
              </style>
            </head>
            <body>
              <h1>Focus Flame Data Export</h1>
              <p>Exported on: ${new Date().toLocaleDateString()}</p>
              
              <div class="section">
                <h2>Profile</h2>
                <pre>${JSON.stringify(userData.profile, null, 2)}</pre>
              </div>
              
              <div class="section">
                <h2>Sessions (${userData.sessions?.length || 0} total)</h2>
                <pre>${JSON.stringify(userData.sessions, null, 2)}</pre>
              </div>
              
              <div class="section">
                <h2>Daily Stats</h2>
                <pre>${JSON.stringify(userData.dailyStats, null, 2)}</pre>
              </div>
            </body>
          </html>
        `;
        
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(html);
          printWindow.document.close();
          printWindow.onload = () => {
            printWindow.print();
          };
        }
      }

      toast({
        title: "Export complete",
        description: format === 'json' ? "Your data has been downloaded." : "Print dialog opened.",
      });
      return true;
    } catch (error) {
      console.error('Error exporting data:', error);
      toast({
        title: "Export failed",
        description: "Couldn't export your data. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  }, [toast]);

  const deleteAllData = useCallback(async () => {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      // Delete all subcollections
      const subcollections = ['sessions', 'blockedWebsites', 'dailyStats', 'achievements'];
      
      for (const subcollection of subcollections) {
        const collectionRef = collection(db, 'users', user.uid, subcollection);
        const snapshot = await getDocs(collectionRef);
        const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
        await Promise.all(deletePromises);
      }

      toast({
        title: "Data deleted",
        description: "All your activity data has been permanently deleted.",
      });
      return true;
    } catch (error) {
      console.error('Error deleting data:', error);
      toast({
        title: "Deletion failed",
        description: "Couldn't delete your data. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  }, [toast]);

  const sendNotification = useCallback(async (type: string, options?: { to?: string; subject?: string; data?: Record<string, unknown> }) => {
    try {
      // This would require Firebase Cloud Functions to implement
      // For now, just show a toast
      console.log('Notification:', type, options);
      
      toast({
        title: "Notification queued",
        description: "Your notification has been queued (requires Firebase Functions setup).",
      });
      return true;
    } catch (error) {
      console.error('Error sending notification:', error);
      toast({
        title: "Failed to send",
        description: "Couldn't send the notification. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  }, [toast]);

  return {
    settings,
    loading,
    saving,
    updateSettings,
    resetSettings,
    exportData,
    deleteAllData,
    sendNotification,
    refetch: fetchSettings,
  };
}