import React, { useEffect, useRef, useState } from 'react';
import { OverlayPortal } from './ui/OverlayPortal';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Crown,
  Sparkles,
  Gift,
  Image as ImageIcon,
  FileBadge2,
  X,
  PartyPopper,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { SequentialRunContext, SequentialTransitionState, Winner } from '../types';
import { fireExtraConfettiBurst } from '../utils/confetti';
import { useLanguage } from '../i18n/LanguageContext';
import { getDynamicTicketFontClass } from '../utils/ticketSizing';
import {
  SequentialSpinIndicator,
  SequentialTransitionBanner,
} from './SequentialTransitionBanner';

interface DrawCelebrationOverlayProps {
  isOpen: boolean;
  isDrawing: boolean;
  currentDisplayNumber: number | string;
  currentCandidateName?: string;
  drawProgress?: number; // 0..1
  winner: Winner | null;
  prizeName: string;
  prizeImage?: string;
  eligibleCount: number;
  sequentialContext?: SequentialRunContext | null;
  sequentialTransition?: SequentialTransitionState | null;
  onSkipSequentialDelay?: () => void;
  onCancelSequential?: () => void;
  onClose: () => void;
  onGenerateVictoryCard: (winner: Winner) => void;
  onGenerateCertificate: (winner: Winner) => void;
}

