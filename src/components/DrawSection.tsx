import React, { useState } from 'react';
import {
  Play,
  RotateCcw,
  Trash2,
  CheckCircle2,
  Copy,
  Sparkles,
  Clock,
  Flame,
  Award,
  BarChart2,
  Image as ImageIcon,
  Disc,
  Ticket,
  Gift,
  Upload,
  Edit3,
  Settings,
  FileBadge2,
} from 'lucide-react';
import { TicketDisplay } from './TicketDisplay';
import { FortuneWheel } from './FortuneWheel';
import { PrizeConfigModal } from './PrizeConfigModal';
import { SettingsBackupModal } from './SettingsBackupModal';
import { Badge, Button, Card } from './ui';
import { RaffleSettings, Winner, ComputedRaffle, Participant } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { triggerHaptic } from '../utils/haptics';

interface DrawSectionProps {
  computed: ComputedRaffle;
  settings: RaffleSettings;
  winners: Winner[];
  participants?: Participant[];
  isDrawing: boolean;
  currentDisplayNumber: number | string;
  onDraw: () => void;
  onWheelSpinStart?: () => void;
  onWheelSpinEnd: (winnerTicket: { number: number; participantId: string; name: string }) => void;
  onUpdateSettings: (patch: Partial<RaffleSettings>) => void;
  onRemoveWinner: (winnerId: string) => void;
  onClearWinners: () => void;
  onOpenBattleRoyale: () => void;
  onOpenVictoryCard: (winner: Winner) => void;
  onOpenCertificate?: (winner: Winner) => void;
  onOpenMonteCarlo: () => void;
  onOpenPrizeQueue: () => void;
  onRestoreState?: (state: { settings: RaffleSettings; participants: Participant[]; winners: Winner[] }) => void;
  onResetToSample?: () => void;
  onResetCoinsOnly?: () => void;
}

