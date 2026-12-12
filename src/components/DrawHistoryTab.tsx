import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  History,
  Search,
  Download,
  FileText,
  Trash2,
  Trophy,
  Clock,
  Image as ImageIcon,
  RotateCcw,
  Copy,
  CheckCircle2,
  FileBadge2,
  ShieldCheck,
} from 'lucide-react';
import { Winner, RaffleSettings } from '../types';
import { formatDateTime } from '../utils/raffle';
import { exportWinnersHistoryPdf } from '../utils/pdfExport';
import { useLanguage } from '../i18n/LanguageContext';
import { useCopyFeedback, useGuardedAction } from '../utils/clipboardFeedback';
import { getStage3Feedback } from '../utils/feedbackI18n';
import { Card, Badge, Button, EmptyState } from './ui';
import { ExpandableCard, IconSwap, MaskedReveal, useToast } from './ui/motion';

interface DrawHistoryTabProps {
  winners: Winner[];
  settings: RaffleSettings;
  onRemoveWinner: (id: string) => void;
  onClearWinners: () => void;
  onOpenVictoryCard: (winner: Winner) => void;
  onOpenCertificate: (winner: Winner) => void;
}

export const DrawHistoryTab: React.FC<DrawHistoryTabProps> = ({
  winners,
  settings,
  onRemoveWinner,
  onClearWinners,
  onOpenVictoryCard,
  onOpenCertificate,
}) => {
  const { locale } = useLanguage();
  const fb = getStage3Feedback(locale);
  const toast = useToast();
  const { isCopied, copy } = useCopyFeedback(2000);
  const { runGuarded, isBusy } = useGuardedAction(400);

  const [searchTerm, setSearchTerm] = useState('');
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const [exportedFlag, setExportedFlag] = useState<'csv' | 'pdf' | null>(null);
  const exportTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (exportTimerRef.current !== null) {
        clearTimeout(exportTimerRef.current);
      }
    };
  }, []);

  const flashExported = (kind: 'csv' | 'pdf') => {
    setExportedFlag(kind);
    if (exportTimerRef.current !== null) {
      clearTimeout(exportTimerRef.current);
    }
    exportTimerRef.current = setTimeout(() => {
      setExportedFlag(null);
      exportTimerRef.current = null;
    }, 1800);
  };

  const filteredWinners = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return winners;
    return winners.filter(
      (w) =>
        w.name.toLowerCase().includes(term) ||
        String(w.number).includes(term) ||
        (w.prize && w.prize.toLowerCase().includes(term))
    );
  }, [winners, searchTerm]);

  const handleCopyWinner = async (winner: Winner) => {
    const text = `🎉 GIO DA SORTE: ${winner.name} ganhou o prêmio "${winner.prize || settings.currentPrize || 'Prêmio Oficial'}" com o bilhete #${winner.number} em ${formatDateTime(winner.drawnAt)}!`;
    const result = await copy(winner.id, text);
    if (result.skipped) return;
    if (result.ok) {
      toast.success(fb.copyTicketSuccess(winner.name, winner.number));
    } else {
      toast.error(fb.copyError);
    }
  };

  const handleExportCsv = async () => {
    if (winners.length === 0) return;
    await runGuarded('export-history-csv', () => {
      try {
        const header = 'ID,Nome,Bilhete,Premio,DataHora\n';
        const rows = winners
          .map(
            (w) =>
              `"${w.id}","${w.name.replace(/"/g, '""')}","${w.number}","${(w.prize || settings.currentPrize || 'Prêmio').replace(/"/g, '""')}","${formatDateTime(w.drawnAt)}"`
          )
          .join('\n');

        const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `gio-da-sorte-historico-sorteios-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        flashExported('csv');
        toast.success(fb.csvExportSuccess);
      } catch {
        toast.error(fb.exportError);
      }
    });
  };

  const handleExportPdf = async () => {
    if (winners.length === 0) return;
    await runGuarded('export-history-pdf', () => {
      try {
        exportWinnersHistoryPdf(winners, settings);
        flashExported('pdf');
        toast.success(fb.pdfExportSuccess);
      } catch {
        toast.error(fb.exportError);
      }
    });
  };

  const isExportingPdf = isBusy('export-history-pdf');
  const isExportingCsv = isBusy('export-history-csv');

  return (
    <div className="space-y-6 max-w-6xl mx-auto w-full">
      {/* Header Banner — Hick's Law Action Hierarchy */}
      <Card variant="default" padding="md" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-gio-border">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#0131CD]/20 border border-[#0131CD]/40 text-[#7CA0FF] flex items-center justify-center shrink-0 shadow-sm">
              <History className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display font-black text-lg sm:text-xl text-gio-text-primary leading-tight">
                  Histórico e Log de Sorteios
                </h2>
                <Badge variant="active" className="tabular-nums shrink-0">
                  {winners.length} {winners.length === 1 ? 'registro' : 'registros'}
                </Badge>
              </div>
              <p className="text-xs text-gio-text-secondary mt-0.5">
                Registro cronológico completo com hora, prêmio, bilhete e auditoria expansível por rodada.
              </p>
            </div>
          </div>

          {winners.length > 0 && (
            <div
              data-hick-actions="draw-history"
              className="flex flex-wrap items-center gap-2.5"
            >
              {/* 1. Primary Highlighted Action */}
              <Button
                variant="success"
                size="sm"
                data-action-priority="primary"
                leftIcon={<FileBadge2 className="w-4 h-4" aria-hidden="true" />}
                onClick={() => onOpenCertificate(winners[0])}
              >
                Certificado Último Ganhador
              </Button>

              {/* 2. Secondary Organized Exports Group (PDF + CSV) */}
              <div
                role="group"
                aria-label={fb.exportGroupLabel}
                data-action-group="exports"
                className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-gio-bg-deep/75 border border-gio-border"
              >
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={
                    <IconSwap iconKey={exportedFlag === 'pdf' ? 'pdf-done' : 'pdf'}>
                      {exportedFlag === 'pdf' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#20C997]" aria-hidden="true" />
                      ) : (
                        <FileText className="w-4 h-4 text-[#00A9FF]" aria-hidden="true" />
                      )}
                    </IconSwap>
                  }
                  onClick={handleExportPdf}
                  disabled={isExportingPdf}
                >
                  {isExportingPdf ? 'Gerando PDF...' : 'Relatório PDF'}
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={
                    <IconSwap iconKey={exportedFlag === 'csv' ? 'csv-done' : 'csv'}>
                      {exportedFlag === 'csv' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#20C997]" aria-hidden="true" />
                      ) : (
                        <Download className="w-4 h-4 text-[#8B7CFF]" aria-hidden="true" />
                      )}
                    </IconSwap>
                  }
                  onClick={handleExportCsv}
                  disabled={isExportingCsv}
                >
                  Exportar CSV
                </Button>
              </div>

              {/* 3. Visually Separated Destructive Zone with Explicit Confirmation */}
              <div
                role="group"
                aria-label={fb.destructiveZoneLabel}
                data-action-group="destructive"
                className="sm:ml-1 sm:pl-2.5 sm:border-l sm:border-white/10 flex items-center"
              >
                {isConfirmingClear ? (
                  <div
                    role="alertdialog"
                    aria-label="Confirmar limpeza do histórico"
                    className="flex flex-wrap items-center gap-1.5 bg-rose-500/15 border border-rose-500/35 px-2.5 py-1 rounded-xl"
                  >
                    <span className="text-xs text-rose-300 font-bold">Limpar tudo?</span>
                    <button
                      type="button"
                      data-action="confirm-clear-history"
                      onClick={() => {
                        onClearWinners();
                        setIsConfirmingClear(false);
                        toast.info(fb.historyCleared);
                      }}
                      className="min-h-[44px] min-w-[44px] px-3 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                    >
                      Sim
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsConfirmingClear(false)}
                      className="min-h-[44px] min-w-[44px] px-3 py-2 text-xs text-gio-text-secondary hover:text-white transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                    >
                      Não
                    </button>
                  </div>
                ) : (
                  <Button
                    variant="danger"
                    size="sm"
                    data-action="request-clear-history"
                    leftIcon={<RotateCcw className="w-4 h-4" aria-hidden="true" />}
                    onClick={() => setIsConfirmingClear(true)}
                  >
                    Limpar Histórico
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Search Filter Bar */}
        {winners.length > 0 && (
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gio-text-muted">
              <Search className="w-4 h-4" aria-hidden="true" />
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar no histórico por nome do ganhador, número do bilhete ou prêmio..."
              className="w-full min-h-[44px] pl-10 pr-4 bg-gio-bg-deep border border-gio-border-strong rounded-xl text-xs sm:text-sm text-gio-text-primary placeholder:text-gio-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] gio-transition"
            />
          </div>
        )}
      </Card>

      {/* Expandable Winner Log Cards or Empty State */}
      {winners.length === 0 ? (
        <EmptyState
          icon={<Trophy className="w-6 h-6" />}
          title="Nenhum sorteio realizado ainda"
          description="Assim que você realizar o primeiro sorteio (via Bilhete Azul, Roleta ou Battle Royale), o log cronológico aparecerá aqui com todos os detalhes."
        />
      ) : filteredWinners.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title="Nenhum resultado encontrado"
          description={`Nenhum registro corresponde ao termo "${searchTerm}".`}
        />
      ) : (
        <MaskedReveal distance={8}>
          <div className="space-y-3">
            {filteredWinners.map((winner, index) => {
              const copied = isCopied(winner.id);
              const prizeLabel = winner.prize || settings.currentPrize || 'Prêmio Oficial';
              const raffleCode = settings.raffleCode || 'GIO-7492';

              return (
                <ExpandableCard
                  key={winner.id}
                  id={`winner-history-${winner.id}`}
                  className="bg-[#0B1730]/85 border-white/[0.09] hover:border-[#7CA0FF]/35 shadow-[0_8px_24px_rgba(2,6,18,0.4)]"
                  header={
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gio-surface-elevated border border-gio-border flex items-center justify-center font-mono font-bold text-sm text-[#7CA0FF] tabular-nums shrink-0">
                        #{winners.length - index}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                          <span
                            title={winner.name}
                            className="font-display font-black text-base text-gio-text-primary truncate max-w-full"
                          >
                            {winner.name}
                          </span>
                          <span className="bg-gio-primary text-white font-mono font-bold text-xs px-2 py-0.5 rounded-md tabular-nums shrink-0 shadow-xs">
                            Bilhete #{winner.number}
                          </span>
                        </div>

                        <div className="flex items-center gap-x-3 gap-y-1 text-xs text-gio-text-secondary flex-wrap min-w-0">
                          <span className="font-semibold text-[#93B4FF] flex items-center gap-1 min-w-0 max-w-full">
                            <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                            <span className="[overflow-wrap:anywhere] min-w-0">{prizeLabel}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="flex items-center gap-1 text-gio-text-muted shrink-0 tabular-nums">
                            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            {formatDateTime(winner.drawnAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  }
                >
                  <div className="space-y-3.5">
                    {/* Audit & Verification Metadata Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="p-2.5 rounded-xl bg-gio-bg-deep border border-white/[0.07]">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-gio-text-muted">
                          {fb.raffleCodeLabel}
                        </span>
                        <span className="font-mono font-bold text-[#00A9FF] tabular-nums">
                          #{raffleCode}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-gio-bg-deep border border-white/[0.07]">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-gio-text-muted">
                          {fb.drawnAtFullLabel}
                        </span>
                        <span className="font-mono font-semibold text-gio-text-primary tabular-nums">
                          {formatDateTime(winner.drawnAt)}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-gio-bg-deep border border-white/[0.07]">
                        <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-gio-text-muted">
                          <ShieldCheck className="w-3 h-3 text-[#20C997]" aria-hidden="true" />
                          <span>{fb.auditHashLabel}</span>
                        </span>
                        <span className="font-mono text-[11px] text-gio-text-secondary break-all">
                          {winner.id}
                        </span>
                      </div>
                    </div>

                    {/* Related Actions Row */}
                    <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Button
                          variant="secondary"
                          size="sm"
                          leftIcon={<FileBadge2 className="w-3.5 h-3.5 text-[#35D07F]" aria-hidden="true" />}
                          onClick={() => onOpenCertificate(winner)}
                        >
                          Certificado PDF
                        </Button>

                        <Button
                          variant="primary"
                          size="sm"
                          leftIcon={<ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />}
                          onClick={() => onOpenVictoryCard(winner)}
                        >
                          Card de Vitória
                        </Button>

                        <button
                          type="button"
                          onClick={() => handleCopyWinner(winner)}
                          title="Copiar texto formatado"
                          aria-label={`Copiar texto de ${winner.name}`}
                          className="min-w-[44px] min-h-[44px] px-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-gio-text-secondary hover:text-gio-text-primary bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border active:scale-[0.95] rounded-xl gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                        >
                          <IconSwap iconKey={copied ? 'copied' : 'copy'}>
                            {copied ? (
                              <CheckCircle2 className="w-4 h-4 text-[#20C997]" aria-hidden="true" />
                            ) : (
                              <Copy className="w-4 h-4" aria-hidden="true" />
                            )}
                          </IconSwap>
                          <span>{copied ? 'Copiado' : 'Copiar'}</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onRemoveWinner(winner.id);
                          toast.info(fb.winnerRemoved(winner.name));
                        }}
                        title="Remover este registro do log"
                        aria-label={`Remover sorteio de ${winner.name}`}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center text-gio-text-muted hover:text-rose-400 bg-gio-surface-elevated hover:bg-rose-500/15 border border-gio-border active:scale-[0.95] rounded-xl gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </ExpandableCard>
              );
            })}
          </div>
        </MaskedReveal>
      )}
    </div>
  );
};
