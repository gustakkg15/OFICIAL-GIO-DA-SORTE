import React, { useState } from 'react';
import {
  Tv,
  Video,
  Award,
  Settings,
  Repeat,
  Gift,
  Camera,
  Pencil,
  Copy,
  Check,
  RefreshCw,
  SlidersHorizontal,
  ChevronDown,
  AlertTriangle,
} from 'lucide-react';
import type { ComputedRaffle, RaffleSettings, RaffleWorkspace, Winner } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { generateRaffleCode } from '../utils/raffle';
import { useLanguage } from '../i18n/LanguageContext';
import { useCopyFeedback, useGuardedAction } from '../utils/clipboardFeedback';
import { getStage3Feedback } from '../utils/feedbackI18n';
import { CollapsibleSection, IconSwap, MaskedRevealImage, useToast } from './ui/motion';

interface RaffleSummaryStripProps {
  activeRaffle: RaffleWorkspace;
  computed: ComputedRaffle;
  settings: RaffleSettings;
  winners: Winner[];
  onUpdateSettings: (patch: Partial<RaffleSettings>) => void;
  onOpenPrizeConfig: () => void;
  onOpenPresentation: () => void;
  onOpenObs: () => void;
  onOpenPrizeQueue: () => void;
  onOpenSettings: () => void;
  onOpenHistory: () => void;
}

