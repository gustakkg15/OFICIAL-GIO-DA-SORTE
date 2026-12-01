import React, { useEffect, useState } from 'react';
import {
  Tv,
  Video,
  Award,
  Settings,
  Repeat,
  Gift,
  Camera,
  Pencil,
} from 'lucide-react';
import type { ComputedRaffle, RaffleSettings, RaffleWorkspace, Winner } from '../types';
import { triggerHaptic } from '../utils/haptics';
import { generateRaffleCode } from '../utils/raffle';
import { useLanguage } from '../i18n/LanguageContext';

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
  const { t, formatNumber } = useLanguage();
  const sum = t.summaryStrip;
  const used = computed.usedCount;
  const totalCap = Math.max(1, settings.total || 1000);
  const progressPct = Math.min(100, Math.round((used / totalCap) * 100));
  const cleanCode = settings.raffleCode?.trim();
  const prizeQueueCount = settings.prizes?.length ?? 0;
  const isSequentialActive = settings.drawMode === 'drum' && Boolean(settings.autoSequentialPrizes);
  const currentPrizeValue = settings.currentPrize || settings.prizeName || '';
  const [prizeImgFailed, setPrizeImgFailed] = useState(false);

  useEffect(() => {
    setPrizeImgFailed(false);
  }, [settings.prizeImage]);

  return (
    <section
      aria-label={sum.prizeInPlay}
      className="gio-glass-panel-blue rounded-[22px] p-4 sm:p-5 space-y-4 relative overflow-hidden"
    >
      {/* Top Primary Row: Prize in Dispute Hero + Direct Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* Main Focal Anchor: Prize Photo + Prominent Editable Prize Headline */}
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenPrizeConfig();
            }}
            aria-label={`${sum.prizePhoto} (${currentPrizeValue || sum.prizeInPlay})`}
            title={sum.changePrize}
            className="group relative w-16 h-16 sm:w-20 sm:h-20 rounded-[18px] bg-[#061026] border border-[#5CA4FF]/45 hover:border-[#7CA0FF] flex items-center justify-center overflow-hidden shrink-0 shadow-[0_0_24px_rgba(8,102,245,0.22)] gio-transition cursor-pointer"
          >
            {settings.prizeImage && !prizeImgFailed ? (
              <img
                src={settings.prizeImage}
                alt={currentPrizeValue || sum.prizeInPlay}
                referrerPolicy="no-referrer"
                onError={() => setPrizeImgFailed(true)}
                className="w-full h-full object-cover group-hover:scale-105 gio-transition"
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
            {/* Clean Unboxed Kicker: Primary Label + Secondary Room Metadata */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <span className="font-bold text-[#35D07F]">{sum.prizeInPlay}</span>
              <span aria-hidden="true" className="text-[#4B6B9E]">·</span>
              <span className="text-[#B7CAE8] font-medium truncate max-w-[200px]">
                {activeRaffle.name || 'Sorteio Principal'}
              </span>
              {cleanCode && (
                <>
                  <span aria-hidden="true" className="text-[#4B6B9E]">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      const newCode = generateRaffleCode();
                      onUpdateSettings({ raffleCode: newCode });
                    }}
                    title="Clique para gerar um novo Código Único de Consulta (Hash de Auditoria)"
                    className="font-mono text-[#8DA8D6] hover:text-white bg-white/[0.04] hover:bg-white/[0.1] px-1.5 py-0.5 rounded border border-white/10 tabular-nums inline-flex items-center gap-1 cursor-pointer transition text-[11px]"
                  >
                    <span>#{cleanCode}</span>
                    <span className="text-[9px] text-[#38BDF8] uppercase font-bold">{sum.generateNewHash}</span>
                  </button>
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
                  className="text-[#FCD34D] hover:text-white font-semibold underline underline-offset-2 gio-transition cursor-pointer"
                >
                  {formatNumber(winners.length)} {sum.winnersCount}
                </button>
              ) : (
                <span>0 {sum.winnersCount}</span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Single-Row Direct Prize & Stage Actions */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenPrizeConfig();
            }}
            className="min-h-[40px] px-3.5 rounded-[var(--gio-radius-sm)] bg-[#0866F5]/25 hover:bg-[#0866F5]/45 border border-[#5CA4FF]/50 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer active:scale-[0.97]"
          >
            <Camera className="w-3.5 h-3.5 text-[#93C5FD] shrink-0" aria-hidden="true" />
            <span>{settings.prizeImage ? sum.changePrize : sum.prizePhoto}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenPrizeQueue();
            }}
            className={`min-h-[40px] px-3 rounded-[var(--gio-radius-sm)] border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer active:scale-[0.97] ${
              isSequentialActive
                ? 'bg-[#018D3E]/20 border-[#35D07F]/50 text-[#35D07F] hover:bg-[#018D3E]/35 hover:text-white'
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

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenPresentation();
            }}
            className="min-h-[40px] px-3 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep/80 hover:bg-gio-surface-elevated border border-gio-border hover:border-gio-border-strong text-[#D6E4FA] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer active:scale-[0.97]"
          >
            <Tv className="w-3.5 h-3.5 text-[#7CA0FF] shrink-0" aria-hidden="true" />
            <span>{sum.bigScreen}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenObs();
            }}
            className="min-h-[40px] px-3 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep/80 hover:bg-gio-surface-elevated border border-gio-border hover:border-gio-border-strong text-[#D6E4FA] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer active:scale-[0.97]"
          >
            <Video className="w-3.5 h-3.5 text-[#35D07F] shrink-0" aria-hidden="true" />
            <span>{sum.obs}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenSettings();
            }}
            className="min-h-[40px] px-3 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep/80 hover:bg-gio-surface-elevated border border-gio-border hover:border-gio-border-strong text-[#D6E4FA] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer active:scale-[0.97]"
          >
            <Settings className="w-3.5 h-3.5 text-[#9FB3D1] shrink-0" aria-hidden="true" />
            <span>{sum.rules}</span>
          </button>
        </div>
      </div>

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
