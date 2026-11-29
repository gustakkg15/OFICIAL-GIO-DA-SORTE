import React, { useEffect, useState } from 'react';
import {
  Play,
  Radio,
  Crown,
  User as UserIcon,
  ArrowRight,
  Eye,
  Copy,
  SlidersHorizontal,
  Trophy,
  Ticket,
  Users,
  Calendar,
  Gift,
  Sparkles,
  Tv,
  FileBadge2,
} from 'lucide-react';
import type { ComputedRaffle, RaffleSettings, RaffleWorkspace, Winner } from '../../types';
import { computeRaffle } from '../../utils/raffle';
import { triggerHaptic } from '../../utils/haptics';
import giftBoxImg from '../../assets/images/gio_live_giftbox_1795196194532.jpg';

export interface LiveRaffleSpotlightCardProps {
  activeRaffle: RaffleWorkspace;
  computed: ComputedRaffle;
  settings: RaffleSettings;
  winners: Winner[];
  isDrawing: boolean;
  onDraw: () => void;
  onOpenPresentation: () => void;
  variant?: 'desktop' | 'tablet';
}

/**
 * "Sorteio em Andamento" Live Spotlight Card
 * Reproduces Image 2 (vertical right column on Desktop) & Image 3 (horizontal card on Tablet)
 * with 3D gift box, glowing progress bar, real capacity metrics, and luminous emerald CTA.
 */
