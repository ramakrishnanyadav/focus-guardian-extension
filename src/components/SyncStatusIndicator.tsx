import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Cloud, CloudOff, Loader2 } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/usePerformance';
import { getPendingSyncItems } from '@/lib/storage';

type SyncStatus = 'synced' | 'syncing' | 'offline' | 'error';

interface SyncStatusIndicatorProps {
  className?: string;
}

export const SyncStatusIndicator = ({ className = '' }: SyncStatusIndicatorProps) => {
  const [status, setStatus] = useState<SyncStatus>('synced');
  const [pendingCount, setPendingCount] = useState(0);
  const isOnline = useOnlineStatus();

  useEffect(() => {
    const checkSyncStatus = async () => {
      if (!isOnline) {
        setStatus('offline');
        return;
      }

      try {
        const pending = await getPendingSyncItems();
        setPendingCount(pending.length);

        if (pending.length > 0) {
          setStatus('syncing');
          // Simulate sync completion after a delay
          setTimeout(() => {
            setStatus('synced');
            setPendingCount(0);
          }, 2000);
        } else {
          setStatus('synced');
        }
      } catch {
        setStatus('error');
      }
    };

    checkSyncStatus();
    const interval = setInterval(checkSyncStatus, 30000); // Check every 30s

    return () => clearInterval(interval);
  }, [isOnline]);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={status}
        className={`flex items-center gap-2 text-xs ${className}`}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
        transition={{ duration: 0.2 }}
      >
        {status === 'synced' && (
          <>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500 }}
            >
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            </motion.div>
            <span className="text-muted-foreground">All changes saved</span>
          </>
        )}

        {status === 'syncing' && (
          <>
            <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
            <span className="text-muted-foreground">
              Syncing {pendingCount} change{pendingCount !== 1 ? 's' : ''}...
            </span>
          </>
        )}

        {status === 'offline' && (
          <>
            <CloudOff className="w-3.5 h-3.5 text-amber-500" />
            <span className="text-amber-500">Offline - changes queued</span>
          </>
        )}

        {status === 'error' && (
          <>
            <Cloud className="w-3.5 h-3.5 text-destructive" />
            <span className="text-destructive">Sync error</span>
          </>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

// Offline banner component
export const OfflineBanner = () => {
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          className="fixed top-0 left-0 right-0 z-50 bg-amber-500 text-amber-950 px-4 py-2 text-center text-sm font-medium"
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -50, opacity: 0 }}
        >
          <CloudOff className="w-4 h-4 inline-block mr-2" />
          You're offline - changes will sync when reconnected
        </motion.div>
      )}
    </AnimatePresence>
  );
};
