import React, { useEffect, useState } from 'react';

export type TabSkeletonVariant = 'draw' | 'search' | 'stats' | 'history' | 'arena' | 'default';

export interface TabSkeletonProps {
  /** Layout geometry matching the target view. Defaults to 'default'. */
  variant?: TabSkeletonVariant;
  /** Accessible status text announced to screen readers. */
  label?: string;
  /** Additional classes on the root wrapper. */
  className?: string;
  /**
   * Optional anti-flicker delay in ms before visually showing the skeleton.
   * Defaults to 0 (immediate) for direct usage; pass e.g. 120ms in Suspense fallbacks
   * so near-instant cached transitions do not flash unnecessarily.
   */
  delayMs?: number;
}

const SkeletonBlock: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`gio-skeleton-shimmer rounded-[var(--gio-radius-md)] border border-white/[0.06] ${className}`}
  />
);

/**
 * TabSkeleton
 * Geometry-matched loading placeholder to prevent blank screens during lazy tab
 * transitions and async loads. Uses GPU transform-only shimmer and becomes static
 * automatically under prefers-reduced-motion.
 */
export const TabSkeleton: React.FC<TabSkeletonProps> = ({
  variant = 'default',
  label = 'Carregando conteúdo...',
  className = '',
  delayMs = 0,
}) => {
  const [isVisible, setIsVisible] = useState(delayMs <= 0);

  useEffect(() => {
    if (delayMs <= 0) {
      setIsVisible(true);
      return;
    }
    setIsVisible(false);
    const timer = setTimeout(() => setIsVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);

  if (!isVisible) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-live="polite"
        data-skeleton-pending="true"
        className={`min-h-[160px] ${className}`}
      >
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-skeleton-variant={variant}
      className={`space-y-5 ${className}`}
    >
      <span className="sr-only">{label}</span>

      {variant === 'draw' && (
        <>
          {/* Summary strip skeleton */}
          <div className="gio-glass-panel rounded-[var(--gio-radius-xl)] p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <SkeletonBlock className="w-12 h-12 rounded-xl" />
              <div className="space-y-2">
                <SkeletonBlock className="h-4 w-44" />
                <SkeletonBlock className="h-3 w-32" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <SkeletonBlock className="h-10 w-24 rounded-xl" />
              <SkeletonBlock className="h-10 w-24 rounded-xl" />
            </div>
          </div>

          {/* Stage + Participants two-column geometry */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 gio-glass-panel rounded-[var(--gio-radius-xl)] p-5 space-y-4">
              <SkeletonBlock className="h-10 w-full rounded-xl" />
              <SkeletonBlock className="h-44 w-full rounded-2xl" />
              <SkeletonBlock className="h-12 w-full rounded-full" />
            </div>
            <div className="lg:col-span-7 gio-glass-panel rounded-[var(--gio-radius-xl)] p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <SkeletonBlock className="h-11 w-full" />
                <SkeletonBlock className="h-11 w-full" />
                <SkeletonBlock className="h-11 w-full" />
              </div>
              <div className="space-y-2.5 pt-2">
                <SkeletonBlock className="h-16 w-full" />
                <SkeletonBlock className="h-16 w-full" />
                <SkeletonBlock className="h-16 w-full" />
              </div>
            </div>
          </div>
        </>
      )}

      {variant === 'stats' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <SkeletonBlock className="h-24 w-full rounded-[var(--gio-radius-lg)]" />
            <SkeletonBlock className="h-24 w-full rounded-[var(--gio-radius-lg)]" />
            <SkeletonBlock className="h-24 w-full rounded-[var(--gio-radius-lg)]" />
            <SkeletonBlock className="h-24 w-full rounded-[var(--gio-radius-lg)]" />
          </div>
          <div className="gio-glass-panel rounded-[var(--gio-radius-xl)] p-5 space-y-3">
            <SkeletonBlock className="h-5 w-48" />
            <SkeletonBlock className="h-12 w-full" />
            <SkeletonBlock className="h-12 w-full" />
            <SkeletonBlock className="h-12 w-full" />
            <SkeletonBlock className="h-12 w-full" />
          </div>
        </>
      )}

      {variant === 'history' && (
        <div className="gio-glass-panel rounded-[var(--gio-radius-xl)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-2">
              <SkeletonBlock className="h-5 w-52" />
              <SkeletonBlock className="h-3.5 w-36" />
            </div>
            <div className="flex items-center gap-2">
              <SkeletonBlock className="h-10 w-28" />
              <SkeletonBlock className="h-10 w-28" />
            </div>
          </div>
          <div className="space-y-2.5">
            <SkeletonBlock className="h-20 w-full" />
            <SkeletonBlock className="h-20 w-full" />
            <SkeletonBlock className="h-20 w-full" />
          </div>
        </div>
      )}

      {variant === 'search' && (
        <div className="gio-glass-panel rounded-[var(--gio-radius-xl)] p-5 space-y-4">
          <SkeletonBlock className="h-6 w-56" />
          <SkeletonBlock className="h-12 w-full" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            <SkeletonBlock className="h-14 w-full" />
            <SkeletonBlock className="h-14 w-full" />
            <SkeletonBlock className="h-14 w-full" />
            <SkeletonBlock className="h-14 w-full" />
          </div>
        </div>
      )}

      {variant === 'arena' && (
        <>
          <div className="gio-glass-panel rounded-[var(--gio-radius-xl)] p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <SkeletonBlock className="h-10 w-24" />
              <SkeletonBlock className="h-10 w-24" />
              <SkeletonBlock className="h-10 w-24" />
            </div>
            <SkeletonBlock className="h-11 w-40 rounded-full" />
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <SkeletonBlock className="h-64 w-full rounded-[var(--gio-radius-xl)]" />
            <SkeletonBlock className="h-64 w-full rounded-[var(--gio-radius-xl)]" />
          </div>
        </>
      )}

      {variant === 'default' && (
        <div className="gio-glass-panel rounded-[var(--gio-radius-xl)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <SkeletonBlock className="h-5 w-48" />
            <SkeletonBlock className="h-9 w-28" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <SkeletonBlock className="h-24 w-full" />
            <SkeletonBlock className="h-24 w-full" />
            <SkeletonBlock className="h-24 w-full" />
          </div>
          <SkeletonBlock className="h-36 w-full" />
        </div>
      )}
    </div>
  );
};
