import React, { useState } from 'react';
import {
  RotateCcw,
  Trash2,
  CheckCircle2,
  Copy,
  Clock,
  Image as ImageIcon,
  FileBadge2,
  ArrowRight,
} from 'lucide-react';
import { Card } from './ui';
import type { RaffleSettings, Winner } from '../types';
import { useLanguage } from '../i18n/LanguageContext';

interface RecentWinnersCardProps {
  winners: Winner[];
  settings: RaffleSettings;
  onRemoveWinner: (winnerId: string) => void;
  onClearWinners: () => void;
  onOpenVictoryCard: (winner: Winner) => void;
  onOpenCertificate?: (winner: Winner) => void;
  onOpenHistory?: () => void;
}

export const RecentWinnersCard: React.FC<RecentWinnersCardProps> = React.memo(({
  winners,
  settings,
  onRemoveWinner,
  onClearWinners,
  onOpenVictoryCard,
  onOpenCertificate,
  onOpenHistory,
}) => {
  const { t, formatDateTime } = useLanguage();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isConfirmingClearWinners, setIsConfirmingClearWinners] = useState(false);

  if (winners.length === 0) return null;

  const currentPrizeName = settings.prizeName || settings.currentPrize || t.overlay.officialPrizeFallback;

  const handleCopyWinner = (winner: Winner) => {
    const text = `GIO DA SORTE: ${winner.name} · ${t.overlay.ticketLabel} #${winner.number} (${winner.prize || currentPrizeName})`;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(winner.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  return (
    <Card variant="default" padding="md" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gio-border">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-display font-bold text-gio-text-primary">
            {t.draw.previousWinners}
          </span>
          <span aria-hidden="true" className="text-[#4B6B9E]">·</span>
          <span className="text-xs text-[#9FB3D1] tabular-nums">
            {winners.length} {winners.length === 1 ? t.draw.drawnSingular : t.draw.drawnPlural}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="min-h-[40px] px-2.5 rounded-[var(--gio-radius-sm)] text-xs font-semibold text-[#7CA0FF] hover:text-white hover:bg-white/[0.06] inline-flex items-center gap-1 gio-transition cursor-pointer"
            >
              <span>Histórico</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          {isConfirmingClearWinners ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearWinners();
                  setIsConfirmingClearWinners(false);
                }}
                className="min-h-[40px] px-3 text-xs font-bold bg-gio-danger hover:bg-rose-600 text-white rounded-[var(--gio-radius-sm)] gio-transition cursor-pointer"
              >
                {t.draw.yesClear}
              </button>
              <button
                type="button"
                onClick={() => setIsConfirmingClearWinners(false)}
                className="min-h-[40px] px-2.5 rounded-[var(--gio-radius-sm)] text-xs text-gio-text-secondary hover:text-gio-text-primary hover:bg-white/[0.06] gio-transition cursor-pointer"
              >
                {t.common.cancel}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsConfirmingClearWinners(true)}
              className="min-h-[40px] px-2.5 rounded-[var(--gio-radius-sm)] text-xs text-gio-text-secondary hover:text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1 gio-transition cursor-pointer font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Limpar</span>
            </button>
          )}
        </div>
      </div>

      <div className="divide-y divide-gio-border/70 max-h-64 overflow-y-auto pr-1">
        {winners.map((winner, index) => (
          <div key={winner.id} className="py-2 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <span className="w-6 text-xs font-mono font-bold text-[#8DA8D6] tabular-nums shrink-0">
                {index + 1}º
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-bold text-sm text-gio-text-primary truncate">
                    {winner.name}
                  </span>
                  <span className="font-mono font-bold text-xs text-[#7CA0FF] tabular-nums shrink-0">
                    #{winner.number}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-gio-text-secondary mt-0.5 min-w-0">
                  <span className="truncate">{winner.prize || t.draw.standardDraw}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-gio-text-muted shrink-0 tabular-nums">
                    <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                    {formatDateTime(winner.drawnAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {onOpenCertificate && (
                <button
                  type="button"
                  onClick={() => onOpenCertificate(winner)}
                  title={t.certificate.modalTitle}
                  aria-label={`${t.certificate.modalTitle}: ${winner.name}`}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#35D07F] hover:bg-[#018D3E]/25 rounded-[var(--gio-radius-sm)] active:scale-[0.95] gio-transition cursor-pointer"
                >
                  <FileBadge2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenVictoryCard(winner)}
                title={t.draw.generateVictoryCard}
                aria-label={`${t.draw.generateVictoryCard}: ${winner.name}`}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#7CA0FF] hover:bg-gio-surface-elevated rounded-[var(--gio-radius-sm)] active:scale-[0.95] gio-transition cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleCopyWinner(winner)}
                title={t.common.copy}
                aria-label={`${t.common.copy}: ${winner.name}`}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-gio-text-secondary hover:text-gio-text-primary hover:bg-gio-surface-elevated rounded-[var(--gio-radius-sm)] active:scale-[0.95] gio-transition cursor-pointer"
              >
                {copiedId === winner.id ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2CE07A]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onRemoveWinner(winner.id)}
                title={t.common.close}
                aria-label={`Remover ${winner.name}`}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-gio-text-muted hover:text-rose-400 hover:bg-rose-500/15 rounded-[var(--gio-radius-sm)] active:scale-[0.95] gio-transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
});

RecentWinnersCard.displayName = 'RecentWinnersCard';
