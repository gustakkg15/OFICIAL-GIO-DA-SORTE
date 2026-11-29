export type HapticKind = 'light' | 'medium' | 'heavy' | 'success' | 'warning';

const HAPTIC_PATTERNS: Record<HapticKind, number | number[]> = {
  light: 12,
  medium: 24,
  heavy: 40,
  success: [24, 40, 48],
  warning: [28, 35, 28],
};

/**
 * Checks whether the current browser context is a touch/mobile-capable device
 * that supports the Vibration API (`navigator.vibrate`).
 */
export function isMobileHapticsSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  if (typeof navigator.vibrate !== 'function') {
    return false;
  }

  // Respect user accessibility preference for reduced motion / sensory feedback
  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return false;
  }

  const hasCoarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const hasTouchPoints =
    typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 0;
  const hasTouchEvents = 'ontouchstart' in window;

  return hasCoarsePointer || hasTouchPoints || hasTouchEvents;
}

/**
 * Triggers a simple, non-blocking tactile vibration pattern on mobile devices
 * using `navigator.vibrate`. Safe no-op on desktop browsers, iOS Safari, or
 * environments without Vibration API support.
 */
export function triggerHaptic(pattern: HapticKind | number | number[] = 'medium'): boolean {
  if (!isMobileHapticsSupported()) {
    return false;
  }

  const resolvedPattern =
    typeof pattern === 'string' ? HAPTIC_PATTERNS[pattern] : pattern;

  try {
    return Boolean(navigator.vibrate(resolvedPattern));
  } catch {
    return false;
  }
}
