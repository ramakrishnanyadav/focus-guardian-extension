import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Zap, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useOnboarding } from '@/contexts/OnboardingContext';
import type { OnboardingData } from '@/pages/Onboarding';

const goalSuggestions = [
  '...spend more quality time with family',
  '...finish my side project',
  '...read 2 books per month',
  '...be present in conversations',
  '...learn a new skill',
  '...exercise consistently',
];

const scheduleTemplates = [
  { id: '9to5', label: '9-5 Worker', focusHours: [9, 10, 11, 14, 15, 16] },
  { id: 'nightowl', label: 'Night Owl', focusHours: [20, 21, 22, 23, 0] },
  { id: 'earlybird', label: 'Early Bird', focusHours: [5, 6, 7, 8, 9] },
  { id: 'custom', label: 'Custom', focusHours: [] },
];

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const hours = Array.from({ length: 24 }, (_, i) => i);

interface StepIntentionsProps {
  data: OnboardingData;
  updateData: (updates: Partial<OnboardingData>) => void;
  onNext: () => void;
}

export const StepIntentions = ({ data, updateData, onNext }: StepIntentionsProps) => {
  const { userData, updateUserData } = useOnboarding();
  
  const [goal, setGoal] = useState(userData.primaryGoal || data.primaryGoal || '');
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [schedule, setSchedule] = useState<{ day: number; hour: number }[]>([]);
  const [accountabilityEmail, setAccountabilityEmail] = useState(data.accountabilityEmail);
  const [joinCommunity, setJoinCommunity] = useState(data.joinCommunity);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSelectingSuggestion, setIsSelectingSuggestion] = useState(false);

  useEffect(() => {
    if (userData.primaryGoal) {
      setGoal(userData.primaryGoal);
    }
    if (userData.focusSchedule && userData.focusSchedule.length > 0) {
      const reconstructed: { day: number; hour: number }[] = [];
      userData.focusSchedule.forEach((daySchedule) => {
        daySchedule.hours.forEach((hour) => {
          reconstructed.push({ day: daySchedule.day, hour });
        });
      });
      setSchedule(reconstructed);
    }
  }, [userData]);

  const applyTemplate = (template: typeof scheduleTemplates[0]) => {
    setSelectedTemplate(template.id);
    if (template.id !== 'custom') {
      const newSchedule: { day: number; hour: number }[] = [];
      for (let day = 0; day < 7; day++) {
        template.focusHours.forEach((hour) => {
          newSchedule.push({ day, hour });
        });
      }
      setSchedule(newSchedule);
    }
  };

  const toggleCell = (day: number, hour: number) => {
    setSelectedTemplate('custom');
    const exists = schedule.find((s) => s.day === day && s.hour === hour);
    if (exists) {
      setSchedule(schedule.filter((s) => !(s.day === day && s.hour === hour)));
    } else {
      setSchedule([...schedule, { day, hour }]);
    }
  };

  const isSelected = (day: number, hour: number) => {
    return schedule.some((s) => s.day === day && s.hour === hour);
  };

  // Calculate intention strength
  const intentionStrength = Math.min(100, 
    (goal.length > 10 ? 30 : 0) +
    (schedule.length > 10 ? 40 : schedule.length * 4) +
    (accountabilityEmail ? 20 : 0) +
    (joinCommunity ? 10 : 0)
  );

  const handleContinue = async () => {
    const focusSchedule = days.map((_, dayIndex) => ({
      day: dayIndex,
      hours: schedule.filter((s) => s.day === dayIndex).map((s) => s.hour),
    }));

    await updateUserData({
      primaryGoal: goal,
      focusSchedule,
      accountabilityEmail,
      joinCommunity,
      onboardingStep: 5,
    });

    updateData({ 
      primaryGoal: goal,
      focusSchedule,
      accountabilityEmail,
      joinCommunity,
    });
    onNext();
  };

  const canContinue = goal.length > 5 && schedule.length > 0;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <motion.div
        className="text-center mb-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
          Set Your Intentions
        </h1>
        <p className="text-muted-foreground text-lg">
          What are you reclaiming your time for?
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Goal section */}
        <motion.div
          className="lg:col-span-2 bg-card/50 rounded-2xl border border-border p-6"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            Primary Goal
          </h3>

          <div className="relative">
            <div className="flex items-center gap-2 bg-background rounded-xl border border-border px-4 py-3">
              <span className="text-foreground">I want to</span>
              <Input
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => {
                  // Delay hiding to allow click events on suggestions
                  if (!isSelectingSuggestion) {
                    setTimeout(() => setShowSuggestions(false), 300);
                  }
                }}
                placeholder="..."
                className="flex-1 border-0 bg-transparent focus-visible:ring-0 text-foreground placeholder:text-muted-foreground"
              />
            </div>

            {/* Suggestions dropdown */}
            {showSuggestions && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute top-full left-0 right-0 mt-2 bg-card rounded-xl border border-border overflow-hidden z-10 shadow-lg"
              >
                {goalSuggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    onMouseDown={() => setIsSelectingSuggestion(true)}
                    onClick={() => {
                      setGoal(suggestion);
                      setShowSuggestions(false);
                      setIsSelectingSuggestion(false);
                    }}
                    className="w-full text-left px-4 py-3 text-sm text-foreground hover:bg-muted transition-colors cursor-pointer"
                  >
                    I want to {suggestion}
                  </button>
                ))}
              </motion.div>
            )}
          </div>

          {/* Schedule section */}
          <h3 className="font-semibold text-foreground mt-8 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Focus Schedule
          </h3>

          {/* Templates */}
          <div className="flex flex-wrap gap-2 mb-4">
            {scheduleTemplates.map((template) => (
              <button
                key={template.id}
                onClick={() => applyTemplate(template)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  selectedTemplate === template.id
                    ? 'bg-primary/20 text-primary border border-primary/50'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted border border-transparent'
                }`}
              >
                {template.label}
              </button>
            ))}
          </div>

          {/* Schedule grid */}
          <div className="overflow-x-auto">
            <div className="min-w-[500px]">
              {/* Hour labels */}
              <div className="flex mb-1">
                <div className="w-12" />
                {hours.filter((h) => h % 3 === 0).map((hour) => (
                  <div key={hour} className="flex-1 text-xs text-muted-foreground text-center">
                    {hour}:00
                  </div>
                ))}
              </div>

              {/* Grid */}
              {days.map((day, dayIndex) => (
                <div key={day} className="flex items-center gap-1 mb-1">
                  <span className="w-12 text-xs text-muted-foreground font-medium">{day}</span>
                  <div className="flex-1 flex gap-0.5">
                    {hours.map((hour) => (
                      <button
                        key={hour}
                        onClick={() => toggleCell(dayIndex, hour)}
                        className={`flex-1 h-6 rounded-sm transition-all ${
                          isSelected(dayIndex, hour)
                            ? 'bg-success'
                            : 'bg-muted/50 hover:bg-muted'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-muted-foreground mt-2">
            Click to paint your deep focus blocks (green = protected time)
          </p>
        </motion.div>

        {/* Sidebar: Accountability + Progress */}
        <motion.div
          className="space-y-6"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          {/* Intention strength meter */}
          <div className="bg-card/50 rounded-2xl border border-border p-6">
            <h3 className="font-semibold text-foreground mb-4">Intention Strength</h3>
            
            <div className="relative w-32 h-32 mx-auto mb-4">
              <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke="hsl(var(--muted))"
                  strokeWidth="8"
                />
                <motion.circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke="url(#intentionGradient)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={283}
                  initial={{ strokeDashoffset: 283 }}
                  animate={{ strokeDashoffset: 283 - (283 * intentionStrength / 100) }}
                  transition={{ duration: 0.5 }}
                />
                <defs>
                  <linearGradient id="intentionGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="hsl(var(--primary))" />
                    <stop offset="100%" stopColor="hsl(var(--success))" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-2xl font-bold text-foreground">{intentionStrength}%</span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Goal set</span>
                <span className={goal.length > 10 ? 'text-success' : ''}>{goal.length > 10 ? '✓' : '○'}</span>
              </div>
              <div className="flex justify-between">
                <span>Schedule defined</span>
                <span className={schedule.length > 10 ? 'text-success' : ''}>{schedule.length > 10 ? '✓' : '○'}</span>
              </div>
              <div className="flex justify-between">
                <span>Accountability</span>
                <span className={accountabilityEmail ? 'text-success' : ''}>{accountabilityEmail ? '✓' : '○'}</span>
              </div>
            </div>
          </div>

          {/* Accountability section */}
          <div className="bg-card/50 rounded-2xl border border-border p-6">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              Accountability
            </h3>

            <div className="space-y-4">
              <div>
                <label className="text-sm text-foreground/80 mb-2 block">
                  Share progress with a friend
                </label>
                <Input
                  type="email"
                  value={accountabilityEmail}
                  onChange={(e) => setAccountabilityEmail(e.target.value)}
                  placeholder="friend@email.com"
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="text-sm text-foreground/80">
                  Join community leaderboard
                </label>
                <Switch
                  checked={joinCommunity}
                  onCheckedChange={setJoinCommunity}
                />
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Continue button */}
      <motion.div
        className="flex justify-center mt-8"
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
    </div>
  );
};