export const LiveRaffleSpotlightCard: React.FC<LiveRaffleSpotlightCardProps> = React.memo(({
  activeRaffle,
  computed,
  settings,
  winners,
  isDrawing,
  onDraw,
  onOpenPresentation,
  variant = 'desktop',
}) => {
  const [giftFailed, setGiftFailed] = useState(false);

  useEffect(() => {
    setGiftFailed(false);
  }, [settings.prizeImage]);

  const used = computed.usedCount;
  const totalCap = Math.max(1, settings.total || 1000);
  const progressPct = Math.min(100, Math.round((used / totalCap) * 100));
  const prizeLabel = settings.currentPrize || settings.prizeName || '1º Prêmio Oficial';
  const canDraw = computed.eligibleTickets.length > 0 && !isDrawing;
  const prizeThumb = !giftFailed ? settings.prizeImage || giftBoxImg : '';

  return (
    <section
      aria-label="Sorteio em Andamento"
      className="gio-glass-panel-blue rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 h-full relative overflow-hidden"
    >
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Radio className="w-4 h-4 text-[#35D07F] shrink-0" aria-hidden="true" />
          <h3 className="font-display font-bold text-[15px] sm:text-base text-white truncate">
            Sorteio em Andamento
          </h3>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#E11D48] to-[#F43F5E] text-white text-[10px] font-extrabold tracking-wider uppercase shadow-[0_0_14px_rgba(244,63,94,0.55)] shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-white" aria-hidden="true" />
          <span>AO VIVO</span>
        </span>
      </div>

      {/* Inner Luminous Preview Card */}
      <div
        className={[
          'rounded-[18px] bg-[#091738]/85 border border-[#3B7CEB]/40 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] min-w-0',
          variant === 'tablet'
            ? 'grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-center'
            : 'space-y-3.5',
        ].join(' ')}
      >
        <div
          className={[
            'flex items-center gap-3 min-w-0',
            variant === 'tablet' ? 'lg:col-span-7' : '',
          ].join(' ')}
        >
          <div className="w-14 h-14 rounded-2xl bg-[#0D1E44] border border-[#F5B942]/35 overflow-hidden shrink-0 flex items-center justify-center shadow-[0_0_18px_rgba(245,185,66,0.18)]">
            {prizeThumb ? (
              <img
                src={prizeThumb}
                alt={prizeLabel}
                referrerPolicy="no-referrer"
                onError={() => setGiftFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <Gift className="w-7 h-7 text-[#FCD34D]" aria-hidden="true" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div
              title={activeRaffle.name || 'Sorteio Principal'}
              className="font-display font-bold text-[15px] text-white truncate"
            >
              {activeRaffle.name || 'Sorteio Principal'}
            </div>
            <div className="text-xs text-[#9FB3D1] truncate mt-0.5 tabular-nums">
              {prizeLabel} · {activeRaffle.participants.length.toLocaleString('pt-BR')}{' '}
              {activeRaffle.participants.length === 1 ? 'Participante' : 'Participantes'}
            </div>

            {variant === 'tablet' && (
              <div className="mt-2.5 space-y-1">
                <div className="h-2 rounded-full bg-[#061026] overflow-hidden border border-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#35D07F] via-[#20C997] to-[#00C2FF] shadow-[0_0_12px_rgba(32,201,151,0.6)] transition-[width] duration-300 ease-[var(--gio-ease-out)]"
                    style={{ width: `${Math.max(4, progressPct)}%` }}
                  />
                </div>
                <div className="text-[11px] font-mono text-[#B7CAE8] tabular-nums text-right truncate">
                  {used.toLocaleString('pt-BR')} / {totalCap.toLocaleString('pt-BR')} bilhetes
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Real Operational Metrics Box */}
        <div
          className={[
            'min-w-0',
            variant === 'tablet'
              ? 'lg:col-span-5 lg:border-l lg:border-white/10 lg:pl-3.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-white/10'
              : 'pt-2 border-t border-white/10',
          ].join(' ')}
        >
          {variant === 'desktop' && (
            <div className="mb-3 space-y-1.5">
              <div className="h-2 rounded-full bg-[#061026] overflow-hidden border border-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#35D07F] via-[#20C997] to-[#00C2FF] shadow-[0_0_12px_rgba(32,201,151,0.6)] transition-[width] duration-300 ease-[var(--gio-ease-out)]"
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                />
              </div>
              <div className="text-[11px] font-mono text-[#B7CAE8] tabular-nums text-right truncate">
                {used.toLocaleString('pt-BR')} / {totalCap.toLocaleString('pt-BR')} bilhetes
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center">
            <div className="min-w-0 rounded-xl bg-[#061026]/75 border border-white/10 py-1.5 px-1">
              <div className="font-mono font-black text-xs sm:text-sm text-white tabular-nums truncate">
                {computed.eligibleTickets.length.toLocaleString('pt-BR')}
              </div>
              <div className="text-[9px] sm:text-[9.5px] text-[#8DA8D6] leading-tight truncate mt-0.5">
                elegíveis
              </div>
            </div>
            <div className="min-w-0 rounded-xl bg-[#061026]/75 border border-white/10 py-1.5 px-1">
              <div className="font-mono font-black text-xs sm:text-sm text-[#7CA0FF] tabular-nums truncate">
                {settings.rate.toLocaleString('pt-BR')}
              </div>
              <div className="text-[9px] sm:text-[9.5px] text-[#8DA8D6] leading-tight truncate mt-0.5">
                m/bilhete
              </div>
            </div>
            <div className="min-w-0 rounded-xl bg-[#061026]/75 border border-white/10 py-1.5 px-1">
              <div className="font-mono font-black text-xs sm:text-sm text-[#35D07F] tabular-nums truncate">
                {winners.length.toLocaleString('pt-BR')}
              </div>
              <div className="text-[9px] sm:text-[9.5px] text-[#8DA8D6] leading-tight truncate mt-0.5">
                sorteados
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Luminous Emerald Action Row */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!canDraw}
          onClick={() => {
            triggerHaptic('medium');
            onDraw();
          }}
          className={[
            'flex-1 min-h-[44px] px-4 rounded-full font-display font-bold text-sm inline-flex items-center justify-center gap-2 gio-transition active:scale-[0.98]',
            canDraw
              ? 'gio-btn-emerald-cta text-white cursor-pointer'
              : 'bg-[#12213D] text-[#6C82A6] border border-white/10 cursor-not-allowed',
          ].join(' ')}
        >
          {isDrawing ? (
            <>
              <Sparkles className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Sorteando...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-white" aria-hidden="true" />
              <span>Sortear Agora</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onOpenPresentation();
          }}
          title="Acompanhar no Modo Telão"
          aria-label="Abrir Modo Telão"
          className="min-w-[44px] min-h-[44px] px-3 rounded-full bg-[#0E2046] hover:bg-[#173063] border border-[#3B7CEB]/45 text-[#93C5FD] hover:text-white active:scale-[0.96] inline-flex items-center justify-center gap-1.5 text-xs font-bold gio-transition cursor-pointer shrink-0"
        >
          <Tv className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">Telão</span>
        </button>
      </div>
    </section>
  );
});
LiveRaffleSpotlightCard.displayName = 'LiveRaffleSpotlightCard';

export interface LatestWinnerCardProps {
  latestWinner: Winner | null;
  activeRaffleName: string;
  onViewResult: () => void;
  onOpenCertificate?: (winner: Winner) => void;
}

/**
 * "Último Ganhador" Luminous Glass Card (Images 2 & 3)
 */
export const LatestWinnerCard: React.FC<LatestWinnerCardProps> = React.memo(({
  latestWinner,
  activeRaffleName,
  onViewResult,
  onOpenCertificate,
}) => {
  return (
    <section
      aria-label="Último Ganhador"
      className="gio-glass-panel-violet rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-3.5 h-full relative overflow-hidden"
    >
      {/* Decorative subtle golden confetti ribbons matching Images 2 & 3 */}
      <div aria-hidden="true" className="pointer-events-none absolute top-4 right-5 w-3 h-1.5 rotate-45 rounded-xs bg-[#FCD34D] opacity-80" />
      <div aria-hidden="true" className="pointer-events-none absolute top-14 right-3 w-2.5 h-1.5 -rotate-30 rounded-xs bg-[#F5B942] opacity-75" />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-14 left-4 w-2 h-1 rotate-12 rounded-xs bg-[#FCD34D] opacity-60" />

      {/* Header */}
      <div className="flex items-center gap-2 relative z-10">
        <div className="w-7 h-7 rounded-full bg-[#F5B942]/18 border border-[#F5B942]/50 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(245,185,66,0.3)]">
          <Crown className="w-3.5 h-3.5 text-[#FCD34D]" aria-hidden="true" />
        </div>
        <h3 className="font-display font-bold text-[15px] sm:text-base text-white truncate">
          Último Ganhador
        </h3>
      </div>

      {/* Winner Info */}
      <div className="flex items-center gap-3 relative z-10 py-1">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#0866F5]/45 to-[#0131CD]/80 border-2 border-[#60A5FA]/70 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(8,102,245,0.45)]">
          {latestWinner ? (
            <span className="font-display font-black text-base text-white">
              {latestWinner.name.charAt(0).toUpperCase()}
            </span>
          ) : (
            <UserIcon className="w-5 h-5 text-[#93C5FD]" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div
            title={latestWinner?.name}
            className="font-display font-bold text-[17px] text-white truncate"
          >
            {latestWinner ? latestWinner.name : 'Aguardando sorteio'}
          </div>
          <div className="text-xs text-[#9FB3D1] truncate mt-0.5 tabular-nums">
            {latestWinner
              ? `Bilhete #${latestWinner.number} · ${latestWinner.prize || activeRaffleName}`
              : 'Execute um sorteio para revelar o vencedor'}
          </div>
        </div>
      </div>

      {/* Primary Official Certificate PDF + Secondary Result CTA */}
      <div className="relative z-10 flex flex-col gap-2">
        {latestWinner && onOpenCertificate && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenCertificate(latestWinner);
            }}
            className="w-full min-h-[44px] px-4 rounded-full gio-gradient-success border border-[#35D07F]/55 text-white text-xs sm:text-[13px] font-extrabold active:scale-[0.97] inline-flex items-center justify-center gap-2 gio-transition cursor-pointer shadow-[0_8px_20px_rgba(1,141,62,0.34)]"
          >
            <FileBadge2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Certificado Oficial PDF</span>
          </button>
        )}
        <button
          type="button"
          onClick={onViewResult}
          className="w-full min-h-[42px] px-4 rounded-full bg-gradient-to-r from-[#0B1D44]/90 via-[#10285C]/90 to-[#0B1D44]/90 hover:from-[#122D66] hover:to-[#122D66] border border-[#5CA4FF]/55 text-white text-xs sm:text-[13px] font-bold active:scale-[0.97] inline-flex items-center justify-center gap-2 gio-transition cursor-pointer shadow-[0_0_16px_rgba(8,102,245,0.25)]"
        >
          <span>{latestWinner ? 'Ver Card / Resultado' : 'Abrir Histórico'}</span>
          <ArrowRight className="w-4 h-4 text-[#7CA0FF]" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
});
LatestWinnerCard.displayName = 'LatestWinnerCard';

export interface RecentRafflesTableProps {
  raffles: RaffleWorkspace[];
  summariesById?: Record<string, ComputedRaffle>;
  activeRaffleId: string;
  onSelectRaffle: (id: string) => void;
  onDuplicateRaffle: (id: string) => void;
  onEditRaffle: (raffle: RaffleWorkspace) => void;
  onViewAll: () => void;
}

/**
 * "Sorteios Recentes" Luminous Glass Table (Images 2 & 3)
 * Lists all real user raffle rooms with real status, participants, tickets, date, and interactive actions.
 */
export const RecentRafflesTable: React.FC<RecentRafflesTableProps> = React.memo(({
  raffles,
  summariesById,
  activeRaffleId,
  onSelectRaffle,
  onDuplicateRaffle,
  onEditRaffle,
  onViewAll,
}) => {
  return (
    <section
      aria-label="Sorteios Recentes"
      className="gio-glass-panel rounded-[22px] p-4 sm:p-5 overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <h3 className="font-display font-bold text-[15px] sm:text-base text-white">
          Sorteios Recentes
        </h3>
        <button
          type="button"
          onClick={onViewAll}
          className="min-h-[36px] px-2 text-xs font-bold text-[#7CA0FF] hover:text-white active:scale-[0.97] inline-flex items-center gap-1 gio-transition cursor-pointer"
        >
          <span>Ver todos</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="overflow-x-auto -mx-1 px-1">
        <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
          <thead>
            <tr className="border-b border-white/10 text-[#8DA8D6] text-[11px] font-semibold">
              <th className="py-2.5 pr-3 font-semibold whitespace-nowrap">#</th>
              <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Sorteio</th>
              <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Status</th>
              <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Participantes</th>
              <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Bilhetes</th>
              <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Atualizado</th>
              <th className="py-2.5 pl-3 font-semibold text-right whitespace-nowrap">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {raffles.map((raffle, idx) => {
              const summary = summariesById?.[raffle.id] ?? computeRaffle(raffle.participants, raffle.settings, raffle.winners);
              const isSelected = raffle.id === activeRaffleId;
              const isFinished = raffle.winners.length > 0 && summary.eligibleTickets.length === 0;
              const isActive = summary.eligibleTickets.length > 0;
              const dateStr = new Date(raffle.updatedAt || raffle.createdAt || Date.now()).toLocaleDateString('pt-BR');
              const codeLabel = raffle.settings.raffleCode || `#${1280 + idx}`;

              return (
                <tr
                  key={raffle.id}
                  onClick={() => onSelectRaffle(raffle.id)}
                  className={[
                    'gio-transition cursor-pointer',
                    isSelected ? 'bg-[#0866F5]/14' : 'hover:bg-white/[0.04]',
                  ].join(' ')}
                >
                  <td className="py-3 pr-3 font-mono text-[11.5px] text-[#8DA8D6] tabular-nums whitespace-nowrap">
                    {codeLabel.startsWith('#') ? codeLabel : `#${codeLabel}`}
                  </td>

                  <td className="py-3 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border border-white/15"
                        style={{ backgroundColor: `${raffle.accentColor}26` }}
                      >
                        <Trophy
                          className="w-3.5 h-3.5"
                          style={{ color: isSelected ? '#FCD34D' : raffle.accentColor }}
                          aria-hidden="true"
                        />
                      </span>
                      <span title={raffle.name} className="font-semibold text-white max-w-[160px] truncate">
                        {raffle.name}
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-3 whitespace-nowrap">
                    {isActive ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#018D3E]/28 border border-[#20C997]/45 text-[#35D07F] text-[11px] font-bold">
                        Em andamento
                      </span>
                    ) : isFinished ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#0866F5]/28 border border-[#5CA4FF]/45 text-[#93C5FD] text-[11px] font-bold">
                        Finalizado
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[#B7CAE8] text-[11px] font-bold">
                        Aguardando
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-[#D6E4FA] font-mono tabular-nums">
                      <Users className="w-3.5 h-3.5 text-[#7CA0FF]" aria-hidden="true" />
                      {raffle.participants.length.toLocaleString('pt-BR')}
                    </span>
                  </td>

                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-[#D6E4FA] font-mono tabular-nums">
                      <Ticket className="w-3.5 h-3.5 text-[#C084FC]" aria-hidden="true" />
                      {summary.allTickets.length.toLocaleString('pt-BR')}
                    </span>
                  </td>

                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-[#9FB3D1] font-mono text-[11.5px] tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-[#8DA8D6]" aria-hidden="true" />
                      {dateStr}
                    </span>
                  </td>

                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    <div
                      className="inline-flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectRaffle(raffle.id)}
                        title="Abrir sala"
                        aria-label={`Abrir ${raffle.name}`}
                        className="w-11 h-11 xl:w-10 xl:h-10 rounded-full hover:bg-white/10 text-[#9FB3D1] hover:text-white active:scale-[0.94] inline-flex items-center justify-center gio-transition cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateRaffle(raffle.id)}
                        title="Duplicar sala"
                        aria-label={`Duplicar ${raffle.name}`}
                        className="w-11 h-11 xl:w-10 xl:h-10 rounded-full hover:bg-white/10 text-[#9FB3D1] hover:text-white active:scale-[0.94] inline-flex items-center justify-center gio-transition cursor-pointer"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditRaffle(raffle)}
                        title="Configurar sala"
                        aria-label={`Configurar ${raffle.name}`}
                        className="w-11 h-11 xl:w-10 xl:h-10 rounded-full hover:bg-white/10 text-[#9FB3D1] hover:text-white active:scale-[0.94] inline-flex items-center justify-center gio-transition cursor-pointer"
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
});
RecentRafflesTable.displayName = 'RecentRafflesTable';
