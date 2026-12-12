import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { GIO_DURATION, GIO_EASE, GIO_REDUCED_TRANSITION } from './motionTokens';

export interface IconSwapProps {
  /** Unique key representing the current icon state (e.g. 'copy' | 'copied', 'open' | 'closed'). */
  iconKey: string | number;
  /** Icon element to display for the active state. */
  children: React.ReactNode;
  /** Optional wrapper classes (size/color alignment). */
  className?: string;
  /** Transition duration in seconds. Defaults to 0.15s (150ms). */
  duration?: number;
  /** Subtle blur radius in pixels applied during enter/exit. Defaults to 2px. */
  blurPx?: number;
  /** Starting/exiting scale factor. Defaults to 0.84. */
  scaleFrom?: number;
}

/**
 * IconSwap
 * Discreet GPU-accelerated state transition between icons (Copy -> Check, Sound -> Muted,
 * Play -> Pause, Open -> Close) using opacity, scale, and short blur (~150ms).
 * Automatically falls back to a crisp opacity crossfade under prefers-reduced-motion.
 */
export const IconSwap: React.FC<IconSwapProps> = ({
  iconKey,
  children,
  className = '',
  duration = GIO_DURATION.iconSwap,
  blurPx = 2,
  scaleFrom = 0.84,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const initial = prefersReducedMotion
    ? { opacity: 0 }
    : {
        opacity: 0,
        scale: scaleFrom,
        filter: blurPx > 0 ? `blur(${blurPx}px)` : 'blur(0px)',
      };

  const animate = prefersReducedMotion
    ? { opacity: 1 }
    : {
        opacity: 1,
        scale: 1,
        filter: 'blur(0px)',
      };

  const exit = prefersReducedMotion
    ? { opacity: 0 }
    : {
        opacity: 0,
        scale: scaleFrom,
        filter: blurPx > 0 ? `blur(${blurPx}px)` : 'blur(0px)',
      };

  const transition = prefersReducedMotion
    ? GIO_REDUCED_TRANSITION
    : { duration, ease: GIO_EASE.out };

  return (
    <span className={`gio-icon-swap shrink-0 ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={iconKey}
          initial={initial}
          animate={animate}
          exit={exit}
          transition={transition}
          className="inline-flex items-center justify-center will-change-transform"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};
