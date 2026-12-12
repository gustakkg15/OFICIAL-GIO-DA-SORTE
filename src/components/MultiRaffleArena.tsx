import React, { useEffect, useRef, useState } from 'react';
import { DrawMode, RaffleSettings, RaffleWorkspace, Winner } from '../types';
import { computeRaffle } from '../utils/raffle';
import { getDynamicTicketFontClass } from '../utils/ticketSizing';
import { triggerHaptic } from '../utils/haptics';
import { useLanguage } from '../i18n/LanguageContext';
import { useGuardedAction } from '../utils/clipboardFeedback';
import { getStage3Feedback } from '../utils/feedbackI18n';
import { IconSwap, MaskedRevealImage, useToast } from './ui/motion';
import {
  Dices,
  Trophy,
  SlidersHorizontal,
  Copy,
  Trash2,
  Plus,
  ArrowUpRight,
  UserPlus,
  Award,
  Sparkles,
  Check,
  RotateCcw,
  FileBadge2,
} from 'lucide-react';

export interface MultiDrawSlotState {
  isDrawing: boolean;
  displayNumber: number | string;
}

interface MultiRaffleArenaProps {
  raffles: RaffleWorkspace[];
  activeRaffleId: string;
  drawStates: Record<string, MultiDrawSlotState>;
  onOpenSingle: (raffleId: string) => void;
  onOpenCreate: () => void;
  onOpenEdit: (raffle: RaffleWorkspace) => void;
  onDuplicateRaffle: (raffleId: string) => void;
  onDeleteRaffle: (raffleId: string) => void;
  onUpdateRaffleSettings: (raffleId: string, patch: Partial<RaffleSettings>) => void;
  onAddParticipantToRaffle: (raffleId: string, name: string, coins: number) => void;
  onDrawRaffle: (raffleId: string) => void;
  onDrawAllEligible: () => void;
  onClearRaffleWinners: (raffleId: string) => void;
  onOpenVictoryCard: (raffleId: string, winner: Winner) => void;
  onOpenCertificate: (raffleId: string, winner: Winner) => void;
}

interface QuickAddDraft {
  name: string;
  coins: string;
}

