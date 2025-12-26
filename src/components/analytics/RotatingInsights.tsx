import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lightbulb, ChevronRight, Sparkles } from 'lucide-react';

const insights = [
  {
    id: 1,
    text: "Your focus sessions are 40% longer on days you exercise",
    detail: "Based on correlation analysis of your activity logs and focus duration data. On 12 exercise days, your average session was 52 minutes vs 37 minutes on rest days.",
    type: "positive" as const,
  },
  {
    id: 2,
    text: "You've never been distracted before 9 AM - consider early deep work",
    detail: "Zero distractions recorded between 5 AM - 9 AM across 30 days. This suggests your willpower and focus are strongest in early morning hours.",
    type: "insight" as const,
  },
  {
    id: 3,
    text: "Friday afternoons: 3x more vulnerable - schedule light tasks then",
    detail: "Analysis shows 24 distractions on Friday 2-6 PM vs average of 8 for other weekday afternoons. Consider scheduling administrative work during this window.",
    type: "warning" as const,
  },
  {
    id: 4,
    text: "Your resistance rate improved 23% after enabling breathing interventions",
    detail: "Before breathing prompts: 62% resistance rate. After: 85% resistance rate. The 5-second pause appears highly effective for your behavior pattern.",
    type: "positive" as const,
  },
];

export const RotatingInsights = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || isExpanded) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % insights.length);
    }, 8000);

    return () => clearInterval(timer);
  }, [isPaused, isExpanded]);

  const currentInsight = insights[currentIndex];

  const typeStyles = {
    positive: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
    warning: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
    insight: 'bg-sky-500/10 border-sky-500/30 text-sky-300',
  };

  return (
    <motion.div
      className={`rounded-xl border p-4 ${typeStyles[currentInsight.type]}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-start gap-4">
        <div className="p-2 rounded-lg bg-current/10">
          <Sparkles className="w-5 h-5" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium opacity-70">AI Insight</span>
            <div className="flex gap-1">
              {insights.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-1.5 h-1.5 rounded-full transition-all ${
                    idx === currentIndex ? 'bg-current w-4' : 'bg-current/30'
                  }`}
                  aria-label={`Show insight ${idx + 1}`}
                />
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.p
              key={currentInsight.id}
              className="font-medium"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              {currentInsight.text}
            </motion.p>
          </AnimatePresence>

          <AnimatePresence>
            {isExpanded && (
              <motion.p
                className="mt-2 text-sm opacity-70"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                {currentInsight.detail}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-1 text-xs opacity-70 hover:opacity-100 transition-opacity whitespace-nowrap"
        >
          {isExpanded ? 'Less' : 'Tell me more'}
          <ChevronRight className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
        </button>
      </div>
    </motion.div>
  );
};
