import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { OnboardingProgress } from '@/components/onboarding/OnboardingProgress';
import { StepUnderstanding } from '@/components/onboarding/StepUnderstanding';
import { StepDistractionProfile } from '@/components/onboarding/StepDistractionProfile';
import { StepFocusIdentity } from '@/components/onboarding/StepFocusIdentity';
import { StepIntentions } from '@/components/onboarding/StepIntentions';
import { StepFirstIntervention } from '@/components/onboarding/StepFirstIntervention';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OnboardingProvider, useOnboarding } from '@/contexts/OnboardingContext';
import { useAuth } from '@/contexts/AuthContext';

export interface OnboardingData {
  motivations: string[];
  distractionApps: { name: string; time: number }[];
  vulnerableHours: number[];
  focusIdentity: string | null;
  primaryGoal: string;
  focusSchedule: { day: number; hours: number[] }[];
  accountabilityEmail: string;
  joinCommunity: boolean;
}

const defaultData: OnboardingData = {
  motivations: [],
  distractionApps: [],
  vulnerableHours: [],
  focusIdentity: null,
  primaryGoal: '',
  focusSchedule: [],
  accountabilityEmail: '',
  joinCommunity: false,
};

const steps = [
  { id: 1, label: 'Understanding', component: StepUnderstanding },
  { id: 2, label: 'Profile', component: StepDistractionProfile },
  { id: 3, label: 'Style', component: StepFocusIdentity },
  { id: 4, label: 'Intentions', component: StepIntentions },
  { id: 5, label: 'Practice', component: StepFirstIntervention },
];

const OnboardingContent = () => {
  const navigate = useNavigate();
  const { userData, updateUserData, completeOnboarding: completeOnboardingContext, isLoading: onboardingLoading } = useOnboarding();
  const { userProfile, isLoading: authLoading, completeOnboarding: completeAuthOnboarding } = useAuth();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [data, setData] = useState<OnboardingData>(defaultData);
  const [showWelcomeBack, setShowWelcomeBack] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);

  const isLoading = onboardingLoading || authLoading;

  // Only redirect if user has ACTUALLY completed onboarding in the database
  useEffect(() => {
    if (!isLoading && userProfile?.onboardingComplete) {
      navigate('/', { replace: true });
    }
  }, [isLoading, userProfile?.onboardingComplete, navigate]);

  // Resume from saved step (only once after initial load)
  useEffect(() => {
    if (!isLoading && !hasInitialized) {
      setHasInitialized(true);
      if (userData.onboardingStep && userData.onboardingStep > 1 && userData.onboardingStep <= steps.length) {
        setCurrentStep(userData.onboardingStep);
        setShowWelcomeBack(true);
        setTimeout(() => setShowWelcomeBack(false), 3000);
      }
    }
  }, [isLoading, hasInitialized, userData.onboardingStep]);

  const updateData = (updates: Partial<OnboardingData>) => {
    setData((prev) => ({ ...prev, ...updates }));
  };

  const nextStep = async () => {
    if (currentStep < steps.length) {
      const nextStepNum = currentStep + 1;
      setCurrentStep(nextStepNum);
      await updateUserData({ onboardingStep: nextStepNum });
    } else {
      // Complete onboarding in BOTH contexts
      await completeOnboardingContext();
      await completeAuthOnboarding();
      navigate('/', { replace: true });
    }
  };

  const prevStep = async () => {
    if (currentStep > 1) {
      const prevStepNum = currentStep - 1;
      setCurrentStep(prevStepNum);
      await updateUserData({ onboardingStep: prevStepNum });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse">
          <div className="w-12 h-12 rounded-full bg-primary/20" />
        </div>
      </div>
    );
  }

  const CurrentStepComponent = steps[currentStep - 1].component;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-card relative overflow-hidden">
      {/* Subtle background pattern */}
      <div 
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage: `radial-gradient(circle at 25px 25px, hsl(var(--primary)) 2%, transparent 0%)`,
          backgroundSize: '50px 50px',
        }}
      />

      {/* Welcome back toast */}
      <AnimatePresence>
        {showWelcomeBack && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-6 py-3 bg-primary/20 border border-primary/30 rounded-full backdrop-blur-md"
          >
            <p className="text-primary font-medium">Welcome back! Resuming from where you left off.</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progress indicator */}
      <OnboardingProgress steps={steps} currentStep={currentStep} />

      {/* Back button */}
      {currentStep > 1 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed top-6 left-6 z-40"
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={prevStep}
            className="text-muted-foreground hover:text-foreground gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        </motion.div>
      )}

      {/* Step content */}
      <main className="relative z-10 min-h-screen flex items-center justify-center p-6 pt-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="w-full"
          >
            <CurrentStepComponent
              data={data}
              updateData={updateData}
              onNext={nextStep}
            />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};

const Onboarding = () => {
  return (
    <OnboardingProvider>
      <OnboardingContent />
    </OnboardingProvider>
  );
};

export default Onboarding;