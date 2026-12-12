import React, { useState, useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { OverlayPortal } from './ui/OverlayPortal';
import { useModalFocusTrap } from './ui/useModalFocusTrap';
import { GIO_EASE, GIO_REDUCED_TRANSITION } from './ui/motion/motionTokens';
import { X, Flame, ShieldAlert, Trophy, Play, RotateCcw, Loader2 } from 'lucide-react';
import { ComputedRaffle, Winner, RaffleSettings } from '../types';
import { playHeartbeat, playEliminationDrop, playWinnerFanfare } from '../utils/audio';
import { fireWinnerConfetti, stopWinnerConfetti } from '../utils/confetti';
import { generateUid, cryptoShuffle } from '../utils/raffle';
import { triggerHaptic } from '../utils/haptics';

interface BattleRoyaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  computed: ComputedRaffle;
  settings: RaffleSettings;
  onRecordWinner: (winner: Winner) => void;
}

export const BattleRoyaleModal: React.FC<BattleRoyaleModalProps> = ({
  isOpen,
  onClose,
  computed,
  settings,
  onRecordWinner,
}) => {
  // Surviving pool of tickets
  const [survivingTickets, setSurvivingTickets] = useState<{ number: number; participantId: string; name: string }[]>([]);
  const [roundNumber, setRoundNumber] = useState(1);
  const [isEliminating, setIsEliminating] = useState(false);
  const [champion, setChampion] = useState<{ number: number; participantId: string; name: string } | null>(null);
  const [recentEliminated, setRecentEliminated] = useState<string[]>([]);

  // Lifecycle, session sequence, timer, and single-winner guards (P1-NEW-01 & P3-AUD-01)
  const eliminationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const battleSessionSeqRef = useRef<number>(0);
  const winnerRecordedRef = useRef<boolean>(false);
  const wasOpenRef = useRef<boolean>(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const prefersReducedMotion = useReducedMotion();

  const clearEliminationTimer = () => {
    if (eliminationTimerRef.current !== null) {
      clearTimeout(eliminationTimerRef.current);
      eliminationTimerRef.current = null;
    }
  };

  const stopConfettiAnimation = () => {
    stopWinnerConfetti();
  };

  // Initialize pool ONLY when modal transitions from closed to open
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      battleSessionSeqRef.current += 1;
      winnerRecordedRef.current = false;
      clearEliminationTimer();
      stopConfettiAnimation();
      setSurvivingTickets([...computed.eligibleTickets]);
      setRoundNumber(1);
      setChampion(null);
      setRecentEliminated([]);
      setIsEliminating(false);
    } else if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      battleSessionSeqRef.current += 1;
      winnerRecordedRef.current = false;
      clearEliminationTimer();
      stopConfettiAnimation();
      setIsEliminating(false);
    }
  }, [isOpen, computed.eligibleTickets]);

  // Cancel any pending timer and active confetti on unmount
  useEffect(() => {
    return () => {
      wasOpenRef.current = false;
      battleSessionSeqRef.current += 1;
      clearEliminationTimer();
      stopConfettiAnimation();
    };
  }, []);

  const handleClose = () => {
    wasOpenRef.current = false;
    battleSessionSeqRef.current += 1;
    clearEliminationTimer();
    stopConfettiAnimation();
    setIsEliminating(false);
    onClose();
  };

  useModalFocusTrap({
    isOpen,
    onClose: handleClose,
    containerRef: dialogRef,
    closeOnEscape: true,
  });

  // Group surviving tickets by participant
  const survivingParticipantsMap = new Map<string, { name: string; ticketsCount: number; numbers: number[] }>();
  survivingTickets.forEach((t) => {
    const existing = survivingParticipantsMap.get(t.participantId);
    if (existing) {
      existing.ticketsCount++;
      existing.numbers.push(t.number);
    } else {
      survivingParticipantsMap.set(t.participantId, {
        name: t.name,
        ticketsCount: 1,
        numbers: [t.number],
      });
    }
  });

  const survivorsList = Array.from(survivingParticipantsMap.entries()).map(([id, data]) => ({
    id,
    ...data,
  }));

  // Perform elimination round
  const handleNextElimination = () => {
    if (isEliminating || survivingTickets.length <= 1 || champion !== null) return;

    clearEliminationTimer();
    stopConfettiAnimation();
    const sessionSeq = battleSessionSeqRef.current;

    setIsEliminating(true);
    playHeartbeat();

    // Determine target size for next round
    const currentCount = survivingTickets.length;
    let targetSurvivors: number;

    if (currentCount > 16) {
      targetSurvivors = Math.max(8, Math.floor(currentCount * 0.5));
    } else if (currentCount > 8) {
      targetSurvivors = 4;
    } else if (currentCount > 4) {
      targetSurvivors = 2;
    } else {
      targetSurvivors = 1;
    }

    // Shuffle and pick target survivors using cryptographic Fisher-Yates
    const shuffled = cryptoShuffle(survivingTickets);
    const survivors = shuffled.slice(0, targetSurvivors);
    const eliminated = shuffled.slice(targetSurvivors);

    // Get eliminated participant names
    const eliminatedNames = Array.from(new Set(eliminated.map((t) => t.name)));

    eliminationTimerRef.current = setTimeout(() => {
      if (sessionSeq !== battleSessionSeqRef.current || !wasOpenRef.current) {
        return;
      }
      eliminationTimerRef.current = null;

      playEliminationDrop();
      setRecentEliminated(eliminatedNames.slice(0, 5));
      setSurvivingTickets(survivors);
      setRoundNumber((r) => r + 1);
      setIsEliminating(false);

      if (targetSurvivors === 1 && survivors.length > 0) {
        // Champion found!
        const champ = survivors[0];
        setChampion(champ);
        if (settings.soundEnabled !== false) {
          playWinnerFanfare(settings.winnerSound);
        }
        fireWinnerConfetti();

        if (!winnerRecordedRef.current) {
          winnerRecordedRef.current = true;
          const winnerRecord: Winner = {
            id: generateUid(),
            participantId: champ.participantId,
            name: champ.name,
            number: champ.number,
            prize: `${settings.currentPrize || 'Sorteio'} (Battle Royale)`,
            drawnAt: Date.now(),
          };
          onRecordWinner(winnerRecord);
        }
      }
    }, 1200);
  };

  const handleReset = () => {
    battleSessionSeqRef.current += 1;
    winnerRecordedRef.current = false;
    clearEliminationTimer();
    stopConfettiAnimation();
    setSurvivingTickets([...computed.eligibleTickets]);
    setRoundNumber(1);
    setChampion(null);
    setRecentEliminated([]);
    setIsEliminating(false);
  };

  return (
    <OverlayPortal isOpen={isOpen}>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="battle-royale-dialog"
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.08 } }
                : { opacity: 0, scale: 0.985, transition: { duration: 0.16, ease: GIO_EASE.out } }
            }
            transition={
              prefersReducedMotion
                ? GIO_REDUCED_TRANSITION
                : { duration: 0.2, ease: GIO_EASE.out }
            }
            className="fixed inset-0 z-[100] gio-min-h-dvh max-h-[100dvh] bg-[#050D20]/94 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain focus:outline-none will-change-transform"
          >
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3 max-w-5xl mx-auto w-full pb-4 border-b border-gio-border">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-xl bg-red-600 text-white font-bold flex items-center justify-center shadow-lg shadow-red-600/30 shrink-0">
            <Flame className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id={titleId} className="font-display font-black text-base sm:text-xl text-white leading-tight truncate">
              Battle Royale dos Bilhetes
            </h2>
            <p id={descriptionId} className="text-[11px] sm:text-xs text-gio-text-secondary truncate">
              Eliminatória por fases até restar o grande campeão
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 gio-icon-nav">
          <button
            type="button"
            onClick={handleReset}
            title="Reiniciar torneio"
            aria-label="Reiniciar torneio"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center p-2 text-gio-text-secondary hover:text-white bg-gio-surface-elevated border border-gio-border hover:border-gio-border-strong rounded-xl gio-transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar Battle Royale"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center p-2 text-gio-text-secondary hover:text-white bg-gio-surface-elevated border border-gio-border hover:border-gio-border-strong active:scale-[0.95] rounded-xl gio-transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Battle Arena */}
      <div className="max-w-4xl w-full mx-auto my-auto py-6 space-y-6">
        {/* Round HUD */}
        <div className="text-center space-y-1.5">
          <div className="inline-flex flex-wrap items-center justify-center gap-1.5 max-w-full px-3 py-1.5 rounded-2xl sm:rounded-full bg-red-950/80 border border-red-800/80 text-red-300 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-center leading-snug">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span className="break-words">
              {champion
                ? 'Torneio Concluído'
                : `Fase ${roundNumber} · Restam ${survivorsList.length} Sobreviventes (${survivingTickets.length} Bilhetes)`}
            </span>
          </div>

          <h3 className="font-display font-black text-2xl sm:text-4xl text-white tracking-tight leading-tight">
            {champion
              ? 'TEMOS UM GRANDE CAMPEÃO!'
              : survivorsList.length === 2
              ? 'DUELO FINAL 1 x 1'
              : survivorsList.length <= 4
              ? 'GRANDE SEMIFINAL'
              : 'Sobrevivência dos Bilhetes'}
          </h3>
        </div>

        {/* Champion Reveal Card */}
        {champion ? (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            transition={
              prefersReducedMotion
                ? GIO_REDUCED_TRANSITION
                : { duration: 0.24, ease: GIO_EASE.out }
            }
            className="bg-gradient-to-br from-amber-400 via-yellow-400 to-amber-500 text-slate-950 rounded-2xl p-5 sm:p-10 text-center shadow-2xl max-w-xl w-full mx-auto space-y-3.5 sm:space-y-4 ring-4 ring-amber-300 overflow-hidden"
          >
            <Trophy className="w-14 h-14 sm:w-16 sm:h-16 mx-auto text-slate-950 fill-amber-300 drop-shadow-md" />
            <div className="text-xs font-black uppercase tracking-widest text-amber-950">Vencedor Supremo</div>
            <div className="text-2xl sm:text-4xl md:text-5xl font-display font-black text-slate-950 tracking-tight [overflow-wrap:anywhere] leading-tight">
              {champion.name}
            </div>
            <div className="font-mono font-black text-lg sm:text-2xl text-slate-950 break-words tabular-nums">
              Bilhete Premiado: #{champion.number.toLocaleString('pt-BR')}
            </div>
            <p className="text-xs font-bold text-amber-950/80">
              Sobreviveu a todas as etapas eliminatórias do Battle Royale!
            </p>
          </motion.div>
        ) : (
          /* Surviving Contenders Grid */
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-72 overflow-y-auto overscroll-contain p-1">
              {survivorsList.map((contender) => (
                <div
                  key={contender.id}
                  className="bg-[#0B1730]/92 border border-[#3461B8]/40 rounded-xl p-2.5 sm:p-3 flex flex-col justify-between min-w-0 transition-[border-color,background-color] duration-150"
                >
                  <div title={contender.name} className="font-bold text-xs sm:text-sm text-white truncate">
                    {contender.name}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] sm:text-xs text-[#9FB3D1] min-w-0">
                    <span className="text-[#FCD34D] font-semibold truncate tabular-nums">
                      {contender.ticketsCount.toLocaleString('pt-BR')}{' '}
                      {contender.ticketsCount === 1 ? 'bilhete' : 'bilhetes'}
                    </span>
                    <span className="text-[10.5px] text-[#859BC0] font-mono truncate">
                      #{contender.numbers[0]}
                      {contender.numbers.length > 1 ? `…` : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Recently eliminated callout */}
            {recentEliminated.length > 0 && (
              <div className="text-center text-xs text-red-400/80 animate-fade-in">
                Eliminados na última rodada: {recentEliminated.join(', ')}
              </div>
            )}
          </div>
        )}

        {/* Elimination Action Button */}
        {!champion && (
          <div className="flex justify-center">
            <button
              type="button"
              disabled={isEliminating || survivingTickets.length <= 1}
              onClick={() => {
                triggerHaptic('medium');
                handleNextElimination();
              }}
              className={`w-full sm:w-auto max-w-full min-h-[52px] py-3.5 px-5 sm:px-8 rounded-xl font-display font-black text-sm sm:text-lg flex items-center justify-center gap-2.5 sm:gap-3 text-center transition-[transform,background-color] duration-150 ease-[var(--gio-ease-out)] active:scale-[0.97] shadow-xl ${
                isEliminating
                  ? 'bg-[var(--gio-disabled-bg)] text-[var(--gio-disabled-text)] border border-[var(--gio-disabled-border)] cursor-not-allowed'
                  : 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/30 cursor-pointer'
              }`}
            >
              {isEliminating ? (
                <>
                  <Loader2
                    data-functional-spinner="true"
                    className="w-5 h-5 animate-spin shrink-0"
                    aria-hidden="true"
                  />
                  <span>Eliminando concorrentes...</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-white shrink-0" aria-hidden="true" />
                  <span>
                    {survivorsList.length === 2 ? 'REVELAR O CAMPEÃO' : `EXECUTAR CORTE DA FASE ${roundNumber}`}
                  </span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="text-center text-xs text-[#9FB3D1]">
        Cada bilhete concorre igualmente. Quem possui mais moedas tem mais bilhetes e maior chance de sobreviver!
      </div>
          </motion.div>
        )}
      </AnimatePresence>
    </OverlayPortal>
  );
};
