import { motion, useReducedMotion } from 'framer-motion';
import { MetricCard } from './MetricCard';
import { useTodayStats } from '@/hooks/useStats';

export const DeepFocusTime = () => {
  const prefersReducedMotion = useReducedMotion();
  const { focusMinutes, loading } = useTodayStats();
  
  const currentHours = Math.round((focusMinutes / 60) * 10) / 10;
  const goalHours = 8;
  const percentage = Math.min(100, (currentHours / goalHours) * 100);
  const circumference = 2 * Math.PI * 45;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  const hoursRemaining = Math.max(0, goalHours - currentHours);

  return (
    <MetricCard gradientClass="gradient-success" delay={0.2}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-muted-foreground text-sm font-medium mb-1">Deep Focus Time</p>
          <p className="text-4xl font-bold text-foreground">
            {loading ? '—' : `${currentHours}h`}
          </p>
          <p className="text-muted-foreground text-xs mt-1">of {goalHours}h goal</p>
        </div>
        
        <div className="relative w-20 h-20">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            {/* Background circle */}
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth="8"
            />
            {/* Progress circle */}
            <motion.circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="url(#focusGradient)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: loading ? circumference : strokeDashoffset }}
              transition={{ duration: 1.5, delay: 0.5, ease: 'easeOut' }}
            />
            <defs>
              <linearGradient id="focusGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="hsl(var(--success))" />
                <stop offset="100%" stopColor="hsl(160, 84%, 50%)" />
              </linearGradient>
            </defs>
          </svg>
          
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-bold text-success">
              {loading ? '—' : `${Math.round(percentage)}%`}
            </span>
          </div>
        </div>
      </div>
      
      <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
        <span className="inline-block w-2 h-2 rounded-full bg-success" aria-hidden="true" />
        <span>
          {loading 
            ? 'Calculating...' 
            : hoursRemaining > 0 
              ? `${hoursRemaining.toFixed(1)}h more to reach today's goal`
              : 'Goal reached! 🎉'
          }
        </span>
      </div>
    </MetricCard>
  );
};
