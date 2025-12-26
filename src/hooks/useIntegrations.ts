import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { auth, db } from '@/lib/firebase';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  updateDoc, 
  doc,
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

export interface Integration {
  id: string;
  user_id: string;
  integration_name: string;
  status: string;
  api_key: string | null;
  webhook_url: string | null;
  config: Record<string, unknown>;
  connected_at: string | null;
  created_at: string;
  updated_at: string;
}

const DEFAULT_INTEGRATIONS = [
  { name: 'browser', display: 'Browser Extension' },
  { name: 'pomodoro', display: 'Pomodoro Timer' },
  { name: 'notion', display: 'Notion / Obsidian' },
  { name: 'fitness', display: 'Fitness Apps' },
];

export function useIntegrations() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const fetchIntegrations = useCallback(async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        setLoading(false);
        return;
      }

      const integrationsRef = collection(db, 'user_integrations');
      const q = query(integrationsRef, where('user_id', '==', user.uid));
      const querySnapshot = await getDocs(q);

      const fetchedIntegrations: Integration[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        fetchedIntegrations.push({
          id: doc.id,
          user_id: data.user_id,
          integration_name: data.integration_name,
          status: data.status,
          api_key: data.api_key || null,
          webhook_url: data.webhook_url || null,
          config: data.config || {},
          connected_at: data.connected_at ? (data.connected_at as Timestamp).toDate().toISOString() : null,
          created_at: data.created_at ? (data.created_at as Timestamp).toDate().toISOString() : new Date().toISOString(),
          updated_at: data.updated_at ? (data.updated_at as Timestamp).toDate().toISOString() : new Date().toISOString(),
        });
      });

      setIntegrations(fetchedIntegrations);
    } catch (error) {
      console.error('Error in fetchIntegrations:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Listen to auth state changes
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        fetchIntegrations();
      } else {
        setIntegrations([]);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [fetchIntegrations]);

  const connectIntegration = useCallback(async (integrationName: string, config?: Record<string, unknown>) => {
    setSaving(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      // Check if integration exists
      const existing = integrations.find(i => i.integration_name === integrationName);

      if (existing) {
        // Update existing
        const docRef = doc(db, 'user_integrations', existing.id);
        await updateDoc(docRef, { 
          status: 'connected',
          connected_at: serverTimestamp(),
          config: config || {},
          updated_at: serverTimestamp(),
        });
      } else {
        // Create new
        const integrationsRef = collection(db, 'user_integrations');
        await addDoc(integrationsRef, {
          user_id: user.uid,
          integration_name: integrationName,
          status: 'connected',
          connected_at: serverTimestamp(),
          config: config || {},
          created_at: serverTimestamp(),
          updated_at: serverTimestamp(),
        });
      }

      await fetchIntegrations();
      
      toast({
        title: "Connected",
        description: `${integrationName} has been connected successfully.`,
      });
      return true;
    } catch (error) {
      console.error('Error connecting integration:', error);
      toast({
        title: "Connection failed",
        description: "Couldn't connect integration. Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setSaving(false);
    }
  }, [integrations, fetchIntegrations, toast]);

  const disconnectIntegration = useCallback(async (integrationName: string) => {
    setSaving(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      const existing = integrations.find(i => i.integration_name === integrationName);
      if (!existing) throw new Error('Integration not found');

      const docRef = doc(db, 'user_integrations', existing.id);
      await updateDoc(docRef, { 
        status: 'not-connected',
        connected_at: null,
        updated_at: serverTimestamp(),
      });

      await fetchIntegrations();
      
      toast({
        title: "Disconnected",
        description: `${integrationName} has been disconnected.`,
      });
      return true;
    } catch (error) {
      console.error('Error disconnecting integration:', error);
      toast({
        title: "Disconnection failed",
        description: "Couldn't disconnect integration. Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setSaving(false);
    }
  }, [integrations, fetchIntegrations, toast]);

  const generateApiKey = useCallback(async () => {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      const apiKey = `fk_${crypto.randomUUID().replace(/-/g, '')}`;

      // Store API key in a special 'api' integration
      const existing = integrations.find(i => i.integration_name === 'api');

      if (existing) {
        const docRef = doc(db, 'user_integrations', existing.id);
        await updateDoc(docRef, { 
          api_key: apiKey,
          updated_at: serverTimestamp(),
        });
      } else {
        const integrationsRef = collection(db, 'user_integrations');
        await addDoc(integrationsRef, {
          user_id: user.uid,
          integration_name: 'api',
          status: 'connected',
          api_key: apiKey,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp(),
        });
      }

      await fetchIntegrations();

      toast({
        title: "API Key generated",
        description: "Your new API key is ready to use.",
      });
      
      return apiKey;
    } catch (error) {
      console.error('Error generating API key:', error);
      toast({
        title: "Generation failed",
        description: "Couldn't generate API key. Please try again.",
        variant: "destructive",
      });
      return null;
    }
  }, [integrations, fetchIntegrations, toast]);

  const saveWebhookUrl = useCallback(async (url: string) => {
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      const existing = integrations.find(i => i.integration_name === 'webhook');

      if (existing) {
        const docRef = doc(db, 'user_integrations', existing.id);
        await updateDoc(docRef, { 
          webhook_url: url,
          updated_at: serverTimestamp(),
        });
      } else {
        const integrationsRef = collection(db, 'user_integrations');
        await addDoc(integrationsRef, {
          user_id: user.uid,
          integration_name: 'webhook',
          status: 'connected',
          webhook_url: url,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp(),
        });
      }

      await fetchIntegrations();

      toast({
        title: "Webhook saved",
        description: "Your webhook URL has been saved.",
      });
      return true;
    } catch (error) {
      console.error('Error saving webhook:', error);
      toast({
        title: "Save failed",
        description: "Couldn't save webhook URL. Please try again.",
        variant: "destructive",
      });
      return false;
    }
  }, [integrations, fetchIntegrations, toast]);

  const getIntegrationStatus = useCallback((name: string): 'connected' | 'not-connected' | 'installed' => {
    const integration = integrations.find(i => i.integration_name === name);
    if (!integration) return 'not-connected';
    return integration.status as 'connected' | 'not-connected' | 'installed';
  }, [integrations]);

  const getApiKey = useCallback(() => {
    const apiIntegration = integrations.find(i => i.integration_name === 'api');
    return apiIntegration?.api_key || null;
  }, [integrations]);

  const getWebhookUrl = useCallback(() => {
    const webhookIntegration = integrations.find(i => i.integration_name === 'webhook');
    return webhookIntegration?.webhook_url || '';
  }, [integrations]);

  return {
    integrations,
    loading,
    saving,
    connectIntegration,
    disconnectIntegration,
    generateApiKey,
    saveWebhookUrl,
    getIntegrationStatus,
    getApiKey,
    getWebhookUrl,
    refetch: fetchIntegrations,
  };
}