export const MultiRaffleArena: React.FC<MultiRaffleArenaProps> = ({
  raffles,
  activeRaffleId,
  drawStates,
  onOpenSingle,
  onOpenCreate,
  onOpenEdit,
  onDuplicateRaffle,
  onDeleteRaffle,
  onUpdateRaffleSettings,
  onAddParticipantToRaffle,
  onDrawRaffle,
  onDrawAllEligible,
  onClearRaffleWinners,
  onOpenVictoryCard,
  onOpenCertificate,
}) => {
  const { locale } = useLanguage();
  const fb = getStage3Feedback(locale);
  const toast = useToast();
  const { runGuarded, isBusy } = useGuardedAction(300);

  const [drafts, setDrafts] = useState<Record<string, QuickAddDraft>>({});
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [duplicatedId, setDuplicatedId] = useState<string | null>(null);
  const [addedRoomId, setAddedRoomId] = useState<string | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => clearTimeout(id));
    };
  }, []);

  const flashFlag = (setter: React.Dispatch<React.SetStateAction<string | null>>, id: string) => {
    setter(id);
    const timer = setTimeout(() => {
      setter((prev) => (prev === id ? null : prev));
    }, 1800);
    timersRef.current.push(timer);
  };

  const computedMap = raffles.map((raffle) => ({
    raffle,
    computed: computeRaffle(raffle.participants, raffle.settings, raffle.winners),
  }));

  const totalParticipants = raffles.reduce((acc, r) => acc + r.participants.length, 0);
  const totalEligibleTickets = computedMap.reduce((acc, item) => acc + item.computed.eligibleTickets.length, 0);
  const totalWinners = raffles.reduce((acc, r) => acc + r.winners.length, 0);
  const eligibleRaffleCount = computedMap.filter(
    (item) => item.computed.eligibleTickets.length > 0 && !drawStates[item.raffle.id]?.isDrawing
  ).length;
  const anyDrawing = raffles.some((r) => drawStates[r.id]?.isDrawing);

  const handleQuickAddSubmit = async (e: React.FormEvent, raffle: RaffleWorkspace) => {
    e.preventDefault();
    const draft = drafts[raffle.id] || { name: '', coins: String(raffle.settings.rate || 100) };
    const cleanName = draft.name.trim();
    const numericCoins = Math.max(0, Math.floor(Number(draft.coins) || raffle.settings.rate || 100));
    if (!cleanName) return;

    await runGuarded(`quick-add-${raffle.id}`, () => {
      onAddParticipantToRaffle(raffle.id, cleanName, numericCoins);
      setDrafts((prev) => ({
        ...prev,
        [raffle.id]: { name: '', coins: String(raffle.settings.rate || 100) },
      }));
      flashFlag(setAddedRoomId, raffle.id);
      toast.success(fb.participantAdded(cleanName, numericCoins));
    });
  };

  const handleDuplicate = async (raffle: RaffleWorkspace) => {
    await runGuarded(`dup-${raffle.id}`, () => {
      triggerHaptic('light');
      onDuplicateRaffle(raffle.id);
      flashFlag(setDuplicatedId, raffle.id);
      toast.success(fb.roomDuplicated(raffle.name));
    });
  };

  const handleClearWinners = async (raffle: RaffleWorkspace) => {
    await runGuarded(`clear-${raffle.id}`, () => {
      onClearRaffleWinners(raffle.id);
      toast.info(fb.roomWinnersCleared(raffle.name));
    });
  };

  return (
    <div className="space-y-5">
      {/* Arena Overview & Batch Action Bar */}
      <div className="gio-glass rounded-[24px] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-5 gap-y-3 text-xs text-gio-text-secondary tabular-nums">
          <div>
            <span className="text-gio-text-muted uppercase tracking-wider text-[10px] font-bold block">
              Salas Ativas
            </span>
            <span className="text-lg font-extrabold text-gio-white">{raffles.length}</span>
          </div>
          <div className="h-7 w-px bg-white/[0.08] hidden sm:block" />
          <div>
            <span className="text-gio-text-muted uppercase tracking-wider text-[10px] font-bold block">
              Participantes
            </span>
            <span className="text-lg font-extrabold text-gio-white">
              {totalParticipants.toLocaleString('pt-BR')}
            </span>
          </div>
          <div className="h-7 w-px bg-white/[0.08] hidden sm:block" />
          <div>
            <span className="text-gio-text-muted uppercase tracking-wider text-[10px] font-bold block">
              Bilhetes Elegíveis
            </span>
            <span className="text-lg font-extrabold text-[#7CA0FF]">
              {totalEligibleTickets.toLocaleString('pt-BR')}
            </span>
          </div>
          <div className="h-7 w-px bg-white/[0.08] hidden sm:block" />
          <div>
            <span className="text-gio-text-muted uppercase tracking-wider text-[10px] font-bold block">
              Ganhadores
            </span>
            <span className="text-lg font-extrabold text-[#35D07F]">
              {totalWinners.toLocaleString('pt-BR')}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('medium');
              onDrawAllEligible();
            }}
            disabled={eligibleRaffleCount === 0}
            className="h-11 px-5 rounded-full gio-btn-luminous disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold flex items-center gap-2 gio-transition whitespace-nowrap cursor-pointer gio-icon-bold"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {anyDrawing
                ? 'Sorteando...'
                : eligibleRaffleCount > 1
                  ? `Sortear Todos (${eligibleRaffleCount})`
                  : 'Sortear Elegível'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onOpenCreate();
            }}
            className="h-11 px-4 rounded-full bg-[#12213D]/85 border border-white/[0.12] hover:border-[#7CA0FF]/45 hover:bg-[#192D54] text-gio-white text-xs font-bold flex items-center gap-1.5 gio-transition whitespace-nowrap cursor-pointer gio-icon-nav"
          >
            <Plus className="w-4 h-4 text-[#7CA0FF]" />
            <span>Adicionar Sala</span>
          </button>
        </div>
      </div>

      {/* Multi-Raffle Simultaneous Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {computedMap.map(({ raffle, computed }) => {
          const slot = drawStates[raffle.id] || {
            isDrawing: false,
            displayNumber: raffle.winners.length > 0 ? raffle.winners[0].number : '?',
          };
          const latestWinner = raffle.winners[0] || null;
          const draft = drafts[raffle.id] || { name: '', coins: String(raffle.settings.rate || 100) };
          const isActive = raffle.id === activeRaffleId;
          const isConfirmingDelete = deleteConfirmId === raffle.id;

          return (
            <article
              key={raffle.id}
              className="gio-glass rounded-[26px] overflow-hidden flex flex-col"
            >
              {/* Custom Accent Top Hairline */}
              <div className="h-[3px] w-full" style={{ backgroundColor: raffle.accentColor }} />

              {/* Card Header */}
              <div className="p-4 pb-3 border-b border-gio-border flex flex-wrap sm:flex-nowrap items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-[180px] flex-1">
                  <div
                    className="w-10 h-10 rounded-xl border border-white/10 flex items-center justify-center shrink-0 overflow-hidden"
                    style={{ backgroundColor: `${raffle.accentColor}22` }}
                  >
                    {raffle.settings.prizeImage ? (
                      <MaskedRevealImage
                        src={raffle.settings.prizeImage}
                        alt={raffle.name}
                        containerClassName="w-full h-full"
                        className="w-full h-full object-cover"
                        fallback={<Trophy className="w-4 h-4" style={{ color: raffle.accentColor }} aria-hidden="true" />}
                      />
                    ) : (
                      <Trophy className="w-4 h-4" style={{ color: raffle.accentColor }} aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <h3 className="text-sm sm:text-base font-bold text-[#F8FAFC] truncate">
                        {raffle.name}
                      </h3>
                      {isActive && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#7CA0FF] shrink-0">
                          · Ativo
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#94A3B8] tabular-nums truncate mt-0.5">
                      {raffle.settings.raffleCode || 'GIO-0000'} · {raffle.participants.length} participantes · {computed.eligibleTickets.length.toLocaleString('pt-BR')} bilhetes elegíveis
                    </p>
                  </div>
                </div>

                {/* Card Header Controls (44px Fitts targets + separation before destructive delete) */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenEdit(raffle)}
                    title="Personalizar cor, foto e regras"
                    aria-label={`Personalizar ${raffle.name}`}
                    className="min-h-[44px] min-w-[44px] gio-concentric-inner bg-gio-bg border border-gio-border text-gio-text-secondary hover:text-gio-white hover:border-gio-border-strong flex items-center justify-center gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                  >
                    <SlidersHorizontal className="w-4 h-4 gio-icon-nav" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    disabled={isBusy(`dup-${raffle.id}`)}
                    onClick={() => handleDuplicate(raffle)}
                    title="Duplicar sala"
                    aria-label={`Duplicar ${raffle.name}`}
                    className="min-h-[44px] min-w-[44px] gio-concentric-inner bg-gio-bg border border-gio-border text-gio-text-secondary hover:text-gio-white hover:border-gio-border-strong flex items-center justify-center gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                  >
                    <IconSwap iconKey={duplicatedId === raffle.id ? 'dup-done' : 'dup'}>
                      {duplicatedId === raffle.id ? (
                        <Check className="w-4 h-4 text-[#20C997]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-4 h-4 gio-icon-nav" aria-hidden="true" />
                      )}
                    </IconSwap>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenSingle(raffle.id)}
                    className="min-h-[44px] px-3.5 gio-concentric-inner bg-gio-surface-elevated border border-gio-border hover:border-gio-border-strong text-gio-white text-xs font-semibold flex items-center gap-1.5 gio-transition whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                  >
                    <span>Abrir</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#00A9FF] gio-icon-nav" aria-hidden="true" />
                  </button>

                  {raffles.length > 1 && (
                    isConfirmingDelete ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteRaffle(raffle.id);
                          setDeleteConfirmId(null);
                          toast.info(fb.roomDeleted(raffle.name));
                        }}
                        onBlur={() => setDeleteConfirmId(null)}
                        className="ml-1 min-h-[44px] px-3 gio-concentric-inner bg-rose-600 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                      >
                        <Check className="w-3.5 h-3.5 gio-icon-bold" aria-hidden="true" />
                        <span>Confirmar</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(raffle.id)}
                        title="Excluir sala"
                        aria-label={`Excluir ${raffle.name}`}
                        className="ml-1 min-h-[44px] min-w-[44px] gio-concentric-inner bg-gio-bg border border-gio-border text-gio-text-secondary hover:text-rose-400 hover:border-rose-500/40 flex items-center justify-center gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                      >
                        <Trash2 className="w-4 h-4 gio-icon-nav" aria-hidden="true" />
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
                {/* Inline Live Customization Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-6 space-y-1">
                    <label
                      htmlFor={`multi-prize-${raffle.id}`}
                      className="block text-[10px] font-bold uppercase tracking-wider text-gio-text-muted"
                    >
                      Prêmio em Disputa
                    </label>
                    <input
                      id={`multi-prize-${raffle.id}`}
                      type="text"
                      value={raffle.settings.currentPrize || ''}
                      onChange={(e) =>
                        onUpdateRaffleSettings(raffle.id, { currentPrize: e.target.value })
                      }
                      placeholder="Nome do prêmio..."
                      className="w-full min-h-[44px] px-3 gio-concentric-inner bg-gio-bg border border-[var(--gio-border-input)] text-xs font-medium text-gio-white placeholder-gio-text-muted focus:outline-none focus:border-[#00A9FF] gio-transition"
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <label
                      htmlFor={`multi-rate-${raffle.id}`}
                      className="block text-[10px] font-bold uppercase tracking-wider text-gio-text-muted"
                    >
                      Moedas/Nº
                    </label>
                    <input
                      id={`multi-rate-${raffle.id}`}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={1000000000}
                      value={raffle.settings.rate}
                      onChange={(e) => {
                        const val = Math.max(1, Math.min(1000000000, Math.floor(Number(e.target.value) || 1)));
                        onUpdateRaffleSettings(raffle.id, { rate: val });
                      }}
                      className="w-full min-h-[44px] px-3 gio-concentric-inner bg-gio-bg border border-[var(--gio-border-input)] text-xs font-mono tabular-nums text-gio-white focus:outline-none focus:border-[#00A9FF] gio-transition"
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <label
                      htmlFor={`multi-mode-${raffle.id}`}
                      className="block text-[10px] font-bold uppercase tracking-wider text-gio-text-muted"
                    >
                      Modo
                    </label>
                    <select
                      id={`multi-mode-${raffle.id}`}
                      value={raffle.settings.drawMode}
                      onChange={(e) =>
                        onUpdateRaffleSettings(raffle.id, { drawMode: e.target.value as DrawMode })
                      }
                      className="w-full min-h-[44px] px-2.5 gio-concentric-inner bg-gio-bg border border-[var(--gio-border-input)] text-xs text-gio-white focus:outline-none focus:border-[#00A9FF] gio-transition"
                    >
                      <option value="drum">Tambor</option>
                      <option value="wheel">Roleta</option>
                      <option value="battleroyale">Arena</option>
                    </select>
                  </div>
                </div>

                {/* Independent Live Draw Stage */}
                <div className="rounded-2xl bg-[#050D20]/75 border border-white/[0.1] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Ticket Number Display */}
                    <div
                      className={`min-w-[78px] max-w-full h-14 px-3 rounded-2xl border flex items-center justify-center font-mono font-black tabular-nums tracking-tight shrink-0 whitespace-nowrap transition-[transform,border-color,background-color] duration-200 ease-[var(--gio-ease-out)] ${getDynamicTicketFontClass(
                        slot.displayNumber,
                        'multi-slot',
                        slot.displayNumber !== '?'
                      )}`}
                      style={{
                        borderColor: slot.isDrawing ? raffle.accentColor : 'rgba(124,160,255,0.35)',
                        backgroundColor: slot.isDrawing ? `${raffle.accentColor}26` : 'rgba(11,23,48,0.9)',
                        boxShadow: slot.isDrawing ? `0 0 22px ${raffle.accentColor}44` : '0 0 18px rgba(8,102,245,0.2)',
                        color: '#FFFFFF',
                      }}
                    >
                      {slot.displayNumber === '?'
                        ? '?'
                        : `#${Number(slot.displayNumber).toLocaleString('pt-BR')}`}
                    </div>

                    <div className="min-w-0">
                      {slot.isDrawing ? (
                        <>
                          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: raffle.accentColor }}>
                            Sorteando bilhete...
                          </p>
                          <p className="text-xs text-gio-text-secondary truncate mt-0.5">
                            {computed.eligibleTickets.length.toLocaleString('pt-BR')} bilhetes concorrendo
                          </p>
                        </>
                      ) : latestWinner ? (
                        <>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#35D07F]">
                            Último Ganhador ({raffle.winners.length})
                          </p>
                          <p title={latestWinner.name} className="text-sm font-bold text-gio-white truncate">
                            {latestWinner.name}
                          </p>
                          <p className="text-[11px] text-gio-text-secondary truncate">
                            {latestWinner.prize}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="text-xs font-bold text-gio-white">Pronto para sortear</p>
                          <p className="text-xs text-gio-text-secondary truncate mt-0.5 tabular-nums">
                            {computed.eligibleTickets.length > 0
                              ? `${computed.eligibleTickets.length.toLocaleString('pt-BR')} bilhetes aptos`
                              : 'Adicione participantes com moedas'}
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Draw & Winner Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {latestWinner && !slot.isDrawing && (
                      <>
                        <button
                          type="button"
                          onClick={() => onOpenCertificate(raffle.id, latestWinner)}
                          title="Gerar Certificado Oficial em PDF"
                          className="min-h-[44px] px-3 rounded-xl bg-gio-surface-elevated border border-[#20C997]/30 hover:border-[#20C997] text-[#20C997] text-xs font-semibold flex items-center gap-1.5 gio-transition whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                        >
                          <FileBadge2 className="w-3.5 h-3.5 gio-icon-nav" aria-hidden="true" />
                          <span>PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenVictoryCard(raffle.id, latestWinner)}
                          title="Gerar Card Comemorativo"
                          className="min-h-[44px] px-3 rounded-xl bg-gio-surface-elevated border border-gio-border hover:border-gio-border-strong text-[#00A9FF] text-xs font-semibold flex items-center gap-1.5 gio-transition whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                        >
                          <Award className="w-3.5 h-3.5 gio-icon-nav" aria-hidden="true" />
                          <span>Card</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleClearWinners(raffle)}
                          title="Limpar ganhadores desta sala"
                          aria-label={`Limpar ganhadores de ${raffle.name}`}
                          className="min-h-[44px] min-w-[44px] rounded-xl bg-gio-surface border border-gio-border hover:border-gio-border-strong text-gio-text-secondary hover:text-gio-white flex items-center justify-center gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                        >
                          <RotateCcw className="w-4 h-4 gio-icon-nav" aria-hidden="true" />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('medium');
                        onDrawRaffle(raffle.id);
                      }}
                      disabled={slot.isDrawing || computed.eligibleTickets.length === 0}
                      className="min-h-[44px] px-4 rounded-full gio-btn-luminous disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 gio-transition whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                    >
                      <Dices className="w-4 h-4 gio-icon-bold" aria-hidden="true" />
                      <span>{slot.isDrawing ? 'Girando...' : 'Sortear'}</span>
                    </button>
                  </div>
                </div>

                {/* Quick Inline Add Participant Row */}
                <form
                  onSubmit={(e) => handleQuickAddSubmit(e, raffle)}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-gio-border"
                >
                  <div className="flex-1 flex items-center gap-2 min-w-0">
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [raffle.id]: { ...draft, name: e.target.value },
                        }))
                      }
                      placeholder="Adicionar participante rápido..."
                      aria-label={`Nome do participante para ${raffle.name}`}
                      className="flex-1 min-w-0 min-h-[44px] px-3 gio-concentric-inner bg-gio-bg border border-[var(--gio-border-input)] text-xs text-gio-white placeholder-gio-text-muted focus:outline-none focus:border-[#00A9FF] gio-transition"
                    />
                    <input
                      type="number"
                      min={0}
                      max={1000000000}
                      value={draft.coins}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [raffle.id]: { ...draft, coins: e.target.value },
                        }))
                      }
                      placeholder="Moedas"
                      aria-label={`Moedas para ${raffle.name}`}
                      className="w-24 min-h-[44px] px-2.5 gio-concentric-inner bg-gio-bg border border-[var(--gio-border-input)] text-xs font-mono tabular-nums text-gio-white focus:outline-none focus:border-[#00A9FF] gio-transition"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!draft.name.trim() || isBusy(`quick-add-${raffle.id}`)}
                    className="min-h-[44px] px-4 gio-concentric-inner bg-gio-surface-elevated border border-gio-border hover:border-gio-border-strong disabled:opacity-40 disabled:cursor-not-allowed text-gio-white text-xs font-semibold flex items-center justify-center gap-1.5 gio-transition whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                  >
                    <IconSwap iconKey={addedRoomId === raffle.id ? 'added' : 'add'}>
                      {addedRoomId === raffle.id ? (
                        <Check className="w-3.5 h-3.5 text-[#20C997]" aria-hidden="true" />
                      ) : (
                        <UserPlus className="w-3.5 h-3.5 text-[#00A9FF] gio-icon-nav" aria-hidden="true" />
                      )}
                    </IconSwap>
                    <span>Incluir</span>
                  </button>
                </form>
              </div>
            </article>
          );
        })}

        {/* Add New Raffle Slot Card */}
        <button
          type="button"
          onClick={onOpenCreate}
          className="min-h-[220px] rounded-[26px] border border-dashed border-[#7CA0FF]/35 bg-[#0B1730]/55 hover:bg-[#12213D]/75 hover:border-[#0866F5]/75 p-6 flex flex-col items-center justify-center gap-3 text-center gio-transition cursor-pointer group"
        >
          <div className="w-12 h-12 rounded-full bg-[#12213D]/90 border border-white/[0.12] group-hover:border-[#0866F5] group-hover:shadow-[0_0_20px_rgba(8,102,245,0.4)] flex items-center justify-center gio-transition">
            <Plus className="w-6 h-6 text-[#7CA0FF] gio-icon-bold" />
          </div>
          <div className="space-y-1 max-w-xs">
            <p className="text-sm font-bold text-gio-white">Criar Nova Sala de Sorteio</p>
            <p className="text-xs text-gio-text-secondary">
              Defina cor, prêmio, taxa de bilhetes e participantes próprios para rodar em paralelo na Mesa.
            </p>
          </div>
        </button>
      </div>
    </div>
  );
};
