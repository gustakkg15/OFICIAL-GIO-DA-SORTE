import React, { useState, useMemo } from 'react';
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
} from 'lucide-react';
import { Winner, RaffleSettings } from '../types';
import { formatDateTime } from '../utils/raffle';
import { exportWinnersHistoryPdf } from '../utils/pdfExport';
import { Card, Badge, Button, EmptyState } from './ui';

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
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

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

  const handleCopyWinner = (winner: Winner) => {
    const text = `🎉 GIO DA SORTE: ${winner.name} ganhou o prêmio "${winner.prize || settings.currentPrize || 'Prêmio Oficial'}" com o bilhete #${winner.number} em ${formatDateTime(winner.drawnAt)}!`;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(winner.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleExportCsv = () => {
    if (winners.length === 0) return;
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
  };

  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const handleExportPdf = () => {
    if (winners.length === 0 || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      exportWinnersHistoryPdf(winners, settings);
    } finally {
      setTimeout(() => setIsExportingPdf(false), 350);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto w-full animate-in fade-in duration-200">
      {/* Header Banner */}
      <Card variant="default" padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gio-border">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#0131CD]/20 border border-[#0131CD]/40 text-[#7CA0FF] flex items-center justify-center shrink-0 shadow-sm">
              <History className="w-6 h-6" />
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
                Registro cronológico completo com hora, prêmio, bilhete e ganhador de cada rodada realizada.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {winners.length > 0 && (
              <>
                <Button
                  variant="success"
                  size="sm"
                  leftIcon={<FileBadge2 className="w-4 h-4" />}
                  onClick={() => onOpenCertificate(winners[0])}
                >
                  Certificado Último Ganhador
                </Button>

                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<FileText className="w-4 h-4" />}
                  onClick={handleExportPdf}
                  disabled={isExportingPdf}
                >
                  {isExportingPdf ? 'Gerando PDF...' : 'Relatório PDF'}
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Download className="w-4 h-4" />}
                  onClick={handleExportCsv}
                >
                  Exportar CSV
                </Button>

                {isConfirmingClear ? (
                  <div className="flex flex-wrap items-center gap-1.5 bg-rose-500/15 border border-rose-500/35 px-2.5 py-1.5 rounded-xl">
                    <span className="text-xs text-rose-300 font-bold">Limpar tudo?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClearWinners();
                        setIsConfirmingClear(false);
                      }}
                      className="min-h-[44px] min-w-[44px] px-3 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition cursor-pointer"
                    >
                      Sim
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsConfirmingClear(false)}
                      className="min-h-[44px] min-w-[44px] px-3 py-2 text-xs text-gio-text-secondary hover:text-white transition cursor-pointer"
                    >
                      Não
                    </button>
                  </div>
                ) : (
                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={<RotateCcw className="w-4 h-4" />}
                    onClick={() => setIsConfirmingClear(true)}
                  >
                    Limpar Histórico
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Search Filter Bar */}
        {winners.length > 0 && (
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gio-text-muted">
              <Search className="w-4 h-4" />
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

      {/* Log List or Empty State */}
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
        <div className="space-y-3">
          {filteredWinners.map((winner, index) => (
            <div
              key={winner.id}
              className="bg-[#0B1730]/85 border border-white/[0.09] hover:border-[#7CA0FF]/35 rounded-[22px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 gio-transition shadow-[0_8px_24px_rgba(2,6,18,0.4)]"
            >
              <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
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
                      <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="[overflow-wrap:anywhere] min-w-0">
                        {winner.prize || settings.currentPrize || 'Prêmio Oficial'}
                      </span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="flex items-center gap-1 text-gio-text-muted shrink-0 tabular-nums">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      {formatDateTime(winner.drawnAt)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Row Actions */}
              <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gio-border flex-wrap">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<FileBadge2 className="w-3.5 h-3.5 text-[#35D07F]" />}
                  onClick={() => onOpenCertificate(winner)}
                >
                  Certificado PDF
                </Button>

                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<ImageIcon className="w-3.5 h-3.5" />}
                  onClick={() => onOpenVictoryCard(winner)}
                >
                  Card de Vitória
                </Button>

                <button
                  type="button"
                  onClick={() => handleCopyWinner(winner)}
                  title="Copiar texto formatado"
                  aria-label={`Copiar texto de ${winner.name}`}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-gio-text-secondary hover:text-gio-text-primary bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border active:scale-[0.95] rounded-xl gio-transition cursor-pointer"
                >
                  {copiedId === winner.id ? (
                    <CheckCircle2 className="w-4 h-4 text-[#35D07F]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onRemoveWinner(winner.id)}
                  title="Remover este registro do log"
                  aria-label={`Remover sorteio de ${winner.name}`}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-gio-text-muted hover:text-rose-400 bg-gio-surface-elevated hover:bg-rose-500/15 border border-gio-border active:scale-[0.95] rounded-xl gio-transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
