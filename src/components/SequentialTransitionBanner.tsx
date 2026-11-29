import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Pause,
  Play,
  Repeat,
  Timer,
  X,
} from 'lucide-react';
import type { SequentialRunContext, SequentialTransitionState } from '../types';
import { formatSequentialDelaySeconds } from '../utils/sequentialDraw';
import { triggerHaptic } from '../utils/haptics';

interface SequentialStepRailProps {
  total: number;
  completedCount: number;
  activeIndex?: number;
  isFinalStretch?: boolean;
}

export const SequentialStepRail: React.FC<SequentialStepRailProps> = ({
  total,
  completedCount,
  activeIndex,
  isFinalStretch = false,
}) => {
  if (total <= 1) return null;

  const visibleSlots = Math.min(total, 10);

  return (
    <div
      className="flex items-center gap-1.5 w-full"
      role="group"
      aria-label={`Progresso da fila: ${completedCount} de ${total} prêmios`}
    >
      {Array.from({ length: visibleSlots }).map((_, idx) => {
        const isCompleted = idx < completedCount;
        const isCurrent = activeIndex === idx;

        return (
          <div
            key={idx}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
              isCompleted
                ? 'bg-[#35D07F]'
                : isCurrent
                ? isFinalStretch
                  ? 'bg-[#FCD34D]'
                  : 'bg-[#38BDF8]'
                : 'bg-white/[0.12]'
            }`}
          />
        );
      })}
      {total > visibleSlots && (
        <span className="text-[10px] font-mono tabular-nums text-[#8DA8D6] shrink-0">
          +{total - visibleSlots}
        </span>
      )}
    </div>
  );
};

interface SequentialSpinIndicatorProps {
  context: SequentialRunContext;
  compact?: boolean;
}

export const SequentialSpinIndicator: React.FC<SequentialSpinIndicatorProps> = ({
  context,
  compact = false,
}) => {
  const stepLabel =
    context.currentStep > 0
      ? `Prêmio ${context.currentStep} de ${context.totalPrizes}`
      : `Fila de ${context.totalPrizes} ${context.totalPrizes === 1 ? 'prêmio' : 'prêmios'}`;
  const completedCount = context.currentIndex > 0 ? context.currentIndex : 0;

  return (
    <div
      className={`w-full rounded-xl bg-[#071530]/85 border border-[#38BDF8]/30 text-left space-y-2 ${
        compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#7DD3FC]">
          <Repeat className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Sequência automática</span>
          <span aria-hidden="true" className="text-[#4B6B9E]">·</span>
          <span className="font-mono tabular-nums text-white">{stepLabel}</span>
        </span>
        <span className="font-mono tabular-nums text-[#9FB3D1]">
          Atraso {formatSequentialDelaySeconds(context.delayMs)}
        </span>
      </div>

      <SequentialStepRail
        total={context.totalPrizes}
        completedCount={completedCount}
        activeIndex={context.currentIndex >= 0 ? context.currentIndex : undefined}
      />

      {context.upcomingPrizeName && (
        <div className="flex items-center gap-1.5 text-[11px] text-[#9FB3D1] min-w-0">
          <ArrowRight className="w-3 h-3 text-[#FCD34D] shrink-0" aria-hidden="true" />
          <span className="shrink-0 text-[#8DA8D6]">A seguir:</span>
          <span className="font-semibold text-white truncate">{context.upcomingPrizeName}</span>
        </div>
      )}
    </div>
  );
};

interface SequentialTransitionBannerProps {
  transition: SequentialTransitionState;
  onSkipDelay: () => void;
  onCancel: () => void;
  variant?: 'overlay' | 'stage' | 'presentation';
}

export const SequentialTransitionBanner: React.FC<SequentialTransitionBannerProps> = ({
  transition,
  onSkipDelay,
  onCancel,
  variant = 'stage',
}) => {
  const prefersReducedMotion = useReducedMotion();

  if (transition.status === 'completed') {
    return (
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        role="status"
        aria-live="polite"
        className="w-full rounded-xl bg-[#06241B]/90 border border-[#35D07F]/45 px-3.5 py-3 text-left space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#35D07F] shrink-0" aria-hidden="true" />
            <div className="min-w-0 text-xs">
              <span className="font-bold text-white block sm:inline">
                Sequência concluída
              </span>
              <span aria-hidden="true" className="hidden sm:inline mx-1.5 text-[#35D07F]/60">·</span>
              <span className="text-[#A7F3D0] tabular-nums">
                {transition.totalPrizes}{' '}
                {transition.totalPrizes === 1 ? 'prêmio sorteado' : 'prêmios sorteados'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Dispensar aviso de sequência concluída"
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#A7F3D0] hover:text-white hover:bg-white/10 gio-transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <SequentialStepRail
          total={transition.totalPrizes}
          completedCount={transition.totalPrizes}
        />
      </motion.div>
    );
  }

  const elapsed = Math.max(0, transition.delayMs - transition.remainingMs);
  const progress = transition.delayMs > 0 ? Math.min(1, Math.max(0, elapsed / transition.delayMs)) : 1;
  const isFinalStretch = transition.remainingMs <= 1000 || progress >= 0.7;
  const compact = variant === 'stage';

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      role="status"
      aria-live="polite"
      className={`w-full rounded-xl border text-left space-y-2.5 transition-colors duration-200 ${
        isFinalStretch
          ? 'bg-[#121D3A]/95 border-[#FCD34D]/60 shadow-[0_0_24px_rgba(245,185,66,0.16)]'
          : 'bg-[#081633]/95 border-[#38BDF8]/45 shadow-[0_0_20px_rgba(56,189,248,0.14)]'
      } ${compact ? 'p-3.5' : 'p-4'}`}
    >
      {/* Top Row: Transition Context + Live Tabular Countdown */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-white">
            <Timer
              className={`w-3.5 h-3.5 shrink-0 ${
                isFinalStretch ? 'text-[#FCD34D]' : 'text-[#38BDF8]'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">
              {isFinalStretch ? 'Iniciando próximo globo...' : 'Transição automática'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#9FB3D1] tabular-nums">
            <span>
              Prêmio {transition.nextStep} de {transition.totalPrizes}
            </span>
            <span aria-hidden="true" className="text-[#4B6B9E]">·</span>
            <span>Atraso de {formatSequentialDelaySeconds(transition.delayMs)}</span>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div
            className={`font-mono font-black tabular-nums leading-none ${
              compact ? 'text-xl' : 'text-2xl'
            } ${isFinalStretch ? 'text-[#FCD34D]' : 'text-[#38BDF8]'}`}
          >
            {formatSequentialDelaySeconds(transition.remainingMs)}
          </div>
          <div className="text-[10px] font-medium text-[#8DA8D6] mt-0.5">restante</div>
        </div>
      </div>

      {/* Smooth Compositor-Only Countdown Progress Bar */}
      <div
        className="w-full h-2 rounded-full bg-white/[0.08] overflow-hidden"
        role="progressbar"
        aria-label="Tempo restante até o próximo sorteio automático"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <div
          className={`h-full w-full origin-left rounded-full transition-transform duration-75 ease-linear ${
            isFinalStretch
              ? 'bg-gradient-to-r from-[#38BDF8] via-[#F5B942] to-[#FCD34D]'
              : 'bg-gradient-to-r from-[#0866F5] via-[#38BDF8] to-[#35D07F]'
          }`}
          style={{ transform: `scaleX(${Math.max(0.02, progress)})` }}
        />
      </div>

      {/* Explicit Prize-to-Prize Handoff Preview */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs pt-0.5">
        <span className="inline-flex items-center gap-1 text-[#A7F3D0] min-w-0 max-w-[44%]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#35D07F] shrink-0" aria-hidden="true" />
          <span className="truncate">{transition.completedPrizeName}</span>
        </span>
        <ArrowRight
          className={`w-3.5 h-3.5 shrink-0 ${
            isFinalStretch ? 'text-[#FCD34D]' : 'text-[#7CA0FF]'
          }`}
          aria-hidden="true"
        />
        <span className="inline-flex items-center gap-1 min-w-0 flex-1">
          <span className="text-[#8DA8D6] shrink-0">Próximo:</span>
          <span className="font-display font-bold text-white truncate">
            {transition.nextPrizeName}
          </span>
        </span>
      </div>

      {/* Queue Step Progress Rail */}
      <SequentialStepRail
        total={transition.totalPrizes}
        completedCount={transition.completedStep}
        activeIndex={transition.nextPrizeIndex}
        isFinalStretch={isFinalStretch}
      />

      {/* Interactive Controls: Launch Immediately or Pause Sequence */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('medium');
            onSkipDelay();
          }}
          className="flex-1 min-h-[40px] px-3.5 py-2 rounded-[var(--gio-radius-sm)] bg-[#0866F5] hover:bg-[#1D74FA] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap gio-transition active:scale-[0.97] cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-white shrink-0" aria-hidden="true" />
          <span>Sortear próximo agora</span>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onCancel();
          }}
          className="min-h-[40px] px-3.5 py-2 rounded-[var(--gio-radius-sm)] bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.14] text-[#D6E4FA] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap gio-transition active:scale-[0.97] cursor-pointer"
        >
          <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Pausar sequência</span>
        </button>
      </div>
    </motion.div>
  );
};
