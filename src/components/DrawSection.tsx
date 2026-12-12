import React, { useState, useMemo, useCallback } from 'react';
import {
  Play,
  CheckCircle2,
  Copy,
  Loader2,
  Flame,
  Award,
  BarChart2,
  Image as ImageIcon,
  Disc,
  Ticket,
  Settings,
  FileBadge2,
  ChevronDown,
  Users,
  Repeat,
} from 'lucide-react';
import { TicketDisplay } from './TicketDisplay';
import { FortuneWheel } from './FortuneWheel';
import { SequentialTransitionBanner } from './SequentialTransitionBanner';
import { Card } from './ui';
import { CollapsibleSection, IconSwap, useToast } from './ui/motion';
import {
  RaffleSettings,
  Winner,
  ComputedRaffle,
  SequentialRunContext,
  SequentialTransitionState,
} from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerHaptic } from '../utils/haptics';
import { formatSequentialDelaySeconds } from '../utils/sequentialDraw';
import { useCopyFeedback, useGuardedAction } from '../utils/clipboardFeedback';
import { getStage3Feedback } from '../utils/feedbackI18n';

interface DrawSectionProps {
  computed: ComputedRaffle;
  settings: RaffleSettings;
  winners: Winner[];
  isDrawing: boolean;
  currentDisplayNumber: number | string;
  sequentialContext?: SequentialRunContext | null;
  sequentialTransition?: SequentialTransitionState | null;
  onSkipSequentialDelay?: () => void;
  onCancelSequential?: () => void;
  onDraw: () => void;
  onWheelSpinStart?: () => void;
  onWheelSpinEnd: (winnerTicket: { number: number; participantId: string; name: string }) => void;
  onUpdateSettings: (patch: Partial<RaffleSettings>) => void;
  onOpenBattleRoyale: () => void;
  onOpenVictoryCard: (winner: Winner) => void;
  onOpenCertificate?: (winner: Winner) => void;
  onOpenMonteCarlo: () => void;
  onOpenPrizeQueue: () => void;
  onOpenSettings: () => void;
  onGoToParticipants?: () => void;
}

const NOOP = () => {};

