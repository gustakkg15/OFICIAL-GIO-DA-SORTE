import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { OverlayPortal } from './ui/OverlayPortal';
import { useModalFocusTrap } from './ui/useModalFocusTrap';
import { GIO_EASE, GIO_REDUCED_TRANSITION } from './ui/motion/motionTokens';
import { X, Crown, Loader2, Play, Gift, Volume2, VolumeX, ShieldCheck } from 'lucide-react';
import {
  ComputedRaffle,
  RaffleSettings,
  SequentialRunContext,
  SequentialTransitionState,
  Winner,
} from '../types';
import { GioBrandLogo } from './ui/GioBrandLogo';
import { getDynamicTicketFontClass } from '../utils/ticketSizing';
import { triggerHaptic } from '../utils/haptics';
import { playCoinChime } from '../utils/audio';
import {
  SequentialSpinIndicator,
  SequentialTransitionBanner,
} from './SequentialTransitionBanner';

interface PresentationModalProps {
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
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export const PresentationModal: React.FC<PresentationModalProps> = ({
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
  soundEnabled,
  onToggleSound,
}) => {
  const [prizeImgFailed, setPrizeImgFailed] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setPrizeImgFailed(false);
  }, [settings.prizeImage]);

  const isCountingDown = sequentialTransition?.status === 'countdown';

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
        if (isCountingDown && onSkipSequentialDelay) {
          onSkipSequentialDelay();
        } else {
          onDraw();
        }
      }
    },
  });

  const eligibleCount = computed.eligibleTickets.length;
  const canDraw = eligibleCount > 0 && !isDrawing && !isCountingDown;
  const showWinner = Boolean(latestWinner && !isDrawing);

  return (
    <OverlayPortal isOpen={isOpen}>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="presentation-stage-dialog"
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
            className="fixed inset-0 z-[100] gio-min-h-dvh max-h-[100dvh] gio-arena-canvas flex flex-col justify-between p-4 sm:p-8 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain focus:outline-none will-change-transform"
          >
            <h2 id={titleId} className="sr-only">
              Modo Telão ao Vivo — GIO DA SORTE
            </h2>
            <p id={descriptionId} className="sr-only">
              {settings.currentPrize
                ? `Prêmio em Disputa: ${settings.currentPrize}`
                : 'Apresentação ao vivo do sorteio em tela cheia'}
            </p>
      {/* Presentation Top Bar */}
      <div className="flex flex-wrap items-center justify-between max-w-6xl mx-auto w-full gap-3">
        <div className="min-w-0">
          <GioBrandLogo
            size="md"
            subtitle={
              settings.currentPrize
                ? `Prêmio em Disputa: ${settings.currentPrize}`
                : 'Modo Telão ao Vivo'
            }
          />
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onToggleSound();
              if (!soundEnabled) {
                playCoinChime();
              }
            }}
            aria-label={soundEnabled ? 'Silenciar som' : 'Ativar som'}
            className="min-w-[44px] min-h-[44px] p-2.5 text-gio-text-secondary hover:text-white bg-[#12213D]/85 border border-white/[0.12] hover:border-[#7CA0FF]/45 active:scale-[0.95] rounded-full flex items-center justify-center gio-transition cursor-pointer gio-icon-nav"
            title="Alternar som"
          >
            {soundEnabled ? (
              <Volume2 className="w-5 h-5 text-[#7CA0FF]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-5 h-5 text-gio-text-muted" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-gio-text-secondary hover:text-white bg-[#12213D]/85 border border-white/[0.12] hover:border-[#7CA0FF]/45 hover:bg-[#1A2D52] active:scale-[0.97] rounded-full gio-transition cursor-pointer gio-icon-nav"
          >
            <X className="w-4 h-4" />
            <span>Sair do Telão</span>
          </button>
        </div>
      </div>

      {/* Center Giant Arena Stage */}
      <div className="max-w-2xl w-full mx-auto my-auto py-6">
        <div
          className={[
            'rounded-[28px] overflow-hidden px-6 sm:px-14 py-8 sm:py-10 text-center gio-media-dark',
            showWinner ? 'gio-stage-arena-winner' : 'gio-stage-arena',
          ].join(' ')}
        >
          {/* Header Meta */}
          <div className="flex flex-wrap items-center justify-between border-b border-white/[0.1] pb-4 gap-2">
            <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold uppercase tracking-widest text-[#93B4FF]">
              <ShieldCheck className="w-5 h-5 text-[#35D07F] shrink-0" />
              <span>GIO DA SORTE · PALCO OFICIAL</span>
            </div>
            <div className="font-mono text-xs sm:text-sm font-bold text-[#C9D6EA] shrink-0 tabular-nums">
              {eligibleCount.toLocaleString('pt-BR')} BILHETES NO PÁREO
            </div>
          </div>

          {(settings.currentPrize || settings.prizeImage) && (
            <div className="mt-5 flex items-center justify-center gap-3 text-xs sm:text-sm font-bold text-white bg-[#050D20]/65 border border-white/[0.14] py-1.5 px-5 rounded-full mx-auto w-fit max-w-full shadow-md">
              {settings.prizeImage && !prizeImgFailed ? (
                <img
                  src={settings.prizeImage}
                  alt={settings.currentPrize || 'Prêmio'}
                  referrerPolicy="no-referrer"
                  onError={() => setPrizeImgFailed(true)}
                  className="w-7 h-7 rounded-full object-cover border border-white/40 shadow-sm shrink-0"
                />
              ) : (
                <Gift className="w-4 h-4 text-[#FCD34D] shrink-0" />
              )}
              <span className="font-extrabold text-white truncate">{settings.currentPrize || 'Prêmio Oficial'}</span>
            </div>
          )}

          {isDrawing && sequentialContext && (
            <div className="mt-4 max-w-md mx-auto">
              <SequentialSpinIndicator context={sequentialContext} compact />
            </div>
          )}

          {/* Giant Glowing Ticket Capsule */}
          <div className="py-8 sm:py-10 flex flex-col items-center">
            <div className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.22em] text-[#93B4FF] mb-4">
              {isDrawing ? 'Sorteando bilhete...' : showWinner ? 'Número Premiado' : 'Número Sorteado'}
            </div>

            <div className="relative max-w-full drop-shadow-[0_0_24px_rgba(34,211,238,0.45)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-3xl bg-[radial-gradient(circle,rgba(34,211,238,0.38)_0%,rgba(8,102,245,0.35)_55%,transparent_80%)] blur-2xl"
              />
              <div className="relative ticket-notch-lg gio-ticket-capsule rounded-[24px] overflow-hidden min-w-[200px] sm:min-w-[280px] max-w-full px-9 sm:px-14 py-6 sm:py-8">
                <div
                  className={`font-mono font-black tabular-nums tracking-tight leading-none select-none whitespace-nowrap transition-transform duration-75 ${getDynamicTicketFontClass(
                    currentDisplayNumber,
                    'presentation'
                  )} ${
                    isDrawing
                      ? 'text-white scale-105'
                      : showWinner
                        ? 'text-white drop-shadow-[0_8px_24px_rgba(34,211,238,0.45)]'
                        : 'text-white/55'
                  }`}
                >
                  {currentDisplayNumber}
                </div>
              </div>
            </div>
          </div>

          {/* Winner Details */}
          <div className="pt-2 min-h-[104px] flex flex-col items-center justify-center text-center">
            {isDrawing ? (
              <div className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-[#0866F5]/20 border border-[#7CA0FF]/35 text-white font-bold text-base sm:text-lg">
                <Loader2
                  data-functional-spinner="true"
                  className="w-5 h-5 animate-spin text-[#00A9FF] shrink-0"
                  aria-hidden="true"
                />
                <span>Embaralhando e sorteando bilhete...</span>
              </div>
            ) : showWinner && latestWinner ? (
              <div className="space-y-2.5 w-full">
                <div className="flex items-center justify-center gap-2">
                  <Crown className="w-6 h-6 text-[#FCD34D] fill-[#F5B942]/30 drop-shadow-[0_0_12px_rgba(245,185,66,0.7)] shrink-0" />
                  <span className="px-3.5 py-1 rounded-full bg-[#018D3E]/30 border border-[#35D07F]/50 text-xs uppercase font-extrabold tracking-[0.14em] text-[#35D07F]">
                    Ganhador Confirmado
                  </span>
                </div>
                <div className="text-2xl sm:text-4xl md:text-5xl font-display font-black text-white tracking-tight [overflow-wrap:anywhere] drop-shadow-[0_6px_20px_rgba(2,6,18,0.65)]">
                  {latestWinner.name}
                </div>
                <div className="text-xs sm:text-sm font-bold text-[#B8C7E0] [overflow-wrap:anywhere]">
                  Bilhete #{latestWinner.number} · {latestWinner.prize}
                </div>
              </div>
            ) : (
              <div className="text-sm font-bold text-[#B8C7E0]">
                {eligibleCount > 0 ? (
                  <span>Pressione Espaço ou clique em Sortear Agora abaixo</span>
                ) : (
                  <span>Nenhum bilhete disponível no momento.</span>
                )}
              </div>
            )}
          </div>

          {sequentialTransition && !isDrawing && (
            <div className="mt-5 max-w-md mx-auto">
              <SequentialTransitionBanner
                variant="presentation"
                transition={sequentialTransition}
                onSkipDelay={onSkipSequentialDelay || (() => {})}
                onCancel={onCancelSequential || (() => {})}
              />
            </div>
          )}
        </div>

        {/* Big Presentation CTA — Strictly Official Cobalt Blue */}
        <div className="mt-8 flex flex-col items-center gap-3 w-full">
          <button
            type="button"
            disabled={!canDraw}
            onClick={() => {
              triggerHaptic('medium');
              onDraw();
            }}
            className={`w-full sm:w-auto max-w-full py-4 px-6 sm:px-12 rounded-full font-display font-black text-lg sm:text-2xl tracking-wide flex items-center justify-center gap-2.5 sm:gap-3 gio-transition active:scale-[0.97] gio-icon-bold ${
              canDraw
                ? 'gio-btn-luminous text-white cursor-pointer'
                : 'bg-gio-surface-elevated text-gio-text-muted border border-gio-border cursor-not-allowed opacity-60'
            }`}
          >
            {isDrawing ? (
              <>
                <Loader2
                  data-functional-spinner="true"
                  className="w-7 h-7 animate-spin"
                  aria-hidden="true"
                />
                <span>Girando...</span>
              </>
            ) : (
              <>
                <Play className="w-7 h-7 fill-white" aria-hidden="true" />
                <span>SORTEAR AGORA</span>
              </>
            )}
          </button>
          <span className="text-xs text-[#94A3B8]">
            Dica para o apresentador: você pode pressionar a tecla <b className="text-white">Espaço</b> para sortear.
          </span>
        </div>
      </div>

      {/* Footer info */}
      <div className="max-w-6xl mx-auto w-full text-center text-xs text-gio-text-muted">
        GIO DA SORTE · Sorteio proporcional com algoritmo criptográfico · Taxa de {settings.rate} moedas por bilhete
      </div>
          </motion.div>
        )}
      </AnimatePresence>
    </OverlayPortal>
  );
};
