import { motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface Step {
  id: number;
  label: string;
}

interface OnboardingProgressProps {
  steps: Step[];
  currentStep: number;
}

export const OnboardingProgress = ({ steps, currentStep }: OnboardingProgressProps) => {
  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-2xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center">
              {/* Step indicator */}
              <div className="flex flex-col items-center">
                <motion.div
                  className={`
                    relative w-10 h-10 rounded-full flex items-center justify-center
                    ${step.id < currentStep
                      ? 'bg-gradient-to-br from-primary to-orange'
                      : step.id === currentStep
                      ? 'bg-primary/20 border-2 border-primary'
                      : 'bg-slate-800 border border-slate-700'
                    }
                  `}
                  animate={step.id === currentStep ? {
                    scale: [1, 1.1, 1],
                    boxShadow: [
                      '0 0 0 0 rgba(245, 158, 11, 0)',
                      '0 0 0 8px rgba(245, 158, 11, 0.1)',
                      '0 0 0 0 rgba(245, 158, 11, 0)',
                    ],
                  } : {}}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                >
                  {step.id < currentStep ? (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    >
                      <Check className="w-5 h-5 text-primary-foreground" />
                    </motion.div>
                  ) : (
                    <span className={`text-sm font-semibold ${
                      step.id === currentStep ? 'text-primary' : 'text-slate-500'
                    }`}>
                      {step.id}
                    </span>
                  )}
                </motion.div>

                {/* Label */}
                <span className={`mt-2 text-xs font-medium hidden sm:block ${
                  step.id <= currentStep ? 'text-slate-200' : 'text-slate-500'
                }`}>
                  {step.label}
                </span>
              </div>

              {/* Connector line */}
              {index < steps.length - 1 && (
                <div className="flex-1 h-0.5 mx-3 bg-slate-800 relative overflow-hidden">
                  <motion.div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary to-orange"
                    initial={{ width: '0%' }}
                    animate={{ width: step.id < currentStep ? '100%' : '0%' }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
