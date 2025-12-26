import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Bell, Heart, Clock, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useOnboarding } from '@/contexts/OnboardingContext';
import type { OnboardingData } from '@/pages/Onboarding';

type SimulationPhase = 'idle' | 'notification' | 'countdown' | 'intervention' | 'choice-made' | 'complete';

interface StepFirstInterventionProps {
  data: OnboardingData;
  updateData: (updates: Partial<OnboardingData>) => void;
  onNext: () => void;
}

export const StepFirstIntervention = ({ data, updateData, onNext }: StepFirstInterventionProps) => {
  const { completeOnboarding } = useOnboarding();
  const [phase, setPhase] = useState<SimulationPhase>('idle');
  const [countdown, setCountdown] = useState(3);
  const [choice, setChoice] = useState<'focus' | 'break' | null>(null);
  const [enableNotifications, setEnableNotifications] = useState(true);
  const [reminderTime, setReminderTime] = useState('09:00');

  const startSimulation = () => {
    setPhase('notification');
    setTimeout(() => {
      setPhase('countdown');
    }, 1500);
  };

  // Countdown effect
  useEffect(() => {
    if (phase !== 'countdown') return;

    if (countdown <= 0) {
      setPhase('intervention');
      return;
    }

    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [phase, countdown]);

  const makeChoice = (userChoice: 'focus' | 'break') => {
    setChoice(userChoice);
    setPhase('choice-made');

    if (userChoice === 'focus') {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#22c55e', '#f59e0b', '#10b981'],
      });
    }

    setTimeout(() => {
      setPhase('complete');
    }, 2000);
  };

  const handleCompleteOnboarding = async () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#f59e0b', '#22c55e', '#3b82f6', '#ec4899'],
    });
    
    await completeOnboarding();
    onNext();
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <motion.div
        className="text-center mb-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
          Your First Intervention
        </h1>
        <p className="text-muted-foreground text-lg">
          Let's practice making a conscious choice together.
        </p>
      </motion.div>

      {/* Simulation area */}
      <motion.div
        className="relative bg-card/50 rounded-3xl border border-border p-8 min-h-[400px] overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        {/* Idle state - start button */}
        <AnimatePresence mode="wait">
          {phase === 'idle' && (
            <motion.div
              key="idle"
              className="flex flex-col items-center justify-center h-80"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <p className="text-muted-foreground mb-6 text-center">
                Imagine you're working on something important when a notification arrives...
              </p>
              <Button
                onClick={startSimulation}
                size="lg"
                className="bg-gradient-to-r from-primary to-orange hover:shadow-lg hover:shadow-primary/25"
              >
                Start Simulation
              </Button>
            </motion.div>
          )}

          {/* Notification slides in */}
          {phase === 'notification' && (
            <motion.div
              key="notification"
              className="absolute top-4 left-1/2 -translate-x-1/2 w-80"
              initial={{ y: -100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            >
              <div className="bg-card rounded-xl border border-border p-4 flex items-center gap-3 shadow-xl">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center">
                  <Heart className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-foreground text-sm">Instagram</p>
                  <p className="text-muted-foreground text-xs">Jessica liked your photo</p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Countdown */}
          {phase === 'countdown' && (
            <motion.div
              key="countdown"
              className="flex flex-col items-center justify-center h-80"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
            >
              {/* Notification still visible */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 w-80 bg-card rounded-xl border border-border p-4 flex items-center gap-3 opacity-50">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center">
                  <Heart className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-foreground text-sm">Instagram</p>
                  <p className="text-muted-foreground text-xs">Jessica liked your photo</p>
                </div>
              </div>

              <p className="text-muted-foreground mb-4">Your intervention in...</p>
              <motion.div
                key={countdown}
                initial={{ scale: 1.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-6xl font-bold text-primary"
              >
                {countdown}
              </motion.div>
            </motion.div>
          )}

          {/* Intervention modal */}
          {phase === 'intervention' && (
            <motion.div
              key="intervention"
              className="flex flex-col items-center justify-center h-80"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="bg-card rounded-2xl border border-border p-6 w-full max-w-sm">
                <div className="text-center mb-6">
                  <p className="text-xl font-semibold text-foreground mb-2">
                    Is this intentional?
                  </p>
                  <p className="text-sm text-muted-foreground">
                    You're about to open Instagram
                  </p>
                </div>

                <div className="space-y-3">
                  <Button
                    onClick={() => makeChoice('focus')}
                    className="w-full py-6 bg-gradient-to-r from-emerald-500 to-teal-600 hover:shadow-lg"
                  >
                    Continue to focus
                  </Button>
                  <Button
                    onClick={() => makeChoice('break')}
                    variant="outline"
                    className="w-full py-4"
                  >
                    Take a mindful break
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Choice made feedback */}
          {phase === 'choice-made' && (
            <motion.div
              key="choice-made"
              className="flex flex-col items-center justify-center h-80"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              {choice === 'focus' ? (
                <div className="text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className="w-20 h-20 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-4"
                  >
                    <Sparkles className="w-10 h-10 text-success" />
                  </motion.div>
                  <h3 className="text-2xl font-bold text-foreground mb-2">Great choice!</h3>
                  <p className="text-muted-foreground">You just practiced intentionality.</p>
                </div>
              ) : (
                <div className="text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className="w-20 h-20 rounded-full bg-info/20 flex items-center justify-center mx-auto mb-4"
                  >
                    <Clock className="w-10 h-10 text-info" />
                  </motion.div>
                  <h3 className="text-2xl font-bold text-foreground mb-2">That's okay!</h3>
                  <p className="text-muted-foreground">Breaks are healthy. The key is conscious decision-making.</p>
                </div>
              )}
            </motion.div>
          )}

          {/* Complete - final setup */}
          {phase === 'complete' && (
            <motion.div
              key="complete"
              className="py-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-foreground mb-2">You're ready!</h3>
                <p className="text-muted-foreground">Just a few final settings...</p>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex items-center justify-between p-4 bg-card rounded-xl border border-border">
                  <div className="flex items-center gap-3">
                    <Bell className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium text-foreground">Enable notifications</p>
                      <p className="text-xs text-muted-foreground">For interventions, not spam</p>
                    </div>
                  </div>
                  <Switch
                    checked={enableNotifications}
                    onCheckedChange={setEnableNotifications}
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-card rounded-xl border border-border">
                  <div className="flex items-center gap-3">
                    <Clock className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium text-foreground">Daily intention reminder</p>
                      <p className="text-xs text-muted-foreground">Start each day with purpose</p>
                    </div>
                  </div>
                  <input
                    type="time"
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    className="bg-muted border border-border rounded-lg px-3 py-1 text-sm text-foreground"
                  />
                </div>
              </div>

              <Button
                onClick={handleCompleteOnboarding}
                size="lg"
                className="w-full py-6 text-lg font-semibold bg-gradient-to-r from-primary to-orange hover:shadow-lg hover:shadow-primary/25"
              >
                Begin My Intentional Journey
              </Button>

              <p className="text-center text-xs text-muted-foreground mt-4">
                🏆 First-time user badge unlocked!
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
