import React from 'react';
import { Crown, Heart, Users, MessageSquare, CheckCircle2, Ban } from 'lucide-react';
import { Card, StatisticCard } from '../ui';
import type { CommentRaffleStats } from '../../utils/commentRaffle/types';

export interface StatsOverviewPanelProps {
  stats: CommentRaffleStats;
  dataOriginLabel: string;
  skippedInvalidCount?: number;
  emptyCommentsCount?: number;
}

export const StatsOverviewPanel: React.FC<StatsOverviewPanelProps> = ({
  stats,
  dataOriginLabel,
  skippedInvalidCount = 0,
  emptyCommentsCount = 0,
}) => {
  const totalDist = Math.max(
    1,
    stats.distribution.oneComment +
      stats.distribution.twoToThreeComments +
      stats.distribution.fourPlusComments
  );

  const distBars = [
    {
      label: '1 comentário',
      count: stats.distribution.oneComment,
      pct: Math.round((stats.distribution.oneComment / totalDist) * 100),
      barClass: 'bg-[#0866F5]',
    },
    {
      label: '2 a 3 comentários',
      count: stats.distribution.twoToThreeComments,
      pct: Math.round((stats.distribution.twoToThreeComments / totalDist) * 100),
      barClass: 'bg-[#00D2FF]',
    },
    {
      label: '4 ou mais comentários',
      count: stats.distribution.fourPlusComments,
      pct: Math.round((stats.distribution.fourPlusComments / totalDist) * 100),
      barClass: 'bg-[#20C997]',
    },
  ];

  const invalidOrEmptyTotal = stats.invalidComments + skippedInvalidCount;
  const invalidSubtextParts = [
    `${emptyCommentsCount.toLocaleString('pt-BR')} vazios`,
    `${stats.invalidComments.toLocaleString('pt-BR')} filtrados`,
  ];
  if (skippedInvalidCount > 0) {
    invalidSubtextParts.push(`${skippedInvalidCount.toLocaleString('pt-BR')} inválidos na importação`);
  }

  return (
    <div className="space-y-4 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-lg sm:text-xl text-white">
            3. Participantes e resumo da importação
          </h2>
          <p className="text-xs sm:text-sm text-gio-text-secondary">
            Origem dos dados: <strong className="text-white">{dataOriginLabel}</strong>
          </p>
        </div>
      </div>

      {/* 4-column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatisticCard
          label="Comentários importados"
          value={stats.totalComments.toLocaleString('pt-BR')}
          subtext={`${stats.duplicateRemovedCount.toLocaleString('pt-BR')} duplicações removidas`}
          icon={<MessageSquare className="w-4 h-4" />}
          tone="default"
        />
        <StatisticCard
          label="Participantes únicos"
          value={stats.uniqueParticipants.toLocaleString('pt-BR')}
          subtext={`${stats.eligibleParticipants.toLocaleString('pt-BR')} elegíveis`}
          icon={<Users className="w-4 h-4" />}
          tone="primary"
        />
        <StatisticCard
          label="Participações válidas"
          value={stats.validComments.toLocaleString('pt-BR')}
          subtext="Prontas para o sorteio"
          icon={<CheckCircle2 className="w-4 h-4" />}
          tone="success"
        />
        <StatisticCard
          label="Inválidos ou vazios"
          value={invalidOrEmptyTotal.toLocaleString('pt-BR')}
          subtext={invalidSubtextParts.join(' · ')}
          icon={<Ban className="w-4 h-4" />}
          tone="warning"
        />
      </div>

      {/* Highlights + Distribution + Ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Highlights & Distribution */}
        <Card padding="md" className="lg:col-span-6 space-y-5 min-w-0">
          <h3 className="font-display font-bold text-base sm:text-lg text-white">
            Destaques e distribuição real
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Top commenter */}
            <div className="p-3.5 rounded-2xl bg-[#050D20]/80 border border-white/10 space-y-1.5 min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FCD34D]">
                <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Quem mais comentou</span>
              </div>
              {stats.topCommenter ? (
                <>
                  <div className="text-sm font-bold text-white truncate">
                    {stats.topCommenter.handle}
                  </div>
                  <div className="text-xs text-gio-text-secondary tabular-nums">
                    {stats.topCommenter.totalComments}{' '}
                    {stats.topCommenter.totalComments === 1 ? 'comentário' : 'comentários'} ·{' '}
                    {stats.topCommenter.entriesCount}{' '}
                    {stats.topCommenter.entriesCount === 1 ? 'chance' : 'chances'}
                  </div>
                </>
              ) : (
                <div className="text-xs text-gio-text-muted">Sem dados ainda</div>
              )}
            </div>

            {/* Most liked comment — ONLY when real likes exist */}
            <div className="p-3.5 rounded-2xl bg-[#050D20]/80 border border-white/10 space-y-1.5 min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#00D2FF]">
                <Heart className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Comentário mais curtido</span>
              </div>
              {stats.hasLikesData && stats.mostLikedComment ? (
                <>
                  <div className="text-sm font-bold text-white truncate">
                    {stats.mostLikedComment.handle}{' '}
                    <span className="font-mono text-[#35D07F] tabular-nums">
                      ({stats.mostLikedComment.likesCount?.toLocaleString('pt-BR')})
                    </span>
                  </div>
                  <p className="text-xs text-gio-text-secondary line-clamp-2">
                    {stats.mostLikedComment.text || '(sem texto)'}
                  </p>
                </>
              ) : (
                <div className="text-xs text-gio-text-muted leading-relaxed">
                  Curtidas não disponíveis nos comentários importados.
                </div>
              )}
            </div>
          </div>

          {/* Participation Distribution Bars */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-gio-text-secondary">
              Distribuição de comentários por participante
            </div>
            {distBars.map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="text-gio-text-secondary">{bar.label}</span>
                  <span className="font-mono text-white font-semibold">
                    {bar.count} ({bar.pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${bar.barClass}`}
                    style={{ width: `${bar.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Right: Participant Ranking */}
        <Card padding="md" className="lg:col-span-6 space-y-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-base sm:text-lg text-white">
              Ranking de participantes
            </h3>
            <span className="text-xs text-gio-text-muted tabular-nums">
              Top {Math.min(8, stats.ranking.length)} de {stats.ranking.length}
            </span>
          </div>

          {stats.ranking.length === 0 ? (
            <p className="text-xs text-gio-text-muted py-4">Nenhum participante carregado.</p>
          ) : (
            <div className="divide-y divide-white/10">
              {stats.ranking.slice(0, 8).map((participant, idx) => (
                <div
                  key={participant.participantKey}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm min-w-0"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 text-right font-mono font-bold text-gio-text-muted tabular-nums shrink-0">
                      {idx + 1}.
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{participant.handle}</div>
                      {participant.displayName !== participant.handle.replace(/^@/, '') && (
                        <div className="text-[11px] text-gio-text-muted truncate">
                          {participant.displayName}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-white font-bold">
                      {participant.totalComments} {participant.totalComments === 1 ? 'cmt' : 'cmts'}
                    </div>
                    <div className="text-[11px] text-[#35D07F]">
                      {participant.entriesCount}{' '}
                      {participant.entriesCount === 1 ? 'chance' : 'chances'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
