import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useOnboarding } from '@/contexts/OnboardingContext';
import type { OnboardingData } from '@/pages/Onboarding';

const identities = [
  {
    id: 'mindful-monk',
    emoji: '🧘',
    name: 'The Mindful Monk',
    tagline: 'I appreciate gentle reminders and prefer to make conscious choices',
    description: 'You value awareness over restriction. You prefer to be nudged gently toward better decisions rather than being blocked outright.',
    settings: 'Low friction interventions, educational nudges, progress-focused',
    bestFor: ['Introspective', 'Self-motivated', 'Patient'],
    color: 'emerald',
    style: 'gentle' as const,
  },
  {
    id: 'productivity-hacker',
    emoji: '⚡',
    name: 'The Productivity Hacker',
    tagline: "I want aggressive blocking and data-driven optimization",
    description: 'You thrive on systems and structure. You want the strongest interventions and love seeing detailed analytics about your behavior.',
    settings: 'High friction, app timers, detailed analytics, gamification',
    bestFor: ['Data-driven', 'Competitive', 'Systematic'],
    color: 'amber',
    style: 'strict' as const,
  },
  {
    id: 'flexible-flower',
    emoji: '🌊',
    name: 'The Flexible Flow-er',
    tagline: 'I need different support based on context and energy levels',
    description: "Your needs change throughout the day. You want interventions that adapt to your current state and schedule.",
    settings: 'Adaptive interventions, mood-based adjustments, smart scheduling',
    bestFor: ['Adaptable', 'Context-aware', 'Variable energy'],
    color: 'sky',
    style: 'moderate' as const,
  },
  {
    id: 'goal-crusher',
    emoji: '🎯',
    name: 'The Goal Crusher',
    tagline: "I'm motivated by challenges and visible progress toward targets",
    description: 'You love achievement and competition. Streaks, milestones, and leaderboards drive you to succeed.',
    settings: 'Streak emphasis, milestone rewards, leaderboards',
    bestFor: ['Achievement-oriented', 'Competitive', 'Goal-focused'],
    color: 'rose',
    style: 'strict' as const,
  },
];

const colorMap: Record<string, { bg: string; border: string; text: string }> = {
  emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/50', text: 'text-emerald-500' },
  amber: { bg: 'bg-amber-500/10', border: 'border-amber-500/50', text: 'text-amber-500' },
  sky: { bg: 'bg-sky-500/10', border: 'border-sky-500/50', text: 'text-sky-500' },
  rose: { bg: 'bg-rose-500/10', border: 'border-rose-500/50', text: 'text-rose-500' },
};

interface StepFocusIdentityProps {
  data: OnboardingData;
  updateData: (updates: Partial<OnboardingData>) => void;
  onNext: () => void;
}

export const StepFocusIdentity = ({ data, updateData, onNext }: StepFocusIdentityProps) => {
  const { userData, updateUserData } = useOnboarding();
  const [selected, setSelected] = useState<string | null>(userData.focusIdentity || data.focusIdentity);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    if (userData.focusIdentity) {
      setSelected(userData.focusIdentity);
    }
  }, [userData.focusIdentity]);

  const handleContinue = async () => {
    const identity = identities.find(i => i.id === selected);
    
    await updateUserData({ 
      focusIdentity: selected,
      recommendedStyle: identity?.style || 'moderate',
      onboardingStep: 4,
    });
    
    updateData({ focusIdentity: selected });
    onNext();
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <motion.div
        className="text-center mb-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
          Your Focus Identity
        </h1>
        <p className="text-muted-foreground text-lg">
          How do you respond best to interventions? This shapes your experience.
        </p>
      </motion.div>

      {/* Identity cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        {identities.map((identity, index) => {
          const isSelected = selected === identity.id;
          const isExpanded = expanded === identity.id;
          const colors = colorMap[identity.color];

          return (
            <motion.div
              key={identity.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.1 }}
            >
              <button
                onClick={() => setSelected(identity.id)}
                className={`
                  relative w-full p-6 rounded-2xl border-2 text-left transition-all duration-200
                  ${isSelected
                    ? `${colors.bg} ${colors.border} shadow-lg`
                    : 'bg-card/50 border-border hover:border-muted-foreground/50'
                  }
                `}
              >
                {/* Selected indicator */}
                <AnimatePresence>
                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      className={`absolute top-4 right-4 w-6 h-6 rounded-full ${colors.bg} ${colors.border} flex items-center justify-center`}
                    >
                      <Check className={`w-4 h-4 ${colors.text}`} />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Card content */}
                <div className="flex items-start gap-4">
                  <span className="text-4xl">{identity.emoji}</span>
                  <div className="flex-1">
                    <h3 className={`font-bold text-lg ${isSelected ? 'text-foreground' : 'text-foreground/90'}`}>
                      {identity.name}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {identity.tagline}
                    </p>

                    {/* Best for badges */}
                    <div className="flex flex-wrap gap-2 mt-3">
                      {identity.bestFor.map((trait) => (
                        <span
                          key={trait}
                          className={`px-2 py-0.5 rounded-full text-xs ${colors.bg} ${colors.text}`}
                        >
                          {trait}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Expandable section */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpanded(isExpanded ? null : identity.id);
                  }}
                  className="flex items-center gap-1 mt-4 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  What this means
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
                      className="overflow-hidden"
                    >
                      <div className="mt-3 pt-3 border-t border-border/50">
                        <p className="text-sm text-foreground/80 mb-2">
                          {identity.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          <strong>Settings enabled:</strong> {identity.settings}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Continue button */}
      <motion.div
        className="flex justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <Button
          onClick={handleContinue}
          disabled={!selected}
          size="lg"
          className={`
            px-12 py-6 text-lg font-semibold rounded-full transition-all
            ${selected
              ? 'bg-gradient-to-r from-primary to-orange hover:shadow-lg hover:shadow-primary/25'
              : 'bg-muted text-muted-foreground'
            }
          `}
        >
          Continue
        </Button>
      </motion.div>
    </div>
  );
};
