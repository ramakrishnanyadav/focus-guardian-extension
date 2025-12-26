import { Shield } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { MetricCard } from './MetricCard';
import { useTodayStats } from '@/hooks/useStats';

export const DistractionsBlocked = () => {
  const prefersReducedMotion = useReducedMotion();
  const { distractionsBlocked, loading } = useTodayStats();

  return (
    <MetricCard gradientClass="gradient-danger" delay={0.1}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-muted-foreground text-sm font-medium mb-1">Distractions Blocked</p>
          <p className="text-4xl font-bold text-foreground">
            {loading ? '—' : distractionsBlocked}
          </p>
          <p className="text-muted-foreground text-xs mt-1">Today</p>
        </div>
        <motion.div
          className="relative"
          animate={prefersReducedMotion ? {} : {
            scale: [1, 1.1, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <div className="w-12 h-12 rounded-xl gradient-danger flex items-center justify-center">
            <Shield className="w-6 h-6 text-foreground" aria-hidden="true" />
          </div>
          
          {/* Deflection particles */}
          {!prefersReducedMotion && distractionsBlocked > 0 && (
            <>
              {[...Array(3)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute w-2 h-2 rounded-full bg-danger-light"
                  initial={{ x: -20, y: 0, opacity: 0 }}
                  animate={{
                    x: [-20, 0, 30],
                    y: [0, -5, -20 - i * 10],
                    opacity: [0, 1, 0],
                    scale: [0.5, 1, 0.3],
                  }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    delay: i * 0.5,
                    ease: 'easeOut',
                  }}
                  aria-hidden="true"
                />
              ))}
            </>
          )}
        </motion.div>
      </div>
      
      <div className="mt-4 flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
          <motion.div
            className="h-full gradient-danger rounded-full"
            initial={{ width: 0 }}
            animate={{ width: loading ? '0%' : `${Math.min(100, distractionsBlocked * 4)}%` }}
            transition={{ duration: 1, delay: 0.5, ease: 'easeOut' }}
          />
        </div>
        <span className="text-xs text-muted-foreground">
          {loading ? '—' : `${distractionsBlocked} today`}
        </span>
      </div>
    </MetricCard>
  );
};
