import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';

interface BreathingGuideProps {
  countdown: number;
}

export const BreathingGuide = ({ countdown }: BreathingGuideProps) => {
  const prefersReducedMotion = useReducedMotion();
  
  // Breathing pattern: 3s in, 2s out (synced with 5s countdown)
  const breathPhase = useMemo(() => {
    // In a 5-second cycle: 0-2 = breathe in (3s), 3-4 = breathe out (2s)
    const cyclePosition = countdown % 5;
    return cyclePosition >= 3 ? 'in' : 'out';
  }, [countdown]);

  return (
    <div className="mt-4 text-center">
      <AnimatePresence mode="wait">
        <motion.div
          key={breathPhase}
          className="flex items-center gap-2 text-muted-foreground"
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.2 }}
        >
          {/* Breathing circle indicator */}
          <motion.div
            className="w-3 h-3 rounded-full bg-info/50"
            animate={prefersReducedMotion ? {} : {
              scale: breathPhase === 'in' ? [1, 1.5] : [1.5, 1],
            }}
            transition={{
              duration: breathPhase === 'in' ? 3 : 2,
              ease: 'easeInOut',
            }}
            aria-hidden="true"
          />
          
          <span className="text-sm font-medium">
            {breathPhase === 'in' ? 'Breathe in...' : 'Breathe out...'}
          </span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
