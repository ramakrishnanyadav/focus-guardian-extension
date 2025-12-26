import { motion, useReducedMotion } from 'framer-motion';
import { MetricCard } from './MetricCard';
import { useWeeklyData, useTodayStats } from '@/hooks/useStats';

export const InterventionSuccess = () => {
  const prefersReducedMotion = useReducedMotion();
  const { successRate, loading: todayLoading } = useTodayStats();
  const { weekData, loading: weekLoading } = useWeeklyData();
  
  const loading = todayLoading || weekLoading;
  const displayData = weekData.length > 0 ? weekData : [0, 0, 0, 0, 0, 0, 0];
  const maxValue = Math.max(...displayData, 1);

  // Calculate week average
  const weekAverage = displayData.length > 0 
    ? Math.round(displayData.reduce((a, b) => a + b, 0) / displayData.length)
    : 0;

  return (
    <MetricCard gradientClass="gradient-info" delay={0.3}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-muted-foreground text-sm font-medium mb-1">Intervention Success</p>
          <p className="text-4xl font-bold text-foreground">
            {loading ? '—' : `${weekAverage}%`}
          </p>
          <p className="text-muted-foreground text-xs mt-1">Last 7 days</p>
        </div>
        
        <div className="flex items-end gap-1 h-16">
          {displayData.map((value, index) => (
            <motion.div
              key={index}
              className="w-3 rounded-t gradient-info"
              initial={{ height: 0 }}
              animate={{ height: loading ? 0 : `${(value / maxValue) * 100}%` }}
              transition={{ 
                duration: 0.5, 
                delay: prefersReducedMotion ? 0 : 0.6 + index * 0.1,
                ease: 'easeOut'
              }}
              aria-hidden="true"
            />
          ))}
        </div>
      </div>
      
      <div className="mt-4 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-muted-foreground">
          {!loading && weekAverage > 0 && (
            <motion.span 
              className="text-info font-medium"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
            >
              {weekAverage > 50 ? '↑' : '↓'} {weekAverage}%
            </motion.span>
          )}
          <span>success rate</span>
        </div>
        <div className="flex gap-1 text-muted-foreground">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
            <span key={i} className="w-3 text-center">{day}</span>
          ))}
        </div>
      </div>
    </MetricCard>
  );
};
