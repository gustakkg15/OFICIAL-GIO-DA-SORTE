import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { GIO_DURATION, GIO_EASE, GIO_REDUCED_TRANSITION } from './motionTokens';

export type MaskedRevealDirection = 'up' | 'down' | 'left' | 'right' | 'center';

export interface MaskedRevealProps {
  /** Content to reveal smoothly. */
  children: React.ReactNode;
  /** Direction of the clip-path wipe. Defaults to 'up'. */
  direction?: MaskedRevealDirection;
  /** Optional travel distance in pixels for directional reveals. Defaults to 8. */
  distance?: number;
  /** Optional delay in seconds (keep <= 0.12s so key content is never delayed). */
  delay?: number;
  /** Animation duration in seconds. Defaults to 0.32s. */
  duration?: number;
  /** Additional classes on the wrapper element. */
  className?: string;
}

const HIDDEN_CLIP_MAP: Record<MaskedRevealDirection, string> = {
  up: 'inset(14% 0% 0% 0% round 12px)',
  down: 'inset(0% 0% 14% 0% round 12px)',
  left: 'inset(0% 0% 0% 14% round 12px)',
  right: 'inset(0% 14% 0% 0% round 12px)',
  center: 'inset(6% 6% 6% 6% round 16px)',
};

const HIDDEN_OFFSET_MAP: Record<MaskedRevealDirection, { x: number; y: number }> = {
  up: { x: 0, y: 8 },
  down: { x: 0, y: -8 },
  left: { x: 8, y: 0 },
  right: { x: -8, y: 0 },
  center: { x: 0, y: 0 },
};

/**
 * MaskedReveal
 * Smooth clip-path + opacity + subtle transform reveal for banners, cards, and
 * dynamically loaded panels. Respects prefers-reduced-motion with an instant/fast
 * opacity-only reveal so important content is never delayed.
 */
export const MaskedReveal: React.FC<MaskedRevealProps> = ({
  children,
  direction = 'up',
  distance = 8,
  delay = 0,
  duration = GIO_DURATION.reveal,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const baseOffset = HIDDEN_OFFSET_MAP[direction];
  const offset = {
    x: baseOffset.x === 0 ? 0 : Math.sign(baseOffset.x) * distance,
    y: baseOffset.y === 0 ? 0 : Math.sign(baseOffset.y) * distance,
  };

  const initial = prefersReducedMotion
    ? { opacity: 0 }
    : {
        opacity: 0,
        x: offset.x,
        y: offset.y,
        clipPath: HIDDEN_CLIP_MAP[direction],
      };

  const animate = prefersReducedMotion
    ? { opacity: 1 }
    : {
        opacity: 1,
        x: 0,
        y: 0,
        clipPath: 'inset(0% 0% 0% 0% round 0px)',
      };

  return (
    <motion.div
      initial={initial}
      animate={animate}
      transition={
        prefersReducedMotion
          ? GIO_REDUCED_TRANSITION
          : { duration, delay, ease: GIO_EASE.out }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface MaskedRevealImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'onLoad' | 'onError'> {
  /** Image source URL or data URI. */
  src: string;
  /** Accessible alt text. */
  alt: string;
  /** Container className (controls aspect ratio, sizing, border radius). */
  containerClassName?: string;
  /** Optional fallback element rendered if the image fails to load. */
  fallback?: React.ReactNode;
  /** Reveal direction. Defaults to 'center'. */
  direction?: MaskedRevealDirection;
  /** Callback forwarded on image load. */
  onLoad?: React.ReactEventHandler<HTMLImageElement>;
  /** Callback forwarded on image error. */
  onError?: React.ReactEventHandler<HTMLImageElement>;
}

/**
 * MaskedRevealImage
 * Progressive masked reveal for prize covers, banners, and avatars.
 * Shows a GPU shimmer placeholder until loaded, handles cached images cleanly,
 * and reveals via clip-path + opacity + subtle scale (or opacity-only under reduced-motion).
 */
export const MaskedRevealImage: React.FC<MaskedRevealImageProps> = ({
  src,
  alt,
  className = '',
  containerClassName = '',
  fallback = null,
  direction = 'center',
  onLoad,
  onError,
  ...imgProps
}) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setHasError(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  if ((!src || hasError) && fallback) {
    return <div className={`relative overflow-hidden ${containerClassName}`}>{fallback}</div>;
  }

  const hiddenState = prefersReducedMotion
    ? { opacity: 0 }
    : {
        opacity: 0,
        scale: 1.03,
        clipPath: HIDDEN_CLIP_MAP[direction],
      };

  const visibleState = prefersReducedMotion
    ? { opacity: 1 }
    : {
        opacity: 1,
        scale: 1,
        clipPath: 'inset(0% 0% 0% 0% round 0px)',
      };

  return (
    <div className={`relative overflow-hidden bg-gio-surface ${containerClassName}`}>
      {!loaded && !hasError && (
        <div
          aria-hidden="true"
          className="absolute inset-0 gio-skeleton-shimmer"
        />
      )}
      <motion.img
        ref={imgRef}
        src={src}
        alt={alt}
        initial={false}
        animate={loaded ? visibleState : hiddenState}
        transition={
          prefersReducedMotion
            ? GIO_REDUCED_TRANSITION
            : { duration: GIO_DURATION.reveal, ease: GIO_EASE.out }
        }
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        onError={(e) => {
          setHasError(true);
          onError?.(e);
        }}
        className={`w-full h-full object-cover will-change-transform ${className}`}
        {...(imgProps as Record<string, unknown>)}
      />
    </div>
  );
};
