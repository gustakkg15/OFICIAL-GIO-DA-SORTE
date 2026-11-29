import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Sparkles, Trophy, Gift, Ticket } from 'lucide-react';
import { SequentialRunContext, Winner } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { getDynamicTicketFontClass } from '../utils/ticketSizing';
import { SequentialSpinIndicator } from './SequentialTransitionBanner';

interface TicketDisplayProps {
  currentNumber: number | string;
  isDrawing: boolean;
  latestWinner: Winner | null;
  currentPrize: string;
  prizeImage?: string;
  eligibleCount: number;
  totalCapacity: number;
  sequentialContext?: SequentialRunContext | null;
}

const StageLaurel: React.FC<{ side: 'left' | 'right' }> = React.memo(({ side }) => (
  <svg
    viewBox="0 0 38 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-7 h-12 sm:w-9 sm:h-14 shrink-0 drop-shadow-[0_0_8px_rgba(245,185,66,0.52)] ${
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
StageLaurel.displayName = 'StageLaurel';

export const TicketDisplay: React.FC<TicketDisplayProps> = React.memo(({
  currentNumber,
  isDrawing,
  latestWinner,
  currentPrize,
  prizeImage,
  eligibleCount,
  totalCapacity,
  sequentialContext,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const { t, formatNumber } = useLanguage();
  const d = t.draw;
  const [prizeImgFailed, setPrizeImgFailed] = useState(false);

  useEffect(() => {
    setPrizeImgFailed(false);
  }, [prizeImage]);

  const dynamicFontClass = getDynamicTicketFontClass(currentNumber, 'stage-desktop');
  const showWinner = Boolean(latestWinner && !isDrawing);

  return (
    <div className="relative w-full max-w-lg mx-auto [contain:layout_style]">
      <div
        className={`relative overflow-hidden rounded-[24px] px-5 sm:px-6 py-5 text-center space-y-4 transform-gpu transition-transform duration-200 ease-[var(--gio-ease-out)] ${
          showWinner ? 'gio-stage-arena-winner' : 'gio-stage-showcase'
        } ${isDrawing ? 'scale-[1.01]' : 'scale-100'}`}
      >
        {/* Classic Subtle Gold Confetti Accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-9 left-6 w-4 h-2 -rotate-30 rounded-xs bg-gradient-to-r from-[#F5B942] to-[#FCD34D] opacity-85"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-7 right-8 w-3.5 h-2 rotate-25 rounded-xs bg-gradient-to-r from-[#FCD34D] to-[#F5B942] opacity-85"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-16 right-14 w-2.5 h-1.5 -rotate-12 rounded-xs bg-[#F5B942] opacity-70"
        />

        {/* Classic Bottom Radial Blue Spotlight Ring */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 w-[84%] h-20 rounded-full border-2 ${
            showWinner
              ? 'border-[#35D07F]/45 shadow-[0_0_28px_rgba(32,201,151,0.4)]'
              : 'border-[#00D2FF]/50 shadow-[0_0_28px_rgba(0,210,255,0.45)]'
          }`}
        />

        {/* Top Official Series Header */}
        <div className="relative z-10 flex items-center justify-between gap-2 min-w-0 text-[11px] font-semibold text-[#9FB3D1] border-b border-white/[0.08] pb-2.5">
          <span className="truncate text-[#CFE1FF] tracking-wide">{d.officialTicketSeries}</span>
          <span className="font-mono tabular-nums shrink-0 text-[#93C5FD]">
            {d.seriesPrefix} #{totalCapacity.toString().padStart(4, '0')}
          </span>
        </div>

        {/* Active Prize Showcase */}
        {(currentPrize || prizeImage) && (
          <div className="relative z-10 inline-flex items-center justify-center gap-2.5 py-1.5 px-3.5 mx-auto max-w-full rounded-full bg-[#06112A]/75 border border-[#5CA4FF]/30">
            {prizeImage && !prizeImgFailed ? (
              <img
                src={prizeImage}
                alt={currentPrize || d.prizeInPlay}
                referrerPolicy="no-referrer"
                onError={() => setPrizeImgFailed(true)}
                className="w-7 h-7 rounded-full object-cover border border-white/30 shrink-0"
              />
            ) : (
              <Gift className="w-4 h-4 text-[#FCD34D] shrink-0" aria-hidden="true" />
            )}
            <span className="font-display font-bold text-xs sm:text-sm text-white truncate max-w-[260px]">
              {currentPrize || d.prizeInPlay}
            </span>
          </div>
        )}

        {/* Active Sequential Spin Indicator */}
        {isDrawing && sequentialContext && (
          <div className="relative z-10">
            <SequentialSpinIndicator context={sequentialContext} compact />
          </div>
        )}

        {/* Classic Stage Heading */}
        <div className="relative z-10 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#D6E4FA]">
          {isDrawing ? d.drawingTicketHeading : showWinner ? d.winningNumberHeading : d.luckyNumberHeading}
        </div>

        {/* Classic Golden Laurels + Luminous Royal Blue Perforated Ticket */}
        <div className="relative z-10 flex items-center justify-center gap-2.5 sm:gap-4 py-1 max-w-full">
          <StageLaurel side="left" />

          <div
            className={`ticket-notch min-w-[144px] sm:min-w-[184px] max-w-full min-h-[72px] sm:min-h-[84px] px-7 sm:px-9 py-4 rounded-2xl border flex items-center justify-center overflow-hidden [contain:layout_paint] transform-gpu will-change-transform transition-transform duration-150 ease-[var(--gio-ease-out)] ${
              isDrawing
                ? 'bg-gradient-to-b from-[#0866F5] via-[#0131CD] to-[#0A2575] border-[#FCD34D]/85 shadow-[0_0_32px_rgba(245,185,66,0.45),0_0_28px_rgba(8,102,245,0.75)] scale-[1.03]'
                : showWinner
                ? 'bg-gradient-to-b from-[#0866F5] via-[#0131CD] to-[#0A2575] border-[#7DD3FC]/85 shadow-[0_0_30px_rgba(0,180,255,0.55),0_0_24px_rgba(8,102,245,0.75),inset_0_1px_2px_rgba(255,255,255,0.45)] scale-100'
                : 'bg-gradient-to-b from-[#0866F5] via-[#0131CD] to-[#0A2575] border-[#7DD3FC]/70 shadow-[0_0_26px_rgba(8,102,245,0.7),inset_0_1px_2px_rgba(255,255,255,0.42)] scale-100'
            }`}
          >
            {prefersReducedMotion ? (
              <span
                className={`font-mono font-black leading-none text-white tabular-nums tracking-tight whitespace-nowrap drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)] ${dynamicFontClass}`}
              >
                {currentNumber}
              </span>
            ) : (
              <motion.span
                key={String(currentNumber)}
                initial={{ y: isDrawing ? 10 : -4, opacity: 0.45 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: isDrawing ? 0.065 : 0.2, ease: [0.23, 1, 0.32, 1] }}
                className={`font-mono font-black leading-none text-white tabular-nums tracking-tight whitespace-nowrap drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)] will-change-transform ${dynamicFontClass}`}
              >
                {currentNumber}
              </motion.span>
            )}
          </div>

          <StageLaurel side="right" />
        </div>

        {/* Classic Winner / Ready Status Stub */}
        <div className="relative z-10 pt-2.5 min-h-[76px] flex flex-col items-center justify-center text-center border-t border-white/[0.08]">
          {isDrawing ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0D214D]/85 border border-[#5CA4FF]/45 text-[#CFE1FF] font-bold text-xs tracking-wide uppercase">
              <Sparkles
                className={`w-3.5 h-3.5 text-[#38BDF8] ${prefersReducedMotion ? '' : 'animate-spin'}`}
                aria-hidden="true"
              />
              <span>{d.spinningDrum}</span>
            </div>
          ) : showWinner && latestWinner ? (
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#092C3A]/85 border border-[#35D07F]/65 text-[#35D07F] text-[10.5px] font-extrabold tracking-wider uppercase shadow-[0_0_14px_rgba(32,201,151,0.28)]">
                <Trophy className="w-3.5 h-3.5 text-[#FCD34D]" aria-hidden="true" />
                <span>{d.confirmedWinner}</span>
              </div>
              <div
                title={latestWinner.name}
                className="text-xl sm:text-2xl font-display font-black text-white tracking-tight [overflow-wrap:anywhere] max-w-full px-1 drop-shadow-[0_2px_10px_rgba(2,6,18,0.5)]"
              >
                {latestWinner.name}
              </div>
              <div className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#C8D8F0]">
                <Ticket className="w-3.5 h-3.5 text-[#7CA0FF]" aria-hidden="true" />
                <span className="tabular-nums">
                  {d.winningTicketAmong} {formatNumber(eligibleCount)}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#0D214D]/80 border border-[#5CA4FF]/40 text-[#93C5FD] text-[10.5px] font-bold tracking-wider uppercase">
                <Sparkles className="w-3 h-3 text-[#38BDF8]" aria-hidden="true" />
                <span>{d.readyToDraw}</span>
              </div>
              <div className="text-xs sm:text-sm font-medium text-[#C8D8F0]">
                {eligibleCount > 0 ? (
                  <span>
                    {d.readyForDrawPrefix}{' '}
                    <b className="text-white tabular-nums">{formatNumber(eligibleCount)}</b>{' '}
                    {d.readyForDrawSuffix}
                  </span>
                ) : (
                  <span>{d.addParticipantsPrompt}</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

TicketDisplay.displayName = 'TicketDisplay';
