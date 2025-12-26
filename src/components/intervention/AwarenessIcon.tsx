import { useEffect, useState, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion';

export const AwarenessIcon = () => {
  const [hasBlinked, setHasBlinked] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  
  const pupilX = useSpring(mouseX, { stiffness: 150, damping: 15 });
  const pupilY = useSpring(mouseY, { stiffness: 150, damping: 15 });

  // Transform for pupil position
  const pupilTransform = useTransform(
    [pupilX, pupilY],
    ([x, y]) => `translate(${x}px, ${y}px)`
  );

  // Initial blink animation
  useEffect(() => {
    const timer = setTimeout(() => {
      setHasBlinked(true);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  // Track mouse movement for pupil following
  useEffect(() => {
    if (prefersReducedMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      
      const rect = containerRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      // Calculate offset from center, clamped to reasonable range
      const maxOffset = 3;
      const offsetX = Math.max(-maxOffset, Math.min(maxOffset, (e.clientX - centerX) / 50));
      const offsetY = Math.max(-maxOffset, Math.min(maxOffset, (e.clientY - centerY) / 50));
      
      mouseX.set(offsetX);
      mouseY.set(offsetY);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [mouseX, mouseY, prefersReducedMotion]);

  return (
    <div 
      ref={containerRef}
      className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-info to-info-light flex items-center justify-center"
      aria-hidden="true"
    >
      {/* Eye socket */}
      <svg viewBox="0 0 48 48" className="w-12 h-12">
        {/* Outer eye shape */}
        <motion.ellipse
          cx="24"
          cy="24"
          rx="18"
          ry="12"
          fill="white"
          initial={{ scaleY: 0 }}
          animate={{ scaleY: hasBlinked ? 1 : 0 }}
          transition={{ 
            duration: 0.15,
            delay: hasBlinked ? 0 : 0.5,
          }}
          style={{ transformOrigin: 'center' }}
        />
        
        {/* Iris */}
        <motion.circle
          cx="24"
          cy="24"
          r="8"
          fill="hsl(var(--info))"
          initial={{ scale: 0 }}
          animate={{ scale: hasBlinked ? 1 : 0 }}
          transition={{ duration: 0.2, delay: 0.7 }}
        />
        
        {/* Pupil - follows cursor */}
        <motion.circle
          cx="24"
          cy="24"
          r="4"
          fill="hsl(var(--background))"
          initial={{ scale: 0 }}
          animate={{ scale: hasBlinked ? 1 : 0 }}
          transition={{ duration: 0.2, delay: 0.75 }}
          style={prefersReducedMotion ? {} : { transform: pupilTransform }}
        />
        
        {/* Highlight */}
        <motion.circle
          cx="20"
          cy="21"
          r="2"
          fill="white"
          initial={{ opacity: 0 }}
          animate={{ opacity: hasBlinked ? 0.8 : 0 }}
          transition={{ duration: 0.2, delay: 0.8 }}
        />

        {/* Upper eyelid for blink */}
        <motion.path
          d="M 6 24 Q 24 12 42 24 Q 24 12 6 24"
          fill="hsl(var(--info-light))"
          initial={{ scaleY: 1 }}
          animate={{ 
            scaleY: [1, 0, 1],
          }}
          transition={{ 
            duration: 0.3,
            delay: 0.3,
            times: [0, 0.5, 1],
          }}
          style={{ transformOrigin: 'center top' }}
        />
      </svg>

      {/* Subtle glow */}
      <div className="absolute inset-0 rounded-2xl bg-info/30 blur-xl -z-10" />
    </div>
  );
};
