import { Battery } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { MetricCard } from './MetricCard';

export const MentalEnergy = () => {
  const prefersReducedMotion = useReducedMotion();
  const energySaved = 340;
  const fillLevel = 72;

  return (
    <MetricCard gradientClass="gradient-energy" delay={0.4}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-muted-foreground text-sm font-medium mb-1">Mental Energy Saved</p>
          <p className="text-4xl font-bold text-foreground">{energySaved}</p>
          <p className="text-muted-foreground text-xs mt-1">Focus units</p>
        </div>
        
        <div className="relative">
          <div className="w-14 h-20 rounded-lg border-2 border-energy/50 relative overflow-hidden">
            {/* Battery cap */}
            <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-6 h-2 bg-energy/50 rounded-t" />
            
            {/* Liquid fill */}
            <motion.div
              className="absolute bottom-0 left-0 right-0 gradient-energy"
              initial={{ height: 0 }}
              animate={{ height: `${fillLevel}%` }}
              transition={{ 
                duration: prefersReducedMotion ? 0 : 1.5, 
                delay: 0.5,
                ease: 'easeOut'
              }}
              style={{ 
                '--fill-level': `${fillLevel}%`,
              } as React.CSSProperties}
            >
              {/* Liquid wave effect */}
              {!prefersReducedMotion && (
                <motion.div
                  className="absolute top-0 left-0 right-0 h-2"
                  animate={{
                    y: [0, -2, 0],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                >
                  <svg className="w-full h-4 -mt-2" viewBox="0 0 100 20" preserveAspectRatio="none">
                    <motion.path
                      d="M0 10 Q 25 0, 50 10 T 100 10 V 20 H 0 Z"
                      fill="hsl(var(--energy-light))"
                      animate={{
                        d: [
                          "M0 10 Q 25 0, 50 10 T 100 10 V 20 H 0 Z",
                          "M0 10 Q 25 20, 50 10 T 100 10 V 20 H 0 Z",
                          "M0 10 Q 25 0, 50 10 T 100 10 V 20 H 0 Z",
                        ],
                      }}
                      transition={{
                        duration: 3,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />
                  </svg>
                </motion.div>
              )}
            </motion.div>
            
            {/* Percentage label */}
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <span className="text-xs font-bold text-foreground drop-shadow-lg">{fillLevel}%</span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
        <Battery className="w-4 h-4 text-energy" aria-hidden="true" />
        <span>Estimated 2.3 hours of deep work recovered</span>
      </div>
    </MetricCard>
  );
};
