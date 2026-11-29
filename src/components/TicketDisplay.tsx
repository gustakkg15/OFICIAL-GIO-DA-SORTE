import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Sparkles, Trophy, Gift, Ticket } from 'lucide-react';
import { Winner } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { getDynamicTicketFontClass } from '../utils/ticketSizing';

interface TicketDisplayProps {
  currentNumber: number | string;
  isDrawing: boolean;
  latestWinner: Winner | null;
  currentPrize: string;
  prizeImage?: string;
  eligibleCount: number;
  totalCapacity: number;
}

const StageLaurel: React.FC<{ side: 'left' | 'right' }> = ({ side }) => (
  <svg
    viewBox="0 0 38 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-7 h-12 sm:w-10 sm:h-[72px] shrink-0 drop-shadow-[0_0_10px_rgba(245,185,66,0.52)] ${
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
);

export const TicketDisplay: React.FC<TicketDisplayProps> = ({
  currentNumber,
  isDrawing,
  latestWinner,
  currentPrize,
  prizeImage,
  eligibleCount,
  totalCapacity,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const { t, formatNumber } = useLanguage();
  const d = t.draw;
  const [prizeImgFailed, setPrizeImgFailed] = useState(false);

  useEffect(() => {
    setPrizeImgFailed(false);
  }, [prizeImage]);

  return (
    <div className="relative w-full max-w-lg mx-auto">
      <div
        className={`relative overflow-hidden gio-stage-showcase rounded-[24px] px-5 sm:px-7 py-6 text-center space-y-3.5 transition-transform duration-200 ${
          isDrawing ? 'scale-[1.01]' : ''
        }`}
      >
        {/* Confetti Ribbon Accents */}
        <div aria-hidden="true" className="pointer-events-none absolute top-7 left-7 w-4 h-2 -rotate-30 rounded-xs bg-gradient-to-r from-[#F5B942] to-[#FCD34D] opacity-80" />
        <div aria-hidden="true" className="pointer-events-none absolute top-6 right-8 w-3.5 h-2 rotate-25 rounded-xs bg-gradient-to-r from-[#FCD34D] to-[#F5B942] opacity-80" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 w-[82%] h-20 rounded-full border-2 border-[#00D2FF]/45 shadow-[0_0_26px_rgba(0,210,255,0.4)]"
        />

        {/* Top Series Meta */}
        <div className="relative z-10 flex items-center justify-between gap-2 min-w-0 text-[11px] font-bold text-[#9FB3D1] border-b border-white/10 pb-2.5">
          <span className="uppercase tracking-wider text-[#93C5FD] truncate">{d.officialTicketSeries}</span>
          <span className="font-mono tabular-nums shrink-0">
            {d.seriesPrefix} #{totalCapacity.toString().padStart(4, '0')}
          </span>
        </div>

        {/* Active Prize Banner */}
        {(currentPrize || prizeImage) && (
          <div className="relative z-10 flex items-center justify-center gap-2 bg-[#06112A]/80 backdrop-blur-md border border-[#5CA4FF]/35 py-1 px-3.5 rounded-full mx-auto w-fit max-w-full">
            {prizeImage && !prizeImgFailed ? (
              <img
                src={prizeImage}
                alt={currentPrize || d.prizeInPlay}
                referrerPolicy="no-referrer"
                onError={() => setPrizeImgFailed(true)}
                className="w-5 h-5 rounded-full object-cover border border-[#FCD34D]/80 shrink-0"
              />
            ) : (
              <Gift className="w-3.5 h-3.5 text-[#FCD34D] shrink-0" />
            )}
            <span className="text-xs font-bold text-white truncate max-w-[220px]">
              {currentPrize || d.prizeInPlay}
            </span>
          </div>
        )}

        {/* Headline */}
        <div className="relative z-10 text-xs font-bold uppercase tracking-[0.2em] text-[#D6E4FA]">
          {isDrawing ? d.drawingTicketHeading : latestWinner ? d.winningNumberHeading : d.luckyNumberHeading}
        </div>

        {/* Golden Laurels + Animated Perforated Glowing Blue Ticket Number */}
        <div className="relative z-10 flex items-center justify-center gap-2 sm:gap-4 py-1 max-w-full">
          <StageLaurel side="left" />

          <motion.div
            animate={
              prefersReducedMotion
                ? undefined
                : isDrawing
                ? { scale: [1.01, 1.05, 1.01] }
                : latestWinner
                ? { scale: [0.96, 1.02, 1] }
                : { scale: 1 }
            }
            transition={{ duration: isDrawing ? 0.35 : 0.4, repeat: isDrawing ? Infinity : 0 }}
            className={`ticket-notch min-w-[128px] sm:min-w-[168px] max-w-full px-6 sm:px-8 py-3.5 rounded-2xl bg-gradient-to-b from-[#0866F5] via-[#0131CD] to-[#0A2575] border ${
              isDrawing
                ? 'border-[#FCD34D]/80 shadow-[0_0_36px_rgba(245,185,66,0.55),0_0_32px_rgba(8,102,245,0.75)]'
                : 'border-[#7DD3FC]/75 shadow-[0_0_32px_rgba(8,102,245,0.78),inset_0_1px_2px_rgba(255,255,255,0.45)]'
            } flex items-center justify-center overflow-hidden`}
          >
            <motion.span
              key={String(currentNumber)}
              initial={prefersReducedMotion ? undefined : { y: isDrawing ? 14 : -6, opacity: 0.4 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: isDrawing ? 0.07 : 0.22, ease: [0.23, 1, 0.32, 1] }}
              className={`font-mono font-black leading-none text-white tabular-nums tracking-tight drop-shadow-[0_3px_10px_rgba(0,0,0,0.45)] whitespace-nowrap ${getDynamicTicketFontClass(
                currentNumber,
                'stage-desktop'
              )}`}
            >
              {currentNumber}
            </motion.span>
          </motion.div>

          <StageLaurel side="right" />
        </div>

        {/* Winner / Ready Stub */}
        <div className="relative z-10 pt-2 min-h-[70px] flex flex-col items-center justify-center text-center">
          {isDrawing ? (
            <div className="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
              <Sparkles className={`w-4 h-4 text-[#38BDF8] ${prefersReducedMotion ? '' : 'animate-spin'}`} />
              <span>{d.spinningDrum}</span>
            </div>
          ) : latestWinner ? (
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#092C3A]/85 border border-[#35D07F]/65 text-[#35D07F] text-[10.5px] font-extrabold tracking-wider uppercase">
                <Trophy className="w-3.5 h-3.5 text-[#FCD34D]" />
                <span>{d.confirmedWinner}</span>
              </div>
              <div
                title={latestWinner.name}
                className="text-2xl sm:text-3xl font-display font-black text-white tracking-tight [overflow-wrap:anywhere] max-w-full px-1"
              >
                {latestWinner.name}
              </div>
              <div className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#C8D8F0]">
                <Ticket className="w-3.5 h-3.5 text-[#7CA0FF]" />
                <span className="tabular-nums">
                  {d.winningTicketAmong} {formatNumber(eligibleCount)}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-xs sm:text-sm font-medium text-[#C8D8F0]">
              {eligibleCount > 0 ? (
                <span>
                  {d.readyForDrawPrefix}{' '}
                  <b className="text-white tabular-nums">{formatNumber(eligibleCount)}</b> {d.readyForDrawSuffix}
                </span>
              ) : (
                <span>{d.addParticipantsPrompt}</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
