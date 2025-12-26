// src/components/AICoach.tsx - Firebase Version
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Brain, RefreshCw, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
// No Supabase import needed - using local AI insights for now

interface AICoachProps {
  streak: number;
  sessionsToday: number;
  focusMinutes: number;
  successRate: number;
}

// AI Insight generator (local for now - can be upgraded to Firebase Functions later)
const generateInsight = (data: {
  streak: number;
  sessionsToday: number;
  focusMinutes: number;
  successRate: number;
}): string => {
  const { streak, sessionsToday, focusMinutes, successRate } = data;

  // Pattern-based insights
  if (streak >= 7) {
    return `🔥 Impressive ${streak}-day streak! Your brain's neural pathways are strengthening. Research shows habit formation peaks at 66 days - you're ${Math.round((streak / 66) * 100)}% there.`;
  }

  if (successRate >= 90) {
    return `🎯 ${successRate}% focus rate is exceptional! Your prefrontal cortex is operating at peak efficiency. This level of sustained attention is rare - only 5% of people achieve this.`;
  }

  if (sessionsToday >= 5) {
    return `💪 ${sessionsToday} sessions today shows remarkable discipline. Your cognitive endurance is building. Remember: deep work compounds. Each session makes the next one easier.`;
  }

  if (focusMinutes >= 120) {
    return `⚡ ${focusMinutes} focused minutes! Your attention span is well above average. Studies show this level of deep work correlates with 3x higher productivity than shallow work.`;
  }

  if (streak >= 3 && streak < 7) {
    return `🌱 ${streak} days strong! The first week is the hardest. Your basal ganglia are beginning to automate this routine. Keep going - momentum builds exponentially.`;
  }

  if (successRate >= 70) {
    return `📈 ${successRate}% success rate indicates strong progress. Your focus muscle is developing. Like any skill, consistency matters more than perfection.`;
  }

  if (sessionsToday >= 3) {
    return `🎓 ${sessionsToday} sessions demonstrates commitment. Each session trains your brain's default mode network to quiet down faster. You're building mental strength.`;
  }

  if (focusMinutes >= 60) {
    return `⏰ ${focusMinutes} focused minutes is solid work! Flow state typically requires 15-20 minutes to activate. You're giving yourself time to reach peak performance.`;
  }

  // Encouraging messages for beginners
  const encouragingInsights = [
    '🌟 Every journey begins with a single step. Your focus practice today is building tomorrow\'s results. Small wins compound into major transformations.',
    '🧠 Your brain is incredibly adaptive. Each focused session literally rewires neural connections. You\'re investing in your cognitive capital.',
    '💎 Quality over quantity. Even short focused sessions beat hours of distracted work. You\'re training attention like a muscle.',
    '🎯 Focus is a superpower in the age of distraction. By practicing intentional attention, you\'re developing one of the most valuable skills of the 21st century.',
    '⚡ Flow state isn\'t about working longer - it\'s about working with full presence. You\'re learning to access your brain\'s highest performance mode.',
  ];

  return encouragingInsights[Math.floor(Math.random() * encouragingInsights.length)];
};

export const AICoach = ({ streak, sessionsToday, focusMinutes, successRate }: AICoachProps) => {
  const [insight, setInsight] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const fetchInsight = useCallback(async () => {
    setIsLoading(true);

    try {
      // Simulate API delay for realistic feel
      await new Promise(resolve => setTimeout(resolve, 800));

      const newInsight = generateInsight({
        streak,
        sessionsToday,
        focusMinutes,
        successRate,
      });

      setInsight(newInsight);
    } catch (err) {
      console.error('Failed to generate insight:', err);
      setInsight('Your focus patterns are evolving. Each session strengthens your cognitive endurance.');
    } finally {
      setIsLoading(false);
    }
  }, [streak, sessionsToday, focusMinutes, successRate]);

  useEffect(() => {
    fetchInsight();
  }, [fetchInsight]);

  return (
    <Card className="glass-card p-4 relative overflow-hidden">
      {/* Animated background gradient */}
      <motion.div
        className="absolute inset-0 opacity-20"
        animate={{
          background: [
            'radial-gradient(circle at 20% 20%, hsl(var(--primary)) 0%, transparent 50%)',
            'radial-gradient(circle at 80% 80%, hsl(var(--primary)) 0%, transparent 50%)',
            'radial-gradient(circle at 20% 80%, hsl(var(--primary)) 0%, transparent 50%)',
            'radial-gradient(circle at 80% 20%, hsl(var(--primary)) 0%, transparent 50%)',
          ],
        }}
        transition={{ duration: 10, repeat: Infinity }}
      />

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            >
              <Sparkles className="w-5 h-5 text-primary" />
            </motion.div>
            <span className="text-sm font-semibold text-foreground">AI Focus Coach</span>
            <span className="text-xs bg-primary/20 text-primary px-1.5 py-0.5 rounded">Neural AI</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={fetchInsight}
            disabled={isLoading}
            className="w-8 h-8"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
          </Button>
        </div>

        {/* AI Insight */}
        <AnimatePresence mode="wait">
          <motion.div
            key={insight}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="min-h-[80px] flex items-start gap-3"
          >
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
              <Brain className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              {isLoading ? (
                <div className="space-y-2">
                  <div className="h-4 bg-muted rounded animate-pulse w-3/4" />
                  <div className="h-4 bg-muted rounded animate-pulse w-1/2" />
                </div>
              ) : (
                <p className="text-sm text-foreground leading-relaxed">{insight}</p>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-border/50">
          <div className="text-center">
            <p className="text-lg font-bold text-primary">{streak}</p>
            <p className="text-xs text-muted-foreground">Day Streak</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-success">{sessionsToday}</p>
            <p className="text-xs text-muted-foreground">Sessions</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-warning">{successRate}%</p>
            <p className="text-xs text-muted-foreground">Focus Rate</p>
          </div>
        </div>
      </div>
    </Card>
  );
};