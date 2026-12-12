import React from 'react';
import { BarChart3, PieChart, Users, Coins, Ticket, Percent } from 'lucide-react';
import { ComputedRaffle, RaffleSettings, Winner } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { getStage3Feedback } from '../utils/feedbackI18n';
import { formatTicketRanges } from '../utils/progressiveList';
import { Card, StatisticCard, EmptyState } from './ui';
import { ExpandableCard, MaskedReveal } from './ui/motion';

interface StatsProbabilitiesProps {
  computed: ComputedRaffle;
  settings: RaffleSettings;
  winners: Winner[];
}

export const StatsProbabilities: React.FC<StatsProbabilitiesProps> = ({
  computed,
  settings,
}) => {
  const { locale } = useLanguage();
  const fb = getStage3Feedback(locale);

  const totalCoins = computed.allocations.reduce((acc, a) => acc + a.participant.coins, 0);
  const totalTickets = computed.usedCount;
  const capacity = settings.total;
  const remainingInPool = Math.max(0, capacity - totalTickets);
  const capacityPercent = Math.min(100, Math.round((totalTickets / capacity) * 100));

  const eligibleAllocations = computed.allocations.filter((a) => a.assignedTickets > 0);
  const topContenders = [...eligibleAllocations].sort((a, b) => b.assignedTickets - a.assignedTickets).slice(0, 12);

  const averageCoins =
    computed.allocations.length > 0 ? Math.round(totalCoins / computed.allocations.length) : 0;
  const totalRemainderCoins = computed.allocations.reduce((acc, a) => acc + a.remainderCoins, 0);

  return (
    <MaskedReveal distance={8} className="max-w-4xl mx-auto space-y-6">
      {/* Top Level Metric Cards using Design System StatisticCard */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatisticCard
          label="Participantes"
          value={computed.allocations.length.toLocaleString('pt-BR')}
          subtext={`${eligibleAllocations.length.toLocaleString('pt-BR')} com ao menos 1 bilhete`}
          icon={<Users className="w-4 h-4 text-[#7CA0FF]" />}
        />

        <StatisticCard
          label="Total de Moedas"
          value={totalCoins.toLocaleString('pt-BR')}
          subtext={`Média de ${averageCoins.toLocaleString('pt-BR')} por pessoa`}
          icon={<Coins className="w-4 h-4 text-[#7CA0FF]" />}
          tone="primary"
        />

        <StatisticCard
          label="Bilhetes Entregues"
          value={
            <>
              {totalTickets.toLocaleString('pt-BR')}{' '}
              <span className="text-sm font-normal text-gio-text-muted">/ {capacity.toLocaleString('pt-BR')}</span>
            </>
          }
          subtext={`${remainingInPool.toLocaleString('pt-BR')} ${remainingInPool === 1 ? 'bilhete disponível' : 'bilhetes disponíveis'}`}
          icon={<Ticket className="w-4 h-4 text-[#35D07F] gio-icon-nav" />}
          tone="success"
        />

        <StatisticCard
          label="Moedas em Sobra"
          value={totalRemainderCoins.toLocaleString('pt-BR')}
          subtext="Não formaram 1 bilhete"
          icon={<Percent className="w-4 h-4 text-[#7CA0FF]" />}
        />
      </div>

      {/* Pool Capacity Progress Bar */}
      <Card variant="default" padding="md" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-display font-bold text-sm text-gio-text-primary flex items-center gap-2 min-w-0">
            <PieChart className="w-4 h-4 text-[#7CA0FF] shrink-0" aria-hidden="true" />
            <span className="truncate">Ocupação da Série · GIO DA SORTE</span>
          </span>
          <span className="text-xs font-mono font-bold text-[#7CA0FF] tabular-nums shrink-0">
            {capacityPercent}% preenchido
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Ocupação da série de bilhetes"
          aria-valuenow={capacityPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="w-full h-3 bg-gio-bg-deep rounded-full overflow-hidden border border-gio-border"
        >
          <div
            className="h-full transition-[width] duration-300 ease-[var(--gio-ease-out)] rounded-full gio-gradient-drawing-bar"
            style={{ width: `${capacityPercent}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gio-text-secondary tabular-nums">
          <span>Início: #{settings.start.toLocaleString('pt-BR')}</span>
          <span>
            {totalTickets.toLocaleString('pt-BR')}{' '}
            {totalTickets === 1 ? 'distribuído' : 'distribuídos'} · {remainingInPool.toLocaleString('pt-BR')} sobrando
          </span>
          <span>Fim da série: #{(settings.start + settings.total - 1).toLocaleString('pt-BR')}</span>
        </div>
      </Card>

      {/* Expandable Probability Leaderboard Cards */}
      <Card variant="default" padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gio-border">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#7CA0FF]" aria-hidden="true" />
            <h3 className="font-display font-bold text-lg text-gio-text-primary">Maiores Chances de Vitória</h3>
          </div>
          <span className="text-xs text-gio-text-muted">Toque em um participante para ver detalhes e faixas</span>
        </div>

        {topContenders.length === 0 ? (
          <EmptyState
            title="Ainda não há participantes com bilhetes distribuídos"
            description="Adicione participantes com moedas suficientes na aba Sorteios para visualizar as probabilidades."
          />
        ) : (
          <div className="space-y-2.5">
            {topContenders.map((alloc, idx) => {
              const neededForNext = Math.max(1, settings.rate - alloc.remainderCoins);
              const { ranges, overflowCount } = formatTicketRanges(alloc.tickets, 12);

              return (
                <ExpandableCard
                  key={alloc.participant.id}
                  id={`stats-contender-${alloc.participant.id}`}
                  className="bg-gio-bg-deep/75 border-white/[0.08] hover:border-[#00A9FF]/35"
                  header={
                    <div className="space-y-2 w-full">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                          <span className="w-5 font-mono font-bold text-gio-text-muted text-right shrink-0">
                            {idx + 1}.
                          </span>
                          <span
                            title={alloc.participant.name}
                            className="font-bold text-gio-text-primary truncate"
                          >
                            {alloc.participant.name}
                          </span>
                          <span className="hidden sm:inline text-gio-text-muted shrink-0 tabular-nums">
                            ({alloc.participant.coins.toLocaleString('pt-BR')}{' '}
                            {alloc.participant.coins === 1 ? 'moeda' : 'moedas'})
                          </span>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                          <span className="text-gio-text-secondary font-medium whitespace-nowrap tabular-nums">
                            {alloc.assignedTickets.toLocaleString('pt-BR')}{' '}
                            {alloc.assignedTickets === 1 ? 'bilhete' : 'bilhetes'}
                          </span>
                          <span className="font-mono font-bold text-[#35D07F] tabular-nums min-w-[3.25rem] text-right">
                            {alloc.winProbability}%
                          </span>
                        </div>
                      </div>

                      <div className="w-full h-2 bg-[#050D20] rounded-full overflow-hidden border border-gio-border">
                        <div
                          className="h-full gio-gradient-primary rounded-full"
                          style={{ width: `${Math.min(100, alloc.winProbability * 2.5)}%` }}
                        />
                      </div>
                    </div>
                  }
                >
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="p-2.5 rounded-xl bg-gio-surface border border-white/[0.07]">
                        <span className="block text-[10px] uppercase tracking-wider text-gio-text-muted font-semibold">
                          Moedas acumuladas
                        </span>
                        <span className="font-mono font-bold text-gio-text-primary tabular-nums">
                          {alloc.participant.coins.toLocaleString('pt-BR')} moedas
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-gio-surface border border-white/[0.07]">
                        <span className="block text-[10px] uppercase tracking-wider text-gio-text-muted font-semibold">
                          Bilhetes atribuídos
                        </span>
                        <span className="font-mono font-bold text-[#20C997] tabular-nums">
                          {alloc.assignedTickets.toLocaleString('pt-BR')} de {alloc.wantedTickets.toLocaleString('pt-BR')}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-gio-surface border border-white/[0.07]">
                        <span className="block text-[10px] uppercase tracking-wider text-gio-text-muted font-semibold">
                          Próximo bilhete
                        </span>
                        <span className="font-mono font-semibold text-[#00A9FF] tabular-nums">
                          {fb.coinsNeededLabel(neededForNext)}
                        </span>
                      </div>
                    </div>

                    {ranges.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="block text-[10px] uppercase tracking-wider text-gio-text-muted font-semibold">
                          {fb.ticketRangesLabel}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {ranges.map((range) => (
                            <span
                              key={range}
                              className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.1] font-mono text-[11px] text-[#D6E4FA] tabular-nums"
                            >
                              {range}
                            </span>
                          ))}
                          {overflowCount > 0 && (
                            <span className="px-1.5 py-0.5 font-mono text-[11px] text-gio-text-muted">
                              +{overflowCount} faixas
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </ExpandableCard>
              );
            })}
          </div>
        )}
      </Card>
    </MaskedReveal>
  );
};
