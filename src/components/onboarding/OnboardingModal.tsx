import React, { useEffect, useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Cloud,
  Compass,
  HardDrive,
  Layers,
  MessageSquareText,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  Tv,
  Users,
  Video,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { OverlayPortal } from '../ui/OverlayPortal';
import { GioLogo } from '../ui/GioLogo';
import {
  TOOL_CARDS,
  WELCOME_FEATURES,
  type OnboardingToolIconId,
} from './onboardingData';
import type { OnboardingStage } from '../../utils/onboardingStorage';
import type { AppTabId, StageActionId } from '../navigation/navConfig';

export interface FirstRaffleDraftParticipant {
  name: string;
  coins: number;
}

export interface FirstRaffleSetupPayload {
  raffleType: 'proportional' | 'comments';
  title: string;
  prizeName: string;
  rate: number;
  participants: FirstRaffleDraftParticipant[];
}

export interface OnboardingModalProps {
  isOpen: boolean;
  stage: Exclude<OnboardingStage, 4>;
  currentUser: FirebaseUser | null;
  syncStatus: 'synced' | 'saving' | 'offline' | 'error';
  reducedMotionOverride: boolean | null;
  onToggleReducedMotion: () => void;
  onChangeStage: (stage: OnboardingStage) => void;
  onStartTour: () => void;
  onOpenAccount: () => void;
  onSelectTab: (tab: AppTabId) => void;
  onStageAction: (action: StageActionId) => void;
  onApplyFirstRaffleSetup: (payload: FirstRaffleSetupPayload) => void;
  onComplete: () => void;
  onSkip: () => void;
  onRestart: () => void;
}

const STAGE_LABELS: Record<OnboardingStage, string> = {
  1: 'Boas-vindas',
  2: 'Ferramentas',
  3: 'Local & Nuvem',
  4: 'Tour Guiado',
  5: 'Primeiro Sorteio',
  6: 'Conclusão',
};

function renderToolIcon(id: OnboardingToolIconId, className = 'w-5 h-5') {
  switch (id) {
    case 'draw':
      return <Layers className={className} aria-hidden="true" />;
    case 'comments':
      return <MessageSquareText className={className} aria-hidden="true" />;
    case 'participants':
      return <Users className={className} aria-hidden="true" />;
    case 'tickets':
      return <Ticket className={className} aria-hidden="true" />;
    case 'stats':
      return <BarChart3 className={className} aria-hidden="true" />;
    case 'history':
      return <Award className={className} aria-hidden="true" />;
    case 'presentation':
      return <Tv className={className} aria-hidden="true" />;
    case 'obs':
      return <Video className={className} aria-hidden="true" />;
  }
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  stage,
  currentUser,
  syncStatus,
  reducedMotionOverride,
  onToggleReducedMotion,
  onChangeStage,
  onStartTour,
  onOpenAccount,
  onSelectTab,
  onStageAction,
  onApplyFirstRaffleSetup,
  onComplete,
  onSkip,
  onRestart,
}) => {
  const systemReducedMotion = useReducedMotion();
  const isReducedMotion = reducedMotionOverride ?? Boolean(systemReducedMotion);

  const dialogRef = useRef<HTMLDivElement>(null);

  // Stage 2: Selected interactive tool card
  const [selectedToolId, setSelectedToolId] = useState<OnboardingToolIconId>('draw');

  // Stage 5: Optional 5-step First Raffle Setup Wizard (never auto-draws!)
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [raffleType, setRaffleType] = useState<'proportional' | 'comments'>('proportional');
  const [draftTitle, setDraftTitle] = useState('Meu Primeiro Sorteio');
  const [draftPrize, setDraftPrize] = useState('Prêmio Especial');
  const [draftRate, setDraftRate] = useState<number>(10);
  const [draftParticipants, setDraftParticipants] = useState<FirstRaffleDraftParticipant[]>([
    { name: 'Ana Silva', coins: 20 },
    { name: 'Lucas Oliveira', coins: 30 },
  ]);
  const [newParticipantName, setNewParticipantName] = useState('');
  const [newParticipantCoins, setNewParticipantCoins] = useState('10');
  const [setupApplied, setSetupApplied] = useState(false);

  // Reset wizard step cleanly whenever entering stage 5
  useEffect(() => {
    if (stage === 5) {
      setWizardStep(1);
      setSetupApplied(false);
    }
  }, [stage]);

  // Focus & keyboard handling (Escape to dismiss/skip without blocking app)
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      dialogRef.current?.focus();
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (stage === 6) {
          onComplete();
        } else {
          onSkip();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, stage, onSkip, onComplete]);

  const activeTool = TOOL_CARDS.find((c) => c.id === selectedToolId) || TOOL_CARDS[0];

  const handleAddDraftParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newParticipantName.trim();
    const parsedCoins = Math.max(1, Math.min(1_000_000, Math.floor(Number(newParticipantCoins) || 10)));
    if (!cleanName) return;
    setDraftParticipants((prev) => [...prev, { name: cleanName, coins: parsedCoins }]);
    setNewParticipantName('');
    setNewParticipantCoins('10');
  };

  const handleRemoveDraftParticipant = (idx: number) => {
    setDraftParticipants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleConfirmFirstRaffleSetup = () => {
    const safeRate = Math.max(1, Math.min(1_000_000, Math.floor(draftRate || 10)));
    onApplyFirstRaffleSetup({
      raffleType,
      title: draftTitle.trim() || 'Meu Primeiro Sorteio',
      prizeName: draftPrize.trim() || 'Prêmio Especial',
      rate: safeRate,
      participants: draftParticipants,
    });
    setSetupApplied(true);
    setWizardStep(5);
  };

  const totalDraftTickets = draftParticipants.reduce(
    (sum, p) => sum + Math.floor(p.coins / Math.max(1, draftRate || 1)),
    0
  );

  const stageProgressPercent = Math.round((stage / 6) * 100);

  return (
    <OverlayPortal isOpen={isOpen}>
      <AnimatePresence>
        {isOpen && (
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            role="dialog"
            aria-modal="true"
            aria-label={`Onboarding GIO DA SORTE — Etapa ${stage} de 6: ${STAGE_LABELS[stage]}`}
          >
            {/* Backdrop — clicking outside dismisses cleanly so the user is never trapped */}
            <motion.div
              onClick={() => (stage === 6 ? onComplete() : onSkip())}
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: isReducedMotion ? 0.1 : 0.22, ease: [0.23, 1, 0.32, 1] }}
              className="fixed inset-0 bg-[#030816]/82 backdrop-blur-md"
            />

            {/* Main Glassmorphic Container */}
            <motion.div
              ref={dialogRef}
              tabIndex={-1}
              initial={isReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
              animate={isReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
              exit={isReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: isReducedMotion ? 0.12 : 0.26, ease: [0.23, 1, 0.32, 1] }}
              className="relative z-10 w-full max-w-[820px] max-h-[92dvh] flex flex-col rounded-[26px] bg-[#07122B]/96 backdrop-blur-2xl border border-[#3B7CEB]/45 shadow-[0_28px_72px_rgba(2,6,20,0.92),0_0_36px_rgba(8,102,245,0.22),inset_0_1px_0_rgba(255,255,255,0.14)] overflow-hidden focus:outline-none"
            >
              {/* Subtle top ambient accent glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[420px] h-[160px] rounded-full bg-gradient-to-r from-[#00D2FF]/18 via-[#0866F5]/24 to-[#7C3AED]/18 blur-3xl"
              />

              {/* Top Header & Progress Stepper */}
              <div className="relative z-10 px-4 sm:px-6 pt-4 pb-3 border-b border-white/10 shrink-0 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <GioLogo size="sm" showSubtitle={false} />
                    <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-[#0D1E42] border border-[#3B7CEB]/40 text-[11px] font-bold text-[#7CA0FF] whitespace-nowrap">
                      Etapa {stage} de 6 · {STAGE_LABELS[stage]}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={onToggleReducedMotion}
                      aria-pressed={isReducedMotion}
                      title="Alternar modo de animações reduzidas"
                      className="min-h-[38px] px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-[11px] font-semibold text-[#9FB3D1] hover:text-white active:scale-[0.96] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
                    >
                      {isReducedMotion ? 'Movimento: Reduzido' : 'Movimento: Suave'}
                    </button>

                    <button
                      type="button"
                      onClick={() => (stage === 6 ? onComplete() : onSkip())}
                      aria-label="Fechar onboarding"
                      className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#9FB3D1] hover:text-white hover:bg-white/10 active:scale-[0.95] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
                    >
                      <X className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Visual 6-Stage Progress Indicator */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[#9FB3D1] sm:hidden">
                    <span className="font-semibold text-white">
                      Etapa {stage} de 6 · {STAGE_LABELS[stage]}
                    </span>
                    <span className="font-mono tabular-nums">{stageProgressPercent}%</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={stage}
                    aria-valuemin={1}
                    aria-valuemax={6}
                    aria-label="Progresso do onboarding"
                    className="grid grid-cols-6 gap-1.5"
                  >
                    {([1, 2, 3, 4, 5, 6] as OnboardingStage[]).map((stepNum) => {
                      const isDone = stepNum < stage;
                      const isCurrent = stepNum === stage;
                      return (
                        <button
                          key={stepNum}
                          type="button"
                          onClick={() => {
                            if (stepNum === 4) {
                              onStartTour();
                            } else {
                              onChangeStage(stepNum);
                            }
                          }}
                          title={`Ir para Etapa ${stepNum}: ${STAGE_LABELS[stepNum]}`}
                          aria-label={`Etapa ${stepNum}: ${STAGE_LABELS[stepNum]}`}
                          className="group py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF] rounded-full"
                        >
                          <div
                            className={[
                              'h-1.5 rounded-full transition-[background-color,opacity] duration-200',
                              isCurrent
                                ? 'bg-gradient-to-r from-[#00D2FF] to-[#0866F5] shadow-[0_0_12px_rgba(0,210,255,0.65)]'
                                : isDone
                                ? 'bg-[#35D07F]/85'
                                : 'bg-white/12 group-hover:bg-white/25',
                            ].join(' ')}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Scrollable Body Content */}
              <div className="relative z-10 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5">
                {/* ========================================================= */}
                {/* ETAPA 1 — BOAS-VINDAS                                     */}
                {/* ========================================================= */}
                {stage === 1 && (
                  <div className="space-y-5">
                    <div className="text-center max-w-2xl mx-auto space-y-2.5">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00D2FF]/12 border border-[#00D2FF]/35 text-[11px] font-bold uppercase tracking-wider text-[#00D2FF]">
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Primeiros Passos</span>
                      </div>
                      <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight">
                        Bem-vindo ao GIO DA SORTE!
                      </h2>
                      <p className="text-sm sm:text-[15px] text-[#C8D8F0] leading-relaxed">
                        Sua plataforma completa para criar, gerenciar e realizar sorteios com praticidade, transparência e segurança.
                      </p>
                    </div>

                    {/* Visual Overview Grid (6 Capabilities) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {WELCOME_FEATURES.map((feat) => (
                        <div
                          key={feat.id}
                          className="rounded-2xl bg-[#0B1730]/90 border border-[#2A4C90]/50 p-3.5 flex items-start gap-3"
                        >
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0866F5]/30 to-[#00D2FF]/20 border border-[#5CA4FF]/40 flex items-center justify-center shrink-0 text-[#00D2FF]">
                            {renderToolIcon(feat.id, 'w-5 h-5')}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-display font-bold text-white leading-snug">
                              {feat.title}
                            </h3>
                            <p className="text-xs text-[#9FB3D1] mt-0.5 leading-relaxed">
                              {feat.subtitle}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-2xl bg-[#091836]/80 border border-[#35D07F]/30 px-4 py-3 flex items-center gap-3 text-xs text-[#C8D8F0]">
                      <ShieldCheck className="w-5 h-5 text-[#35D07F] shrink-0" aria-hidden="true" />
                      <span>
                        Você pode explorar este guia em menos de 1 minuto ou fechar quando quiser — nada bloqueia seu acesso ao aplicativo.
                      </span>
                    </div>
                  </div>
                )}

                {/* ========================================================= */}
                {/* ETAPA 2 — CONHEÇA AS FERRAMENTAS (8 CARDS INTERATIVOS)    */}
                {/* ========================================================= */}
                {stage === 2 && (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white tracking-tight">
                        Conheça as Ferramentas
                      </h2>
                      <p className="text-xs sm:text-sm text-[#9FB3D1]">
                        Selecione qualquer módulo abaixo para ver como ele funciona e o resultado que entrega no seu sorteio.
                      </p>
                    </div>

                    {/* Active Tool Live Visual Preview Panel */}
                    <div className="rounded-2xl bg-gradient-to-br from-[#0D1E42]/95 via-[#091734]/95 to-[#0B1530]/95 border border-[#00D2FF]/40 p-4 sm:p-5 shadow-[0_12px_32px_rgba(3,10,28,0.6)]">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#00D2FF]/15 border border-[#00D2FF]/35 text-[10px] font-mono font-bold text-[#00D2FF]">
                              {activeTool.previewBadge}
                            </span>
                            <span className="text-[11px] font-semibold text-[#35D07F]">
                              {activeTool.mechanismLabel} → {activeTool.outcomeLabel}
                            </span>
                          </div>
                          <h3 className="font-display font-extrabold text-lg text-white">
                            {activeTool.title}
                          </h3>
                          <p className="text-xs sm:text-[13px] text-[#C8D8F0] leading-relaxed">
                            {activeTool.shortDescription}
                          </p>
                        </div>

                        {/* Compact Metric Preview Box */}
                        <div className="sm:w-[210px] shrink-0 rounded-xl bg-[#050D20]/90 border border-[#3B7CEB]/40 p-3.5 text-center space-y-1">
                          <div className="mx-auto w-9 h-9 rounded-xl bg-[#0866F5]/25 border border-[#5CA4FF]/40 flex items-center justify-center text-[#00D2FF]">
                            {renderToolIcon(activeTool.id, 'w-5 h-5')}
                          </div>
                          <div className="font-mono font-extrabold text-base text-white tabular-nums">
                            {activeTool.previewMetric}
                          </div>
                          <div className="text-[11px] text-[#9FB3D1] leading-snug">
                            {activeTool.previewDetail}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 8 Interactive Tool Cards Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {TOOL_CARDS.map((card) => {
                        const isSelected = card.id === activeTool.id;
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => setSelectedToolId(card.id)}
                            aria-pressed={isSelected}
                            className={[
                              'min-h-[84px] p-3 rounded-2xl text-left flex flex-col justify-between gap-2 active:scale-[0.98] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]',
                              isSelected
                                ? 'bg-gradient-to-br from-[#0866F5]/30 to-[#0131CD]/45 border border-[#00D2FF]/70 shadow-[0_0_20px_rgba(0,210,255,0.2)]'
                                : 'bg-[#0B1730]/85 hover:bg-[#102145] border border-[#244482]/55',
                            ].join(' ')}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div
                                className={[
                                  'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                                  isSelected
                                    ? 'bg-[#00D2FF]/20 text-[#00D2FF] border border-[#00D2FF]/45'
                                    : 'bg-white/[0.06] text-[#8DA8D6] border border-white/10',
                                ].join(' ')}
                              >
                                {renderToolIcon(card.id, 'w-4 h-4')}
                              </div>
                              {isSelected && (
                                <span className="w-2 h-2 rounded-full bg-[#00D2FF] shadow-[0_0_8px_#00D2FF]" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-display font-bold text-white leading-tight truncate">
                                {card.title}
                              </div>
                              <div className="text-[11px] text-[#9FB3D1] line-clamp-2 mt-0.5 leading-snug">
                                {card.outcomeLabel}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ========================================================= */}
                {/* ETAPA 3 — MODO LOCAL E MODO NUVEM                         */}
                {/* ========================================================= */}
                {stage === 3 && (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white tracking-tight">
                        Modo Local e Modo Nuvem
                      </h2>
                      <p className="text-xs sm:text-sm text-[#9FB3D1]">
                        Escolha como seus sorteios são armazenados. Você pode começar no navegador agora e conectar na nuvem quando desejar.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {/* Modo Local Card */}
                      <div
                        className={[
                          'rounded-2xl p-4 sm:p-5 border flex flex-col justify-between gap-4',
                          !currentUser
                            ? 'bg-[#0D1E42]/90 border-[#00D2FF]/55 shadow-[0_0_24px_rgba(0,210,255,0.14)]'
                            : 'bg-[#0B1730]/85 border-[#244482]/55',
                        ].join(' ')}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="w-11 h-11 rounded-2xl bg-[#F5B942]/15 border border-[#F5B942]/45 flex items-center justify-center text-[#FCD34D]">
                              <HardDrive className="w-5 h-5" aria-hidden="true" />
                            </div>
                            <span
                              className={[
                                'px-2.5 py-1 rounded-full text-[11px] font-bold border',
                                !currentUser
                                  ? 'bg-[#00D2FF]/15 border-[#00D2FF]/45 text-[#00D2FF]'
                                  : 'bg-white/[0.05] border-white/10 text-[#9FB3D1]',
                              ].join(' ')}
                            >
                              {!currentUser ? 'Ativo agora' : 'Disponível sem login'}
                            </span>
                          </div>

                          <div>
                            <h3 className="font-display font-extrabold text-lg text-white">
                              Modo Local
                            </h3>
                            <p className="text-xs text-[#9FB3D1] mt-1 leading-relaxed">
                              Ideal para começar imediatamente sem criar conta.
                            </p>
                          </div>

                          <ul className="space-y-2 text-xs text-[#C8D8F0]">
                            <li className="flex items-start gap-2">
                              <Check className="w-4 h-4 text-[#35D07F] shrink-0 mt-0.5" aria-hidden="true" />
                              <span>Os dados ficam armazenados localmente no seu navegador atual.</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <Check className="w-4 h-4 text-[#35D07F] shrink-0 mt-0.5" aria-hidden="true" />
                              <span>Não exige cadastro nem login para criar e testar sorteios.</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="w-4 h-4 rounded-full bg-[#F5B942]/20 text-[#FCD34D] flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                                !
                              </span>
                              <span>
                                Ao limpar os dados do navegador ou trocar de dispositivo, os sorteios locais podem ser perdidos.
                              </span>
                            </li>
                          </ul>
                        </div>
                      </div>

                      {/* Modo Nuvem Card */}
                      <div
                        className={[
                          'rounded-2xl p-4 sm:p-5 border flex flex-col justify-between gap-4',
                          currentUser
                            ? 'bg-[#0B2239]/90 border-[#35D07F]/60 shadow-[0_0_24px_rgba(53,208,127,0.16)]'
                            : 'bg-[#0B1730]/85 border-[#3B7CEB]/50',
                        ].join(' ')}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="w-11 h-11 rounded-2xl bg-[#0866F5]/25 border border-[#5CA4FF]/50 flex items-center justify-center text-[#00D2FF]">
                              <Cloud className="w-5 h-5" aria-hidden="true" />
                            </div>
                            <span
                              className={[
                                'px-2.5 py-1 rounded-full text-[11px] font-bold border',
                                currentUser
                                  ? 'bg-[#35D07F]/15 border-[#35D07F]/45 text-[#35D07F]'
                                  : 'bg-[#0866F5]/20 border-[#5CA4FF]/40 text-[#93C5FD]',
                              ].join(' ')}
                            >
                              {currentUser
                                ? syncStatus === 'saving'
                                  ? 'Sincronizando...'
                                  : syncStatus === 'offline'
                                  ? 'Conectado (Offline)'
                                  : 'Conectado na Nuvem'
                                : 'Opcional'}
                            </span>
                          </div>

                          <div>
                            <h3 className="font-display font-extrabold text-lg text-white">
                              Modo Nuvem
                            </h3>
                            <p className="text-xs text-[#9FB3D1] mt-1 leading-relaxed">
                              Para quem realiza sorteios com frequência e usa mais de um aparelho.
                            </p>
                          </div>

                          <ul className="space-y-2 text-xs text-[#C8D8F0]">
                            <li className="flex items-start gap-2">
                              <Check className="w-4 h-4 text-[#35D07F] shrink-0 mt-0.5" aria-hidden="true" />
                              <span>Permite sincronizar seus sorteios com sua conta autenticada.</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <Check className="w-4 h-4 text-[#35D07F] shrink-0 mt-0.5" aria-hidden="true" />
                              <span>Mais segurança contra perda acidental ao trocar de navegador ou dispositivo.</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <Check className="w-4 h-4 text-[#35D07F] shrink-0 mt-0.5" aria-hidden="true" />
                              <span>Você decide quando conectar — a autenticação existente permanece sob seu controle.</span>
                            </li>
                          </ul>
                        </div>

                        <button
                          type="button"
                          onClick={onOpenAccount}
                          className="w-full min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#0866F5] to-[#0131CD] hover:brightness-110 border border-[#5CA4FF]/55 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(8,102,245,0.35)] active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
                        >
                          <Cloud className="w-4 h-4" aria-hidden="true" />
                          <span>{currentUser ? 'Gerenciar Conta na Nuvem' : 'Conectar na Nuvem'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ========================================================= */}
                {/* ETAPA 5 — PRIMEIRO SORTEIO (ASSISTENTE OPCIONAL)          */}
                {/* ========================================================= */}
                {stage === 5 && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white tracking-tight">
                          Configure seu Primeiro Sorteio
                        </h2>
                        <p className="text-xs sm:text-sm text-[#9FB3D1]">
                          Assistente opcional em 5 passos rápidos. Nenhum sorteio será disparado automaticamente.
                        </p>
                      </div>
                      <span className="self-start sm:self-center px-2.5 py-1 rounded-full bg-[#0D1E42] border border-[#3B7CEB]/45 text-[11px] font-mono font-bold text-[#00D2FF] tabular-nums shrink-0">
                        Passo {wizardStep}/5
                      </span>
                    </div>

                    {/* Step 5.1 — Escolher tipo */}
                    {wizardStep === 1 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setRaffleType('proportional')}
                          aria-pressed={raffleType === 'proportional'}
                          className={[
                            'p-4 rounded-2xl text-left border space-y-2 active:scale-[0.98] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]',
                            raffleType === 'proportional'
                              ? 'bg-[#0D214A] border-[#00D2FF]/70 shadow-[0_0_22px_rgba(0,210,255,0.18)]'
                              : 'bg-[#0B1730]/85 border-[#244482]/55 hover:border-[#3B7CEB]/60',
                          ].join(' ')}
                        >
                          <div className="w-10 h-10 rounded-xl bg-[#0866F5]/25 border border-[#5CA4FF]/45 flex items-center justify-center text-[#00D2FF]">
                            <Layers className="w-5 h-5" aria-hidden="true" />
                          </div>
                          <h3 className="font-display font-bold text-base text-white">
                            Mesa de Sorteio (Bilhetes)
                          </h3>
                          <p className="text-xs text-[#9FB3D1] leading-relaxed">
                            Ideal para sorteios com lista de participantes, moedas proporcionais, Roleta, Globo ou Telão.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setRaffleType('comments')}
                          aria-pressed={raffleType === 'comments'}
                          className={[
                            'p-4 rounded-2xl text-left border space-y-2 active:scale-[0.98] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]',
                            raffleType === 'comments'
                              ? 'bg-[#0D214A] border-[#00D2FF]/70 shadow-[0_0_22px_rgba(0,210,255,0.18)]'
                              : 'bg-[#0B1730]/85 border-[#244482]/55 hover:border-[#3B7CEB]/60',
                          ].join(' ')}
                        >
                          <div className="w-10 h-10 rounded-xl bg-[#7C3AED]/25 border border-[#A78BFA]/45 flex items-center justify-center text-[#C4B5FD]">
                            <MessageSquareText className="w-5 h-5" aria-hidden="true" />
                          </div>
                          <h3 className="font-display font-bold text-base text-white">
                            Sorteio por Comentários
                          </h3>
                          <p className="text-xs text-[#9FB3D1] leading-relaxed">
                            Ideal para campanhas em redes sociais com importação de comentários e filtros por palavra-chave.
                          </p>
                        </button>
                      </div>
                    )}

                    {/* Step 5.2 — Informar dados do sorteio */}
                    {wizardStep === 2 && (
                      <div className="rounded-2xl bg-[#0B1730]/90 border border-[#2A4C90]/55 p-4 space-y-3.5">
                        <div>
                          <label htmlFor="onboarding-raffle-title" className="block text-xs font-bold text-[#C8D8F0] mb-1.5">
                            Nome do sorteio
                          </label>
                          <input
                            id="onboarding-raffle-title"
                            type="text"
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            maxLength={80}
                            placeholder="Ex.: Sorteio Especial da Live"
                            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#050D20] border border-[#3461B8]/55 text-sm text-white placeholder-[#6D85AD] focus:outline-none focus:border-[#00D2FF]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="onboarding-raffle-prize" className="block text-xs font-bold text-[#C8D8F0] mb-1.5">
                              Prêmio principal
                            </label>
                            <input
                              id="onboarding-raffle-prize"
                              type="text"
                              value={draftPrize}
                              onChange={(e) => setDraftPrize(e.target.value)}
                              maxLength={80}
                              placeholder="Ex.: Gift Card R$ 200"
                              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#050D20] border border-[#3461B8]/55 text-sm text-white placeholder-[#6D85AD] focus:outline-none focus:border-[#00D2FF]"
                            />
                          </div>

                          {raffleType === 'proportional' && (
                            <div>
                              <label htmlFor="onboarding-raffle-rate" className="block text-xs font-bold text-[#C8D8F0] mb-1.5">
                                Moedas por bilhete
                              </label>
                              <input
                                id="onboarding-raffle-rate"
                                type="number"
                                min={1}
                                max={1000000}
                                value={draftRate}
                                onChange={(e) => setDraftRate(Math.max(1, Number(e.target.value) || 1))}
                                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#050D20] border border-[#3461B8]/55 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-[#00D2FF]"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Step 5.3 — Adicionar participantes iniciais */}
                    {wizardStep === 3 && (
                      <div className="rounded-2xl bg-[#0B1730]/90 border border-[#2A4C90]/55 p-4 space-y-3.5">
                        {raffleType === 'comments' ? (
                          <div className="space-y-2 text-xs text-[#C8D8F0]">
                            <p className="font-semibold text-white">
                              Modo Sorteio por Comentários selecionado
                            </p>
                            <p className="leading-relaxed text-[#9FB3D1]">
                              Ao concluir, abriremos o módulo <strong>Sorteio por Comentários</strong> para que você cole ou importe os comentários diretamente com os filtros desejados.
                            </p>
                          </div>
                        ) : (
                          <>
                            <form onSubmit={handleAddDraftParticipant} className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={newParticipantName}
                                onChange={(e) => setNewParticipantName(e.target.value)}
                                placeholder="Nome do participante"
                                aria-label="Nome do participante"
                                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#050D20] border border-[#3461B8]/55 text-sm text-white placeholder-[#6D85AD] focus:outline-none focus:border-[#00D2FF]"
                              />
                              <input
                                type="number"
                                min={1}
                                value={newParticipantCoins}
                                onChange={(e) => setNewParticipantCoins(e.target.value)}
                                aria-label="Moedas"
                                placeholder="Moedas"
                                className="sm:w-28 min-h-[44px] px-3.5 rounded-xl bg-[#050D20] border border-[#3461B8]/55 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-[#00D2FF]"
                              />
                              <button
                                type="submit"
                                className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#0866F5] to-[#0131CD] border border-[#5CA4FF]/50 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.97] gio-transition cursor-pointer"
                              >
                                <Plus className="w-4 h-4" aria-hidden="true" />
                                <span>Adicionar</span>
                              </button>
                            </form>

                            <div className="space-y-1.5 max-h-44 overflow-y-auto overscroll-contain pr-1">
                              {draftParticipants.length === 0 ? (
                                <p className="text-xs text-[#9FB3D1] py-3 text-center">
                                  Nenhum participante adicionado ainda — você também pode adicionar depois na Mesa de Sorteio.
                                </p>
                              ) : (
                                draftParticipants.map((p, idx) => {
                                  const tickets = Math.floor(p.coins / Math.max(1, draftRate || 1));
                                  return (
                                    <div
                                      key={`${p.name}-${idx}`}
                                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#050D20]/80 border border-white/10 text-xs"
                                    >
                                      <div className="min-w-0">
                                        <span className="font-bold text-white truncate block">{p.name}</span>
                                        <span className="text-[11px] text-[#9FB3D1] font-mono tabular-nums">
                                          {p.coins} moedas · {tickets} {tickets === 1 ? 'bilhete' : 'bilhetes'}
                                        </span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveDraftParticipant(idx)}
                                        aria-label={`Remover ${p.name}`}
                                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#9FB3D1] hover:text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                                      >
                                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                                      </button>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {/* Step 5.4 — Conferir configurações */}
                    {wizardStep === 4 && (
                      <div className="rounded-2xl bg-[#0B1730]/90 border border-[#00D2FF]/40 p-4 space-y-3">
                        <div className="text-xs font-bold uppercase tracking-wider text-[#00D2FF]">
                          Resumo da configuração
                        </div>
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          <div className="rounded-xl bg-[#050D20]/80 border border-white/10 p-3">
                            <dt className="text-[#9FB3D1]">Tipo de sorteio</dt>
                            <dd className="font-bold text-white mt-0.5">
                              {raffleType === 'proportional' ? 'Mesa de Sorteio (Bilhetes)' : 'Sorteio por Comentários'}
                            </dd>
                          </div>
                          <div className="rounded-xl bg-[#050D20]/80 border border-white/10 p-3">
                            <dt className="text-[#9FB3D1]">Título & Prêmio</dt>
                            <dd className="font-bold text-white mt-0.5 truncate">
                              {draftTitle || 'Meu Primeiro Sorteio'} · {draftPrize || 'Prêmio Especial'}
                            </dd>
                          </div>
                          {raffleType === 'proportional' && (
                            <>
                              <div className="rounded-xl bg-[#050D20]/80 border border-white/10 p-3">
                                <dt className="text-[#9FB3D1]">Taxa configurada</dt>
                                <dd className="font-mono font-bold text-white mt-0.5 tabular-nums">
                                  {draftRate} moedas = 1 bilhete
                                </dd>
                              </div>
                              <div className="rounded-xl bg-[#050D20]/80 border border-white/10 p-3">
                                <dt className="text-[#9FB3D1]">Participantes prontos</dt>
                                <dd className="font-mono font-bold text-[#35D07F] mt-0.5 tabular-nums">
                                  {draftParticipants.length} ({totalDraftTickets} bilhetes)
                                </dd>
                              </div>
                            </>
                          )}
                        </dl>

                        <p className="text-[11.5px] text-[#9FB3D1]">
                          Ao confirmar, aplicaremos essas configurações na sua mesa sem realizar nenhum sorteio automático. Você decide o momento exato de sortear.
                        </p>
                      </div>
                    )}

                    {/* Step 5.5 — Configuração concluída */}
                    {wizardStep === 5 && (
                      <div className="rounded-2xl bg-[#0A2238]/90 border border-[#35D07F]/50 p-5 text-center space-y-2.5">
                        <div className="mx-auto w-12 h-12 rounded-2xl bg-[#35D07F]/20 border border-[#35D07F]/50 flex items-center justify-center text-[#35D07F]">
                          <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                        </div>
                        <h3 className="font-display font-extrabold text-lg text-white">
                          {setupApplied ? 'Configuração aplicada com sucesso!' : 'Tudo pronto para continuar'}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#C8D8F0] max-w-md mx-auto leading-relaxed">
                          {raffleType === 'comments'
                            ? 'O módulo de Sorteio por Comentários foi preparado. Nenhum sorteio foi disparado automaticamente.'
                            : 'Sua Mesa de Sorteio foi configurada com o título, prêmio e participantes escolhidos. Nenhum ganhador foi sorteado automaticamente.'}
                        </p>
                      </div>
                    )}

                    {/* Wizard Sub-navigation */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (wizardStep > 1) {
                            setWizardStep((s) => (s - 1) as 1 | 2 | 3 | 4 | 5);
                          } else {
                            onChangeStage(6);
                          }
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-[#C8D8F0] hover:text-white active:scale-[0.97] gio-transition cursor-pointer"
                      >
                        {wizardStep > 1 ? 'Passo anterior' : 'Pular configuração'}
                      </button>

                      {wizardStep < 4 && (
                        <button
                          type="button"
                          onClick={() => setWizardStep((s) => (s + 1) as 1 | 2 | 3 | 4 | 5)}
                          className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#0866F5] to-[#0131CD] border border-[#5CA4FF]/55 text-white text-xs font-bold inline-flex items-center gap-1.5 active:scale-[0.97] gio-transition cursor-pointer"
                        >
                          <span>Avançar passo</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}

                      {wizardStep === 4 && (
                        <button
                          type="button"
                          onClick={handleConfirmFirstRaffleSetup}
                          className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#018D3E] to-[#20C997] border border-[#35D07F]/55 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_6px_18px_rgba(32,201,151,0.32)] active:scale-[0.97] gio-transition cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>Concluir configuração</span>
                        </button>
                      )}

                      {wizardStep === 5 && (
                        <button
                          type="button"
                          onClick={() => onChangeStage(6)}
                          className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#0866F5] to-[#0131CD] border border-[#5CA4FF]/55 text-white text-xs font-bold inline-flex items-center gap-1.5 active:scale-[0.97] gio-transition cursor-pointer"
                        >
                          <span>Ir para conclusão</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* ========================================================= */}
                {/* ETAPA 6 — CONCLUSÃO                                       */}
                {/* ========================================================= */}
                {stage === 6 && (
                  <div className="py-4 text-center max-w-xl mx-auto space-y-5">
                    <div className="mx-auto w-16 h-16 rounded-[22px] bg-gradient-to-br from-[#00D2FF]/25 via-[#0866F5]/30 to-[#35D07F]/25 border border-[#35D07F]/55 flex items-center justify-center shadow-[0_0_32px_rgba(53,208,127,0.28)]">
                      <CheckCircle2 className="w-8 h-8 text-[#35D07F]" aria-hidden="true" />
                    </div>

                    <div className="space-y-2">
                      <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight">
                        Tudo pronto para começar!
                      </h2>
                      <p className="text-sm sm:text-[15px] text-[#C8D8F0] leading-relaxed">
                        Agora você já conhece as principais ferramentas do GIO DA SORTE. Explore a plataforma e aproveite todos os recursos disponíveis.
                      </p>
                    </div>

                    {/* Quick Jump Shortcuts */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onComplete();
                          onSelectTab('draw');
                        }}
                        className="p-3 rounded-2xl bg-[#0B1730]/90 hover:bg-[#102145] border border-[#2A4C90]/55 text-xs active:scale-[0.98] gio-transition cursor-pointer"
                      >
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <Layers className="w-4 h-4 text-[#00D2FF]" aria-hidden="true" />
                          <span>Mesa de Sorteio</span>
                        </div>
                        <div className="text-[#9FB3D1] mt-1">Criar e gerenciar bilhetes</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onComplete();
                          onSelectTab('comment-pro');
                        }}
                        className="p-3 rounded-2xl bg-[#0B1730]/90 hover:bg-[#102145] border border-[#2A4C90]/55 text-xs active:scale-[0.98] gio-transition cursor-pointer"
                      >
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <MessageSquareText className="w-4 h-4 text-[#C4B5FD]" aria-hidden="true" />
                          <span>Comentários</span>
                        </div>
                        <div className="text-[#9FB3D1] mt-1">Sorteios para redes sociais</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onComplete();
                          onStageAction('obs');
                        }}
                        className="p-3 rounded-2xl bg-[#0B1730]/90 hover:bg-[#102145] border border-[#2A4C90]/55 text-xs active:scale-[0.98] gio-transition cursor-pointer"
                      >
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <Video className="w-4 h-4 text-[#35D07F]" aria-hidden="true" />
                          <span>OBS Overlay</span>
                        </div>
                        <div className="text-[#9FB3D1] mt-1">Modo live transparente</div>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky Footer Controls */}
              <div className="relative z-10 px-4 sm:px-6 py-3.5 border-t border-white/10 bg-[#050D20]/85 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                {/* Left action: Skip / Conhecer depois / Rever tutorial */}
                {stage === 1 ? (
                  <button
                    type="button"
                    onClick={onSkip}
                    className="min-h-[44px] px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-[#C8D8F0] hover:text-white text-xs sm:text-sm font-semibold active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
                  >
                    Conhecer depois
                  </button>
                ) : stage === 6 ? (
                  <button
                    type="button"
                    onClick={onRestart}
                    className="min-h-[44px] px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-[#C8D8F0] hover:text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
                  >
                    <RotateCcw className="w-4 h-4 text-[#00D2FF]" aria-hidden="true" />
                    <span>Rever tutorial</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSkip}
                    className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-[#9FB3D1] hover:text-white active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
                  >
                    Pular
                  </button>
                )}

                {/* Right actions: Back + Primary Next CTA */}
                <div className="flex items-center gap-2 ml-auto">
                  {stage > 1 && stage < 6 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (stage === 5) {
                          onStartTour();
                        } else {
                          onChangeStage((stage - 1) as OnboardingStage);
                        }
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
                    >
                      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                      <span>Voltar</span>
                    </button>
                  )}

                  {stage === 1 && (
                    <button
                      type="button"
                      onClick={() => onChangeStage(2)}
                      className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-[#0866F5] to-[#0131CD] hover:brightness-110 border border-[#5CA4FF]/55 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-[0_8px_24px_rgba(8,102,245,0.45)] active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
                    >
                      <span>Começar</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}

                  {stage === 2 && (
                    <button
                      type="button"
                      onClick={() => onChangeStage(3)}
                      className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-[#0866F5] to-[#0131CD] hover:brightness-110 border border-[#5CA4FF]/55 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-[0_8px_24px_rgba(8,102,245,0.45)] active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
                    >
                      <span>Avançar</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}

                  {stage === 3 && (
                    <button
                      type="button"
                      onClick={onStartTour}
                      className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-[#0866F5] to-[#0131CD] hover:brightness-110 border border-[#5CA4FF]/55 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-[0_8px_24px_rgba(8,102,245,0.45)] active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
                    >
                      <Compass className="w-4 h-4 text-[#00D2FF]" aria-hidden="true" />
                      <span>Iniciar Tour Guiado</span>
                    </button>
                  )}

                  {stage === 5 && (
                    <button
                      type="button"
                      onClick={() => onChangeStage(6)}
                      className="min-h-[44px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
                    >
                      <span>Finalizar etapa</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}

                  {stage === 6 && (
                    <button
                      type="button"
                      onClick={onComplete}
                      className="min-h-[44px] px-6 rounded-xl bg-gradient-to-r from-[#018D3E] to-[#20C997] hover:brightness-110 border border-[#35D07F]/55 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-[0_8px_24px_rgba(32,201,151,0.38)] active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
                    >
                      <span>Ir para o início</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </OverlayPortal>
  );
};