export const DrawSection: React.FC<DrawSectionProps> = ({
  computed,
  settings,
  winners,
  participants = [],
  isDrawing,
  currentDisplayNumber,
  onDraw,
  onWheelSpinStart,
  onWheelSpinEnd,
  onUpdateSettings,
  onRemoveWinner,
  onClearWinners,
  onOpenBattleRoyale,
  onOpenVictoryCard,
  onOpenCertificate,
  onOpenMonteCarlo,
  onOpenPrizeQueue,
  onRestoreState = () => {},
  onResetToSample = () => {},
  onResetCoinsOnly = () => {},
}) => {
  const { t, formatDateTime } = useLanguage();
  const [isPrizeModalOpen, setIsPrizeModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isConfirmingClearWinners, setIsConfirmingClearWinners] = useState(false);

  const latestWinner = winners.length > 0 ? winners[0] : null;
  const eligibleCount = computed.eligibleTickets.length;
  const canDraw = eligibleCount > 0 && !isDrawing;

  const currentPrizeName = settings.prizeName || settings.currentPrize || t.overlay.officialPrizeFallback;

  const handleCopyWinner = (winner: Winner) => {
    const text = `GIO DA SORTE: ${winner.name} · ${t.overlay.ticketLabel} #${winner.number} (${winner.prize || currentPrizeName})`;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(winner.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  return (
    <div className="space-y-5">
      {/* Prize Configuration Modal */}
      <PrizeConfigModal
        isOpen={isPrizeModalOpen}
        onClose={() => setIsPrizeModalOpen(false)}
        currentPrizeName={currentPrizeName}
        currentPrizeImage={settings.prizeImage}
        onSavePrize={(name, image) => {
          onUpdateSettings({
            prizeName: name,
            currentPrize: name,
            prizeImage: image,
          });
        }}
      />

      {/* Settings, Rules & Backup Modal */}
      <SettingsBackupModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        settings={settings}
        participants={participants}
        winners={winners}
        computed={computed}
        onUpdateSettings={onUpdateSettings}
        onRestoreState={onRestoreState}
        onResetToSample={onResetToSample}
        onResetCoinsOnly={onResetCoinsOnly}
      />

      {/* Arena & Drawing Operations */}
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* Card de Destaque do Prêmio (Nome do Prêmio + Imagem do Prêmio) */}
        <Card variant="highlight" padding="sm" accent="primary" className="relative overflow-hidden">
          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-stretch justify-between gap-3.5">
            <div className="flex items-center gap-3.5 min-w-0 w-full">
              {/* Prize Image Thumbnail with Official Design System Border */}
              <button
                type="button"
                onClick={() => setIsPrizeModalOpen(true)}
                aria-label={`${t.draw.configPrizeAndImage} (${currentPrizeName})`}
                className="w-16 h-16 rounded-[var(--gio-radius-lg)] bg-gio-bg-deep border-2 border-[var(--gio-primary-border)] hover:border-gio-primary flex items-center justify-center overflow-hidden shrink-0 shadow-[var(--gio-shadow-primary)] cursor-pointer group hover:scale-105 gio-transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gio-primary"
                title={t.draw.configPrizeAndImage}
              >
                {settings.prizeImage ? (
                  <img
                    src={settings.prizeImage}
                    alt={currentPrizeName}
                    className="w-full h-full object-cover group-hover:opacity-90"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-[#7CA0FF] p-1">
                    <Gift className="w-7 h-7" />
                    <span className="text-[9px] font-bold text-gio-text-secondary uppercase tracking-tighter">
                      {t.draw.noPhoto}
                    </span>
                  </div>
                )}
              </button>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="active">{t.draw.prizeInPlay}</Badge>
                  {settings.prizeImage && (
                    <Badge variant="success" icon={<CheckCircle2 className="w-3 h-3" />}>
                      {t.draw.photoActive}
                    </Badge>
                  )}
                </div>

                <h3 className="font-display font-black text-lg sm:text-xl text-gio-text-primary truncate">
                  {currentPrizeName}
                </h3>

                <p className="text-xs text-gio-text-secondary line-clamp-2">
                  {settings.prizeImage ? t.draw.prizeWithPhotoHint : t.draw.prizeNoPhotoHint}
                </p>
              </div>
            </div>

            {/* Action Buttons to Open Prize Config & Settings/Backup */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2 w-full sm:w-auto lg:w-full shrink-0">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsPrizeModalOpen(true)}
                leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                className="w-full"
              >
                {t.draw.configPrizeAndImage}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsSettingsModalOpen(true)}
                leftIcon={<Settings className="w-3.5 h-3.5 text-[#7CA0FF]" />}
                className="w-full"
              >
                {t.draw.rulesAndBackup}
              </Button>
            </div>
          </div>
        </Card>

        {/* Visual Arena Card (Drum or Fortune Wheel) */}
        <Card variant="default" padding="md" className="space-y-5">
          {/* Arena Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-1 p-1 bg-[#061026]/90 border border-[#3461B8]/45 rounded-full text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onUpdateSettings({ drawMode: 'drum' });
                }}
                className={`min-h-[42px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full min-w-0 gio-transition cursor-pointer ${
                  settings.drawMode === 'drum'
                    ? 'gio-btn-nav-active text-white font-bold'
                    : 'text-[#9FB3D1] hover:text-white'
                }`}
              >
                <Ticket className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.draw.blueTicket}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onUpdateSettings({ drawMode: 'wheel' });
                }}
                className={`min-h-[42px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full min-w-0 gio-transition cursor-pointer ${
                  settings.drawMode === 'wheel'
                    ? 'gio-btn-nav-active text-white font-bold'
                    : 'text-[#9FB3D1] hover:text-white'
                }`}
              >
                <Disc className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.draw.fortuneWheel}</span>
              </button>
            </div>

            {/* Quick Innovative Triggers */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onOpenBattleRoyale();
              }}
              className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-[#93C5FD] hover:text-white bg-[#0866F5]/20 hover:bg-[#0866F5]/45 border border-[#5CA4FF]/45 rounded-full gio-transition cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 shrink-0 text-[#FCD34D]" />
              <span className="hidden sm:inline">{t.draw.battleRoyale}</span>
              <span className="sm:hidden">{t.draw.elimination}</span>
            </button>
          </div>

          {/* Display: Ticket or Wheel */}
          {settings.drawMode === 'wheel' ? (
            <FortuneWheel
              computed={computed}
              settings={settings}
              isDrawing={isDrawing}
              onSpinStart={onWheelSpinStart || (() => {})}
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
            />
          )}

          {/* Primary Draw Button (Luminous Emerald CTA matching Reference Images) */}
          {settings.drawMode === 'drum' && (
            <div className="max-w-lg mx-auto space-y-4">
              <button
                type="button"
                disabled={!canDraw}
                onClick={() => {
                  triggerHaptic('medium');
                  onDraw();
                }}
                className={`w-full min-h-[54px] py-3.5 px-6 rounded-full font-display font-extrabold text-lg sm:text-xl tracking-wide flex items-center justify-center gap-3 gio-transition active:scale-[0.98] ${
                  canDraw
                    ? 'gio-btn-emerald-cta text-white cursor-pointer'
                    : 'bg-[var(--gio-disabled-bg)] text-[var(--gio-disabled-text)] border border-[var(--gio-disabled-border)] cursor-not-allowed opacity-80'
                }`}
              >
                {isDrawing ? (
                  <>
                    <Sparkles className="w-6 h-6 animate-spin text-white" />
                    <span>{t.draw.drawingNumber}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-6 h-6 fill-white" />
                    <span>{t.draw.drawNow}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Innovation Toolbar (Podium, Card, Monte Carlo) */}
          <div className="pt-2 border-t border-gio-border flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenPrizeQueue}
                className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep hover:bg-gio-surface-elevated border border-gio-border hover:border-gio-border-strong text-gio-text-secondary hover:text-gio-text-primary gio-transition cursor-pointer font-semibold"
              >
                <Award className="w-3.5 h-3.5 text-[#7CA0FF] shrink-0" />
                <span>{t.draw.prizePodiumBtn}</span>
              </button>

              <button
                type="button"
                onClick={onOpenMonteCarlo}
                className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep hover:bg-gio-surface-elevated border border-gio-border hover:border-gio-border-strong text-gio-text-secondary hover:text-gio-text-primary gio-transition cursor-pointer font-semibold"
              >
                <BarChart2 className="w-3.5 h-3.5 text-[#2CE07A] shrink-0" />
                <span>{t.draw.auditBtn}</span>
              </button>
            </div>

            {latestWinner && (
              <div className="flex flex-wrap items-center gap-2">
                {onOpenCertificate && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      onOpenCertificate(latestWinner);
                    }}
                    className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-[var(--gio-radius-sm)] gio-gradient-success border border-[#35D07F]/50 text-white font-bold gio-transition shadow-[0_6px_18px_rgba(1,141,62,0.32)] active:scale-[0.97] cursor-pointer"
                  >
                    <FileBadge2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.overlay.pdfCertificate}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onOpenVictoryCard(latestWinner);
                  }}
                  className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-[var(--gio-radius-sm)] bg-gio-primary hover:bg-gio-primary-hover text-white font-bold gio-transition shadow-[var(--gio-shadow-primary)] active:scale-[0.97] cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.draw.generateVictoryCard}</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick Config Toggles */}
          <div className="bg-gio-surface-elevated border border-gio-border rounded-[var(--gio-radius-lg)] p-3.5 space-y-3 text-xs sm:text-sm">
            <label
              htmlFor="draw-exclude-winners"
              className="flex items-center gap-2.5 cursor-pointer text-gio-text-primary select-none min-h-[28px]"
            >
              <input
                id="draw-exclude-winners"
                type="checkbox"
                checked={settings.exclude}
                onChange={(e) => onUpdateSettings({ exclude: e.target.checked })}
                className="w-4 h-4 rounded bg-gio-bg-deep border-gio-border accent-[var(--gio-primary)] focus:ring-gio-primary"
              />
              <span className="font-medium">{t.draw.excludeWinnersLabel}</span>
            </label>

            <label
              htmlFor="draw-clear-participants-on-finish"
              className="flex items-start gap-2.5 cursor-pointer text-gio-text-primary select-none min-h-[28px]"
            >
              <input
                id="draw-clear-participants-on-finish"
                type="checkbox"
                checked={Boolean(settings.clearParticipantsOnFinish)}
                onChange={(e) =>
                  onUpdateSettings({ clearParticipantsOnFinish: e.target.checked })
                }
                className="mt-0.5 w-4 h-4 rounded bg-gio-bg-deep border-gio-border accent-[var(--gio-primary)] focus:ring-gio-primary shrink-0"
              />
              <span className="leading-snug">
                <span className="font-medium block">{t.draw.clearParticipantsOnFinishLabel}</span>
                <span className="text-[11px] text-gio-text-muted block mt-0.5">
                  {t.draw.clearParticipantsOnFinishHint}
                </span>
              </span>
            </label>

            <div className="pt-2 border-t border-gio-border flex flex-col sm:flex-row sm:items-center gap-2">
              <label
                htmlFor="draw-round-prize-input"
                className="text-gio-text-secondary text-xs font-medium shrink-0"
              >
                {t.draw.roundPrizeLabel}
              </label>
              <div className="flex-1 flex flex-col min-[400px]:flex-row gap-2 min-w-0">
                <input
                  id="draw-round-prize-input"
                  type="text"
                  value={settings.currentPrize || settings.prizeName || ''}
                  onChange={(e) =>
                    onUpdateSettings({
                      currentPrize: e.target.value,
                      prizeName: e.target.value,
                    })
                  }
                  placeholder={t.draw.roundPrizePlaceholder}
                  className="w-full min-w-0 flex-1 min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-[var(--gio-radius-sm)] px-3 py-1.5 text-xs text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-gio-primary gio-transition"
                />
                <button
                  type="button"
                  onClick={() => setIsPrizeModalOpen(true)}
                  className="min-h-[44px] px-3 py-1.5 bg-gio-bg-deep hover:bg-gio-primary border border-gio-border hover:border-gio-primary rounded-[var(--gio-radius-sm)] text-[#7CA0FF] hover:text-white text-xs font-bold gio-transition whitespace-nowrap shrink-0 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3 h-3 shrink-0" />
                  <span>{settings.prizeImage ? t.draw.changePhoto : t.draw.addPhoto}</span>
                </button>
              </div>
            </div>
          </div>
        </Card>

        {/* Winners History Podium */}
        {winners.length > 0 && (
          <Card variant="default" padding="md" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gio-border">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-base text-gio-text-primary">
                  {t.draw.previousWinners}
                </span>
                <Badge variant="active" className="tabular-nums">
                  {winners.length} {winners.length === 1 ? t.draw.drawnSingular : t.draw.drawnPlural}
                </Badge>
              </div>

              {isConfirmingClearWinners ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-rose-400 font-semibold">{t.draw.confirmClear}</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearWinners();
                      setIsConfirmingClearWinners(false);
                    }}
                    className="min-h-[36px] px-3 py-1 text-xs font-bold bg-gio-danger hover:bg-rose-600 text-white rounded-[var(--gio-radius-sm)] gio-transition cursor-pointer"
                  >
                    {t.draw.yesClear}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsConfirmingClearWinners(false)}
                    className="min-h-[36px] px-2.5 py-1 text-xs text-gio-text-secondary hover:text-gio-text-primary gio-transition cursor-pointer"
                  >
                    {t.common.cancel}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsConfirmingClearWinners(true)}
                  className="min-h-[36px] px-2 text-xs text-gio-text-secondary hover:text-rose-400 flex items-center gap-1 gio-transition cursor-pointer font-medium"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.draw.clearHistory}</span>
                </button>
              )}
            </div>

            <div className="divide-y divide-gio-border/70 max-h-72 overflow-y-auto pr-1">
              {winners.map((winner, index) => (
                <div key={winner.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-7 h-7 rounded-full bg-gio-surface-elevated border border-gio-border flex items-center justify-center text-xs font-bold text-gio-text-secondary shrink-0">
                      {index + 1}º
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-sm text-gio-text-primary truncate">
                          {winner.name}
                        </span>
                        <span className="bg-gio-primary text-white font-mono font-bold text-xs px-1.5 py-0.5 rounded-[var(--gio-radius-sm)] tabular-nums shrink-0">
                          #{winner.number}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gio-text-secondary mt-0.5 min-w-0">
                        <span className="truncate max-w-full">{winner.prize || t.draw.standardDraw}</span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center gap-1 text-gio-text-muted shrink-0">
                          <Clock className="w-3 h-3 shrink-0" />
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
                        className="min-w-[40px] min-h-[40px] px-2 flex items-center justify-center gap-1 text-[#35D07F] bg-[#018D3E]/15 hover:bg-[#018D3E]/30 border border-[#35D07F]/35 rounded-[var(--gio-radius-sm)] gio-transition active:scale-[0.96] cursor-pointer"
                      >
                        <FileBadge2 className="w-4 h-4 shrink-0" />
                        <span className="hidden sm:inline text-[11px] font-bold">PDF</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenVictoryCard(winner)}
                      title={t.draw.generateVictoryCard}
                      aria-label={`${t.draw.generateVictoryCard}: ${winner.name}`}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#7CA0FF] hover:bg-gio-surface-elevated rounded-[var(--gio-radius-sm)] gio-transition cursor-pointer"
                    >
                      <ImageIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyWinner(winner)}
                      title={t.common.copy}
                      aria-label={`${t.common.copy}: ${winner.name}`}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center text-gio-text-secondary hover:text-gio-text-primary hover:bg-gio-surface-elevated rounded-[var(--gio-radius-sm)] gio-transition cursor-pointer"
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
                      aria-label={`Remove ${winner.name}`}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center text-gio-text-muted hover:text-rose-400 hover:bg-rose-500/15 rounded-[var(--gio-radius-sm)] gio-transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

