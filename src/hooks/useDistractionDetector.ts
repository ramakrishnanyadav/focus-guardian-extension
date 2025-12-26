import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';

interface DistractionEvent {
  timestamp: number;
  duration: number; // How long they were away
}

interface UseDistractionDetectorReturn {
  isDistracted: boolean;
  distractionCount: number;
  totalDistractionTime: number;
  distractionEvents: DistractionEvent[];
  reset: () => void;
}

export type FocusModeType = 'strict' | 'flexible';

export const useDistractionDetector = (
  isActive: boolean,
  focusModeType: FocusModeType = 'flexible',
  onDistraction?: (event: DistractionEvent) => void
): UseDistractionDetectorReturn => {
  const [isDistracted, setIsDistracted] = useState(false);
  const [distractionCount, setDistractionCount] = useState(0);
  const [totalDistractionTime, setTotalDistractionTime] = useState(0);
  const [distractionEvents, setDistractionEvents] = useState<DistractionEvent[]>([]);
  
  const leftAtRef = useRef<number | null>(null);
  const isActiveRef = useRef(isActive);
  const focusModeTypeRef = useRef(focusModeType);

  // Keep refs in sync
  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    focusModeTypeRef.current = focusModeType;
  }, [focusModeType]);

  const handleVisibilityChange = useCallback(() => {
    if (!isActiveRef.current) return;
    
    // In flexible mode, don't track tab switches as distractions
    if (focusModeTypeRef.current === 'flexible') return;

    if (document.hidden) {
      // User left the page (strict mode only)
      leftAtRef.current = Date.now();
      setIsDistracted(true);
      
      // Show warning after 2 seconds of being away
      setTimeout(() => {
        if (document.hidden && isActiveRef.current && focusModeTypeRef.current === 'strict') {
          toast.warning('Focus interrupted! Come back to your session.', {
            duration: 5000,
          });
        }
      }, 2000);
    } else {
      // User came back
      if (leftAtRef.current) {
        const duration = Date.now() - leftAtRef.current;
        
        // Only count as distraction if away for more than 3 seconds
        if (duration > 3000) {
          const event: DistractionEvent = {
            timestamp: leftAtRef.current,
            duration,
          };
          
          setDistractionCount(prev => prev + 1);
          setTotalDistractionTime(prev => prev + duration);
          setDistractionEvents(prev => [...prev, event]);
          onDistraction?.(event);
          
          const durationSecs = Math.round(duration / 1000);
          toast.error(`You were distracted for ${durationSecs} seconds. Stay focused! 🎯`, {
            duration: 4000,
          });
        }
        
        leftAtRef.current = null;
      }
      setIsDistracted(false);
    }
  }, [onDistraction]);

  const handleWindowBlur = useCallback(() => {
    if (!isActiveRef.current) return;
    
    // In flexible mode, don't track window blur as distraction
    if (focusModeTypeRef.current === 'flexible') return;
    
    leftAtRef.current = Date.now();
    setIsDistracted(true);
  }, []);

  const handleWindowFocus = useCallback(() => {
    if (!isActiveRef.current || !leftAtRef.current) return;
    
    // In flexible mode, don't process focus events for distraction tracking
    if (focusModeTypeRef.current === 'flexible') {
      leftAtRef.current = null;
      setIsDistracted(false);
      return;
    }
    
    const duration = Date.now() - leftAtRef.current;
    
    if (duration > 3000) {
      const event: DistractionEvent = {
        timestamp: leftAtRef.current,
        duration,
      };
      
      setDistractionCount(prev => prev + 1);
      setTotalDistractionTime(prev => prev + duration);
      setDistractionEvents(prev => [...prev, event]);
      onDistraction?.(event);
      
      const durationSecs = Math.round(duration / 1000);
      toast.error(`Distraction detected: ${durationSecs}s away. Refocus! 💪`, {
        duration: 4000,
      });
    }
    
    leftAtRef.current = null;
    setIsDistracted(false);
  }, [onDistraction]);

  useEffect(() => {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [handleVisibilityChange, handleWindowBlur, handleWindowFocus]);

  const reset = useCallback(() => {
    setDistractionCount(0);
    setTotalDistractionTime(0);
    setDistractionEvents([]);
    leftAtRef.current = null;
    setIsDistracted(false);
  }, []);

  return {
    isDistracted,
    distractionCount,
    totalDistractionTime,
    distractionEvents,
    reset,
  };
};
