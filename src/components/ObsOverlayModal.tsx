import React, { useState, useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { OverlayPortal } from './ui/OverlayPortal';
import { useModalFocusTrap } from './ui/useModalFocusTrap';
import { GIO_EASE, GIO_REDUCED_TRANSITION } from './ui/motion/motionTokens';
import { X, Video, Play, Sparkles, Trophy, Loader2 } from 'lucide-react';
import {
  ComputedRaffle,
  RaffleSettings,
  SequentialRunContext,
  SequentialTransitionState,
  Winner,
} from '../types';
import { getDynamicTicketFontClass } from '../utils/ticketSizing';
import {
  SequentialSpinIndicator,
  SequentialTransitionBanner,
} from './SequentialTransitionBanner';

interface ObsOverlayModalProps {
  isOpen: boolean;
  onClose: () => void;
  computed: ComputedRaffle;
  settings: RaffleSettings;
  latestWinner: Winner | null;
  currentDisplayNumber: number | string;
  isDrawing: boolean;
  sequentialContext?: SequentialRunContext | null;
  sequentialTransition?: SequentialTransitionState | null;
  onSkipSequentialDelay?: () => void;
  onCancelSequential?: () => void;
  onDraw: () => void;
  contextualTip?: React.ReactNode;
}

export const ObsOverlayModal: React.FC<ObsOverlayModalProps> = ({
  isOpen,
  onClose,
  computed,
  settings,
  latestWinner,
  currentDisplayNumber,
  isDrawing,
  sequentialContext,
  sequentialTransition,
  onSkipSequentialDelay,
  onCancelSequential,
  onDraw,
  contextualTip,
}) => {
  const [backgroundMode, setBackgroundMode] = useState<'transparent' | 'green' | 'dark'>('transparent');
  const [showControls, setShowControls] = useState(true);
  const [prizeImgFailed, setPrizeImgFailed] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setPrizeImgFailed(false);
  }, [settings.prizeImage]);

  useModalFocusTrap({
    isOpen,
    onClose,
    containerRef: dialogRef,
    closeOnEscape: true,
    onTopKeyDown: (e) => {
      if (e.code === 'Space' && !isDrawing && computed.eligibleTickets.length > 0) {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'BUTTON' || target.tagName === 'INPUT')) {
          return;
        }
        e.preventDefault();
        onDraw();
      }
    },
  });

  const bgStyle =
    backgroundMode === 'transparent'
      ? 'bg-transparent'
      : backgroundMode === 'green'
      ? 'bg-[#00b140]'
      : 'bg-[#050D20]/94 backdrop-blur-md';

  return (
    <OverlayPortal isOpen={isOpen}>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="obs-overlay-dialog"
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
            className={`fixed inset-0 z-[100] gio-min-h-dvh max-h-[100dvh] flex flex-col justify-between gap-4 p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain ${bgStyle} select-none focus:outline-none will-change-transform`}
          >
            <p id={descriptionId} className="sr-only">
              Overlay de transmissão ao vivo compatível com OBS Studio com modos transparente, chroma verde e escuro.
            </p>
      {/* Streamer Controls Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 max-w-4xl mx-auto w-full p-2.5 rounded-xl bg-gio-surface/95 border border-gio-border text-xs text-white backdrop-blur-md transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-10 hover:opacity-100'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 gio-icon-nav">
          <Video className="w-4 h-4 text-[#00A9FF] shrink-0" aria-hidden="true" />
          <span id={titleId} className="font-bold truncate">GIO DA SORTE · Overlay OBS Studio</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-gio-text-secondary">Fundo:</span>
          <button
            type="button"
            onClick={() => setBackgroundMode('transparent')}
            className={`min-h-[44px] px-3 py-1.5 rounded-lg font-semibold active:scale-[0.97] cursor-pointer gio-transition ${
              backgroundMode === 'transparent' ? 'gio-gradient-primary text-white border border-white/15' : 'bg-gio-surface-elevated text-gio-text-secondary hover:text-white border border-gio-border'
            }`}
          >
            Transparente
          </button>
          <button
            type="button"
            onClick={() => setBackgroundMode('green')}
            className={`min-h-[44px] px-3 py-1.5 rounded-lg font-semibold active:scale-[0.97] cursor-pointer gio-transition ${
              backgroundMode === 'green' ? 'gio-gradient-success text-white border border-[rgb(32_201_151/0.35)]' : 'bg-gio-surface-elevated text-gio-text-secondary hover:text-white border border-gio-border'
            }`}
          >
            Chroma Verde
          </button>
          <button
            type="button"
            onClick={() => setBackgroundMode('dark')}
            className={`min-h-[44px] px-3 py-1.5 rounded-lg font-semibold active:scale-[0.97] cursor-pointer gio-transition ${
              backgroundMode === 'dark' ? 'gio-gradient-primary text-white border border-white/15' : 'bg-gio-surface-elevated text-gio-text-secondary hover:text-white border border-gio-border'
            }`}
          >
            Escuro
          </button>

          <button
            type="button"
            onClick={() => setShowControls(!showControls)}
            className="min-h-[44px] px-3 py-1.5 bg-gio-surface-elevated border border-gio-border text-gio-text-secondary hover:text-white active:scale-[0.97] rounded-lg cursor-pointer gio-transition"
          >
            {showControls ? 'Ocultar barra' : 'Fixar barra'}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Overlay OBS"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center p-1 text-gio-text-secondary hover:text-white active:scale-[0.95] rounded-lg gio-transition cursor-pointer gio-icon-nav"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Contextual First-Visit OBS Tip (automatically hidden when streamer hides bar for clean broadcast capture) */}
      {showControls && contextualTip && (
        <div className="max-w-4xl mx-auto w-full">{contextualTip}</div>
      )}

      {/* Floating Live Stream Card */}
      <div className="max-w-md w-full mx-auto my-auto">
        <div className="bg-gio-surface/95 border border-[#0131CD]/60 gio-concentric-lg p-4 sm:p-6 shadow-[var(--gio-shadow-lg)] backdrop-blur-md text-center space-y-4 gio-media-dark overflow-hidden">
          <div className="flex items-center justify-between gap-2 min-w-0 border-b border-gio-border pb-2 text-xs">
            <span className="font-bold text-[#7CA0FF] uppercase tracking-wider flex items-center gap-1.5 min-w-0">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">GIO DA SORTE · Ao Vivo</span>
            </span>
            <span className="text-gio-text-secondary font-mono shrink-0 tabular-nums">
              {computed.eligibleTickets.length.toLocaleString('pt-BR')}{' '}
              {computed.eligibleTickets.length === 1 ? 'bilhete' : 'bilhetes'}
            </span>
          </div>

          {(settings.currentPrize || settings.prizeImage) && (
            <div className="text-xs font-bold text-white bg-[#0131CD]/24 py-1 px-3 rounded-full border border-[#0131CD]/45 flex items-center justify-center gap-2 mx-auto w-fit max-w-full">
              {settings.prizeImage && !prizeImgFailed && (
                <img
                  src={settings.prizeImage}
                  alt={settings.currentPrize || 'Prêmio'}
                  referrerPolicy="no-referrer"
                  onError={() => setPrizeImgFailed(true)}
                  className="w-5 h-5 rounded-full object-cover border border-white/40 shrink-0"
                />
              )}
              <span className="truncate">Prêmio: {settings.currentPrize || 'Sorteio Oficial'}</span>
            </div>
          )}

          {isDrawing && sequentialContext && (
            <SequentialSpinIndicator context={sequentialContext} compact />
          )}

          {/* Large Number */}
          <div className="py-2 px-2 overflow-hidden">
            <div
              className={`font-mono font-black tabular-nums tracking-tight select-none leading-none whitespace-nowrap ${getDynamicTicketFontClass(
                currentDisplayNumber,
                'obs'
              )} ${
                isDrawing
                  ? 'text-[#93B4FF] scale-105 drop-shadow-md'
                  : latestWinner
                  ? 'text-white drop-shadow-lg'
                  : 'text-gio-text-muted'
              }`}
            >
              {currentDisplayNumber}
            </div>
          </div>

          {/* Winner Details */}
          {latestWinner && !isDrawing ? (
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
              transition={
                prefersReducedMotion
                  ? GIO_REDUCED_TRANSITION
                  : { duration: 0.2, ease: GIO_EASE.out }
              }
              className="gio-gradient-primary text-white p-3 gio-concentric-inner shadow-[var(--gio-shadow-primary)] space-y-0.5 border border-white/20"
            >
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#20C997] flex items-center justify-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-[#20C997]" aria-hidden="true" />
                <span>Ganhador(a)</span>
              </div>
              <div title={latestWinner.name} className="text-xl sm:text-2xl font-display font-black truncate">
                {latestWinner.name}
              </div>
              <div className="text-[11px] font-bold text-white/85">
                Bilhete #{latestWinner.number}
              </div>
            </motion.div>
          ) : (
            <div className="text-xs text-gio-text-secondary">
              {isDrawing ? 'Sorteando ao vivo...' : 'Pressione Espaço ou clique abaixo'}
            </div>
          )}

          {sequentialTransition && !isDrawing && (
            <SequentialTransitionBanner
              variant="stage"
              transition={sequentialTransition}
              onSkipDelay={onSkipSequentialDelay || (() => {})}
              onCancel={onCancelSequential || (() => {})}
            />
          )}

          {/* Draw Trigger */}
          {sequentialTransition?.status !== 'countdown' && (
            <button
              type="button"
              disabled={isDrawing || computed.eligibleTickets.length === 0}
              onClick={() => onDraw()}
              className={`w-full min-h-[46px] py-3 px-4 gio-concentric-inner font-bold text-sm flex items-center justify-center gap-2 gio-transition active:scale-[0.97] gio-icon-bold ${
                !isDrawing && computed.eligibleTickets.length > 0
                  ? 'gio-gradient-primary text-white border border-white/15 shadow-[var(--gio-shadow-primary)] cursor-pointer'
                  : 'bg-gio-surface-elevated text-gio-text-muted border border-gio-border cursor-not-allowed'
              }`}
            >
              {isDrawing ? (
                <>
                  <Loader2
                    data-functional-spinner="true"
                    className="w-4 h-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Sorteando...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" aria-hidden="true" />
                  <span>SORTEAR AO VIVO</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="text-center text-[10px] text-gio-text-muted">
        Dica para o OBS: crie uma fonte de navegador com o tamanho 800x600 e ative a transparência.
      </div>
          </motion.div>
        )}
      </AnimatePresence>
    </OverlayPortal>
  );
};
