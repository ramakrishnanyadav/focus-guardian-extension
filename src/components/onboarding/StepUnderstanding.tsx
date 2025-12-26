import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Smartphone, Target, Brain, Rocket, Dumbbell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useOnboarding, getMotivationSuggestions } from '@/contexts/OnboardingContext';
import type { OnboardingData } from '@/pages/Onboarding';

const motivations = [
  {
    id: 'phone-addiction',
    icon: Smartphone,
    title: "I'm tired of phone addiction",
    subtitle: "Endless scrolling, FOMO, always distracted",
    color: 'rose',
  },
  {
    id: 'deep-focus',
    icon: Target,
    title: "I want to achieve deep focus",
    subtitle: "Build concentration, enter flow states",
    color: 'emerald',
  },
  {
    id: 'overwhelmed',
    icon: Brain,
    title: "I'm overwhelmed by digital noise",
    subtitle: "Too many notifications, mental clutter",
    color: 'sky',
  },
  {
    id: 'intentional',
    icon: Rocket,
    title: "I want to be more intentional",
    subtitle: "Make conscious choices, own my attention",
    color: 'amber',
  },
  {
    id: 'habits',
    icon: Dumbbell,
    title: "I'm building better habits",
    subtitle: "Create systems for sustained change",
    color: 'violet',
  },
];

const colorMap: Record<string, { bg: string; border: string; glow: string }> = {
  rose: { bg: 'bg-rose-500/10', border: 'border-rose-500/50', glow: 'shadow-rose-500/20' },
  emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/50', glow: 'shadow-emerald-500/20' },
  sky: { bg: 'bg-sky-500/10', border: 'border-sky-500/50', glow: 'shadow-sky-500/20' },
  amber: { bg: 'bg-amber-500/10', border: 'border-amber-500/50', glow: 'shadow-amber-500/20' },
  violet: { bg: 'bg-violet-500/10', border: 'border-violet-500/50', glow: 'shadow-violet-500/20' },
};

interface StepUnderstandingProps {
  data: OnboardingData;
  updateData: (updates: Partial<OnboardingData>) => void;
  onNext: () => void;
}

export const StepUnderstanding = ({ data, updateData, onNext }: StepUnderstandingProps) => {
  const { userData, updateUserData } = useOnboarding();
  const [selected, setSelected] = useState<string[]>(userData.motivations.length > 0 ? userData.motivations : data.motivations);

  // Sync with context on mount
  useEffect(() => {
    if (userData.motivations.length > 0) {
      setSelected(userData.motivations);
    }
  }, [userData.motivations]);

  const toggleSelection = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleContinue = async () => {
    // Calculate suggestions based on selected motivations
    const allSuggestions = selected.flatMap(id => getMotivationSuggestions(id));
    const suggestedApps = [...new Set(allSuggestions.flatMap(s => s.apps))];
    
    // Determine recommended style (strictest wins)
    const styleOrder = { 'strict': 3, 'moderate': 2, 'gentle': 1 };
    const styles = allSuggestions.map(s => s.style);
    const recommendedStyle = styles.reduce((best, current) => 
      styleOrder[current] > styleOrder[best] ? current : best
    , 'moderate' as const);

    // Save to persistent context
    await updateUserData({
      motivations: selected,
      suggestedApps,
      recommendedStyle,
      onboardingStep: 2,
    });

    // Also update local state for current session
    updateData({ motivations: selected });
    onNext();
  };

  const canContinue = selected.length > 0;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <motion.div
        className="text-center mb-12"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
          What brings you here today?
        </h1>
        <p className="text-muted-foreground text-lg">
          Select all that resonate with you. This helps us personalize your experience.
        </p>
      </motion.div>

      {/* Motivation cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
        {motivations.map((motivation, index) => {
          const isSelected = selected.includes(motivation.id);
          const colors = colorMap[motivation.color];
          const Icon = motivation.icon;

          return (
            <motion.button
              key={motivation.id}
              onClick={() => toggleSelection(motivation.id)}
              className={`
                relative p-6 rounded-2xl border-2 text-left transition-all duration-200
                ${isSelected
                  ? `${colors.bg} ${colors.border} shadow-lg ${colors.glow}`
                  : 'bg-card/50 border-border hover:border-muted-foreground/50'
                }
              `}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
              whileHover={{ y: -4, boxShadow: '0 10px 40px -10px rgba(0,0,0,0.3)' }}
              whileTap={{ scale: 0.98 }}
            >
              {/* Selected checkmark */}
              <AnimatePresence>
                {isSelected && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className={`absolute top-4 right-4 w-6 h-6 rounded-full ${colors.border} ${colors.bg} flex items-center justify-center`}
                  >
                    <Check className="w-4 h-4 text-current" />
                  </motion.div>
                )}
              </AnimatePresence>

              <Icon className={`w-8 h-8 mb-4 ${isSelected ? 'text-foreground' : 'text-muted-foreground'}`} />
              
              <h3 className={`font-semibold mb-1 ${isSelected ? 'text-foreground' : 'text-foreground/90'}`}>
                {motivation.title}
              </h3>
              <p className="text-sm text-muted-foreground">
                {motivation.subtitle}
              </p>
            </motion.button>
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
          disabled={!canContinue}
          size="lg"
          className={`
            px-12 py-6 text-lg font-semibold rounded-full transition-all
            ${canContinue
              ? 'bg-gradient-to-r from-primary to-orange hover:shadow-lg hover:shadow-primary/25'
              : 'bg-muted text-muted-foreground'
            }
          `}
        >
          Continue
        </Button>
      </motion.div>

      {/* Selection count */}
      <motion.p
        className="text-center text-sm text-muted-foreground mt-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        {selected.length === 0
          ? 'Select at least one to continue'
          : `${selected.length} selected`
        }
      </motion.p>
    </div>
  );
};
