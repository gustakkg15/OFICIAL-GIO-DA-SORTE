/**
 * GIO DA SORTE — Motion Design System Tokens
 * Curves and durations synchronized 1:1 with src/styles/design-tokens.css.
 * GPU-first: animate transform, opacity, and short clip-path/filter effects only.
 */

export const GIO_EASE = {
  /** Snappy deceleration for tactile controls, reveals, and icon swaps */
  out: [0.23, 1, 0.32, 1] as const,
  /** Smooth drawer & sheet glide */
  drawer: [0.32, 0.72, 0, 1] as const,
  /** Standard balanced curve for expandable panels */
  standard: [0.4, 0, 0.2, 1] as const,
} as const;

export const GIO_DURATION = {
  press: 0.12,
  fast: 0.14,
  iconSwap: 0.15,
  normal: 0.18,
  toast: 0.2,
  modal: 0.22,
  expand: 0.24,
  drawer: 0.28,
  reveal: 0.32,
  reduced: 0.08,
} as const;

export const GIO_REDUCED_TRANSITION = {
  duration: GIO_DURATION.reduced,
  ease: GIO_EASE.standard,
} as const;
