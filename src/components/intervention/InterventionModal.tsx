import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { AwarenessIcon } from './AwarenessIcon';
import { CountdownRing } from './CountdownRing';
import { BreathingGuide } from './BreathingGuide';
import { ContextualMessage } from './ContextualMessage';
import { GrainOverlay } from './GrainOverlay';
import { Flame, ExternalLink } from 'lucide-react';

interface InterventionModalProps {
  isOpen: boolean;
  onClose: () => void;
  appName: string;
  appIcon?: string;
  timesOpenedToday: number;
  minutesWastedToday: number;
  currentStreak: number;
  isDeepWorkHours?: boolean;
  justCheckedRecently?: boolean;
  isLateNight?: boolean;
}

type ExitPath = 'success' | 'mindful-break' | 'gave-in' | 'cancelled';

export const InterventionModal = ({
  isOpen,
  onClose,
  appName,
  appIcon,
  timesOpenedToday,
  minutesWastedToday,
  currentStreak,
  isDeepWorkHours = false,
  justCheckedRecently = false,
  isLateNight = false,
}: InterventionModalProps) => {
  const [countdown, setCountdown] = useState(5);
  const [isCountdownActive, setIsCountdownActive] = useState(true);
  const [spamClicks, setSpamClicks] = useState(0);
  const [exitPath, setExitPath] = useState<ExitPath | null>(null);
  const [showExplainer, setShowExplainer] = useState(false);
  const [soundEnabled] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const lastClickTime = useRef<number>(0);

  const modalVariants = {
    hidden: { 
      opacity: 0, 
      scale: 0.8,
      filter: 'blur(10px)',
    },
    visible: { 
      opacity: 1, 
      scale: 1,
      filter: 'blur(0px)',
      transition: {
        type: 'spring',
        tension: 300,
        friction: 20,
        duration: 0.4,
      }
    },
    exit: (path: ExitPath) => {
      switch (path) {
        case 'success':
          return { 
            opacity: 0, 
            scale: 0.9, 
            y: -50,
            transition: { duration: 0.3, ease: 'easeOut' }
          };
        case 'gave-in':
          return { 
            opacity: 0,
            transition: { duration: 0.4, ease: 'easeOut' }
          };
        case 'cancelled':
          return {
            opacity: 0,
            x: [0, -10, 10, -5, 5, 0],
            transition: { duration: 0.4 }
          };
        default:
          return { opacity: 0, transition: { duration: 0.3 } };
      }
    }
  };

  const backdropVariants = {
    hidden: { opacity: 0, backdropFilter: 'blur(0px)' },
    visible: { 
      opacity: 1, 
      backdropFilter: 'blur(20px)',
      transition: { 
        duration: 0.4, 
        ease: [0.4, 0, 0.2, 1],
        backdropFilter: { duration: 0.4 }
      }
    },
    exit: { 
      opacity: 0, 
      backdropFilter: 'blur(0px)',
      transition: { duration: 0.3 }
    }
  };

  // Countdown logic
  useEffect(() => {
    if (!isOpen || !isCountdownActive || countdown <= 0) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          // Auto-open app when countdown reaches 0
          handleGaveIn();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, isCountdownActive, countdown]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setCountdown(spamClicks >= 3 ? 10 : 5);
      setIsCountdownActive(true);
      setExitPath(null);
      
      // Play entry sound
      if (soundEnabled) {
        playSound('entry');
      }
    }
  }, [isOpen, spamClicks, soundEnabled]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      
      if (e.key === 'Enter') {
        e.preventDefault();
        handleContinueFocus();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const playSound = (type: 'entry' | 'tick' | 'success') => {
    // Sound implementation would go here
    // Using Web Audio API for proper sound design
  };

  const handleSpamDetection = useCallback(() => {
    const now = Date.now();
    if (now - lastClickTime.current < 500) {
      setSpamClicks((prev) => {
        const newCount = prev + 1;
        if (newCount >= 3) {
          setCountdown(10);
        }
        return newCount;
      });
    }
    lastClickTime.current = now;
  }, []);

  const handleContinueFocus = useCallback(() => {
    setIsCountdownActive(false);
    setExitPath('success');
    
    if (soundEnabled) {
      playSound('success');
    }

    // Confetti burst from button
    if (buttonRef.current && !prefersReducedMotion) {
      const rect = buttonRef.current.getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;
      
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { x, y },
        colors: ['#10b981', '#14b8a6', '#f59e0b', '#fbbf24'],
        disableForReducedMotion: true,
      });
    }

    setTimeout(() => onClose(), 600);
  }, [onClose, prefersReducedMotion, soundEnabled]);

  const handleMindfulBreak = useCallback(() => {
    setIsCountdownActive(false);
    setExitPath('mindful-break');
    setTimeout(() => onClose(), 400);
  }, [onClose]);

  const handleGaveIn = useCallback(() => {
    handleSpamDetection();
    setIsCountdownActive(false);
    setExitPath('gave-in');
    setTimeout(() => onClose(), 500);
  }, [onClose, handleSpamDetection]);

  const handleCancel = useCallback(() => {
    setIsCountdownActive(false);
    setExitPath('cancelled');
    setTimeout(() => onClose(), 400);
  }, [onClose]);

  const showAdaptiveMessage = timesOpenedToday > 20;

  return (
    <AnimatePresence mode="wait">
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          role="dialog"
          aria-modal="true"
          aria-labelledby="intervention-title"
        >
          {/* Grain overlay */}
          <GrainOverlay />

          {/* Dark backdrop */}
          <div className="absolute inset-0 bg-background/80" onClick={handleCancel} />

          {/* Modal */}
          <motion.div
            className="relative w-full max-w-[560px] glass-card-glow p-8 overflow-hidden"
            style={{
              boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1), 0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            }}
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            custom={exitPath}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Section */}
            <div className="flex flex-col items-center text-center mb-8">
              <div className="flex items-center gap-4 mb-6">
                <AwarenessIcon />
                
                {/* App icon with warning overlay */}
                <div className="relative">
                  <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center grayscale">
                    {appIcon ? (
                      <img src={appIcon} alt={appName} className="w-10 h-10 rounded-lg" />
                    ) : (
                      <span className="text-2xl font-bold text-muted-foreground">
                        {appName.charAt(0)}
                      </span>
                    )}
                  </div>
                  <div className="absolute inset-0 rounded-2xl bg-danger/30 mix-blend-multiply" />
                  <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-danger animate-pulse" />
                </div>
              </div>

              <h2 id="intervention-title" className="text-2xl font-semibold text-foreground mb-2">
                You're about to open <span className="text-primary">{appName}</span>
              </h2>
              
              <motion.p 
                className="text-muted-foreground"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
              >
                <CountingNumber value={timesOpenedToday} />
                {timesOpenedToday === 1 ? 'st' : timesOpenedToday === 2 ? 'nd' : timesOpenedToday === 3 ? 'rd' : 'th'} time today • <CountingNumber value={minutesWastedToday} /> min spent so far
              </motion.p>

              {/* Streak indicator */}
              {currentStreak > 0 && (
                <motion.div 
                  className="flex items-center gap-2 mt-3 px-3 py-1.5 rounded-full bg-primary/10"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4 }}
                >
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <Flame className="w-4 h-4 text-fire-orange" />
                  </motion.div>
                  <span className="text-sm font-medium text-primary">{currentStreak} day streak</span>
                </motion.div>
              )}
            </div>

            {/* Contextual Message */}
            <ContextualMessage
              isDeepWorkHours={isDeepWorkHours}
              justCheckedRecently={justCheckedRecently}
              isLateNight={isLateNight}
              showAdaptiveMessage={showAdaptiveMessage}
            />

            {/* Middle Section - Conscious Choice */}
            <div className="mb-8">
              <h3 className="text-3xl font-semibold text-center mb-6 bg-clip-text text-transparent bg-gradient-to-r from-foreground to-muted-foreground">
                Is this intentional?
              </h3>

              <div className="grid grid-cols-2 gap-4">
                {/* What I'll gain (LEFT - red tint) */}
                <motion.div 
                  className="p-4 rounded-xl bg-danger/5 border border-danger/20"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  <p className="text-sm font-medium text-danger-light mb-2">What I'll gain</p>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li>• Temporary dopamine</li>
                    <li>• Distraction</li>
                    <li>• Scroll time</li>
                  </ul>
                </motion.div>

                {/* What I'll lose (RIGHT - green glow) */}
                <motion.div 
                  className="p-4 rounded-xl bg-success/5 border border-success/20 relative overflow-hidden"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 }}
                  style={{
                    boxShadow: '0 0 30px rgba(16, 185, 129, 0.1)',
                  }}
                >
                  <p className="text-sm font-medium text-success mb-2">What I'll lose</p>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li>• 15 minutes</li>
                    <li>• Current focus state</li>
                    <li>• Streak momentum</li>
                  </ul>
                </motion.div>
              </div>
            </div>

            {/* Countdown Section */}
            <div className="flex flex-col items-center mb-8">
              <CountdownRing 
                countdown={countdown} 
                total={spamClicks >= 3 ? 10 : 5} 
              />
              <BreathingGuide countdown={countdown} />
              
              {spamClicks >= 3 && (
                <motion.p 
                  className="text-xs text-muted-foreground mt-2"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  Taking a moment to reset
                </motion.p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-3">
              {/* Primary: Continue to focus */}
              <motion.button
                ref={buttonRef}
                onClick={handleContinueFocus}
                className="w-full py-4 px-6 rounded-full font-semibold text-lg text-primary-foreground 
                         bg-gradient-to-r from-success to-accent shadow-lg shadow-success/25
                         transition-all duration-200 focus-ring"
                whileHover={{ y: -2, boxShadow: '0 20px 40px -10px rgba(16, 185, 129, 0.4)' }}
                whileTap={{ scale: 0.98 }}
                aria-label="Continue to focus (Press Enter)"
              >
                Continue to focus
                <span className="ml-2 text-sm opacity-70">(Enter)</span>
              </motion.button>

              {/* Secondary: Mindful break */}
              <motion.button
                onClick={handleMindfulBreak}
                className="w-full py-3 px-6 rounded-full font-medium text-foreground
                         border border-border/50 bg-transparent hover:bg-muted/50
                         transition-all duration-200 focus-ring"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                aria-label="Take a mindful break for 5 minutes"
              >
                Take a mindful break (5 min)
              </motion.button>

              {/* Tertiary: Yes, I need this */}
              <motion.button
                onClick={handleGaveIn}
                className="text-muted-foreground text-sm hover:text-foreground transition-colors focus-ring rounded py-2"
                whileHover={{ scale: 1.02 }}
                aria-label="Yes, I need this now"
              >
                Yes, I need this now
              </motion.button>
            </div>

            {/* Footer - Psychology reference */}
            <div className="mt-8 pt-4 border-t border-border/30 flex items-center justify-center gap-2">
              <span className="text-xs text-muted-foreground">
                Based on Implementation Intentions (Gollwitzer, 1999)
              </span>
              <button 
                onClick={() => setShowExplainer(!showExplainer)}
                className="text-xs text-primary hover:underline focus-ring rounded inline-flex items-center gap-1"
              >
                Why this works
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>

            {/* Mini explainer */}
            <AnimatePresence>
              {showExplainer && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 p-4 rounded-lg bg-muted/50 text-xs text-muted-foreground">
                    <p className="mb-2">
                      <strong className="text-foreground">Implementation Intentions</strong> work by creating 
                      an "if-then" mental framework that helps you pause before automatic behaviors.
                    </p>
                    <p>
                      The 5-second delay activates your prefrontal cortex, allowing conscious 
                      decision-making to override habitual impulses. Studies show this technique 
                      increases goal achievement by 2-3x.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Counting animation component
const CountingNumber = ({ value }: { value: number }) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const duration = 1000;
    const steps = 20;
    const increment = value / steps;
    let current = 0;
    
    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setDisplayValue(value);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value]);

  return <span>{displayValue}</span>;
};
