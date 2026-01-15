'use client';

import { useRef, useState, useEffect, ReactNode } from 'react';
import { motion, useSpring, useMotionValue } from 'framer-motion';

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  magneticRadius?: number;
  magneticStrength?: number;
  disabled?: boolean;
}

/**
 * MagneticButton - Interactive button that magnetically slides toward cursor
 * 
 * Features:
 * - Spring physics (stiffness: 400, damping: 25)
 * - Magnetic pull effect within radius
 * - Smooth return animation
 * - Respects prefers-reduced-motion
 */
export default function MagneticButton({
  children,
  className = '',
  onClick,
  magneticRadius = 80,
  magneticStrength = 0.4,
  disabled = false
}: MagneticButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Motion values for smooth animation
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // Spring physics configuration
  const springConfig = { stiffness: 400, damping: 25 };
  const springX = useSpring(x, springConfig);
  const springY = useSpring(y, springConfig);

  useEffect(() => {
    // Check for reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    const button = buttonRef.current;
    if (!button || prefersReducedMotion || disabled) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = button.getBoundingClientRect();
      const buttonCenterX = rect.left + rect.width / 2;
      const buttonCenterY = rect.top + rect.height / 2;

      const distanceX = e.clientX - buttonCenterX;
      const distanceY = e.clientY - buttonCenterY;
      const distance = Math.sqrt(distanceX ** 2 + distanceY ** 2);

      // Apply magnetic effect if within radius
      if (distance < magneticRadius) {
        const strength = Math.max(0, 1 - distance / magneticRadius);
        x.set(distanceX * strength * magneticStrength);
        y.set(distanceY * strength * magneticStrength);
      } else {
        x.set(0);
        y.set(0);
      }
    };

    const handleMouseLeave = () => {
      x.set(0);
      y.set(0);
    };

    // Attach listeners to parent for wider detection area
    const parent = button.parentElement;
    if (parent) {
      parent.addEventListener('mousemove', handleMouseMove);
      button.addEventListener('mouseleave', handleMouseLeave);
    }

    return () => {
      if (parent) {
        parent.removeEventListener('mousemove', handleMouseMove);
        button.removeEventListener('mouseleave', handleMouseLeave);
      }
    };
  }, [x, y, magneticRadius, magneticStrength, prefersReducedMotion, disabled]);

  return (
    <motion.button
      ref={buttonRef}
      className={`relative inline-flex items-center justify-center px-4 py-2 rounded-lg font-medium transition-colors ${
        disabled
          ? 'opacity-50 cursor-not-allowed'
          : 'hover:bg-white/10 active:scale-95'
      } ${className}`}
      style={{
        x: springX,
        y: springY,
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
      }}
      onClick={onClick}
      disabled={disabled}
      whileTap={{ scale: disabled ? 1 : 0.95 }}
      transition={{ duration: 0.15 }}
    >
      {/* Hover glow effect */}
      <motion.div
        className="absolute inset-0 rounded-[inherit] opacity-0 hover:opacity-100 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(circle at center, rgba(255, 255, 255, 0.1) 0%, transparent 70%)',
        }}
      />

      {/* Content */}
      <span className="relative z-10">{children}</span>
    </motion.button>
  );
}
