import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Sparkles, Clock, Zap, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface InsightProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  visualization: React.ReactNode;
  explanation: string;
}

const Insight = ({ icon, title, description, visualization, explanation }: InsightProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <motion.div
      className="glass-card p-4"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        </div>
      </div>
      
      <div className="mt-3">
        {visualization}
      </div>
      
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-1 text-xs text-primary mt-3 hover:text-primary/80 transition-colors focus-ring rounded"
        aria-expanded={isExpanded}
      >
        <span>Why this matters</span>
        <motion.span
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-3 h-3" />
        </motion.span>
      </button>
      
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <p className="text-xs text-muted-foreground mt-2 pt-2 border-t border-border/50">
              {explanation}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// Clock Visualization for vulnerability window
const ClockVisualization = () => (
  <div className="relative w-16 h-16 mx-auto">
    <svg viewBox="0 0 100 100" className="w-full h-full">
      {/* Clock face */}
      <circle cx="50" cy="50" r="45" fill="none" stroke="hsl(var(--muted))" strokeWidth="2" />
      
      {/* Highlighted arc for 2-4 PM */}
      <path
        d="M 50 50 L 50 5 A 45 45 0 0 1 95 50 Z"
        fill="hsl(var(--danger) / 0.3)"
        stroke="hsl(var(--danger))"
        strokeWidth="2"
      />
      
      {/* Clock hands */}
      <line x1="50" y1="50" x2="50" y2="20" stroke="hsl(var(--foreground))" strokeWidth="2" strokeLinecap="round" />
      <line x1="50" y1="50" x2="70" y2="50" stroke="hsl(var(--foreground))" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="50" cy="50" r="4" fill="hsl(var(--foreground))" />
    </svg>
    <div className="absolute inset-0 flex items-center justify-center">
      <span className="text-[8px] text-danger font-bold mt-6">2-4 PM</span>
    </div>
  </div>
);

// Connection graph for trigger patterns
const TriggerGraph = () => (
  <div className="flex items-center justify-center gap-2 py-2">
    <div className="flex flex-col items-center">
      <div className="w-8 h-8 rounded-full bg-success/20 flex items-center justify-center">
        <Zap className="w-4 h-4 text-success" />
      </div>
      <span className="text-[10px] text-muted-foreground mt-1">Task Done</span>
    </div>
    <motion.div
      className="w-8 h-0.5 bg-gradient-to-r from-success to-danger"
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    />
    <div className="flex flex-col items-center">
      <div className="w-8 h-8 rounded-full bg-danger/20 flex items-center justify-center">
        <span className="text-xs">📱</span>
      </div>
      <span className="text-[10px] text-muted-foreground mt-1">Instagram</span>
    </div>
  </div>
);

// Mini calendar heatmap
const CalendarHeatmap = () => {
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const intensity = [0.3, 0.9, 0.5, 0.7, 0.6, 0.4, 0.2]; // Tuesday is highest

  return (
    <div className="flex gap-1 justify-center">
      {days.map((day, i) => (
        <div key={i} className="flex flex-col items-center gap-1">
          <div
            className="w-6 h-6 rounded"
            style={{
              backgroundColor: `hsla(160, 84%, 39%, ${intensity[i]})`,
            }}
          />
          <span className="text-[10px] text-muted-foreground">{day}</span>
        </div>
      ))}
    </div>
  );
};

export const InsightsPanel = () => {
  return (
    <motion.div
      className="space-y-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.6 }}
    >
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-5 h-5 text-primary" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-foreground">AI Insights</h2>
      </div>

      <Insight
        icon={<Clock className="w-5 h-5 text-danger" />}
        title="Vulnerability Window"
        description="You're most vulnerable between 2-4 PM"
        visualization={<ClockVisualization />}
        explanation="Research shows willpower depletes throughout the day. Your data confirms a post-lunch dip when the prefrontal cortex is less active. Consider scheduling breaks or protective routines during this window."
      />

      <Insight
        icon={<Zap className="w-5 h-5 text-primary" />}
        title="Trigger Pattern"
        description="Instagram triggers spike after completing tasks"
        visualization={<TriggerGraph />}
        explanation="This is called 'reward-seeking behavior' - your brain craves dopamine after task completion. The intervention helps redirect this urge toward healthier rewards."
      />

      <Insight
        icon={<Calendar className="w-5 h-5 text-success" />}
        title="Peak Performance"
        description="Your best focus days are Tuesdays"
        visualization={<CalendarHeatmap />}
        explanation="Tuesday shows 40% higher focus scores, likely due to recovered energy from the weekend combined with established weekly momentum. Consider scheduling important deep work on Tuesdays."
      />

      <motion.div
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <Button
          className="w-full bg-gradient-to-r from-primary to-orange hover:opacity-90 text-primary-foreground font-semibold shadow-lg shadow-primary/25"
          size="lg"
          aria-label="Optimize my interventions using AI"
        >
          <Sparkles className="w-4 h-4 mr-2" />
          Optimize my interventions
        </Button>
      </motion.div>
    </motion.div>
  );
};
