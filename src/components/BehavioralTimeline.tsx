import { useState, lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import { Skeleton } from '@/components/ui/skeleton';

const LazyChart = lazy(() => import('./TimelineChart'));

const timeRanges = ['7D', '30D', '90D', 'ALL'] as const;
type TimeRange = typeof timeRanges[number];

export const BehavioralTimeline = () => {
  const [activeRange, setActiveRange] = useState<TimeRange>('7D');

  return (
    <motion.div
      className="glass-card-glow p-6 contain-layout"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.5 }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Behavioral Timeline</h2>
          <p className="text-sm text-muted-foreground">Distractions vs Focus Duration</p>
        </div>
        
        <div 
          className="flex gap-1 p-1 bg-muted/50 rounded-lg"
          role="tablist"
          aria-label="Time range selection"
        >
          {timeRanges.map((range) => (
            <button
              key={range}
              onClick={() => setActiveRange(range)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all focus-ring ${
                activeRange === range
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
              role="tab"
              aria-selected={activeRange === range}
              aria-controls="timeline-chart"
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      <div id="timeline-chart" role="tabpanel" className="h-[300px]">
        <Suspense fallback={<ChartSkeleton />}>
          <LazyChart timeRange={activeRange} />
        </Suspense>
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded gradient-danger" aria-hidden="true" />
          <span>Distractions</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded gradient-success" aria-hidden="true" />
          <span>Focus Duration</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-primary" aria-hidden="true" />
          <span>Milestones</span>
        </div>
      </div>
    </motion.div>
  );
};

const ChartSkeleton = () => (
  <div className="h-full w-full flex flex-col gap-4">
    <div className="flex-1 flex items-end gap-2">
      {[...Array(7)].map((_, i) => (
        <Skeleton 
          key={i} 
          className="flex-1 bg-muted/30"
          style={{ height: `${30 + Math.random() * 50}%` }}
        />
      ))}
    </div>
    <Skeleton className="h-4 w-full bg-muted/30" />
  </div>
);
