import { motion } from 'framer-motion';
import { Info, TrendingUp, TrendingDown, Clock, Zap, Brain } from 'lucide-react';
import { InterventionStrategy, PatternAnalysis } from '@/lib/interventionEngine';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface InterventionInsightProps {
  strategy: InterventionStrategy;
  patterns: PatternAnalysis | null;
  currentHour: number;
}

export const InterventionInsight = ({
  strategy,
  patterns,
  currentHour,
}: InterventionInsightProps) => {
  const hourStats = patterns?.hourlyStats.find((s) => s.hour === currentHour);
  const successRate = hourStats?.successRate ?? 0.5;
  const isVulnerable = patterns?.vulnerableHours.includes(currentHour);
  const isPeak = patterns?.peakFocusHours.includes(currentHour);

  return (
    <motion.div
      className="flex items-center gap-2 text-xs text-muted-foreground"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted/50 hover:bg-muted transition-colors">
              <Info className="w-3 h-3" />
              <span>Why this intervention?</span>
            </button>
          </TooltipTrigger>
          <TooltipContent
            side="top"
            className="max-w-xs p-4 space-y-3"
            sideOffset={8}
          >
            <div className="space-y-2">
              {/* Success rate insight */}
              <div className="flex items-start gap-2">
                {successRate > 0.6 ? (
                  <TrendingUp className="w-4 h-4 text-emerald-500 mt-0.5" />
                ) : successRate < 0.4 ? (
                  <TrendingDown className="w-4 h-4 text-amber-500 mt-0.5" />
                ) : (
                  <Brain className="w-4 h-4 text-primary mt-0.5" />
                )}
                <div>
                  <p className="font-medium text-foreground">
                    {Math.round(successRate * 100)}% resistance rate at this hour
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Based on {hourStats?.total || 0} past interventions
                  </p>
                </div>
              </div>

              {/* Time-based insight */}
              {isVulnerable && (
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-amber-500 mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">
                      Vulnerable time detected
                    </p>
                    <p className="text-xs text-muted-foreground">
                      You typically struggle with focus during this hour
                    </p>
                  </div>
                </div>
              )}

              {isPeak && (
                <div className="flex items-start gap-2">
                  <Zap className="w-4 h-4 text-emerald-500 mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">
                      Peak focus hour
                    </p>
                    <p className="text-xs text-muted-foreground">
                      You're usually most focused during this time
                    </p>
                  </div>
                </div>
              )}

              {/* Friction explanation */}
              <div className="pt-2 border-t border-border">
                <p className="text-xs">
                  <span className="font-medium text-foreground">
                    Friction level:
                  </span>{' '}
                  <span
                    className={
                      strategy.friction === 'high' || strategy.friction === 'maximum'
                        ? 'text-amber-500'
                        : strategy.friction === 'low'
                        ? 'text-emerald-500'
                        : 'text-primary'
                    }
                  >
                    {strategy.friction}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {strategy.reason}
                </p>
              </div>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* Quick stat badges */}
      <div className="flex items-center gap-1.5">
        {isVulnerable && (
          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 text-[10px] font-medium">
            Vulnerable Hour
          </span>
        )}
        {isPeak && (
          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-500 text-[10px] font-medium">
            Peak Focus
          </span>
        )}
        {strategy.friction === 'maximum' && (
          <span className="px-1.5 py-0.5 rounded bg-destructive/20 text-destructive text-[10px] font-medium">
            High Friction
          </span>
        )}
      </div>
    </motion.div>
  );
};

// Compact version for modal header
export const InterventionReason = ({ reason }: { reason: string }) => (
  <motion.p
    className="text-xs text-muted-foreground italic"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ delay: 0.3 }}
  >
    {reason}
  </motion.p>
);
