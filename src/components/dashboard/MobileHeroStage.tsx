import React from 'react';
import {
  Layers,
  LayoutGrid,
  Plus,
  Users,
  Ticket,
  BarChart3,
  Award,
  Play,
  Sparkles,
  Trophy,
  Disc,
  Flame,
  Image as ImageIcon,
  FileBadge2,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { ComputedRaffle, MesaViewMode, RaffleSettings, RaffleWorkspace, Winner } from '../../types';
import type { AppTabId } from '../navigation';
import { useLanguage } from '../../i18n/LanguageContext';
import { getDynamicTicketFontClass } from '../../utils/ticketSizing';
import { triggerHaptic } from '../../utils/haptics';

/**
 * Golden Laurel Wreath SVG flanking the winning number (Reference Image 1)
 */
const GoldenLaurel: React.FC<{ side: 'left' | 'right' }> = ({ side }) => (
  <svg
    viewBox="0 0 38 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`w-7 h-12 min-[375px]:w-8 min-[375px]:h-14 shrink-0 drop-shadow-[0_0_8px_rgba(245,185,66,0.5)] ${
      side === 'right' ? '-scale-x-100' : ''
    }`}
    aria-hidden="true"
  >
    <path
      d="M31 58C17 51 11 36 14 19C15 13 18 8 22 4"
      stroke="#F5B942"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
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

export interface MobileHeroStageProps {
  raffles: RaffleWorkspace[];
  activeRaffle: RaffleWorkspace;
  mesaViewMode: MesaViewMode;
  computed: ComputedRaffle;
  settings: RaffleSettings;
  winners: Winner[];
  isDrawing: boolean;
  displayNumber: number | string;
  onChangeViewMode: (mode: MesaViewMode) => void;
  onOpenCreate: () => void;
  onSelectTab: (tab: AppTabId) => void;
  onScrollToParticipants: () => void;
  onScrollToDrawArena: () => void;
  onDraw: () => void;
  onUpdateSettings: (patch: Partial<RaffleSettings>) => void;
  onOpenBattleRoyale: () => void;
  onOpenVictoryCard: (winner: Winner) => void;
  onOpenCertificate?: (winner: Winner) => void;
}

/**
 * Mobile-First Reference Image 1 Core Stack:
 * - Segmented Pill Switcher ("Mesas de Sorteio" | "Modo Múltiplos (N)")
 * - Full-width Luminous Gradient "+ Novo Sorteio" CTA Button with Starburst
 * - 4-Column Quick Action Indicator Tiles ("Participantes", "Bilhetes", "Chances", "Resultados")
 * - Glowing Royal Stage Card ("NÚMERO PREMIADO", Golden Laurels, Perforated Blue Ticket, Winner, Emerald "Sortear Agora")
 */
export const MobileHeroStage: React.FC<MobileHeroStageProps> = React.memo(({
  raffles,
  activeRaffle,
  mesaViewMode,
  computed,
  settings,
  winners,
  isDrawing,
  displayNumber,
  onChangeViewMode,
  onOpenCreate,
  onSelectTab,
  onScrollToParticipants,
  onScrollToDrawArena,
  onDraw,
  onUpdateSettings,
  onOpenBattleRoyale,
  onOpenVictoryCard,
  onOpenCertificate,
}) => {
  const { t, formatNumber } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const latestWinner = winners.length > 0 ? winners[0] : null;
  const eligibleCount = computed.eligibleTickets.length;
  const canDraw = eligibleCount > 0 && !isDrawing;
  const raffleTitle = activeRaffle?.name?.trim() || settings.currentPrize?.trim() || t.hero.officialStage;
  const cleanRaffleCode = settings.raffleCode?.trim();

  return (
    <div className="space-y-3.5">
      {/* 1. Segmented Pill Mode Selector ("Mesas de Sorteio" | "Modo Múltiplos") */}
      <div
        role="tablist"
        aria-label={t.hero.singleTables}
        className="p-1 rounded-full bg-[#09152E]/90 border border-[#3461B8]/45 grid grid-cols-2 gap-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mesaViewMode === 'single'}
          onClick={() => {
            triggerHaptic('light');
            onChangeViewMode('single');
          }}
          className={[
            'min-h-[44px] px-2 min-[375px]:px-3 rounded-full text-[11px] min-[375px]:text-xs sm:text-[13px] font-bold flex items-center justify-center gap-1.5 active:scale-[0.97] gio-transition cursor-pointer whitespace-nowrap',
            mesaViewMode === 'single'
              ? 'gio-btn-nav-active text-white'
              : 'text-[#C8D8F0] hover:text-white',
          ].join(' ')}
        >
          <Layers className="w-3.5 h-3.5 min-[375px]:w-4 min-[375px]:h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{t.hero.singleTables}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mesaViewMode === 'multi'}
          onClick={() => {
            triggerHaptic('light');
            onChangeViewMode('multi');
          }}
          className={[
            'min-h-[44px] px-2 min-[375px]:px-3 rounded-full text-[11px] min-[375px]:text-xs sm:text-[13px] font-bold flex items-center justify-center gap-1.5 active:scale-[0.97] gio-transition cursor-pointer whitespace-nowrap tabular-nums',
            mesaViewMode === 'multi'
              ? 'gio-btn-nav-active text-white'
              : 'text-[#C8D8F0] hover:text-white',
          ].join(' ')}
        >
          <LayoutGrid className="w-3.5 h-3.5 min-[375px]:w-4 min-[375px]:h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {t.hero.multiMode} ({raffles.length})
          </span>
        </button>
      </div>

      {/* 2. Large Luminous Gradient "+ Novo Sorteio" Pill CTA with Starburst (Image 1) */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic('light');
          onOpenCreate();
        }}
        className="relative w-full min-h-[54px] px-5 rounded-full gio-btn-hero-cta text-white font-display font-extrabold text-[17px] tracking-tight flex items-center justify-center gap-2.5 gio-transition active:scale-[0.98] cursor-pointer overflow-hidden"
      >
        <Plus className="w-5 h-5 stroke-[3]" aria-hidden="true" />
        <span>{t.hero.newRaffle}</span>

        {/* Decorative Starburst Rays on Right (Image 1) */}
        <svg
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="absolute right-4 w-8 h-8 opacity-90 pointer-events-none"
        >
          <path
            d="M18 3V11M18 25V33M3 18H11M25 18H33M7.4 7.4L13 13M23 23L28.6 28.6M28.6 7.4L23 13M13 23L7.4 28.6"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
        </svg>
      </button>

      {/* 3. Four Quick Indicator Tiles in a Responsive 4-Column Row (Image 1) */}
      <div className="grid grid-cols-4 gap-1.5 min-[375px]:gap-2">
        <button
          type="button"
          onClick={onScrollToParticipants}
          className="gio-glass-panel-blue rounded-[18px] py-2.5 px-1 min-h-[68px] flex flex-col items-center justify-center gap-1.5 text-center border-[#38BDF8]/70 shadow-[0_0_20px_rgba(0,180,255,0.32)] gio-transition active:scale-95 cursor-pointer"
        >
          <Users className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />
          <span className="text-[9.5px] min-[375px]:text-[10.5px] sm:text-[11px] font-bold text-white leading-tight tracking-[-0.01em] truncate max-w-full">
            {t.nav.participants}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('search')}
          className="gio-glass-panel rounded-[18px] py-2.5 px-1 min-h-[68px] flex flex-col items-center justify-center gap-1.5 text-center hover:border-[#3898FF]/55 gio-transition active:scale-95 cursor-pointer"
        >
          <Ticket className="w-5 h-5 text-[#E2ECFA]" aria-hidden="true" />
          <span className="text-[9.5px] min-[375px]:text-[10.5px] sm:text-[11px] font-semibold text-[#D6E4FA] leading-tight truncate max-w-full">
            {t.nav.tickets}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('stats')}
          className="gio-glass-panel rounded-[18px] py-2.5 px-1 min-h-[68px] flex flex-col items-center justify-center gap-1.5 text-center hover:border-[#3898FF]/55 gio-transition active:scale-95 cursor-pointer"
        >
          <BarChart3 className="w-5 h-5 text-[#E2ECFA]" aria-hidden="true" />
          <span className="text-[9.5px] min-[375px]:text-[10.5px] sm:text-[11px] font-semibold text-[#D6E4FA] leading-tight truncate max-w-full">
            {t.nav.chances}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('history')}
          className="gio-glass-panel rounded-[18px] py-2.5 px-1 min-h-[68px] flex flex-col items-center justify-center gap-1.5 text-center hover:border-[#F5B942]/55 gio-transition active:scale-95 cursor-pointer"
        >
          <Award className="w-5 h-5 text-[#FCD34D]" aria-hidden="true" />
          <span className="text-[9.5px] min-[375px]:text-[10.5px] sm:text-[11px] font-semibold text-[#D6E4FA] leading-tight truncate max-w-full">
            {t.nav.results}
          </span>
        </button>
      </div>

      {/* 4. Hero Draw Stage Card ("NÚMERO PREMIADO" — Centerpiece of Image 1) */}
      <section
        aria-label={t.hero.officialStage}
        className="relative overflow-hidden gio-stage-showcase rounded-[24px] px-3 min-[375px]:px-4 py-4 min-[375px]:py-5 text-center space-y-2.5 min-[375px]:space-y-3"
      >
        {/* Subtle Gold Confetti Accents */}
        <div aria-hidden="true" className="pointer-events-none absolute top-8 left-7 w-4 h-2 -rotate-30 rounded-xs bg-gradient-to-r from-[#F5B942] to-[#FCD34D] opacity-85" />
        <div aria-hidden="true" className="pointer-events-none absolute top-6 right-9 w-3.5 h-2 rotate-25 rounded-xs bg-gradient-to-r from-[#FCD34D] to-[#F5B942] opacity-85" />
        <div aria-hidden="true" className="pointer-events-none absolute top-16 right-14 w-2.5 h-1.5 -rotate-12 rounded-xs bg-[#F5B942] opacity-70" />

        {/* Bottom Radial Blue Spotlight Ring (Image 1) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 w-[84%] h-20 rounded-full border-2 border-[#00D2FF]/50 shadow-[0_0_28px_rgba(0,210,255,0.45)]"
        />

        {/* Mobile Hero Brand Title & Raffle Code (tuned for < 375px iPhones) */}
        <div className="relative z-10 flex flex-col items-center pb-2.5 border-b border-white/[0.08] min-w-0">
          <h2 className="mobile-hero-title font-display font-black italic text-2xl sm:text-3xl max-[374px]:text-xl leading-none tracking-[-0.015em] whitespace-nowrap inline-flex items-baseline gap-[0.24em] pr-1 drop-shadow-[0_2px_12px_rgba(124,160,255,0.28)]">
            <span className="text-white">GIO</span>
            <span className="text-[#7CA0FF]">DA</span>
            <span className="text-white">SORTE</span>
          </h2>
          <div className="mt-1 flex items-center justify-center gap-2 min-w-0 max-w-full">
            <span
              title={raffleTitle}
              className="text-[11.5px] min-[375px]:text-xs font-semibold text-[#C8D8F0] truncate min-w-0"
            >
              {raffleTitle}
            </span>
            {cleanRaffleCode && (
              <span className="shrink-0 inline-flex items-center px-2 py-0.5 rounded-full bg-[#06112A]/85 border border-[#3B7CEB]/45 text-[10px] min-[375px]:text-[11px] font-mono font-bold text-[#93C5FD] tabular-nums tracking-wide">
                #{cleanRaffleCode}
              </span>
            )}
          </div>
        </div>

        {/* Label */}
        <div className="relative z-10 text-[10.5px] min-[375px]:text-[11px] font-bold uppercase tracking-[0.16em] min-[375px]:tracking-[0.18em] text-[#D6E4FA]">
          {isDrawing
            ? t.draw.drawingTicketHeading
            : latestWinner
            ? t.draw.winningNumberHeading
            : t.draw.luckyNumberHeading}
        </div>

        {/* Golden Laurels + Glowing Blue Perforated Ticket Number */}
        <div className="relative z-10 flex items-center justify-center gap-1.5 min-[375px]:gap-3 max-w-full">
          <GoldenLaurel side="left" />

          <div
            className={[
              'ticket-notch min-w-[108px] min-[375px]:min-w-[126px] max-w-full min-h-[60px] min-[375px]:min-h-[64px] px-6 min-[375px]:px-7 py-2.5 rounded-2xl border flex items-center justify-center overflow-hidden transition-[transform,border-color] duration-200 ease-[var(--gio-ease-out)]',
              isDrawing
                ? 'bg-gradient-to-b from-[#0866F5] via-[#0131CD] to-[#0A2575] border-[#FCD34D]/80 shadow-[0_0_32px_rgba(245,185,66,0.45),0_0_28px_rgba(8,102,245,0.75)] scale-[1.03]'
                : 'bg-gradient-to-b from-[#0866F5] via-[#0131CD] to-[#0A2575] border-[#7DD3FC]/75 shadow-[0_0_28px_rgba(8,102,245,0.75),inset_0_1px_2px_rgba(255,255,255,0.45)]',
            ].join(' ')}
          >
            {prefersReducedMotion ? (
              <span
                className={`font-mono font-black leading-none text-white tabular-nums tracking-tight whitespace-nowrap drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)] ${getDynamicTicketFontClass(
                  displayNumber,
                  'stage-mobile'
                )}`}
              >
                {displayNumber}
              </span>
            ) : (
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={String(displayNumber)}
                  initial={{ y: isDrawing ? 18 : 8, opacity: 0.35, scale: 0.92 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: -18, opacity: 0.15, scale: 0.92 }}
                  transition={{ duration: isDrawing ? 0.08 : 0.26, ease: [0.23, 1, 0.32, 1] }}
                  className={`font-mono font-black leading-none text-white tabular-nums tracking-tight whitespace-nowrap drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)] ${getDynamicTicketFontClass(
                    displayNumber,
                    'stage-mobile'
                  )}`}
                >
                  {displayNumber}
                </motion.span>
              </AnimatePresence>
            )}
          </div>

          <GoldenLaurel side="right" />
        </div>

        {/* Confirmed Winner Pill / Ready Status */}
        <div className="relative z-10 flex justify-center">
          {latestWinner && !isDrawing ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#092C3A]/85 border border-[#35D07F]/65 text-[#35D07F] text-[10.5px] font-extrabold tracking-wider uppercase shadow-[0_0_14px_rgba(32,201,151,0.28)]">
              <Trophy className="w-3 h-3 text-[#FCD34D]" aria-hidden="true" />
              <span>{t.draw.confirmedWinner}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0D214D]/80 border border-[#5CA4FF]/45 text-[#93C5FD] text-[10.5px] font-bold tracking-wider uppercase">
              <Sparkles className="w-3 h-3 text-[#38BDF8]" aria-hidden="true" />
              <span>{isDrawing ? t.draw.spinningDrum : t.draw.readyToDraw}</span>
            </span>
          )}
        </div>

        {/* Winner Name / Prize Title */}
        <div className="relative z-10 space-y-1">
          <div
            title={!isDrawing ? (latestWinner ? latestWinner.name : settings.currentPrize || t.overlay.officialPrizeFallback) : undefined}
            className="font-display font-black text-[1.0625rem] min-[375px]:text-[clamp(1.25rem,5.5vw,1.625rem)] leading-snug min-[375px]:leading-tight text-white tracking-tight [overflow-wrap:anywhere] line-clamp-2 px-1.5 min-[375px]:px-2"
          >
            {isDrawing
              ? t.draw.drawingShort
              : latestWinner
              ? latestWinner.name
              : settings.currentPrize || t.overlay.officialPrizeFallback}
          </div>
          <div className="inline-flex items-center justify-center gap-1.5 text-xs text-[#C8D8F0] font-medium">
            <Ticket className="w-3.5 h-3.5 text-[#7CA0FF] shrink-0" aria-hidden="true" />
            <span className="tabular-nums">
              {latestWinner
                ? `${t.draw.winningTicketAmong} ${formatNumber(eligibleCount)} ${t.draw.ticketsCompetingInRoom}`
                : `${formatNumber(eligibleCount)} ${t.draw.ticketsCompetingInRoom}`}
            </span>
          </div>
        </div>

        {/* Luminous Emerald "Sortear Agora" Pill CTA (Image 1) */}
        <div className="relative z-10 pt-1 px-4">
          <button
            type="button"
            disabled={!canDraw}
            onClick={() => {
              triggerHaptic('medium');
              onDraw();
            }}
            className={[
              'w-full max-w-[270px] mx-auto min-h-[48px] px-6 rounded-full font-display font-extrabold text-base inline-flex items-center justify-center gap-2.5 gio-transition active:scale-[0.98]',
              canDraw
                ? 'gio-btn-emerald-cta text-white cursor-pointer'
                : 'bg-[#12213D] text-[#6C82A6] border border-white/10 cursor-not-allowed',
            ].join(' ')}
          >
            {isDrawing ? (
              <>
                <Sparkles className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span>{t.draw.drawingShort}</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-white" aria-hidden="true" />
                <span>{t.draw.drawNow}</span>
              </>
            )}
          </button>
        </div>

        {/* Compact Quick Mode Bar (Roleta / Battle Royale / Card de Vitória) */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onUpdateSettings({ drawMode: settings.drawMode === 'wheel' ? 'drum' : 'wheel' });
              onScrollToDrawArena();
            }}
            className="min-h-[44px] px-3.5 rounded-full bg-[#09183B]/80 hover:bg-[#10285E] border border-[#3B7CEB]/40 text-[11px] font-semibold text-[#C8D8F0] active:scale-[0.97] gio-transition inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Disc className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>{settings.drawMode === 'wheel' ? t.draw.useDrum : t.draw.wheelShort}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenBattleRoyale();
            }}
            className="min-h-[44px] px-3.5 rounded-full bg-[#09183B]/80 hover:bg-[#10285E] border border-[#3B7CEB]/40 text-[11px] font-semibold text-[#C8D8F0] active:scale-[0.97] gio-transition inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-[#FCD34D]" aria-hidden="true" />
            <span>Battle Royale</span>
          </button>
          {latestWinner && onOpenCertificate && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onOpenCertificate(latestWinner);
              }}
              className="min-h-[44px] px-3.5 rounded-full gio-gradient-success border border-[#35D07F]/55 text-[11px] font-extrabold text-white shadow-[0_6px_18px_rgba(1,141,62,0.35)] active:scale-[0.97] gio-transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileBadge2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.overlay.pdfCertificate}</span>
            </button>
          )}
          {latestWinner && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onOpenVictoryCard(latestWinner);
              }}
              className="min-h-[44px] px-3.5 rounded-full bg-[#0866F5]/30 hover:bg-[#0866F5]/50 border border-[#60A5FA]/50 text-[11px] font-bold text-white active:scale-[0.97] gio-transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.draw.cardShort}</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
});
MobileHeroStage.displayName = 'MobileHeroStage';