export const DrawSection: React.FC<DrawSectionProps> = React.memo(({
  computed,
  settings,
  winners,
  isDrawing,
  currentDisplayNumber,
  sequentialContext,
  sequentialTransition,
  onSkipSequentialDelay,
  onCancelSequential,
  onDraw,
  onWheelSpinStart,
  onWheelSpinEnd,
  onUpdateSettings,
  onOpenBattleRoyale,
  onOpenVictoryCard,
  onOpenCertificate,
  onOpenMonteCarlo,
  onOpenPrizeQueue,
  onOpenSettings,
  onGoToParticipants,
}) => {
  const { t, locale } = useLanguage();
  const fb = getStage3Feedback(locale);
  const toast = useToast();
  const { isCopied, copy } = useCopyFeedback(2000);
  const { runGuarded } = useGuardedAction(350);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);

  const latestWinner = winners.length > 0 ? winners[0] : null;
  const eligibleCount = computed.eligibleTickets.length;
  const isCountingDownNextPrize =
    settings.drawMode === 'drum' && sequentialTransition?.status === 'countdown';
  const canDraw = eligibleCount > 0 && !isDrawing && !isCountingDownNextPrize;
  const currentPrizeName = settings.prizeName || settings.currentPrize || t.overlay.officialPrizeFallback;
  const prizeQueueCount = settings.prizes?.length ?? 0;
  const isSequentialActive = settings.drawMode === 'drum' && Boolean(settings.autoSequentialPrizes);

  const sequentialDelayLabel = useMemo(
    () => formatSequentialDelaySeconds(settings.sequentialPrizeDelayMs || 2500),
    [settings.sequentialPrizeDelayMs]
  );

  const optionsSummary = useMemo(() => {
    const parts: string[] = [];
    if (settings.exclude) parts.push('Sem repetição');
    if (isSequentialActive) parts.push(`Sequencial ${sequentialDelayLabel}`);
    if (settings.clearParticipantsOnFinish) parts.push('Limpar ao finalizar');
    return parts.length > 0 ? parts.join(' · ') : 'Configuração padrão';
  }, [settings.exclude, isSequentialActive, sequentialDelayLabel, settings.clearParticipantsOnFinish]);

  const handleCopyWinner = useCallback(
    async (winner: Winner) => {
      triggerHaptic('light');
      const text = `GIO DA SORTE: ${winner.name} · ${t.overlay.ticketLabel} #${winner.number} (${
        winner.prize || currentPrizeName
      })`;
      const result = await copy(winner.id, text);
      if (result.skipped) return;
      if (result.ok) {
        toast.success(fb.copyTicketSuccess(winner.name, winner.number));
      } else {
        toast.error(fb.copyError);
      }
    },
    [t.overlay.ticketLabel, currentPrizeName, copy, toast, fb]
  );

  const handleSelectDrum = useCallback(() => {
    if (settings.drawMode === 'drum') return;
    triggerHaptic('light');
    onUpdateSettings({ drawMode: 'drum' });
    toast.info(fb.drawModeChanged(t.draw.blueTicket));
  }, [settings.drawMode, onUpdateSettings, toast, fb, t.draw.blueTicket]);

  const handleSelectWheel = useCallback(() => {
    if (settings.drawMode === 'wheel') return;
    triggerHaptic('light');
    onUpdateSettings({ drawMode: 'wheel' });
    toast.info(fb.drawModeChanged(t.draw.fortuneWheel));
  }, [settings.drawMode, onUpdateSettings, toast, fb, t.draw.fortuneWheel]);

  const handleOpenElimination = useCallback(() => {
    triggerHaptic('light');
    onOpenBattleRoyale();
  }, [onOpenBattleRoyale]);

  const handleTriggerDraw = useCallback(() => {
    void runGuarded('trigger-draw', () => {
      triggerHaptic('medium');
      onDraw();
    });
  }, [onDraw, runGuarded]);

  const handleToggleOptions = useCallback(() => {
    setIsOptionsOpen((prev) => !prev);
  }, []);

  return (
    <div className="space-y-4 [contain:layout_style]">
      {/* Main Unified Draw Stage Card */}
      <Card variant="default" padding="md" className="space-y-4">
        {/* Clean Draw Mode Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Modo de sorteio"
            className="flex-1 sm:flex-none grid grid-cols-2 sm:inline-flex items-center gap-0.5 p-0.5 bg-[#061026]/90 border border-[#3461B8]/40 rounded-[var(--gio-radius-md)] text-xs font-semibold"
          >
            <button
              type="button"
              role="tab"
              aria-selected={settings.drawMode === 'drum'}
              onClick={handleSelectDrum}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 px-3.5 rounded-[calc(var(--gio-radius-md)-2px)] min-w-0 gio-transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] ${
                settings.drawMode === 'drum'
                  ? 'bg-[#0866F5] text-white font-bold shadow-sm'
                  : 'text-[#9FB3D1] hover:text-white'
              }`}
            >
              <Ticket className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.draw.blueTicket}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={settings.drawMode === 'wheel'}
              onClick={handleSelectWheel}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 px-3.5 rounded-[calc(var(--gio-radius-md)-2px)] min-w-0 gio-transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] ${
                settings.drawMode === 'wheel'
                  ? 'bg-[#0866F5] text-white font-bold shadow-sm'
                  : 'text-[#9FB3D1] hover:text-white'
              }`}
            >
              <Disc className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.draw.fortuneWheel}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleOpenElimination}
            className="min-h-[44px] flex items-center gap-1.5 px-4 text-xs font-semibold text-[#D6E4FA] hover:text-white bg-gio-bg-deep hover:bg-gio-surface-elevated border border-gio-border hover:border-[#FCD34D]/50 rounded-[var(--gio-radius-md)] whitespace-nowrap gio-transition active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
          >
            <Flame className="w-3.5 h-3.5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <span>{t.draw.elimination}</span>
          </button>
        </div>

        {/* Focal Visual Stage (Classic Official Blue Ticket or 60fps Fortune Wheel) */}
        {settings.drawMode === 'wheel' ? (
          <FortuneWheel
            computed={computed}
            settings={settings}
            isDrawing={isDrawing}
            onSpinStart={onWheelSpinStart || NOOP}
            onSpinEnd={onWheelSpinEnd}
            latestWinner={latestWinner}
          />
        ) : (
          <TicketDisplay
            currentNumber={currentDisplayNumber}
            isDrawing={isDrawing}
            latestWinner={latestWinner}
            currentPrize={currentPrizeName}
            prizeImage={settings.prizeImage}
            eligibleCount={eligibleCount}
            totalCapacity={settings.total}
            sequentialContext={sequentialContext}
          />
        )}

        {/* Inline Sequential Transition Banner (Live Countdown or Completion Feedback) */}
        {settings.drawMode === 'drum' && sequentialTransition && !isDrawing && (
          <SequentialTransitionBanner
            variant="stage"
            transition={sequentialTransition}
            onSkipDelay={onSkipSequentialDelay || NOOP}
            onCancel={onCancelSequential || NOOP}
          />
        )}

        {/* Primary Draw CTA (The Single Dominant Action on Screen) */}
        {settings.drawMode === 'drum' && !isCountingDownNextPrize && (
          <div className="space-y-2.5">
            {eligibleCount === 0 && onGoToParticipants ? (
              <button
                type="button"
                onClick={onGoToParticipants}
                className="w-full min-h-[50px] py-3 px-5 rounded-full bg-[#0866F5]/20 hover:bg-[#0866F5]/35 border border-[#5CA4FF]/50 text-white font-display font-bold text-sm sm:text-base flex items-center justify-center gap-2 gio-transition cursor-pointer"
              >
                <Users className="w-4 h-4 text-[#7CA0FF]" aria-hidden="true" />
                <span>Adicionar participantes para sortear</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!canDraw}
                onClick={handleTriggerDraw}
                className={`w-full min-h-[54px] py-3.5 px-6 rounded-full font-display font-extrabold text-lg sm:text-xl tracking-wide flex items-center justify-center gap-2.5 gio-transition active:scale-[0.98] ${
                  canDraw
                    ? 'gio-btn-emerald-cta text-white cursor-pointer'
                    : 'bg-[var(--gio-disabled-bg)] text-[var(--gio-disabled-text)] border border-[var(--gio-disabled-border)] cursor-not-allowed opacity-80'
                }`}
              >
                {isDrawing ? (
                  <>
                    <Loader2
                      className="w-5 h-5 animate-spin text-white"
                      data-functional-spinner="true"
                      aria-hidden="true"
                    />
                    <span>{t.draw.drawingNumber}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 fill-white" aria-hidden="true" />
                    <span>{t.draw.drawNow}</span>
                  </>
                )}
              </button>
            )}

            {isSequentialActive && (
              <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-xs text-[#35D07F]">
                <Repeat className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {prizeQueueCount > 0 ? (
                  <span className="tabular-nums">
                    Sequencial automático ativo · {prizeQueueCount}{' '}
                    {prizeQueueCount === 1 ? 'prêmio' : 'prêmios'} na fila · atraso de{' '}
                    {sequentialDelayLabel}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenPrizeQueue}
                    className="text-[#FCD34D] hover:text-white underline underline-offset-2 font-medium cursor-pointer"
                  >
                    Sequencial ativo — adicione prêmios na Fila para sortear em sequência
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Latest Winner Quick Proof Actions (Adjacent to the Winning Stage) */}
        {latestWinner && !isDrawing && (
          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 text-xs text-[#9FB3D1]">
              <span className="text-white font-semibold truncate">{latestWinner.name}</span>
              <span aria-hidden="true" className="mx-1.5 text-[#4B6B9E]">·</span>
              <span className="font-mono text-[#7CA0FF] tabular-nums">#{latestWinner.number}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onOpenCertificate && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onOpenCertificate(latestWinner);
                  }}
                  className="min-h-[44px] px-3.5 rounded-[var(--gio-radius-sm)] gio-gradient-success border border-[#20C997]/45 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap gio-transition active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                >
                  <FileBadge2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Certificado PDF</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onOpenVictoryCard(latestWinner);
                }}
                className="min-h-[44px] px-3.5 rounded-[var(--gio-radius-sm)] bg-[#0866F5] hover:bg-[#0131CD] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap gio-transition active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
              >
                <ImageIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Cartão VIP</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopyWinner(latestWinner)}
                title={t.common.copy}
                aria-label={`${t.common.copy}: ${latestWinner.name}`}
                className="min-w-[44px] min-h-[44px] px-2.5 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep hover:bg-gio-surface-elevated border border-gio-border text-gio-text-secondary hover:text-white inline-flex items-center justify-center gio-transition active:scale-[0.95] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
              >
                <IconSwap iconKey={isCopied(latestWinner.id) ? 'copied' : 'copy'}>
                  {isCopied(latestWinner.id) ? (
                    <CheckCircle2 className="w-4 h-4 text-[#20C997]" aria-hidden="true" />
                  ) : (
                    <Copy className="w-4 h-4" aria-hidden="true" />
                  )}
                </IconSwap>
              </button>
            </div>
          </div>
        )}

        {/* Collapsible Quick Draw Options (Smooth CollapsibleSection Disclosure) */}
        <div className="pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={handleToggleOptions}
            aria-expanded={isOptionsOpen}
            aria-controls="draw-quick-options-panel"
            className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left text-xs gio-transition cursor-pointer group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
          >
            <span className="font-semibold text-[#D6E4FA] group-hover:text-white flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5 text-[#00A9FF] shrink-0" aria-hidden="true" />
              <span>Opções rápidas do sorteio</span>
            </span>
            <span className="flex items-center gap-1.5 min-w-0 text-[11px] text-[#8DA8D6]">
              <span className="truncate hidden sm:inline">{optionsSummary}</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                  isOptionsOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </span>
          </button>

          <CollapsibleSection
            id="draw-quick-options-panel"
            isOpen={isOptionsOpen}
            ariaLabel="Opções rápidas do sorteio"
          >
            <div className="mt-3 pt-3 border-t border-white/[0.07] space-y-2.5 text-xs">
              <label
                htmlFor="draw-exclude-winners"
                className="flex items-center gap-2.5 cursor-pointer text-gio-text-primary select-none min-h-[44px]"
              >
                <input
                  id="draw-exclude-winners"
                  type="checkbox"
                  checked={settings.exclude}
                  onChange={(e) => {
                    onUpdateSettings({ exclude: e.target.checked });
                    toast.info(fb.optionToggled(t.draw.excludeWinnersLabel, e.target.checked));
                  }}
                  className="w-4 h-4 rounded bg-gio-bg-deep border-gio-border accent-[var(--gio-primary)] focus:ring-gio-primary shrink-0"
                />
                <span className="font-medium">{t.draw.excludeWinnersLabel}</span>
              </label>

              <label
                htmlFor="draw-clear-participants-on-finish"
                className="flex items-start gap-2.5 cursor-pointer text-gio-text-primary select-none min-h-[44px] py-1"
              >
                <input
                  id="draw-clear-participants-on-finish"
                  type="checkbox"
                  checked={Boolean(settings.clearParticipantsOnFinish)}
                  onChange={(e) => {
                    onUpdateSettings({ clearParticipantsOnFinish: e.target.checked });
                    toast.info(fb.optionToggled(t.draw.clearParticipantsOnFinishLabel, e.target.checked));
                  }}
                  className="mt-0.5 w-4 h-4 rounded bg-gio-bg-deep border-gio-border accent-[var(--gio-primary)] focus:ring-gio-primary shrink-0"
                />
                <span className="leading-snug">
                  <span className="font-medium block">{t.draw.clearParticipantsOnFinishLabel}</span>
                  <span className="text-[11px] text-gio-text-muted block mt-0.5">
                    {t.draw.clearParticipantsOnFinishHint}
                  </span>
                </span>
              </label>

              {settings.drawMode === 'drum' && (
                <div className="space-y-2">
                  <label
                    htmlFor="draw-auto-sequential"
                    className="flex items-start gap-2.5 cursor-pointer text-gio-text-primary select-none min-h-[44px] py-1"
                  >
                    <input
                      id="draw-auto-sequential"
                      type="checkbox"
                      checked={Boolean(settings.autoSequentialPrizes)}
                      onChange={(e) => {
                        onUpdateSettings({ autoSequentialPrizes: e.target.checked });
                        toast.info(fb.optionToggled('Sorteio sequencial automático', e.target.checked));
                      }}
                      className="mt-0.5 w-4 h-4 rounded bg-gio-bg-deep border-gio-border accent-[var(--gio-primary)] focus:ring-gio-primary shrink-0"
                    />
                    <span className="leading-snug">
                      <span className="font-medium block">
                        Sortear prêmios da fila em sequência automática
                      </span>
                      <span className="text-[11px] text-gio-text-muted block mt-0.5">
                        Após sortear o 1º prêmio no Globo, inicia o próximo automaticamente.
                      </span>
                    </span>
                  </label>

                  {settings.autoSequentialPrizes && (
                    <div className="pl-6 flex items-center gap-2">
                      <label
                        htmlFor="draw-sequential-delay"
                        className="text-[11px] text-[#9FB3D1] whitespace-nowrap"
                      >
                        Intervalo entre prêmios:
                      </label>
                      <select
                        id="draw-sequential-delay"
                        value={settings.sequentialPrizeDelayMs || 2500}
                        onChange={(e) => {
                          const ms = Number(e.target.value);
                          onUpdateSettings({ sequentialPrizeDelayMs: ms });
                          toast.info(fb.settingsUpdated(`intervalo ${formatSequentialDelaySeconds(ms)}`));
                        }}
                        className="min-h-[44px] px-3 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep border border-gio-border text-xs text-white font-mono tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] focus:border-gio-primary"
                      >
                        <option value={1500}>1,5s</option>
                        <option value={2500}>2,5s</option>
                        <option value={4000}>4,0s</option>
                        <option value={6000}>6,0s</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              {/* Secondary Tools Row */}
              <div className="pt-2.5 border-t border-white/[0.07] flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenPrizeQueue}
                  className="min-h-[44px] px-3.5 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep hover:bg-gio-surface-elevated border border-gio-border text-xs font-semibold text-[#D6E4FA] hover:text-white inline-flex items-center gap-1.5 gio-transition active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                >
                  <Award className="w-3.5 h-3.5 text-[#FCD34D] shrink-0" aria-hidden="true" />
                  <span>{t.draw.prizePodiumBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenMonteCarlo}
                  className="min-h-[44px] px-3.5 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep hover:bg-gio-surface-elevated border border-gio-border text-xs font-semibold text-[#D6E4FA] hover:text-white inline-flex items-center gap-1.5 gio-transition active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                >
                  <BarChart2 className="w-3.5 h-3.5 text-[#20C997] shrink-0" aria-hidden="true" />
                  <span>{t.draw.auditBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="min-h-[44px] px-3.5 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep hover:bg-gio-surface-elevated border border-gio-border text-xs font-semibold text-[#D6E4FA] hover:text-white inline-flex items-center gap-1.5 gio-transition active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                >
                  <Settings className="w-3.5 h-3.5 text-[#00A9FF] shrink-0" aria-hidden="true" />
                  <span>{t.draw.rulesAndBackup}</span>
                </button>
              </div>
            </div>
          </CollapsibleSection>
        </div>
      </Card>
    </div>
  );
});

DrawSection.displayName = 'DrawSection';