export const RaffleSummaryStrip: React.FC<RaffleSummaryStripProps> = React.memo(({
  activeRaffle,
  computed,
  settings,
  winners,
  onUpdateSettings,
  onOpenPrizeConfig,
  onOpenPresentation,
  onOpenObs,
  onOpenPrizeQueue,
  onOpenSettings,
  onOpenHistory,
}) => {
  const { t, locale, formatNumber } = useLanguage();
  const fb = getStage3Feedback(locale);
  const toast = useToast();
  const { isCopied, copy } = useCopyFeedback(2000);
  const { runGuarded, isBusy } = useGuardedAction(350);

  const sum = t.summaryStrip;
  const used = computed.usedCount;
  const totalCap = Math.max(1, settings.total || 1000);
  const progressPct = Math.min(100, Math.round((used / totalCap) * 100));
  const cleanCode = settings.raffleCode?.trim();
  const prizeQueueCount = settings.prizes?.length ?? 0;
  const isSequentialActive = settings.drawMode === 'drum' && Boolean(settings.autoSequentialPrizes);
  const currentPrizeValue = settings.currentPrize || settings.prizeName || '';

  const [isConfirmingRegenerate, setIsConfirmingRegenerate] = useState(false);
  const [isSecondaryToolsOpen, setIsSecondaryToolsOpen] = useState(false);

  const handleCopyCode = async () => {
    if (!cleanCode) return;
    triggerHaptic('light');
    const result = await copy('raffle-code', cleanCode);
    if (result.skipped) return;
    if (result.ok) {
      toast.success(fb.copyCodeSuccess(cleanCode));
    } else {
      toast.error(fb.copyError);
    }
  };

  const handleConfirmRegenerateCode = async () => {
    await runGuarded('regenerate-code', () => {
      triggerHaptic('medium');
      const newCode = generateRaffleCode();
      onUpdateSettings({ raffleCode: newCode });
      setIsConfirmingRegenerate(false);
      toast.success(fb.hashRegeneratedToast(newCode));
    });
  };

  const codeCopied = isCopied('raffle-code');

  return (
    <section
      aria-label={sum.prizeInPlay}
      className="gio-glass-panel-blue rounded-[22px] p-4 sm:p-5 space-y-4 relative overflow-hidden"
    >
      {/* Top Primary Row: Prize in Dispute Hero + Hick's Law Direct Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* Main Focal Anchor: Prize Photo (MaskedRevealImage) + Prominent Editable Prize Headline */}
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenPrizeConfig();
            }}
            aria-label={`${sum.prizePhoto} (${currentPrizeValue || sum.prizeInPlay})`}
            title={sum.changePrize}
            className="group relative w-16 h-16 sm:w-20 sm:h-20 rounded-[18px] bg-[#061026] border border-[#5CA4FF]/45 hover:border-[#7CA0FF] flex items-center justify-center overflow-hidden shrink-0 shadow-[0_0_24px_rgba(8,102,245,0.22)] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
          >
            {settings.prizeImage ? (
              <MaskedRevealImage
                src={settings.prizeImage}
                alt={currentPrizeValue || sum.prizeInPlay}
                containerClassName="w-full h-full"
                className="w-full h-full object-cover group-hover:scale-105 gio-transition"
                referrerPolicy="no-referrer"
                fallback={
                  <div className="flex flex-col items-center justify-center gap-1 text-[#FCD34D]">
                    <Gift className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true" />
                    <span className="text-[9.5px] font-semibold text-[#9FB3D1]">{sum.addPhoto}</span>
                  </div>
                }
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-1 text-[#FCD34D]">
                <Gift className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true" />
                <span className="text-[9.5px] font-semibold text-[#9FB3D1]">{sum.addPhoto}</span>
              </div>
            )}
            <div className="absolute inset-0 bg-[#061026]/65 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 flex items-center justify-center gio-transition">
              <Camera className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
          </button>

          <div className="min-w-0 flex-1 space-y-1.5">
            {/* Clean Unboxed Kicker: Primary Label + Secondary Room Metadata + Protected Raffle Code Controls */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
              <span className="font-bold text-[#35D07F]">{sum.prizeInPlay}</span>
              <span aria-hidden="true" className="text-[#4B6B9E]">·</span>
              <span className="text-[#B7CAE8] font-medium truncate max-w-[200px]">
                {activeRaffle.name || 'Sorteio Principal'}
              </span>

              {cleanCode && (
                <>
                  <span aria-hidden="true" className="text-[#4B6B9E]">·</span>
                  <div
                    role="group"
                    aria-label={fb.raffleCodeLabel}
                    className="inline-flex flex-wrap items-center gap-1"
                  >
                    {/* 1. Primary safe action: Copy Code (never mutates code) */}
                    <button
                      type="button"
                      data-action="copy-raffle-code"
                      onClick={handleCopyCode}
                      aria-label={fb.copyCodeAria(cleanCode)}
                      title={fb.copyCodeAria(cleanCode)}
                      className={`min-h-[44px] px-2.5 py-1.5 font-mono tabular-nums inline-flex items-center gap-1.5 rounded-lg border text-[11px] gio-transition active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] ${
                        codeCopied
                          ? 'bg-[#20C997]/15 border-[#20C997]/45 text-[#20C997]'
                          : 'bg-white/[0.04] hover:bg-white/[0.1] border-white/10 text-[#B7CAE8] hover:text-white'
                      }`}
                    >
                      <span>#{cleanCode}</span>
                      <IconSwap iconKey={codeCopied ? 'copied' : 'copy'}>
                        {codeCopied ? (
                          <Check className="w-3.5 h-3.5 text-[#20C997]" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#00A9FF]" aria-hidden="true" />
                        )}
                      </IconSwap>
                    </button>

                    {/* 2. Separate explicit action: Regenerate Hash (requires 2-step confirmation) */}
                    {!isConfirmingRegenerate ? (
                      <button
                        type="button"
                        data-action="regenerate-raffle-code"
                        onClick={() => {
                          triggerHaptic('light');
                          setIsConfirmingRegenerate(true);
                        }}
                        aria-label={`${sum.generateNewHash}: #${cleanCode}`}
                        title={sum.generateNewHash}
                        className="min-h-[44px] px-2.5 py-1.5 rounded-lg border border-white/10 bg-gio-bg-deep/70 hover:bg-white/[0.08] hover:border-[#8B7CFF]/45 text-[11px] font-semibold text-[#9FB3D1] hover:text-white inline-flex items-center gap-1 gio-transition active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#8B7CFF]" aria-hidden="true" />
                        <span className="hidden sm:inline">{fb.hashRegenerateLabel}</span>
                      </button>
                    ) : (
                      <div
                        role="alertdialog"
                        aria-label={fb.hashRegenerateConfirmTitle}
                        data-confirm-regenerate="true"
                        className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-[11px]"
                      >
                        <span className="inline-flex items-center gap-1 text-amber-200 font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                          <span>{fb.hashRegenerateConfirmTitle}</span>
                        </span>
                        <button
                          type="button"
                          data-action="confirm-regenerate-raffle-code"
                          disabled={isBusy('regenerate-code')}
                          onClick={handleConfirmRegenerateCode}
                          className="min-h-[44px] px-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#050D20] font-bold text-[11px] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                        >
                          {fb.hashRegenerateConfirmBtn}
                        </button>
                        <button
                          type="button"
                          data-action="cancel-regenerate-raffle-code"
                          onClick={() => setIsConfirmingRegenerate(false)}
                          className="min-h-[44px] px-2.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-[#D6E4FA] font-semibold text-[11px] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                        >
                          {fb.hashRegenerateCancelBtn}
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Prominent Inline-Editable Prize Title (Primary Heading) */}
            <div className="flex items-center gap-2 min-w-0">
              <label htmlFor="main-prize-dispute-input" className="sr-only">
                {sum.prizeInPlay}
              </label>
              <input
                id="main-prize-dispute-input"
                type="text"
                value={currentPrizeValue}
                onChange={(e) =>
                  onUpdateSettings({
                    currentPrize: e.target.value,
                    prizeName: e.target.value,
                  })
                }
                placeholder="Digite o prêmio em disputa (ex.: iPhone 16 Pro)"
                className="w-full min-w-0 bg-transparent font-display font-black text-xl sm:text-2xl lg:text-[26px] leading-tight tracking-tight text-white placeholder:text-[#7B92B8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]/65 rounded-md border-b border-transparent hover:border-white/15 focus:border-[#5CA4FF] pb-0.5 gio-transition truncate"
              />
              <Pencil
                className="w-3.5 h-3.5 text-[#7CA0FF]/70 shrink-0 hidden sm:block pointer-events-none"
                aria-hidden="true"
              />
            </div>

            {/* Live Unboxed Tabular Metrics */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#9FB3D1] tabular-nums">
              <span>
                <strong className="text-white font-semibold">
                  {formatNumber(activeRaffle.participants.length)}
                </strong>{' '}
                {activeRaffle.participants.length === 1 ? sum.participantsCount : `${sum.participantsCount}s`}
              </span>
              <span aria-hidden="true" className="text-[#4B6B9E]">·</span>
              <span>
                <strong className="text-[#35D07F] font-semibold">
                  {formatNumber(computed.eligibleTickets.length)}
                </strong>{' '}
                {sum.eligibleTickets}
              </span>
              <span aria-hidden="true" className="text-[#4B6B9E]">·</span>
              <span>
                <strong className="text-[#93C5FD] font-semibold">
                  {formatNumber(settings.rate)}
                </strong>{' '}
                {sum.coinsPerTicket}
              </span>
              <span aria-hidden="true" className="text-[#4B6B9E]">·</span>
              {winners.length > 0 ? (
                <button
                  type="button"
                  onClick={onOpenHistory}
                  className="min-h-[44px] px-1.5 inline-flex items-center text-[#FCD34D] hover:text-white font-semibold underline underline-offset-2 gio-transition cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                >
                  {formatNumber(winners.length)} {sum.winnersCount}
                </button>
              ) : (
                <span>0 {sum.winnersCount}</span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Hick's Law Action Hierarchy — 1 Primary CTA + 1 Contextual Secondary + Grouped Stage Tools Toggle */}
        <div
          data-hick-actions="summary-strip"
          className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0"
        >
          {/* Primary contextual action */}
          <button
            type="button"
            data-action-priority="primary"
            onClick={() => {
              triggerHaptic('light');
              onOpenPrizeConfig();
            }}
            className="col-span-2 sm:col-span-1 flex-1 sm:flex-none min-h-[44px] px-4 rounded-[var(--gio-radius-sm)] bg-[#0866F5] hover:bg-[#0B74FF] border border-[#5CA4FF]/60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-[0_6px_18px_rgba(8,102,245,0.28)] gio-transition cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
          >
            <Camera className="w-3.5 h-3.5 text-white shrink-0" aria-hidden="true" />
            <span>{settings.prizeImage ? sum.changePrize : sum.prizePhoto}</span>
          </button>

          {/* Direct contextual prize queue shortcut */}
          <button
            type="button"
            data-action-priority="secondary"
            onClick={() => {
              triggerHaptic('light');
              onOpenPrizeQueue();
            }}
            className={`min-h-[44px] px-3.5 rounded-[var(--gio-radius-sm)] border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] ${
              isSequentialActive
                ? 'bg-[#20C997]/20 border-[#20C997]/50 text-[#20C997] hover:bg-[#20C997]/35 hover:text-white'
                : 'bg-gio-bg-deep/80 hover:bg-gio-surface-elevated border-gio-border hover:border-gio-border-strong text-[#D6E4FA] hover:text-white'
            }`}
          >
            {isSequentialActive ? (
              <Repeat className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Award className="w-3.5 h-3.5 text-[#FCD34D] shrink-0" aria-hidden="true" />
            )}
            <span>
              {sum.queue}{prizeQueueCount > 0 ? ` (${prizeQueueCount})` : ''}
            </span>
          </button>

          {/* Secondary grouped stage tools toggle (Telão, OBS, Regras) — avoids competing with Sidebar */}
          <button
            type="button"
            data-action="toggle-secondary-tools"
            aria-expanded={isSecondaryToolsOpen}
            aria-controls="summary-strip-secondary-tools"
            onClick={() => {
              triggerHaptic('light');
              setIsSecondaryToolsOpen((prev) => !prev);
            }}
            className={`min-h-[44px] px-3.5 rounded-[var(--gio-radius-sm)] border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] ${
              isSecondaryToolsOpen
                ? 'bg-[#0866F5]/20 border-[#00A9FF]/50 text-white'
                : 'bg-gio-bg-deep/75 hover:bg-gio-surface-elevated border-gio-border hover:border-gio-border-strong text-[#B7CAE8] hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#00A9FF] shrink-0" aria-hidden="true" />
            <span>{isSecondaryToolsOpen ? fb.lessToolsLabel : fb.moreToolsLabel}</span>
            <ChevronDown
              aria-hidden="true"
              className={`w-3.5 h-3.5 text-[#8DA8D6] transition-transform duration-200 ${
                isSecondaryToolsOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Grouped Secondary Shortcuts Panel (Telão, OBS, Regras) — Smooth Disclosure */}
      <CollapsibleSection
        id="summary-strip-secondary-tools"
        isOpen={isSecondaryToolsOpen}
        ariaLabel={fb.moreToolsLabel}
      >
        <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenPresentation();
            }}
            className="min-h-[44px] px-3.5 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep/85 hover:bg-gio-surface-elevated border border-gio-border hover:border-gio-border-strong text-[#D6E4FA] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
          >
            <Tv className="w-3.5 h-3.5 text-[#8B7CFF] shrink-0" aria-hidden="true" />
            <span>{sum.bigScreen}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenObs();
            }}
            className="min-h-[44px] px-3.5 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep/85 hover:bg-gio-surface-elevated border border-gio-border hover:border-gio-border-strong text-[#D6E4FA] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
          >
            <Video className="w-3.5 h-3.5 text-[#20C997] shrink-0" aria-hidden="true" />
            <span>{sum.obs}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenSettings();
            }}
            className="min-h-[44px] px-3.5 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep/85 hover:bg-gio-surface-elevated border border-gio-border hover:border-gio-border-strong text-[#D6E4FA] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
          >
            <Settings className="w-3.5 h-3.5 text-[#9FB3D1] shrink-0" aria-hidden="true" />
            <span>{sum.rules}</span>
          </button>
        </div>
      </CollapsibleSection>

      {/* Subtle Capacity Progress Bar */}
      <div className="flex items-center gap-3 pt-1 border-t border-white/[0.08]">
        <div className="flex-1 h-1.5 rounded-full bg-[#061026] overflow-hidden border border-white/[0.07]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0866F5] via-[#20C997] to-[#35D07F] transition-[width] duration-300 ease-[var(--gio-ease-out)]"
            style={{ width: `${used > 0 ? Math.max(2, progressPct) : 0}%` }}
          />
        </div>
        <span className="text-[11px] font-mono text-[#8DA8D6] tabular-nums whitespace-nowrap shrink-0">
          {formatNumber(used)} / {formatNumber(totalCap)} {sum.ticketsProgress} ({progressPct}%)
        </span>
      </div>
    </section>
  );
});

RaffleSummaryStrip.displayName = 'RaffleSummaryStrip';
