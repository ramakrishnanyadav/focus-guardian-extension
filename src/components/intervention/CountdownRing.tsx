import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';

interface CountdownRingProps {
  countdown: number;
  total: number;
}

export const CountdownRing = ({ countdown, total }: CountdownRingProps) => {
  const prefersReducedMotion = useReducedMotion();
  const circumference = 2 * Math.PI * 45;
  const progress = countdown / total;
  const strokeDashoffset = circumference * (1 - progress);

  // Color shifts based on countdown
  const ringColor = useMemo(() => {
    if (countdown > total * 0.6) return 'hsl(var(--success))';
    if (countdown > total * 0.4) return 'hsl(var(--gold))';
    if (countdown > total * 0.2) return 'hsl(var(--orange))';
    return 'hsl(var(--danger))';
  }, [countdown, total]);

  const glowColor = useMemo(() => {
    if (countdown > total * 0.6) return 'rgba(16, 185, 129, 0.4)';
    if (countdown > total * 0.4) return 'rgba(245, 158, 11, 0.4)';
    if (countdown > total * 0.2) return 'rgba(249, 115, 22, 0.4)';
    return 'rgba(239, 68, 68, 0.4)';
  }, [countdown, total]);

  return (
    <div className="relative w-24 h-24">
      <svg 
        className="w-full h-full transform -rotate-90" 
        viewBox="0 0 100 100"
        role="timer"
        aria-label={`${countdown} seconds remaining`}
      >
        {/* Background ring */}
        <circle
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth="6"
        />
        
        {/* Progress ring */}
        <motion.circle
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke={ringColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          animate={{ 
            strokeDashoffset: prefersReducedMotion ? strokeDashoffset : strokeDashoffset,
          }}
          transition={{ duration: 0.3, ease: 'linear' }}
          style={{
            filter: `drop-shadow(0 0 8px ${glowColor})`,
          }}
        />
      </svg>

      {/* Center countdown number */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.span
          key={countdown}
          className="text-3xl font-bold"
          style={{ color: ringColor }}
          initial={prefersReducedMotion ? {} : { scale: 1.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 15 }}
        >
          {countdown}
        </motion.span>
      </div>

      {/* Pulsing glow effect */}
      {!prefersReducedMotion && (
        <motion.div
          className="absolute inset-0 rounded-full"
          animate={{
            boxShadow: [
              `0 0 20px ${glowColor}`,
              `0 0 40px ${glowColor}`,
              `0 0 20px ${glowColor}`,
            ],
          }}
          transition={{
            duration: 1,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          aria-hidden="true"
        />
      )}
    </div>
  );
};