const RevealLaurel: React.FC<{ side: 'left' | 'right' }> = React.memo(({ side }) => (
  <svg
    viewBox="0 0 38 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-7 h-12 sm:w-10 sm:h-16 shrink-0 drop-shadow-[0_0_12px_rgba(245,185,66,0.62)] ${
      side === 'right' ? '-scale-x-100' : ''
    }`}
    aria-hidden="true"
  >
    <path d="M31 58C17 51 11 36 14 19C15 13 18 8 22 4" stroke="#F5B942" strokeWidth="2.2" strokeLinecap="round" />
    <ellipse cx="14" cy="14" rx="6.5" ry="2.8" transform="rotate(-35 14 14)" fill="#FCD34D" />
    <ellipse cx="21" cy="12" rx="5.5" ry="2.4" transform="rotate(20 21 12)" fill="#F5B942" />
    <ellipse cx="10" cy="24" rx="7" ry="2.8" transform="rotate(-20 10 24)" fill="#FCD34D" />
    <ellipse cx="18" cy="23" rx="6" ry="2.4" transform="rotate(28 18 23)" fill="#F5B942" />
    <ellipse cx="10" cy="35" rx="7" ry="2.8" transform="rotate(-5 10 35)" fill="#FCD34D" />
    <ellipse cx="18" cy="35" rx="6" ry="2.5" transform="rotate(35 18 35)" fill="#F5B942" />
    <ellipse cx="14" cy="46" rx="7" ry="2.8" transform="rotate(14 14 46)" fill="#FCD34D" />
    <ellipse cx="23" cy="45" rx="6" ry="2.5" transform="rotate(46 23 45)" fill="#F5B942" />
    <ellipse cx="22" cy="54" rx="6.5" ry="2.6" transform="rotate(25 22 54)" fill="#FCD34D" />
  </svg>
));
RevealLaurel.displayName = 'RevealLaurel';

export const DrawCelebrationOverlay: React.FC<DrawCelebrationOverlayProps> = React.memo(({
  isOpen,
  isDrawing,
  currentDisplayNumber,
  currentCandidateName,
  drawProgress = 0,
  winner,
  prizeName,
  prizeImage,
  eligibleCount,
  sequentialContext,
  sequentialTransition,
  onSkipSequentialDelay,
  onCancelSequential,
  onClose,
  onGenerateVictoryCard,
  onGenerateCertificate,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const { t, formatNumber } = useLanguage();
  const o = t.overlay;
  const [prizeImgFailed, setPrizeImgFailed] = useState(false);

  useEffect(() => {
    setPrizeImgFailed(false);
  }, [prizeImage]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDrawing) {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isDrawing, onClose]);

  useEffect(() => {
    if (isOpen && !isDrawing && winner !== null) {
      // Trigger instant celebration burst upon successful winner reveal
      const burstTimer = setTimeout(() => {
        fireExtraConfettiBurst();
      }, 100);
      const focusTimer = setTimeout(() => closeBtnRef.current?.focus(), 180);
      return () => {
        clearTimeout(burstTimer);
        clearTimeout(focusTimer);
      };
    }
  }, [isOpen, isDrawing, winner]);

  const showReveal = !isDrawing && winner !== null;
  const clampedProgress = Math.max(0, Math.min(1, drawProgress));
  const isFinalTension = isDrawing && clampedProgress >= 0.68;
  const isSlowing = isDrawing && clampedProgress >= 0.4 && clampedProgress < 0.68;

  const progressRadius = 104;
  const progressCircumference = 2 * Math.PI * progressRadius;
  const progressDashOffset = progressCircumference * (1 - clampedProgress);

  const phaseText = isFinalTension
    ? o.phaseLocking
    : isSlowing
    ? o.phaseSlowing
    : o.phaseSpinning;

  const isOverlayVisible = Boolean(isOpen && (isDrawing || winner !== null));

  return (
    <OverlayPortal isOpen={isOverlayVisible} lockScroll={isOverlayVisible}>
      <AnimatePresence>
        {isOverlayVisible && (
          <motion.div
            key="draw-celebration-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="draw-overlay-heading"
            aria-live="polite"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.1 : 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget && !isDrawing) {
                onClose();
              }
            }}
            className="fixed inset-0 z-[110] gio-min-h-dvh bg-[#030816]/94 flex items-start justify-center p-3 sm:p-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain"
          >
          {/* Ambient radial stage halo (compositor-only transform/opacity, zero blur filter thrash) */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden"
          >
            <motion.div
              animate={
                prefersReducedMotion
                  ? undefined
                  : showReveal
                  ? { scale: [0.95, 1.08, 1], opacity: [0.6, 0.95, 0.8] }
                  : isFinalTension
                  ? { scale: [1, 1.12, 1], opacity: [0.65, 0.95, 0.65] }
                  : { scale: [0.96, 1.04, 0.96], opacity: [0.5, 0.72, 0.5] }
              }
              transition={{ duration: showReveal ? 2.4 : isFinalTension ? 0.7 : 1.6, repeat: Infinity, ease: 'easeInOut' }}
              className={`w-[640px] h-[640px] max-w-[95vw] max-h-[95vw] rounded-full will-change-transform ${
                showReveal
                  ? 'bg-[radial-gradient(circle,rgba(245,185,66,0.22)_0%,rgba(32,201,151,0.18)_36%,rgba(1,49,205,0.18)_60%,rgba(5,13,32,0)_76%)]'
                  : isFinalTension
                  ? 'bg-[radial-gradient(circle,rgba(245,185,66,0.28)_0%,rgba(8,102,245,0.28)_44%,rgba(5,13,32,0)_74%)]'
                  : 'bg-[radial-gradient(circle,rgba(56,189,248,0.24)_0%,rgba(1,49,205,0.22)_48%,rgba(5,13,32,0)_74%)]'
              }`}
            />
          </div>

          {/* Main Stage Card */}
          <motion.div
            key={showReveal ? `reveal-${winner.id}` : 'drawing-stage'}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : showReveal
                ? { opacity: 0, scale: 0.94, y: 12 }
                : { opacity: 0, scale: 0.95, y: 10 }
            }
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.1 } }
                : { opacity: 0, scale: 0.96, y: 6, transition: { duration: 0.14, ease: [0.23, 1, 0.32, 1] } }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.14 }
                : showReveal
                ? { type: 'spring', stiffness: 320, damping: 24 }
                : { duration: 0.22, ease: [0.23, 1, 0.32, 1] }
            }
            className={`relative rounded-[30px] overflow-hidden w-full max-w-lg p-5 sm:p-8 my-auto gio-media-dark [contain:layout_style] ${
              showReveal ? 'gio-stage-arena-winner' : 'gio-stage-arena'
            }`}
          >
            {/* Rotating subtle spotlight rays behind winner reveal */}
            {showReveal && !prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, rotate: 0 }}
                animate={{ opacity: 0.22, rotate: 360 }}
                transition={{ opacity: { duration: 0.45 }, rotate: { duration: 24, repeat: Infinity, ease: 'linear' } }}
                className="pointer-events-none absolute -inset-24 will-change-transform bg-[conic-gradient(from_0deg,transparent_0deg,rgba(252,211,77,0.35)_20deg,transparent_45deg,transparent_90deg,rgba(56,189,248,0.32)_110deg,transparent_135deg,transparent_180deg,rgba(53,208,127,0.3)_200deg,transparent_225deg,transparent_270deg,rgba(252,211,77,0.35)_290deg,transparent_315deg)]"
              />
            )}

            {/* Expanding shockwave burst ring on winner lock-in */}
            {showReveal && !prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                initial={{ scale: 0.35, opacity: 0.9 }}
                animate={{ scale: 2.1, opacity: 0 }}
                transition={{ duration: 0.85, ease: [0.23, 1, 0.32, 1] }}
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full border-2 border-[#FCD34D]"
              />
            )}

            {/* Top accent bar */}
            <div
              aria-hidden="true"
              className={`absolute inset-x-0 top-0 h-1.5 ${
                showReveal
                  ? 'bg-gradient-to-r from-[#0131CD] via-[#FCD34D] to-[#20C997]'
                  : isFinalTension
                  ? 'bg-gradient-to-r from-[#0866F5] via-[#F5B942] to-[#38BDF8]'
                  : 'gio-gradient-drawing-bar'
              }`}
            />

            {/* Close icon button (available once reveal finishes) */}
            {showReveal && (
              <button
                type="button"
                onClick={onClose}
                aria-label={o.closeAria}
                className="absolute top-3.5 right-3.5 z-20 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/[0.08] border border-white/[0.14] text-gio-text-secondary hover:text-white hover:bg-white/[0.15] active:scale-[0.95] gio-transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CA0FF]"
              >
                <X className="w-5 h-5" />
              </button>
            )}

            {/* Header / Context */}
            <div className={`relative z-10 text-center space-y-2 ${showReveal ? 'px-12' : 'px-4'}`}>
              <div
                className={`text-xs font-extrabold uppercase tracking-[0.18em] ${
                  showReveal
                    ? 'text-[#35D07F]'
                    : isFinalTension
                    ? 'text-[#FCD34D]'
                    : 'text-[#7CA0FF]'
                }`}
              >
                {isDrawing
                  ? isFinalTension
                    ? o.lockingWinner
                    : o.officialDrawInProgress
                  : o.resultConfirmed}
              </div>

              <h2
                id="draw-overlay-heading"
                className="font-display font-bold text-lg sm:text-xl text-[#F8FAFC] flex items-center justify-center gap-2"
              >
                {prizeImage && !prizeImgFailed ? (
                  <img
                    src={prizeImage}
                    alt={prizeName}
                    referrerPolicy="no-referrer"
                    onError={() => setPrizeImgFailed(true)}
                    className="w-8 h-8 rounded-lg object-cover border border-[#F5B942]/60 shrink-0 shadow-[0_0_12px_rgba(245,185,66,0.3)]"
                  />
                ) : (
                  <Gift className="w-5 h-5 text-[#F5B942] shrink-0" />
                )}
                <span className="truncate">{winner?.prize || prizeName || o.officialPrizeFallback}</span>
              </h2>

              <p className="text-xs text-[#94A3B8] tabular-nums">
                {formatNumber(eligibleCount)}{' '}
                {eligibleCount === 1 ? o.ticketCompetingSingular : o.ticketCompetingPlural}
                <span aria-hidden="true"> · </span>
                <span>GIO DA SORTE</span>
              </p>
            </div>

            {/* Stage Content: Choreographed Gyroscope Drum vs Grand Winner Reveal */}
            {isDrawing ? (
              <div className="relative z-10 py-5 flex flex-col items-center justify-center space-y-5">
                {sequentialContext && (
                  <SequentialSpinIndicator context={sequentialContext} />
                )}

                {/* Multi-layer Orbital Gyroscope + SVG Live Progress Ring */}
                <div className="relative flex items-center justify-center w-56 h-56 sm:w-64 sm:h-64">
                  {/* Live Progress Arc SVG */}
                  <svg
                    viewBox="0 0 228 228"
                    className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="114"
                      cy="114"
                      r={progressRadius}
                      fill="none"
                      stroke="rgba(124,160,255,0.16)"
                      strokeWidth="4"
                    />
                    <circle
                      cx="114"
                      cy="114"
                      r={progressRadius}
                      fill="none"
                      stroke={isFinalTension ? '#F5B942' : '#38BDF8'}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={progressCircumference}
                      strokeDashoffset={progressDashOffset}
                      style={{ transition: 'stroke-dashoffset 80ms linear, stroke 220ms ease' }}
                    />
                  </svg>

                  {/* Outer fast rotating dashed ring with glowing photon satellite */}
                  <motion.div
                    aria-hidden="true"
                    animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                    transition={{ duration: isFinalTension ? 3.2 : 1.5, repeat: Infinity, ease: 'linear' }}
                    className={`absolute inset-2 rounded-full border-2 border-dashed will-change-transform ${
                      isFinalTension ? 'border-[#F5B942]/70' : 'border-[#0866F5]/65'
                    }`}
                  >
                    <span
                      className={`absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full ${
                        isFinalTension
                          ? 'bg-[#FCD34D] shadow-[0_0_12px_#FCD34D]'
                          : 'bg-[#38BDF8] shadow-[0_0_12px_#38BDF8]'
                      }`}
                    />
                  </motion.div>

                  {/* Counter-rotating energy arc */}
                  <motion.div
                    aria-hidden="true"
                    animate={prefersReducedMotion ? undefined : { rotate: -360 }}
                    transition={{ duration: isFinalTension ? 4.4 : 2.3, repeat: Infinity, ease: 'linear' }}
                    className={`absolute inset-5 rounded-full border-[2.5px] will-change-transform ${
                      isFinalTension
                        ? 'border-t-[#FCD34D] border-r-transparent border-b-[#35D07F] border-l-transparent'
                        : 'border-t-[#38BDF8] border-r-transparent border-b-[#0131CD] border-l-transparent'
                    }`}
                  />

                  {/* Center Digital Slot Capsule */}
                  <motion.div
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : isFinalTension
                        ? { scale: [1, 1.03, 1] }
                        : { scale: 1 }
                    }
                    transition={{ duration: 0.45, repeat: isFinalTension ? Infinity : 0 }}
                    className={`relative w-40 h-40 sm:w-44 sm:h-44 rounded-full bg-gradient-to-b from-[#0E1E42] via-[#09142E] to-[#060E22] border-2 flex flex-col items-center justify-center px-3.5 overflow-hidden [contain:layout_paint] will-change-transform ${
                      isFinalTension
                        ? 'border-[#FCD34D]/80 shadow-[0_0_36px_rgba(245,185,66,0.45),inset_0_2px_12px_rgba(255,255,255,0.12)]'
                        : 'border-[#4E89F7]/75 shadow-[0_0_32px_rgba(8,102,245,0.45),inset_0_2px_12px_rgba(255,255,255,0.1)]'
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#93B4FF] mb-1">
                      {o.ticketLabel}
                    </span>

                    <div className="min-h-[48px] sm:min-h-[56px] w-full flex items-center justify-center overflow-hidden px-1">
                      <motion.div
                        key={String(currentDisplayNumber)}
                        initial={prefersReducedMotion ? undefined : { y: 14, opacity: 0.4 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 0.07, ease: [0.23, 1, 0.32, 1] }}
                        className={`font-mono font-black tabular-nums text-white tracking-tight leading-none whitespace-nowrap drop-shadow-[0_3px_12px_rgba(8,102,245,0.65)] will-change-transform ${getDynamicTicketFontClass(
                          currentDisplayNumber,
                          'drum-circle',
                          true
                        )}`}
                      >
                        #{currentDisplayNumber}
                      </motion.div>
                    </div>

                    <span className="mt-1 font-mono text-[10px] font-bold tabular-nums text-[#7CA0FF]">
                      {Math.round(clampedProgress * 100)}%
                    </span>
                  </motion.div>
                </div>

                {/* Cycling Candidate Name Ticker */}
                {currentCandidateName && (
                  <div className="w-full max-w-xs mx-auto rounded-2xl bg-[#091530]/90 border border-[#3461B8]/45 px-4 py-2 text-center">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#8DA8D6]">
                      {o.candidateScanning}
                    </div>
                    <motion.div
                      key={currentCandidateName}
                      initial={prefersReducedMotion ? undefined : { opacity: 0.45, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.08 }}
                      className="font-display font-bold text-sm sm:text-base text-white truncate mt-0.5 flex items-center justify-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                      <span className="truncate">{currentCandidateName}</span>
                    </motion.div>
                  </div>
                )}

                {/* Phase Status Line */}
                <div
                  className={`flex items-center gap-2 text-xs sm:text-sm font-semibold ${
                    isFinalTension ? 'text-[#FCD34D]' : 'text-[#7CA0FF]'
                  }`}
                >
                  <Sparkles className={`w-4 h-4 shrink-0 ${prefersReducedMotion ? '' : 'animate-spin'}`} />
                  <span>{phaseText}</span>
                </div>
              </div>
            ) : (
              winner && (
                <div className="relative z-10 pt-5 pb-1 flex flex-col items-center text-center space-y-5">
                  {/* Celebratory Laurels + Glowing Perforated Ticket Capsule */}
                  <motion.div
                    initial={prefersReducedMotion ? undefined : { scale: 0.9, opacity: 0, y: 10 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.15 }
                        : { type: 'spring', stiffness: 320, damping: 22, delay: 0.04 }
                    }
                    className="flex flex-col items-center gap-3"
                  >
                    <div className="flex items-center justify-center gap-2 sm:gap-4 max-w-full">
                      <RevealLaurel side="left" />

                      <div className="relative min-w-0 max-w-full drop-shadow-[0_0_26px_rgba(34,211,238,0.5)]">
                        <div className="ticket-notch gio-ticket-capsule rounded-[22px] overflow-hidden min-w-[144px] sm:min-w-[168px] max-w-full px-6 sm:px-9 py-3.5 border border-[#7DD3FC]/75">
                          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#BEE3FF] mb-1">
                            {o.winningTicketLabel}
                          </div>
                          <div
                            className={`font-mono font-black tabular-nums text-white leading-none whitespace-nowrap ${getDynamicTicketFontClass(
                              winner.number,
                              'celebration-ticket',
                              true
                            )}`}
                          >
                            #{winner.number}
                          </div>
                        </div>
                      </div>

                      <RevealLaurel side="right" />
                    </div>

                    <motion.div
                      initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.14, duration: 0.25 }}
                      className="inline-flex items-center gap-2"
                    >
                      <Crown className="w-5 h-5 text-[#FCD34D] fill-[#F5B942]/35 drop-shadow-[0_0_12px_rgba(245,185,66,0.75)]" />
                      <span className="px-3.5 py-1 rounded-full bg-[#018D3E]/30 border border-[#35D07F]/60 text-[#35D07F] text-[11px] font-extrabold uppercase tracking-[0.14em] shadow-[0_0_16px_rgba(32,201,151,0.28)]">
                        {o.confirmedWinnerBadge}
                      </span>
                    </motion.div>
                  </motion.div>

                  {/* Winner Name Spotlight */}
                  <motion.div
                    initial={prefersReducedMotion ? undefined : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.14, duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
                    className="w-full space-y-1.5"
                  >
                    <div className="font-display font-black text-3xl sm:text-4xl text-white tracking-tight [overflow-wrap:anywhere] text-balance drop-shadow-[0_4px_18px_rgba(2,6,18,0.65)]">
                      {winner.name}
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#9FB3D1]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#35D07F]" aria-hidden="true" />
                      <span>{o.cryptographicSeal}</span>
                    </div>
                  </motion.div>

                  {/* Sequential Auto-Draw Transition Banner (Live Delay Progress & Controls) */}
                  {sequentialTransition && (
                    <SequentialTransitionBanner
                      variant="overlay"
                      transition={sequentialTransition}
                      onSkipDelay={onSkipSequentialDelay || (() => {})}
                      onCancel={onCancelSequential || (() => {})}
                    />
                  )}

                  {/* Choreographed Action Buttons */}
                  <motion.div
                    initial={prefersReducedMotion ? undefined : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.22, duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                    className="w-full space-y-2.5 pt-1"
                  >
                    <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onGenerateCertificate(winner)}
                        className="min-h-[46px] px-4 py-2.5 rounded-full gio-gradient-success border border-[#35D07F]/45 text-white font-bold text-xs sm:text-sm active:scale-[0.97] flex items-center justify-center gap-2 gio-transition cursor-pointer whitespace-nowrap gio-icon-bold shadow-[0_8px_24px_rgba(1,141,62,0.35)]"
                      >
                        <FileBadge2 className="w-4 h-4 shrink-0" />
                        <span>{o.pdfCertificate}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onGenerateVictoryCard(winner)}
                        className="min-h-[46px] px-4 py-2.5 rounded-full gio-btn-luminous text-white font-bold text-xs sm:text-sm active:scale-[0.97] flex items-center justify-center gap-2 gio-transition cursor-pointer whitespace-nowrap gio-icon-bold"
                      >
                        <ImageIcon className="w-4 h-4 shrink-0" />
                        <span>{o.victoryCard}</span>
                      </button>
                    </div>

                    <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => fireExtraConfettiBurst()}
                        className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#12213D]/85 hover:bg-[#192D54] text-[#35D07F] border border-[#35D07F]/35 font-bold text-xs sm:text-sm active:scale-[0.97] flex items-center justify-center gap-2 gio-transition cursor-pointer whitespace-nowrap gio-icon-bold"
                      >
                        <PartyPopper className="w-4 h-4 shrink-0" />
                        <span>{o.moreConfetti}</span>
                      </button>

                      <button
                        ref={closeBtnRef}
                        type="button"
                        onClick={onClose}
                        className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#12213D]/85 hover:bg-[#192D54] text-white border border-white/[0.14] hover:border-[#7CA0FF]/45 font-semibold text-sm active:scale-[0.97] gio-transition cursor-pointer"
                      >
                        {o.continueRaffle}
                      </button>
                    </div>
                  </motion.div>
                </div>
              )
            )}
          </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </OverlayPortal>
  );
});

DrawCelebrationOverlay.displayName = 'DrawCelebrationOverlay';
