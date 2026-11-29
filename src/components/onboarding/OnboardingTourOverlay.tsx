import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Info,
  Sparkles,
  X,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { OverlayPortal } from '../ui/OverlayPortal';
import { GUIDED_TOUR_STEPS } from './onboardingData';
import type { AppTabId } from '../navigation/navConfig';

export interface OnboardingTourOverlayProps {
  isOpen: boolean;
  stepIndex: number;
  reducedMotionOverride: boolean | null;
  onChangeStep: (nextIndex: number) => void;
  onSelectTab: (tab: AppTabId) => void;
  onBackToStages: () => void;
  onFinishTourToSetup: () => void;
  onSkip: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Finds the first ACTUALLY VISIBLE real DOM element matching one of the candidate
 * data-onboarding anchors. Never fabricates selectors or highlights hidden elements.
 */
function findVisibleAnchorElement(anchorIds: string[]): HTMLElement | null {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;

  for (const id of anchorIds) {
    const candidates = document.querySelectorAll<HTMLElement>(`[data-onboarding="${id}"]`);
    for (const el of Array.from(candidates)) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width > 4 && rect.height > 4) {
        return el;
      }
    }
  }
  return null;
}

export const OnboardingTourOverlay: React.FC<OnboardingTourOverlayProps> = ({
  isOpen,
  stepIndex,
  reducedMotionOverride,
  onChangeStep,
  onSelectTab,
  onBackToStages,
  onFinishTourToSetup,
  onSkip,
}) => {
  const systemReducedMotion = useReducedMotion();
  const isReducedMotion = reducedMotionOverride ?? Boolean(systemReducedMotion);

  const safeIndex = Math.max(0, Math.min(GUIDED_TOUR_STEPS.length - 1, stepIndex));
  const step = GUIDED_TOUR_STEPS[safeIndex];
  const totalSteps = GUIDED_TOUR_STEPS.length;

  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));
  const cardRef = useRef<HTMLDivElement>(null);

  // Switch tab to match the real feature being showcased
  useEffect(() => {
    if (!isOpen || !step.targetTab) return;
    onSelectTab(step.targetTab);
  }, [isOpen, step.targetTab, onSelectTab]);

  const measureAnchor = useCallback(
    (shouldScroll: boolean) => {
      if (!isOpen) return;
      setViewport({ w: window.innerWidth, h: window.innerHeight });

      const target = findVisibleAnchorElement(step.anchorIds);
      if (!target) {
        setSpotlightRect(null);
        return;
      }

      if (shouldScroll) {
        const initialRect = target.getBoundingClientRect();
        const outOfView = initialRect.top < 72 || initialRect.bottom > window.innerHeight - 110;
        if (outOfView) {
          target.scrollIntoView({
            behavior: isReducedMotion ? 'auto' : 'smooth',
            block: 'center',
            inline: 'nearest',
          });
        }
      }

      const rect = target.getBoundingClientRect();
      if (rect.width <= 4 || rect.height <= 4) {
        setSpotlightRect(null);
        return;
      }

      const pad = 8;
      const clampedTop = Math.max(6, rect.top - pad);
      const clampedLeft = Math.max(6, rect.left - pad);
      const maxWidth = Math.max(24, window.innerWidth - clampedLeft - 6);
      const maxHeight = Math.max(24, window.innerHeight - clampedTop - 6);

      setSpotlightRect({
        top: clampedTop,
        left: clampedLeft,
        width: Math.min(rect.width + pad * 2, maxWidth),
        height: Math.min(rect.height + pad * 2, maxHeight),
      });
    },
    [isOpen, step.anchorIds, isReducedMotion]
  );

  // Measure on step change (with short follow-up frame after tab render & scroll)
  useLayoutEffect(() => {
    if (!isOpen) return;
    const raf1 = requestAnimationFrame(() => measureAnchor(true));
    const t1 = setTimeout(() => measureAnchor(false), 180);
    const t2 = setTimeout(() => measureAnchor(false), 420);
    return () => {
      cancelAnimationFrame(raf1);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isOpen, safeIndex, measureAnchor]);

  // Keep spotlight synced on resize and scroll
  useEffect(() => {
    if (!isOpen) return;
    const onViewportChange = () => measureAnchor(false);
    window.addEventListener('resize', onViewportChange, { passive: true });
    window.addEventListener('scroll', onViewportChange, { passive: true, capture: true });
    return () => {
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [isOpen, measureAnchor]);

  // Focus card & keyboard navigation (Esc, ArrowRight, ArrowLeft)
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      cardRef.current?.focus();
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (safeIndex < totalSteps - 1) {
          onChangeStep(safeIndex + 1);
        } else {
          onFinishTourToSetup();
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (safeIndex > 0) {
          onChangeStep(safeIndex - 1);
        } else {
          onBackToStages();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, safeIndex, totalSteps, onChangeStep, onFinishTourToSetup, onBackToStages, onSkip]);

  if (!isOpen) return null;

  const isMobile = viewport.w < 768;
  const cardWidth = Math.min(392, viewport.w - 24);
  const estimatedCardHeight = 290;
  const safeBottomMargin = isMobile ? 20 : 24;

  // Compute unclipped tooltip position relative to real spotlight or fallback center
  const computeCardPosition = (): React.CSSProperties => {
    if (!spotlightRect || isMobile) {
      // On mobile or fallback mode, anchor cleanly to bottom/center without clipping
      if (spotlightRect && isMobile) {
        const targetInLowerHalf = spotlightRect.top + spotlightRect.height / 2 > viewport.h * 0.52;
        return {
          left: '50%',
          transform: 'translateX(-50%)',
          width: `${cardWidth}px`,
          ...(targetInLowerHalf
            ? { top: 'max(1rem, env(safe-area-inset-top))' }
            : { bottom: 'max(1rem, env(safe-area-inset-bottom))' }),
        };
      }
      return {
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        width: `${cardWidth}px`,
      };
    }

    const gap = 16;
    const spaceRight = viewport.w - (spotlightRect.left + spotlightRect.width) - 16;
    const spaceLeft = spotlightRect.left - 16;
    const spaceBelow = viewport.h - (spotlightRect.top + spotlightRect.height) - safeBottomMargin;
    const spaceAbove = spotlightRect.top - 16;

    // Prefer placing beside sidebar/narrow elements on tablet & desktop
    if (spaceRight >= cardWidth + gap) {
      const idealTop = Math.min(
        Math.max(16, spotlightRect.top),
        viewport.h - estimatedCardHeight - safeBottomMargin
      );
      return {
        top: `${Math.max(16, idealTop)}px`,
        left: `${spotlightRect.left + spotlightRect.width + gap}px`,
        width: `${cardWidth}px`,
      };
    }

    if (spaceLeft >= cardWidth + gap) {
      const idealTop = Math.min(
        Math.max(16, spotlightRect.top),
        viewport.h - estimatedCardHeight - safeBottomMargin
      );
      return {
        top: `${Math.max(16, idealTop)}px`,
        left: `${Math.max(12, spotlightRect.left - cardWidth - gap)}px`,
        width: `${cardWidth}px`,
      };
    }

    const centeredLeft = Math.min(
      Math.max(12, spotlightRect.left + spotlightRect.width / 2 - cardWidth / 2),
      viewport.w - cardWidth - 12
    );

    if (spaceBelow >= estimatedCardHeight + gap) {
      return {
        top: `${spotlightRect.top + spotlightRect.height + gap}px`,
        left: `${centeredLeft}px`,
        width: `${cardWidth}px`,
      };
    }

    if (spaceAbove >= estimatedCardHeight + gap) {
      return {
        top: `${Math.max(12, spotlightRect.top - estimatedCardHeight - gap)}px`,
        left: `${centeredLeft}px`,
        width: `${cardWidth}px`,
      };
    }

    return {
      left: '50%',
      top: '50%',
      transform: 'translate(-50%, -50%)',
      width: `${cardWidth}px`,
    };
  };

  const progressPct = Math.round(((safeIndex + 1) / totalSteps) * 100);
  const isLastStep = safeIndex === totalSteps - 1;

  return (
    <OverlayPortal isOpen={isOpen}>
      <div
        className="fixed inset-0 z-[115] pointer-events-auto"
        role="dialog"
        aria-modal="true"
        aria-label={`Tour Guiado Interativo — Passo ${safeIndex + 1} de ${totalSteps}: ${step.title}`}
      >
        {/* Backdrop or Live Spotlight Cutout */}
        {spotlightRect ? (
          <>
            {/* Click-catcher backdrop */}
            <div
              className="fixed inset-0 bg-transparent"
              onClick={onSkip}
              aria-hidden="true"
            />
            {/* Luminous Spotlight Frame */}
            <div
              aria-hidden="true"
              style={{
                top: `${spotlightRect.top}px`,
                left: `${spotlightRect.left}px`,
                width: `${spotlightRect.width}px`,
                height: `${spotlightRect.height}px`,
                boxShadow:
                  '0 0 0 9999px rgba(3, 8, 22, 0.78), 0 0 0 2px rgba(0, 210, 255, 0.9), 0 0 28px rgba(0, 210, 255, 0.45)',
              }}
              className={[
                'fixed rounded-2xl pointer-events-none',
                isReducedMotion ? '' : 'transition-[top,left,width,height] duration-300 ease-out',
              ].join(' ')}
            />
          </>
        ) : (
          <div
            onClick={onSkip}
            aria-hidden="true"
            className="fixed inset-0 bg-[#030816]/82 backdrop-blur-sm"
          />
        )}

        {/* Contextual Tour Card */}
        <div
          ref={cardRef}
          tabIndex={-1}
          style={computeCardPosition()}
          className={[
            'fixed z-10 rounded-[24px] bg-[#081530]/96 backdrop-blur-2xl border border-[#3B7CEB]/55',
            'shadow-[0_24px_60px_rgba(2,6,20,0.88),0_0_28px_rgba(8,102,245,0.28),inset_0_1px_0_rgba(255,255,255,0.16)]',
            'p-4 sm:p-5 text-left focus:outline-none max-h-[82dvh] overflow-y-auto overscroll-contain',
            isReducedMotion ? '' : 'transition-[top,left] duration-300 ease-out',
          ].join(' ')}
        >
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#00D2FF]/25 to-[#0866F5]/35 border border-[#00D2FF]/45 flex items-center justify-center shrink-0 text-[#00D2FF]">
                <Compass className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#00D2FF]">
                  Etapa 4 · Tour Interativo
                </div>
                <div className="text-xs font-mono font-bold text-[#C8D8F0] tabular-nums">
                  Passo {safeIndex + 1} de {totalSteps}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onSkip}
              aria-label="Pular tour guiado"
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#9FB3D1] hover:text-white hover:bg-white/10 active:scale-[0.95] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="mt-3 h-1.5 w-full rounded-full bg-[#0F2248] overflow-hidden">
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full rounded-full bg-gradient-to-r from-[#00D2FF] via-[#0866F5] to-[#35D07F] transition-[width] duration-300 ease-out"
            />
          </div>

          {/* Step Body */}
          <div className="mt-3.5 space-y-2.5">
            <h2 className="font-display font-extrabold text-lg text-white leading-snug">
              {step.title}
            </h2>
            <p className="text-xs sm:text-[13px] text-[#C8D8F0] leading-relaxed">
              {step.description}
            </p>

            {/* Honest fallback note when anchor is not mounted in active viewport */}
            {!spotlightRect && (
              <div className="rounded-xl bg-[#0D1E42]/80 border border-[#3B7CEB]/35 p-2.5 flex items-start gap-2 text-[11.5px] text-[#9FB3D1]">
                <Info className="w-4 h-4 text-[#00D2FF] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{step.fallbackHint}</span>
              </div>
            )}

            <div className="rounded-xl bg-[#00D2FF]/[0.08] border border-[#00D2FF]/25 px-3 py-2 flex items-start gap-2 text-[11.5px] text-[#E2F6FF]">
              <Sparkles className="w-3.5 h-3.5 text-[#00D2FF] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{step.tip}</span>
            </div>
          </div>

          {/* Controls */}
          <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[44px] px-2.5 rounded-xl text-xs font-semibold text-[#9FB3D1] hover:text-white active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
            >
              Pular tour
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (safeIndex > 0) {
                    onChangeStep(safeIndex - 1);
                  } else {
                    onBackToStages();
                  }
                }}
                className="min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-white text-xs font-bold inline-flex items-center gap-1.5 active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Voltar</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!isLastStep) {
                    onChangeStep(safeIndex + 1);
                  } else {
                    onFinishTourToSetup();
                  }
                }}
                className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#0866F5] to-[#0131CD] hover:brightness-110 border border-[#5CA4FF]/55 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_6px_18px_rgba(8,102,245,0.4)] active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
              >
                {isLastStep ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#35D07F]" aria-hidden="true" />
                    <span>Continuar</span>
                  </>
                ) : (
                  <>
                    <span>Próximo</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </OverlayPortal>
  );
};
