import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useStats } from '@/hooks/useStats';

interface FireParticle {
  x: number;
  y: number;
  angle: number;
  speed: number;
  size: number;
  life: number;
  maxLife: number;
  hue: number;
}

export const HeroStreak = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<FireParticle[]>([]);
  const animationRef = useRef<number>();
  const prefersReducedMotion = useReducedMotion();
  const { stats, loading } = useStats();
  const streak = stats?.currentStreak ?? 0;
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const createParticle = (): FireParticle => {
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const angle = Math.random() * Math.PI * 2;
      const distance = 60 + Math.random() * 20;

      return {
        x: centerX + Math.cos(angle) * distance,
        y: centerY + Math.sin(angle) * distance,
        angle: angle + Math.PI / 2,
        speed: 0.5 + Math.random() * 1,
        size: 2 + Math.random() * 4,
        life: 0,
        maxLife: 40 + Math.random() * 30,
        hue: 30 + Math.random() * 30, // Orange to yellow
      };
    };

    // Initialize particles
    particlesRef.current = Array.from({ length: 20 }, createParticle);

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Add new particles
      if (particlesRef.current.length < 30 && Math.random() > 0.7) {
        particlesRef.current.push(createParticle());
      }

      particlesRef.current = particlesRef.current.filter((particle) => {
        particle.life++;
        
        // Orbit around center
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const dx = particle.x - centerX;
        const dy = particle.y - centerY;
        const currentAngle = Math.atan2(dy, dx);
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        const newAngle = currentAngle + 0.03;
        particle.x = centerX + Math.cos(newAngle) * distance;
        particle.y = centerY + Math.sin(newAngle) * distance;
        
        // Move outward slightly
        particle.x += Math.cos(newAngle) * 0.2;
        particle.y += Math.sin(newAngle) * 0.2;

        const lifeRatio = particle.life / particle.maxLife;
        const opacity = 1 - lifeRatio;
        const size = particle.size * (1 - lifeRatio * 0.5);

        // Draw fire particle
        const gradient = ctx.createRadialGradient(
          particle.x, particle.y, 0,
          particle.x, particle.y, size
        );
        gradient.addColorStop(0, `hsla(${particle.hue}, 100%, 70%, ${opacity})`);
        gradient.addColorStop(0.5, `hsla(${particle.hue - 10}, 100%, 50%, ${opacity * 0.5})`);
        gradient.addColorStop(1, `hsla(${particle.hue - 20}, 100%, 30%, 0)`);

        ctx.beginPath();
        ctx.arc(particle.x, particle.y, size, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        return particle.life < particle.maxLife;
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [prefersReducedMotion]);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <motion.div
          ref={containerRef}
          className="relative flex flex-col items-center justify-center py-8 md:py-12 cursor-pointer"
          onHoverStart={() => setIsHovered(true)}
          onHoverEnd={() => setIsHovered(false)}
          whileHover={{ scale: 1.02 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          role="status"
          aria-label={`Current streak: ${streak} days of intentional living`}
        >
          {!prefersReducedMotion && (
            <canvas
              ref={canvasRef}
              className="absolute inset-0 pointer-events-none"
              aria-hidden="true"
            />
          )}
          
          <motion.div
            className={`relative z-10 ${isHovered ? 'pulse-glow' : ''}`}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.2 }}
          >
            <span 
              className="text-[80px] md:text-[128px] font-bold gradient-text-fire leading-none tracking-tight"
              style={{
                textShadow: '0 0 60px rgba(245, 158, 11, 0.4), 0 0 120px rgba(245, 158, 11, 0.2)',
              }}
            >
              {streak}
            </span>
          </motion.div>

          <motion.p
            className="gradient-text-gold text-lg md:text-xl font-medium mt-2 tracking-wide"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            Days of intentional living
          </motion.p>
        </motion.div>
      </TooltipTrigger>
      <TooltipContent 
        side="bottom" 
        className="glass-card border-primary/20 text-foreground px-4 py-2"
      >
        <p className="font-medium">Don't break the chain 🔥</p>
      </TooltipContent>
    </Tooltip>
  );
};
