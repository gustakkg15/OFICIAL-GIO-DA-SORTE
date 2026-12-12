import React, { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense } from 'react';
import {
  Participant,
  RaffleSettings,
  Winner,
  PublicRaffle,
  RaffleWorkspace,
  MesaViewMode,
  ComputedRaffle,
  SequentialTransitionState,
} from './types';
import {
  getActiveSequentialContext,
  resolveSequentialNextStep,
} from './utils/sequentialDraw';
import { fetchPublicRaffle } from './utils/publicRaffle';
import { isSafeImageUrl } from './utils/security';
import {
  STORAGE_KEY,
  DEFAULT_SETTINGS,
  INITIAL_SAMPLE_PARTICIPANTS,
  computeRaffle,
  secureRandomInt,
  generateUid,
  generateRaffleCode,
} from './utils/raffle';
import {
  isSoundEnabled,
  setSoundEnabled,
  setWinnerSound,
  playTick,
  playWinnerFanfare,
  playCoinChime,
} from './utils/audio';
import { fireWinnerConfetti, stopWinnerConfetti } from './utils/confetti';
import { triggerHaptic } from './utils/haptics';
import { generateRosterHash } from './utils/hash';
import {
  auth,
  db,
  onAuthStateChanged,
  User as FirebaseUser,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { collection, doc, getDocs, setDoc, deleteDoc } from 'firebase/firestore';
import {
  Sidebar,
  Topbar,
  MobileDrawer,
  BottomNavigation,
  AppTabId,
  StageActionId,
} from './components/navigation';
import { DrawSection } from './components/DrawSection';
import { ParticipantManager } from './components/ParticipantManager';
import { PresentationModal } from './components/PresentationModal';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { ContextualTipBanner } from './components/onboarding/ContextualTipBanner';
import type { FirstRaffleSetupPayload } from './components/onboarding/OnboardingModal';
import type { LegalTabId } from './components/LegalDocsModal';
import type { MultiDrawSlotState } from './components/MultiRaffleArena';
import type { RaffleWorkspaceFormValues } from './components/RaffleWorkspaceModal';
import {
  loadOnboardingState,
  saveOnboardingState,
  shouldAutoStartOnboarding,
  markOnboardingStage,
  completeOnboardingState,
  skipOnboardingState,
  restartOnboardingState,
  dismissContextualTipState,
  resetContextualTipsState,
  resolveActiveContextualTip,
  ALL_CONTEXTUAL_TIP_IDS,
  type OnboardingState,
  type OnboardingStage,
  type ContextualTipId,
} from './utils/onboardingStorage';
import {
  ConsentPreferences,
  getStoredConsent,
  saveConsent,
} from './utils/privacyConsent';
import {
  MODAL_Z_INDEX,
  ModalOrchestratorState,
  canTriggerShortcutModal,
  closeModalByType,
  hasActiveModalOverlay,
  openContextualSubmodal,
  openMobileDrawerSafe,
  openPrimaryModal,
} from './utils/modalOrchestrator';
import { DrawCelebrationOverlay } from './components/DrawCelebrationOverlay';
import { RaffleSummaryStrip } from './components/RaffleSummaryStrip';
import { RecentWinnersCard } from './components/RecentWinnersCard';
import { useLanguage } from './i18n/LanguageContext';
import { syncDocumentMetadata } from './seo/metadataManager';
import { TabSkeleton } from './components/ui/motion';
import { Sparkles, Users } from 'lucide-react';

// Route-level & modal-level code splitting to keep the initial draw stage lean and 60fps
const TicketSearch = lazy(() =>
  import('./components/TicketSearch').then((m) => ({ default: m.TicketSearch }))
);
const StatsProbabilities = lazy(() =>
  import('./components/StatsProbabilities').then((m) => ({ default: m.StatsProbabilities }))
);
const DrawHistoryTab = lazy(() =>
  import('./components/DrawHistoryTab').then((m) => ({ default: m.DrawHistoryTab }))
);
const HowItWorks = lazy(() =>
  import('./components/HowItWorks').then((m) => ({ default: m.HowItWorks }))
);
const SupportTab = lazy(() =>
  import('./components/SupportTab').then((m) => ({ default: m.SupportTab }))
);
const MultiRaffleArena = lazy(() =>
  import('./components/MultiRaffleArena').then((m) => ({ default: m.MultiRaffleArena }))
);
const PrintSheetModal = lazy(() =>
  import('./components/PrintSheetModal').then((m) => ({ default: m.PrintSheetModal }))
);
const BattleRoyaleModal = lazy(() =>
  import('./components/BattleRoyaleModal').then((m) => ({ default: m.BattleRoyaleModal }))
);
const VictoryCardModal = lazy(() =>
  import('./components/VictoryCardModal').then((m) => ({ default: m.VictoryCardModal }))
);
const WinnerCertificateModal = lazy(() =>
  import('./components/WinnerCertificateModal').then((m) => ({ default: m.WinnerCertificateModal }))
);
const MonteCarloModal = lazy(() =>
  import('./components/MonteCarloModal').then((m) => ({ default: m.MonteCarloModal }))
);
const PrizeQueueModal = lazy(() =>
  import('./components/PrizeQueueModal').then((m) => ({ default: m.PrizeQueueModal }))
);
const ObsOverlayModal = lazy(() =>
  import('./components/ObsOverlayModal').then((m) => ({ default: m.ObsOverlayModal }))
);
const AccountModal = lazy(() =>
  import('./components/AccountModal').then((m) => ({ default: m.AccountModal }))
);
const RaffleFinderModal = lazy(() =>
  import('./components/RaffleFinderModal').then((m) => ({ default: m.RaffleFinderModal }))
);
const LegalDocsModal = lazy(() =>
  import('./components/LegalDocsModal').then((m) => ({ default: m.LegalDocsModal }))
);
const SettingsBackupModal = lazy(() =>
  import('./components/SettingsBackupModal').then((m) => ({ default: m.SettingsBackupModal }))
);
const PrizeConfigModal = lazy(() =>
  import('./components/PrizeConfigModal').then((m) => ({ default: m.PrizeConfigModal }))
);
const RaffleWorkspaceModal = lazy(() =>
  import('./components/RaffleWorkspaceModal').then((m) => ({ default: m.RaffleWorkspaceModal }))
);
const OnboardingModal = lazy(() =>
  import('./components/onboarding/OnboardingModal').then((m) => ({ default: m.OnboardingModal }))
);
const OnboardingTourOverlay = lazy(() =>
  import('./components/onboarding/OnboardingTourOverlay').then((m) => ({
    default: m.OnboardingTourOverlay,
  }))
);

const DEFAULT_RAFFLE_ACCENT_HEXES = [
  '#0131CD',
  '#018D3E',
  '#D97706',
  '#E11D48',
  '#7C3AED',
  '#0891B2',
  '#64748B',
] as const;

const TabLoadingFallback: React.FC<{ variant?: 'draw' | 'search' | 'stats' | 'history' | 'arena' | 'default' }> = ({
  variant = 'default',
}) => <TabSkeleton variant={variant} delayMs={120} label="Carregando módulo..." />;

export interface PrivateRaffleSnapshot {
  uid: string;
  authSeq: number;
  raffles: RaffleWorkspace[];
  signature: string;
  forceAll?: boolean;
}

export function createBaseDefaultSettings(): RaffleSettings {
  return {
    ...DEFAULT_SETTINGS,
    raffleCode: generateRaffleCode(),
    drawMode: 'drum',
    prizes: [
      { id: 'pz1', name: '1º Lugar - Prêmio Principal', rank: 1 },
      { id: 'pz2', name: '2º Lugar - Prêmio Especial', rank: 2 },
      { id: 'pz3', name: '3º Lugar - Prêmio de Participação', rank: 3 },
    ],
  };
}

function generateSafeRaffleId(): string {
  return `raffle-${generateUid()}`;
}

function isValidRaffleDocId(id: unknown): id is string {
  return typeof id === 'string' && id.length > 0 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

function normalizeWorkspaceSettings(raw: unknown): RaffleSettings {
  const baseDefaults = createBaseDefaultSettings();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return baseDefaults;
  }
  const rec = raw as Partial<RaffleSettings>;
  return {
    ...baseDefaults,
    ...rec,
    drawMode: rec.drawMode || 'drum',
    prizes: Array.isArray(rec.prizes) ? rec.prizes : baseDefaults.prizes,
  };
}

function createDefaultWorkspace(
  settings?: RaffleSettings,
  participants?: Participant[],
  winners?: Winner[],
  id = 'default',
  name?: string,
  accentColor = '#0131CD'
): RaffleWorkspace {
  const nextSettings = settings || createBaseDefaultSettings();
  const now = Date.now();
  return {
    id,
    name: name || nextSettings.raffleTitle || 'Sorteio Principal',
    accentColor,
    settings: nextSettings,
    participants: participants ?? [],
    winners: winners ?? [],
    createdAt: now,
    updatedAt: now,
  };
}

function serializeRafflePayload(raffle: RaffleWorkspace): string {
  return JSON.stringify({
    id: raffle.id,
    name: raffle.name,
    accentColor: raffle.accentColor,
    settings: raffle.settings,
    participants: raffle.participants,
    winners: raffle.winners,
  });
}

function serializeAllRafflesSignature(list: RaffleWorkspace[]): string {
  return JSON.stringify(list.map((r) => serializeRafflePayload(r)));
}

function loadInitialWorkspaces(): { raffles: RaffleWorkspace[]; activeRaffleId: string } {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed && Array.isArray(parsed.raffles) && parsed.raffles.length > 0) {
        const normalized: RaffleWorkspace[] = parsed.raffles
          .filter((item: unknown): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item: Record<string, unknown>, idx: number) => {
            const safeSettings = normalizeWorkspaceSettings(item.settings);
            const id = isValidRaffleDocId(item.id)
              ? item.id
              : idx === 0
                ? 'default'
                : generateSafeRaffleId();
            const fallbackPreset = DEFAULT_RAFFLE_ACCENT_HEXES[idx % DEFAULT_RAFFLE_ACCENT_HEXES.length];
            return {
              id,
              name:
                typeof item.name === 'string' && item.name.trim()
                  ? item.name.trim()
                  : safeSettings.raffleTitle || `Sorteio #${idx + 1}`,
              accentColor:
                typeof item.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.accentColor)
                  ? item.accentColor
                  : fallbackPreset,
              settings: safeSettings,
              participants: Array.isArray(item.participants) ? (item.participants as Participant[]) : [],
              winners: Array.isArray(item.winners) ? (item.winners as Winner[]) : [],
              createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now() + idx,
              updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
            };
          });

        if (normalized.length > 0) {
          const requestedActive =
            typeof parsed.activeRaffleId === 'string' &&
            normalized.some((r) => r.id === parsed.activeRaffleId)
              ? parsed.activeRaffleId
              : normalized[0].id;
          return { raffles: normalized, activeRaffleId: requestedActive };
        }
      }

      // Backward-compatible migration from legacy single-raffle localStorage payload
      if (parsed && (parsed.settings || parsed.participants || parsed.winners)) {
        const legacySettings = normalizeWorkspaceSettings(parsed.settings);
        const legacyParticipants = Array.isArray(parsed.participants)
          ? (parsed.participants as Participant[])
          : [];
        const legacyWinners = Array.isArray(parsed.winners) ? (parsed.winners as Winner[]) : [];
        const migrated = createDefaultWorkspace(
          legacySettings,
          legacyParticipants,
          legacyWinners,
          'default',
          legacySettings.raffleTitle || 'Sorteio Principal',
          '#0131CD'
        );
        return { raffles: [migrated], activeRaffleId: 'default' };
      }
    }
  } catch {
    // Ignore parse errors
  }

  const initial = createDefaultWorkspace();
  return { raffles: [initial], activeRaffleId: initial.id };
}

function safeFiniteInt(val: unknown, fallback: number, min: number, max = Number.MAX_SAFE_INTEGER): number {
  const n = typeof val === 'number' ? val : typeof val === 'string' && val.trim() !== '' ? Number(val) : NaN;
  if (!Number.isFinite(n)) return fallback;
  const floored = Math.floor(n);
  if (floored < min || floored > max) return fallback;
  return floored;
}

/**
 * Strict validation for winner ticket numbers (P3-AUD-02).
 * Rejects null, undefined, empty/whitespace strings, booleans, NaN, Infinity, objects, arrays, and negative numbers.
 * Accepts valid non-negative integers (including 0 and "0").
 */
export function parseStrictTicketNumber(val: unknown): number | null {
  if (typeof val === 'number') {
    if (!Number.isFinite(val) || !Number.isInteger(val) || val < 0 || val > 1000000000) {
      return null;
    }
    return val;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) {
      return null;
    }
    const n = Number(trimmed);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0 || n > 1000000000) {
      return null;
    }
    return n;
  }
  return null;
}

function persistLocalRafflesState(
  nextRaffles: RaffleWorkspace[],
  nextActiveRaffleId: string,
  ownerUid: string | null
): void {
  try {
    const active = nextRaffles.find((r) => r.id === nextActiveRaffleId) || nextRaffles[0];
    const data = {
      version: 2,
      activeRaffleId: active ? active.id : 'default',
      raffles: nextRaffles,
      settings: active ? active.settings : createBaseDefaultSettings(),
      participants: active ? active.participants : [],
      winners: active ? active.winners : [],
      ownerUid,
      updatedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore local storage errors
  }
}

/**
 * Boundary validation and normalization for external public raffles (P2-NEW-03 & P3-AUD-02).
 * Executes once on data entry so no malformed or partial payload reaches computeRaffle or React render.
 */
export function normalizePublicRaffle(raw: unknown, fallbackCode?: string): PublicRaffle | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const rec = raw as Record<string, unknown>;
  const hasSettingsProp = rec.settings !== undefined && rec.settings !== null;
  if (hasSettingsProp && (typeof rec.settings !== 'object' || Array.isArray(rec.settings))) {
    return null;
  }
  if (rec.participants !== undefined && rec.participants !== null && !Array.isArray(rec.participants)) {
    return null;
  }
  if (rec.winners !== undefined && rec.winners !== null && !Array.isArray(rec.winners)) {
    return null;
  }
  const rawSettings = hasSettingsProp ? (rec.settings as Record<string, unknown>) : null;

  // Reject severely invalid or empty objects that lack any recognizable raffle structure
  const hasRecognizableContent =
    (typeof rec.title === 'string' && rec.title.trim().length > 0) ||
    (typeof rec.raffleTitle === 'string' && rec.raffleTitle.trim().length > 0) ||
    (typeof rec.organizerName === 'string' && rec.organizerName.trim().length > 0) ||
    typeof rec.usedCount === 'number' ||
    typeof rec.rate === 'number' ||
    (typeof rec.prizeName === 'string' && rec.prizeName.trim().length > 0) ||
    rawSettings !== null ||
    Array.isArray(rec.participants) ||
    Array.isArray(rec.winners);

  if (!hasRecognizableContent) {
    return null;
  }

  const candidateCode =
    typeof rec.code === 'string' && rec.code.trim()
      ? rec.code.trim()
      : typeof rawSettings?.raffleCode === 'string' && rawSettings.raffleCode.trim()
        ? rawSettings.raffleCode.trim()
        : typeof fallbackCode === 'string' && fallbackCode.trim()
          ? fallbackCode.trim()
          : '';

  const cleanCode = candidateCode.replace(/^#/, '').trim().toUpperCase();
  if (!cleanCode || cleanCode.length < 2 || cleanCode.length > 64 || /[\s/?&=#<>]/.test(cleanCode)) {
    return null;
  }

  const baseDefaults = createBaseDefaultSettings();
  const organizerName =
    typeof rec.organizerName === 'string' && rec.organizerName.trim()
      ? rec.organizerName.trim()
      : typeof rawSettings?.organizerName === 'string' && rawSettings.organizerName.trim()
        ? rawSettings.organizerName.trim()
        : baseDefaults.organizerName || 'Sorteador Oficial';

  const title =
    typeof rec.title === 'string' && rec.title.trim()
      ? rec.title.trim()
      : typeof rec.raffleTitle === 'string' && rec.raffleTitle.trim()
        ? rec.raffleTitle.trim()
        : typeof rawSettings?.raffleTitle === 'string' && rawSettings.raffleTitle.trim()
          ? rawSettings.raffleTitle.trim()
          : baseDefaults.raffleTitle || 'Sorteio GIO DA SORTE';

  const rate = safeFiniteInt(rawSettings?.rate ?? rec.rate ?? rec.coinsPerTicket, baseDefaults.rate, 1, 1000000000);
  const total = safeFiniteInt(rawSettings?.total ?? rec.total ?? rec.totalTickets, baseDefaults.total, 1, 1000000000);
  const start = safeFiniteInt(rawSettings?.start ?? rec.start, baseDefaults.start, 0, 1000000000);
  const seed = safeFiniteInt(rawSettings?.seed, baseDefaults.seed, -2147483648, 2147483647);
  const spinDuration = safeFiniteInt(rawSettings?.spinDuration, baseDefaults.spinDuration, 500, 60000);

  const order =
    rawSettings?.order === 'asc' || rawSettings?.order === 'desc' || rawSettings?.order === 'random'
      ? rawSettings.order
      : baseDefaults.order;

  const drawMode =
    rawSettings?.drawMode === 'drum' || rawSettings?.drawMode === 'wheel' || rawSettings?.drawMode === 'battleroyale'
      ? rawSettings.drawMode
      : baseDefaults.drawMode;

  const exclude = typeof rawSettings?.exclude === 'boolean' ? rawSettings.exclude : baseDefaults.exclude;

  let prizes = baseDefaults.prizes;
  if (Array.isArray(rawSettings?.prizes)) {
    const validPrizes = rawSettings.prizes
      .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object' && !Array.isArray(p)))
      .filter((p) => typeof p.name === 'string' && p.name.trim().length > 0)
      .map((p, idx) => ({
        id: typeof p.id === 'string' && p.id.trim() ? p.id.trim() : `ext-pz-${idx + 1}`,
        name: String(p.name).trim(),
        rank: safeFiniteInt(p.rank, idx + 1, 1, 1000),
      }));
    if (validPrizes.length > 0) {
      prizes = validPrizes;
    }
  }

  const rawPrizeName =
    typeof rawSettings?.prizeName === 'string' && rawSettings.prizeName.trim()
      ? rawSettings.prizeName.trim()
      : typeof rec.prizeName === 'string' && rec.prizeName.trim()
        ? rec.prizeName.trim()
        : baseDefaults.prizeName;
  const rawCurrentPrize =
    typeof rawSettings?.currentPrize === 'string' && rawSettings.currentPrize.trim()
      ? rawSettings.currentPrize.trim()
      : rawPrizeName || baseDefaults.currentPrize;
  const rawPrizeImageCandidate =
    typeof rawSettings?.prizeImage === 'string'
      ? rawSettings.prizeImage.trim()
      : typeof rec.prizeImage === 'string'
        ? rec.prizeImage.trim()
        : baseDefaults.prizeImage || '';
  const safePrizeImage = isSafeImageUrl(rawPrizeImageCandidate) ? rawPrizeImageCandidate : '';

  const normalizedSettings: RaffleSettings = {
    ...baseDefaults,
    rate,
    total,
    start,
    order,
    seed,
    exclude,
    spinDuration,
    drawMode,
    prizes,
    raffleCode: cleanCode,
    organizerName,
    raffleTitle: title,
    currentPrize: rawCurrentPrize,
    prizeName: rawPrizeName,
    prizeImage: safePrizeImage,
  };

  const normalizedParticipants: Participant[] = Array.isArray(rec.participants)
    ? rec.participants
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object' && !Array.isArray(p)))
        .filter((p) => typeof p.name === 'string' && p.name.trim().length > 0)
        .map((p, idx) => ({
          id: typeof p.id === 'string' && p.id.trim() ? p.id.trim() : `ext-p-${idx + 1}`,
          name: String(p.name).trim(),
          coins: safeFiniteInt(p.coins, 0, 0, 1000000000),
          addedAt: safeFiniteInt(p.addedAt, 0, 0),
        }))
    : [];

  const normalizedWinners: Winner[] = Array.isArray(rec.winners)
    ? rec.winners
        .filter((w): w is Record<string, unknown> => Boolean(w && typeof w === 'object' && !Array.isArray(w)))
        .map((w, idx) => {
          const rawTicket = w.number !== undefined ? w.number : w.ticket;
          const parsedTicket = parseStrictTicketNumber(rawTicket);
          if (typeof w.name !== 'string' || w.name.trim().length === 0 || parsedTicket === null) {
            return null;
          }
          return {
            id: typeof w.id === 'string' && w.id.trim() ? w.id.trim() : `ext-w-${idx + 1}`,
            participantId:
              typeof w.participantId === 'string' && w.participantId.trim()
                ? w.participantId.trim()
                : '',
            name: String(w.name).trim(),
            number: parsedTicket,
            prize:
              typeof w.prize === 'string' && w.prize.trim()
                ? w.prize.trim()
                : 'Prêmio',
            drawnAt: safeFiniteInt(w.drawnAt ?? w.timestamp, 0, 0),
          };
        })
        .filter((w): w is Winner => w !== null)
    : [];

  const usedCount =
    typeof rec.usedCount === 'number' && Number.isFinite(rec.usedCount)
      ? Math.max(0, Math.floor(rec.usedCount))
      : undefined;

  const isSanitizedPublicView =
    typeof rec.isSanitizedPublicView === 'boolean'
      ? rec.isSanitizedPublicView
      : normalizedParticipants.length === 0 && typeof usedCount === 'number';

  return {
    code: cleanCode,
    userId: undefined,
    title,
    organizerName,
    settings: normalizedSettings,
    participants: normalizedParticipants,
    winners: normalizedWinners,
    usedCount,
    isSanitizedPublicView,
    updatedAt:
      typeof rec.updatedAt === 'string' && rec.updatedAt.trim()
        ? rec.updatedAt.trim()
        : new Date(0).toISOString(),
    isLive: typeof rec.isLive === 'boolean' ? rec.isLive : true,
  };
}

export default function App() {
  const { locale, t } = useLanguage();
  const initialWorkspacesRef = useRef<{ raffles: RaffleWorkspace[]; activeRaffleId: string } | null>(null);
  if (initialWorkspacesRef.current === null) {
    initialWorkspacesRef.current = loadInitialWorkspaces();
  }

  const [raffles, setRaffles] = useState<RaffleWorkspace[]>(() => initialWorkspacesRef.current!.raffles);
  const [activeRaffleId, setActiveRaffleId] = useState<string>(() => initialWorkspacesRef.current!.activeRaffleId);
  const [mesaViewMode, setMesaViewMode] = useState<MesaViewMode>('single');
  const [multiDrawStates, setMultiDrawStates] = useState<Record<string, MultiDrawSlotState>>({});
  const multiDrawStatesRef = useRef<Record<string, MultiDrawSlotState>>(multiDrawStates);
  multiDrawStatesRef.current = multiDrawStates;
  const multiDrawingRefs = useRef<Record<string, boolean>>({});
  const multiDrawRafsRef = useRef<Map<string, number>>(new Map());
  const localPersistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingLocalPersistRef = useRef<{
    raffles: RaffleWorkspace[];
    activeRaffleId: string;
    ownerUid: string | null;
  } | null>(null);
  const raffleSummaryCacheRef = useRef<
    Map<
      string,
      {
        participants: Participant[];
        settings: RaffleSettings;
        winners: Winner[];
        result: ComputedRaffle;
      }
    >
  >(new Map());

  const rafflesRef = useRef<RaffleWorkspace[]>(raffles);
  rafflesRef.current = raffles;
  const activeRaffleIdRef = useRef<string>(activeRaffleId);
  activeRaffleIdRef.current = activeRaffleId;

  const activeRaffle = useMemo<RaffleWorkspace>(() => {
    return raffles.find((r) => r.id === activeRaffleId) || raffles[0];
  }, [raffles, activeRaffleId]);

  const settings = activeRaffle.settings;
  const settingsRef = useRef<RaffleSettings>(settings);
  settingsRef.current = settings;
  const participants = activeRaffle.participants;
  const winners = activeRaffle.winners;

  const setSettings = useCallback((action: React.SetStateAction<RaffleSettings>) => {
    setRaffles((prev) => {
      const targetId = prev.some((r) => r.id === activeRaffleIdRef.current)
        ? activeRaffleIdRef.current
        : prev[0]?.id;
      return prev.map((r) => {
        if (r.id !== targetId) return r;
        const nextSettings = typeof action === 'function' ? action(r.settings) : action;
        const nextName =
          nextSettings.raffleTitle && nextSettings.raffleTitle !== r.settings.raffleTitle
            ? nextSettings.raffleTitle
            : r.name;
        return { ...r, name: nextName, settings: nextSettings, updatedAt: Date.now() };
      });
    });
  }, []);

  const setParticipants = useCallback((action: React.SetStateAction<Participant[]>) => {
    setRaffles((prev) => {
      const targetId = prev.some((r) => r.id === activeRaffleIdRef.current)
        ? activeRaffleIdRef.current
        : prev[0]?.id;
      return prev.map((r) => {
        if (r.id !== targetId) return r;
        const nextParticipants = typeof action === 'function' ? action(r.participants) : action;
        return { ...r, participants: nextParticipants, updatedAt: Date.now() };
      });
    });
  }, []);

  const setWinners = useCallback((action: React.SetStateAction<Winner[]>) => {
    setRaffles((prev) => {
      const targetId = prev.some((r) => r.id === activeRaffleIdRef.current)
        ? activeRaffleIdRef.current
        : prev[0]?.id;
      return prev.map((r) => {
        if (r.id !== targetId) return r;
        const nextWinners = typeof action === 'function' ? action(r.winners) : action;
        return { ...r, winners: nextWinners, updatedAt: Date.now() };
      });
    });
  }, []);

  // Track which UID owns the data currently in private memory / localStorage (null = anonymous local data)
  const localOwnerUidRef = useRef<string | null>((() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed.ownerUid === 'string' && parsed.ownerUid.trim()) {
          return parsed.ownerUid.trim();
        }
      }
    } catch {
      // Ignore
    }
    return null;
  })());

  // Navigation, Responsive Sidebar & Sound State
  const [activeTab, setActiveTab] = useState<AppTabId>('draw');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 1024 && window.innerWidth < 1280;
    }
    return false;
  });
  const [soundActive, setSoundActive] = useState<boolean>(() => isSoundEnabled());

  // Firebase Auth & Cloud Sync State
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [cloudHydratedUid, setCloudHydratedUid] = useState<string | null>(null);
  const [signOutRequestSeq, setSignOutRequestSeq] = useState(0);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'saving' | 'offline' | 'error'>('synced');

  // Interactive Mobile Workspace & Non-blocking Consent Banner State
  const [mobileWorkspaceTab, setMobileWorkspaceTab] = useState<'draw' | 'participants'>('draw');
  const [consentState, setConsentState] = useState<ConsentPreferences | null>(() => getStoredConsent());
  const [isConsentBannerOpen, setIsConsentBannerOpen] = useState<boolean>(() => getStoredConsent() === null);
  const [consentInitialCustomize, setConsentInitialCustomize] = useState(false);

  // Intelligent Onboarding & Contextual Tips State (isolated from raffle data & Firestore)
  const [onboardingState, setOnboardingState] = useState<OnboardingState>(() => loadOnboardingState(null));

  // Centralized Modal & Drawer Orchestrator (replaces 17 uncoordinated independent states)
  const [modalState, setModalState] = useState<ModalOrchestratorState>(() => ({
    primary: shouldAutoStartOnboarding(loadOnboardingState(null)) ? { type: 'onboarding' } : null,
    submodal: null,
    mobileDrawerOpen: false,
  }));
  const modalStateRef = useRef<ModalOrchestratorState>(modalState);
  modalStateRef.current = modalState;

  // Derived deterministic overlay selectors (single primary at z-[100] + authorized submodal at z-[110])
  const isMobileDrawerOpen = modalState.mobileDrawerOpen;
  const isAccountSubmodal = modalState.submodal?.type === 'account';
  const isAccountOpen = modalState.primary?.type === 'account' || isAccountSubmodal;
  const isPrizeModalOpen = modalState.primary?.type === 'prize-config';
  const isSettingsModalOpen = modalState.primary?.type === 'settings';
  const isPresentationOpen = modalState.primary?.type === 'presentation';
  const isPrintSheetOpen = modalState.primary?.type === 'print-sheet';
  const isBattleRoyaleOpen = modalState.primary?.type === 'battle-royale';
  const isMonteCarloOpen = modalState.primary?.type === 'monte-carlo';
  const isPrizeQueueOpen = modalState.primary?.type === 'prize-queue';
  const isObsOverlayOpen = modalState.primary?.type === 'obs-overlay';
  const isFinderOpen = modalState.primary?.type === 'finder';
  const isOnboardingOpen = modalState.primary?.type === 'onboarding';
  const isLegalSubmodal = modalState.submodal?.type === 'legal';
  const legalModalTab: LegalTabId | null =
    modalState.submodal?.type === 'legal'
      ? modalState.submodal.tab
      : modalState.primary?.type === 'legal'
      ? modalState.primary.tab
      : null;

  const workspaceModalState = useMemo<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    target: RaffleWorkspace | null;
  }>(() => {
    if (modalState.primary?.type === 'workspace') {
      return {
        isOpen: true,
        mode: modalState.primary.mode,
        target: modalState.primary.target,
      };
    }
    return { isOpen: false, mode: 'create', target: null };
  }, [modalState.primary]);

  const selectedWinnerForCard = useMemo<{ winner: Winner; raffleId: string } | null>(() => {
    if (modalState.primary?.type === 'victory-card') {
      return { winner: modalState.primary.winner, raffleId: modalState.primary.raffleId };
    }
    return null;
  }, [modalState.primary]);

  const selectedWinnerForCertificate = useMemo<{ winner: Winner; raffleId: string } | null>(() => {
    if (modalState.primary?.type === 'certificate') {
      return { winner: modalState.primary.winner, raffleId: modalState.primary.raffleId };
    }
    return null;
  }, [modalState.primary]);

  const onboardingInitializedUidRef = useRef<string | null>(null);

  useEffect(() => {
    const uid = currentUser?.uid ?? null;
    if (onboardingInitializedUidRef.current === uid) return;
    onboardingInitializedUidRef.current = uid;
    const loaded = loadOnboardingState(uid);
    setOnboardingState(loaded);
    if (!shouldAutoStartOnboarding(loaded)) {
      setModalState((prev) => closeModalByType(prev, 'onboarding'));
    }
  }, [currentUser?.uid]);

  const updateOnboardingState = useCallback(
    (updater: (prev: OnboardingState) => OnboardingState) => {
      setOnboardingState((prev) => {
        const next = updater(prev);
        return saveOnboardingState(next, currentUser?.uid ?? null);
      });
    },
    [currentUser?.uid]
  );

  const handleChangeOnboardingStage = useCallback(
    (nextStage: OnboardingStage) => {
      updateOnboardingState((prev) => markOnboardingStage(prev, nextStage));
    },
    [updateOnboardingState]
  );

  const handleStartOnboardingTour = useCallback(() => {
    setMesaViewMode('single');
    updateOnboardingState((prev) => markOnboardingStage(prev, 4, 0));
    setModalState((prev) => openPrimaryModal(prev, { type: 'onboarding' }));
  }, [updateOnboardingState]);

  const handleOnboardingTourStepChange = useCallback(
    (nextIndex: number) => {
      updateOnboardingState((prev) => markOnboardingStage(prev, 4, nextIndex));
    },
    [updateOnboardingState]
  );

  const handleFinishTourToSetup = useCallback(() => {
    setActiveTab('draw');
    updateOnboardingState((prev) => markOnboardingStage(prev, 5));
  }, [updateOnboardingState]);

  const handleCompleteOnboarding = useCallback(() => {
    updateOnboardingState((prev) => completeOnboardingState(prev));
    setModalState((prev) => closeModalByType(prev, 'onboarding'));
  }, [updateOnboardingState]);

  const handleSkipOnboarding = useCallback(() => {
    updateOnboardingState((prev) => skipOnboardingState(prev));
    setModalState((prev) => closeModalByType(prev, 'onboarding'));
  }, [updateOnboardingState]);

  const handleRestartOnboarding = useCallback(() => {
    updateOnboardingState((prev) => restartOnboardingState(prev));
    setModalState((prev) => openPrimaryModal(prev, { type: 'onboarding' }));
  }, [updateOnboardingState]);

  const handleOpenOnboardingManual = useCallback(() => {
    updateOnboardingState((prev) => {
      const targetStage: OnboardingStage =
        prev.completed || prev.currentStage === 6 || prev.currentStage === 4 ? 1 : prev.currentStage;
      return markOnboardingStage(prev, targetStage);
    });
    setModalState((prev) => openPrimaryModal(prev, { type: 'onboarding' }));
  }, [updateOnboardingState]);

  const handleToggleOnboardingReducedMotion = useCallback(() => {
    updateOnboardingState((prev) => ({
      ...prev,
      reducedMotionOverride: prev.reducedMotionOverride === null ? true : !prev.reducedMotionOverride,
    }));
  }, [updateOnboardingState]);

  const handleDismissContextualTip = useCallback(
    (tipId: ContextualTipId) => {
      updateOnboardingState((prev) => dismissContextualTipState(prev, tipId));
    },
    [updateOnboardingState]
  );

  const handleResetContextualTips = useCallback(() => {
    updateOnboardingState((prev) => resetContextualTipsState(prev));
  }, [updateOnboardingState]);

  const handleApplyFirstRaffleSetup = useCallback((payload: FirstRaffleSetupPayload) => {
    if (payload.raffleType === 'comments') {
      setActiveTab('draw');
      return;
    }

    const targetId = activeRaffleIdRef.current;
    const now = Date.now();
    const nextParticipants: Participant[] = payload.participants.map((p, idx) => ({
      id: generateUid(),
      name: p.name,
      coins: Math.max(1, Math.floor(p.coins)),
      addedAt: now + idx,
    }));

    // Configure active raffle workspace cleanly — NEVER auto-draw or select winners
    setRaffles((prev) =>
      prev.map((r) => {
        if (r.id !== targetId) return r;
        return {
          ...r,
          name: payload.title,
          settings: {
            ...r.settings,
            raffleTitle: payload.title,
            currentPrize: payload.prizeName,
            prizeName: payload.prizeName,
            rate: payload.rate,
          },
          participants: nextParticipants.length > 0 ? nextParticipants : r.participants,
          updatedAt: now,
        };
      })
    );
    setActiveTab('draw');
    setMesaViewMode('single');
  }, []);

  const activeContextualTip = useMemo(
    () =>
      resolveActiveContextualTip({
        state: onboardingState,
        isOnboardingActive: isOnboardingOpen,
        isObsModalOpen: isObsOverlayOpen,
        activeTab,
      }),
    [onboardingState, isOnboardingOpen, isObsOverlayOpen, activeTab]
  );

  const dismissedTipsCount = useMemo(
    () => ALL_CONTEXTUAL_TIP_IDS.filter((id) => onboardingState.dismissedTips[id]).length,
    [onboardingState.dismissedTips]
  );
  const [rosterHash, setRosterHash] = useState<string>('');

  // Drawing Animation & Celebration Overlay State
  const [isDrawing, setIsDrawing] = useState(false);
  const [displayNumber, setDisplayNumber] = useState<number | string>(() => {
    return winners.length > 0 ? winners[0].number : '?';
  });
  const [drawProgress, setDrawProgress] = useState<number>(0);
  const [displayCandidateName, setDisplayCandidateName] = useState<string>('');
  const [drawingPrizeName, setDrawingPrizeName] = useState<string>('');
  const [showDrawOverlay, setShowDrawOverlay] = useState(false);
  const [celebrationWinner, setCelebrationWinner] = useState<Winner | null>(null);
  const [sequentialTransition, setSequentialTransition] =
    useState<SequentialTransitionState | null>(null);
  const sequentialIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sequentialNextPrizeRef = useRef<{ name: string; raffleId: string } | null>(null);
  const drumRafRef = useRef<number | null>(null);
  const isStageFullscreenOpenRef = useRef(false);
  isStageFullscreenOpenRef.current = isPresentationOpen || isObsOverlayOpen || isBattleRoyaleOpen;

  const cancelSequentialTransition = useCallback(() => {
    if (sequentialIntervalRef.current !== null) {
      clearInterval(sequentialIntervalRef.current);
      sequentialIntervalRef.current = null;
    }
    sequentialNextPrizeRef.current = null;
    setSequentialTransition(null);
  }, []);

  const cancelPendingLocalPersist = useCallback(() => {
    if (localPersistTimerRef.current !== null) {
      clearTimeout(localPersistTimerRef.current);
      localPersistTimerRef.current = null;
    }
    pendingLocalPersistRef.current = null;
  }, []);

  const flushPendingLocalPersist = useCallback(() => {
    if (localPersistTimerRef.current !== null) {
      clearTimeout(localPersistTimerRef.current);
      localPersistTimerRef.current = null;
    }
    const pending = pendingLocalPersistRef.current;
    if (pending) {
      pendingLocalPersistRef.current = null;
      persistLocalRafflesState(pending.raffles, pending.activeRaffleId, pending.ownerUid);
    }
  }, []);

  useEffect(() => {
    const handlePageHide = () => flushPendingLocalPersist();
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      flushPendingLocalPersist();
      stopWinnerConfetti();
      if (drumRafRef.current !== null) {
        cancelAnimationFrame(drumRafRef.current);
        drumRafRef.current = null;
      }
      multiDrawRafsRef.current.forEach((rafId) => cancelAnimationFrame(rafId));
      multiDrawRafsRef.current.clear();
      if (sequentialIntervalRef.current !== null) {
        clearInterval(sequentialIntervalRef.current);
        sequentialIntervalRef.current = null;
      }
    };
  }, [flushPendingLocalPersist]);

  // Cancel any pending sequential countdown if user switches room, leaves drum mode, or disables auto-sequence
  useEffect(() => {
    if (
      sequentialTransition?.status === 'countdown' &&
      (settings.drawMode !== 'drum' || !settings.autoSequentialPrizes)
    ) {
      cancelSequentialTransition();
    }
  }, [
    activeRaffleId,
    settings.drawMode,
    settings.autoSequentialPrizes,
    sequentialTransition?.status,
    cancelSequentialTransition,
  ]);

  // Isolated External Public Raffle Consultation State (Alternative C — Hybrid Architecture)
  const [externalRaffle, setExternalRaffle] = useState<PublicRaffle | null>(null);
  const isViewingExternalRaffle = externalRaffle !== null;

  // Keep document title, canonical link, OG metadata and noindex hygiene synchronized
  useEffect(() => {
    syncDocumentMetadata({
      activeTab,
      locale,
      isViewingExternalRaffle,
    });
  }, [activeTab, locale, isViewingExternalRaffle]);

  // Synchronous refs for concurrency, hydration barrier & persistence guards
  const isViewingExternalRef = useRef<boolean>(false);
  isViewingExternalRef.current = isViewingExternalRaffle;
  const externalRaffleRef = useRef<PublicRaffle | null>(null);
  externalRaffleRef.current = externalRaffle;

  const publicLookupSeqRef = useRef<number>(0);
  const authSeqRef = useRef<number>(0);
  const cloudOpSeqRef = useRef<number>(0);
  const currentUserUidRef = useRef<string | null>(null);
  const isCloudHydratedRef = useRef<boolean>(false);
  const hydratedUidRef = useRef<string | null>(null);
  const cloudSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPrivateSnapshotRef = useRef<PrivateRaffleSnapshot | null>(null);
  const lastSyncedSignatureRef = useRef<string>('');
  const lastSyncedRaffleMapRef = useRef<Map<string, string>>(new Map());
  const inFlightWriteCountRef = useRef<number>(0);

  const cancelPendingCloudSave = useCallback(() => {
    if (cloudSaveTimerRef.current !== null) {
      clearTimeout(cloudSaveTimerRef.current);
      cloudSaveTimerRef.current = null;
    }
  }, []);

  // Core immutable private multi-raffle snapshot writer (P2-NEW-02 & P1-NEW-02)
  const persistPrivateSnapshot = useCallback(async (snapshot: PrivateRaffleSnapshot): Promise<boolean> => {
    if (
      !snapshot.uid ||
      currentUserUidRef.current !== snapshot.uid ||
      authSeqRef.current !== snapshot.authSeq ||
      !isCloudHydratedRef.current ||
      hydratedUidRef.current !== snapshot.uid ||
      localOwnerUidRef.current !== snapshot.uid
    ) {
      return false;
    }

    // Defense-in-depth: never persist external raffle references
    const activeExternal = externalRaffleRef.current;
    if (
      activeExternal !== null &&
      snapshot.raffles.some(
        (r) =>
          r.participants === activeExternal.participants ||
          r.settings === activeExternal.settings ||
          r.winners === activeExternal.winners
      )
    ) {
      return false;
    }

    const opSeq = ++cloudOpSeqRef.current;
    inFlightWriteCountRef.current += 1;
    setSyncStatus('saving');

    const changedRaffles = snapshot.raffles.filter((raffle) => {
      if (snapshot.forceAll) return true;
      const sig = serializeRafflePayload(raffle);
      return lastSyncedRaffleMapRef.current.get(raffle.id) !== sig;
    });

    if (changedRaffles.length === 0) {
      inFlightWriteCountRef.current = Math.max(0, inFlightWriteCountRef.current - 1);
      if (
        authSeqRef.current === snapshot.authSeq &&
        currentUserUidRef.current === snapshot.uid &&
        opSeq === cloudOpSeqRef.current
      ) {
        lastSyncedSignatureRef.current = snapshot.signature;
        setSyncStatus('synced');
      }
      return true;
    }

    let lastPath = `users/${snapshot.uid}/raffles/${changedRaffles[0].id}`;
    try {
      await Promise.all(
        changedRaffles.map((raffle) => {
          const safeId = isValidRaffleDocId(raffle.id) ? raffle.id : 'default';
          lastPath = `users/${snapshot.uid}/raffles/${safeId}`;
          const raffleRef = doc(db, 'users', snapshot.uid, 'raffles', safeId);
          return setDoc(raffleRef, {
            userId: snapshot.uid,
            title: raffle.name || raffle.settings.raffleTitle || 'GIO DA SORTE',
            accentColor: raffle.accentColor || '#0131CD',
            settings: raffle.settings,
            participants: raffle.participants,
            winners: raffle.winners,
            createdAt: raffle.createdAt || Date.now(),
            updatedAt: new Date().toISOString(),
          });
        })
      );

      inFlightWriteCountRef.current = Math.max(0, inFlightWriteCountRef.current - 1);
      if (
        authSeqRef.current === snapshot.authSeq &&
        currentUserUidRef.current === snapshot.uid &&
        opSeq === cloudOpSeqRef.current
      ) {
        changedRaffles.forEach((raffle) => {
          lastSyncedRaffleMapRef.current.set(raffle.id, serializeRafflePayload(raffle));
        });
        lastSyncedSignatureRef.current = snapshot.signature;
        if (pendingPrivateSnapshotRef.current?.signature === snapshot.signature) {
          pendingPrivateSnapshotRef.current = null;
        }
        setSyncStatus('synced');
      }
      return true;
    } catch (error) {
      inFlightWriteCountRef.current = Math.max(0, inFlightWriteCountRef.current - 1);
      if (
        authSeqRef.current === snapshot.authSeq &&
        currentUserUidRef.current === snapshot.uid &&
        opSeq === cloudOpSeqRef.current
      ) {
        setSyncStatus('error');
      }
      handleFirestoreError(error, OperationType.WRITE, lastPath);
      return false;
    }
  }, []);

  // Safely flushes any pending private edit before switching to external consultation (P2-NEW-02)
  const flushPendingPrivateCloudSave = useCallback(() => {
    cancelPendingCloudSave();
    const pendingSnapshot = pendingPrivateSnapshotRef.current;
    if (!pendingSnapshot) {
      if (inFlightWriteCountRef.current === 0) {
        setSyncStatus((prev) => (prev === 'saving' ? 'synced' : prev));
      }
      return;
    }

    pendingPrivateSnapshotRef.current = null;
    if (
      currentUserUidRef.current === pendingSnapshot.uid &&
      authSeqRef.current === pendingSnapshot.authSeq &&
      isCloudHydratedRef.current &&
      hydratedUidRef.current === pendingSnapshot.uid &&
      localOwnerUidRef.current === pendingSnapshot.uid
    ) {
      persistPrivateSnapshot(pendingSnapshot).catch(() => {});
    } else if (inFlightWriteCountRef.current === 0) {
      setSyncStatus('synced');
    }
  }, [cancelPendingCloudSave, persistPrivateSnapshot]);

  // URL query parameter support (e.g. ?sorteio=GIO-7492)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const raffleParam = urlParams.get('sorteio') || urlParams.get('code') || urlParams.get('raffle');
    if (raffleParam) {
      setActiveTab('search');
      const requestId = ++publicLookupSeqRef.current;
      fetchPublicRaffle(raffleParam)
        .then((publicRaffle) => {
          if (requestId !== publicLookupSeqRef.current) return;
          const normalized = normalizePublicRaffle(publicRaffle, raffleParam);
          if (normalized) {
            flushPendingPrivateCloudSave();
            isViewingExternalRef.current = true;
            externalRaffleRef.current = normalized;
            setExternalRaffle(normalized);
          }
        })
        .catch(() => {
          // Preserve organizer private state on lookup error
        });
    }
  }, [flushPendingPrivateCloudSave]);

  const handleLoadPublicRaffle = useCallback(
    (raffle: PublicRaffle) => {
      const normalized = normalizePublicRaffle(raffle);
      if (!normalized) return;

      publicLookupSeqRef.current += 1;
      flushPendingPrivateCloudSave();
      isViewingExternalRef.current = true;
      externalRaffleRef.current = normalized;
      setExternalRaffle(normalized);
      setActiveTab('search');
    },
    [flushPendingPrivateCloudSave]
  );

  const handleResetToLocal = useCallback(() => {
    publicLookupSeqRef.current += 1;
    isViewingExternalRef.current = false;
    externalRaffleRef.current = null;
    setExternalRaffle(null);

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('sorteio');
      url.searchParams.delete('code');
      url.searchParams.delete('raffle');
      const cleanSearch = url.searchParams.toString();
      const cleanUrl = url.pathname + (cleanSearch ? `?${cleanSearch}` : '') + url.hash;
      window.history.replaceState({}, '', cleanUrl);
    }
  }, []);

  // Auth state listener with explicit hydration barrier & cross-account isolation (P1-NEW-02 & P2-AUD-01)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const authSeq = ++authSeqRef.current;
      cloudOpSeqRef.current += 1;
      cancelPendingCloudSave();
      cancelPendingLocalPersist();
      pendingPrivateSnapshotRef.current = null;
      isCloudHydratedRef.current = false;
      hydratedUidRef.current = null;
      setCloudHydratedUid(null);

      const previousOwnerUid = localOwnerUidRef.current;
      const nextUid = user ? user.uid : null;
      currentUserUidRef.current = nextUid;
      setCurrentUser(user);

      if (!user) {
        // Logout / ended authenticated session: purge private account data from memory and localStorage
        // while preserving legitimate anonymous work when previousOwnerUid === null.
        if (previousOwnerUid !== null) {
          const cleanWorkspace = createDefaultWorkspace();
          localOwnerUidRef.current = null;
          lastSyncedSignatureRef.current = '';
          lastSyncedRaffleMapRef.current.clear();
          setRaffles([cleanWorkspace]);
          setActiveRaffleId(cleanWorkspace.id);
          setDisplayNumber('?');
          persistLocalRafflesState([cleanWorkspace], cleanWorkspace.id, null);
        }
        setSyncStatus('synced');
        return;
      }

      // Cross-account isolation: if memory or localStorage holds data from a different authenticated account,
      // purge both memory and localStorage immediately before starting B's hydration
      if (previousOwnerUid !== null && previousOwnerUid !== user.uid) {
        const cleanWorkspace = createDefaultWorkspace();
        localOwnerUidRef.current = user.uid;
        lastSyncedSignatureRef.current = '';
        lastSyncedRaffleMapRef.current.clear();
        setRaffles([cleanWorkspace]);
        setActiveRaffleId(cleanWorkspace.id);
        setDisplayNumber('?');
        persistLocalRafflesState([cleanWorkspace], cleanWorkspace.id, user.uid);
      }

      // Sync user profile document (non-blocking for raffle hydration barrier validation)
      const userRef = doc(db, 'users', user.uid);
      try {
        await setDoc(
          userRef,
          {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || '',
            photoURL: user.photoURL || '',
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      } catch (err) {
        console.warn('Profile sync notice:', err);
      }

      if (authSeq !== authSeqRef.current || currentUserUidRef.current !== user.uid) return;

      // Hydrate ALL user's saved cloud raffles before opening the hydration barrier
      try {
        const rafflesCol = collection(db, 'users', user.uid, 'raffles');
        const querySnap = await getDocs(rafflesCol);
        if (authSeq !== authSeqRef.current || currentUserUidRef.current !== user.uid) return;

        if (!querySnap.empty) {
          const loadedRaffles: RaffleWorkspace[] = [];
          querySnap.forEach((docSnap) => {
            const data = docSnap.data();
            const nextSettings = normalizeWorkspaceSettings(data?.settings);
            const nextParticipants: Participant[] =
              data && Array.isArray(data.participants) ? data.participants : [];
            const nextWinners: Winner[] =
              data && Array.isArray(data.winners) ? data.winners : [];
            const fallbackPreset =
              DEFAULT_RAFFLE_ACCENT_HEXES[loadedRaffles.length % DEFAULT_RAFFLE_ACCENT_HEXES.length];

            loadedRaffles.push({
              id: docSnap.id,
              name:
                typeof data?.title === 'string' && data.title.trim() && data.title.trim() !== 'GIO DA SORTE'
                  ? data.title.trim()
                  : nextSettings.raffleTitle || (docSnap.id === 'default' ? 'Sorteio Principal' : docSnap.id),
              accentColor:
                typeof data?.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.accentColor)
                  ? data.accentColor
                  : docSnap.id === 'default'
                    ? '#0131CD'
                    : fallbackPreset,
              settings: nextSettings,
              participants: nextParticipants,
              winners: nextWinners,
              createdAt: typeof data?.createdAt === 'number' ? data.createdAt : docSnap.id === 'default' ? 0 : Date.now(),
              updatedAt: Date.now(),
            });
          });

          // Sort default first, then ascending createdAt for consistent tab order
          loadedRaffles.sort((a, b) => {
            if (a.id === 'default' && b.id !== 'default') return -1;
            if (b.id === 'default' && a.id !== 'default') return 1;
            return a.createdAt - b.createdAt;
          });

          const nextActive = loadedRaffles.find((r) => r.id === 'default') || loadedRaffles[0];

          localOwnerUidRef.current = user.uid;
          lastSyncedRaffleMapRef.current.clear();
          loadedRaffles.forEach((r) => {
            lastSyncedRaffleMapRef.current.set(r.id, serializeRafflePayload(r));
          });
          lastSyncedSignatureRef.current = serializeAllRafflesSignature(loadedRaffles);

          setRaffles(loadedRaffles);
          setActiveRaffleId(nextActive.id);
          setDisplayNumber(nextActive.winners.length > 0 ? nextActive.winners[0].number : '?');
          persistLocalRafflesState(loadedRaffles, nextActive.id, user.uid);

          isCloudHydratedRef.current = true;
          hydratedUidRef.current = user.uid;
          setCloudHydratedUid(user.uid);
          setSyncStatus('synced');
        } else {
          // No cloud raffles yet
          localOwnerUidRef.current = user.uid;
          lastSyncedSignatureRef.current = '';
          lastSyncedRaffleMapRef.current.clear();

          isCloudHydratedRef.current = true;
          hydratedUidRef.current = user.uid;
          setCloudHydratedUid(user.uid);
          setSyncStatus('synced');
        }
      } catch (err) {
        console.warn('Initial cloud fetch error:', err);
        if (authSeq === authSeqRef.current && currentUserUidRef.current === user.uid) {
          // Keep hydration barrier CLOSED on read failure to prevent overwriting cloud data
          isCloudHydratedRef.current = false;
          hydratedUidRef.current = null;
          setCloudHydratedUid(null);
          setSyncStatus('error');
        }
      }
    });

    return () => unsubscribe();
  }, [cancelPendingCloudSave, cancelPendingLocalPersist]);

  // Manual Save to Cloud Function (strictly protected against external raffle writes, unhydrated sessions, and stale contexts)
  const saveToCloud = useCallback(async () => {
    if (!currentUser) return;
    if (currentUserUidRef.current !== currentUser.uid) return;
    if (!isCloudHydratedRef.current || hydratedUidRef.current !== currentUser.uid) return;
    if (localOwnerUidRef.current !== currentUser.uid) return;

    const activeExternal = externalRaffleRef.current;
    if (
      isViewingExternalRef.current ||
      activeExternal !== null ||
      isViewingExternalRaffle
    ) {
      return;
    }

    cancelPendingCloudSave();
    pendingPrivateSnapshotRef.current = null;

    const currentRaffles = rafflesRef.current;
    const signature = serializeAllRafflesSignature(currentRaffles);
    const snapshot: PrivateRaffleSnapshot = {
      uid: currentUser.uid,
      authSeq: authSeqRef.current,
      raffles: currentRaffles,
      signature,
      forceAll: true,
    };

    await persistPrivateSnapshot(snapshot);
  }, [currentUser, isViewingExternalRaffle, cancelPendingCloudSave, persistPrivateSnapshot]);

  // Manual Load from Cloud Function (updates strictly private organizer states and opens hydration barrier on success)
  const loadFromCloud = useCallback(async () => {
    if (!currentUser) return;
    if (currentUserUidRef.current !== currentUser.uid) return;
    const targetUid = currentUser.uid;
    const opAuthSeq = authSeqRef.current;
    const opSeq = ++cloudOpSeqRef.current;
    const rafflesPath = `users/${targetUid}/raffles`;
    try {
      const querySnap = await getDocs(collection(db, 'users', targetUid, 'raffles'));
      if (
        opSeq !== cloudOpSeqRef.current ||
        opAuthSeq !== authSeqRef.current ||
        currentUserUidRef.current !== targetUid
      ) {
        return;
      }
      if (!querySnap.empty) {
        const loadedRaffles: RaffleWorkspace[] = [];
        querySnap.forEach((docSnap) => {
          const data = docSnap.data();
          const nextSettings = normalizeWorkspaceSettings(data?.settings);
          const nextParticipants: Participant[] =
            data && Array.isArray(data.participants) ? data.participants : [];
          const nextWinners: Winner[] =
            data && Array.isArray(data.winners) ? data.winners : [];
          const fallbackPreset =
            DEFAULT_RAFFLE_ACCENT_HEXES[loadedRaffles.length % DEFAULT_RAFFLE_ACCENT_HEXES.length];

          loadedRaffles.push({
            id: docSnap.id,
            name:
              typeof data?.title === 'string' && data.title.trim() && data.title.trim() !== 'GIO DA SORTE'
                ? data.title.trim()
                : nextSettings.raffleTitle || (docSnap.id === 'default' ? 'Sorteio Principal' : docSnap.id),
            accentColor:
              typeof data?.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.accentColor)
                ? data.accentColor
                : docSnap.id === 'default'
                  ? '#0131CD'
                  : fallbackPreset,
            settings: nextSettings,
            participants: nextParticipants,
            winners: nextWinners,
            createdAt: typeof data?.createdAt === 'number' ? data.createdAt : docSnap.id === 'default' ? 0 : Date.now(),
            updatedAt: Date.now(),
          });
        });

        loadedRaffles.sort((a, b) => {
          if (a.id === 'default' && b.id !== 'default') return -1;
          if (b.id === 'default' && a.id !== 'default') return 1;
          return a.createdAt - b.createdAt;
        });

        const nextActive = loadedRaffles.find((r) => r.id === activeRaffleIdRef.current) || loadedRaffles[0];

        localOwnerUidRef.current = targetUid;
        lastSyncedRaffleMapRef.current.clear();
        loadedRaffles.forEach((r) => {
          lastSyncedRaffleMapRef.current.set(r.id, serializeRafflePayload(r));
        });
        lastSyncedSignatureRef.current = serializeAllRafflesSignature(loadedRaffles);

        setRaffles(loadedRaffles);
        setActiveRaffleId(nextActive.id);
        setDisplayNumber(nextActive.winners.length > 0 ? nextActive.winners[0].number : '?');
        cancelPendingLocalPersist();
        persistLocalRafflesState(loadedRaffles, nextActive.id, targetUid);
        isCloudHydratedRef.current = true;
        hydratedUidRef.current = targetUid;
        setCloudHydratedUid(targetUid);
        setSyncStatus('synced');
      }
    } catch (error) {
      if (
        opSeq === cloudOpSeqRef.current &&
        opAuthSeq === authSeqRef.current &&
        currentUserUidRef.current === targetUid
      ) {
        setSyncStatus('error');
      }
      handleFirestoreError(error, OperationType.LIST, rafflesPath);
    }
  }, [currentUser, cancelPendingLocalPersist]);

  // Persistent storage local auto-save & debounced cloud save (strictly private organizer state)
  useEffect(() => {
    if (isViewingExternalRaffle || isViewingExternalRef.current || externalRaffleRef.current !== null) {
      flushPendingPrivateCloudSave();
      return;
    }

    // Wait while an authenticated user's initial cloud hydration is still in flight
    if (
      currentUser &&
      (!isCloudHydratedRef.current ||
        hydratedUidRef.current !== currentUser.uid ||
        cloudHydratedUid !== currentUser.uid)
    ) {
      return;
    }

    // Debounce localStorage serialization to keep main thread smooth during rapid edits & draws,
    // with synchronous pagehide/beforeunload/unmount flush preventing any data loss.
    pendingLocalPersistRef.current = {
      raffles,
      activeRaffleId,
      ownerUid: localOwnerUidRef.current,
    };
    if (localPersistTimerRef.current !== null) {
      clearTimeout(localPersistTimerRef.current);
    }
    localPersistTimerRef.current = setTimeout(() => {
      localPersistTimerRef.current = null;
      const pending = pendingLocalPersistRef.current;
      if (pending) {
        pendingLocalPersistRef.current = null;
        persistLocalRafflesState(pending.raffles, pending.activeRaffleId, pending.ownerUid);
      }
    }, 250);

    // Debounce cloud save ONLY if logged in, hydrated for current UID, and private state actually changed
    if (
      currentUser &&
      currentUserUidRef.current === currentUser.uid &&
      isCloudHydratedRef.current &&
      hydratedUidRef.current === currentUser.uid &&
      cloudHydratedUid === currentUser.uid &&
      localOwnerUidRef.current === currentUser.uid
    ) {
      const signature = serializeAllRafflesSignature(raffles);
      if (signature === lastSyncedSignatureRef.current) {
        if (inFlightWriteCountRef.current === 0) {
          setSyncStatus((prev) => (prev === 'saving' ? 'synced' : prev));
        }
        return;
      }

      cancelPendingCloudSave();
      const snapshot: PrivateRaffleSnapshot = {
        uid: currentUser.uid,
        authSeq: authSeqRef.current,
        raffles,
        signature,
      };
      pendingPrivateSnapshotRef.current = snapshot;
      setSyncStatus('saving');

      cloudSaveTimerRef.current = setTimeout(() => {
        cloudSaveTimerRef.current = null;
        if (
          isViewingExternalRef.current ||
          externalRaffleRef.current !== null ||
          currentUserUidRef.current !== snapshot.uid ||
          authSeqRef.current !== snapshot.authSeq ||
          !isCloudHydratedRef.current ||
          hydratedUidRef.current !== snapshot.uid ||
          localOwnerUidRef.current !== snapshot.uid
        ) {
          return;
        }
        pendingPrivateSnapshotRef.current = null;
        persistPrivateSnapshot(snapshot).catch(() => {});
      }, 1500);
    }

    return () => {
      cancelPendingCloudSave();
    };
  }, [
    raffles,
    activeRaffleId,
    currentUser,
    cloudHydratedUid,
    isViewingExternalRaffle,
    cancelPendingCloudSave,
    flushPendingPrivateCloudSave,
    persistPrivateSnapshot,
  ]);

  // Keep hash updated for organizer's private raffle
  useEffect(() => {
    generateRosterHash(participants, settings).then(setRosterHash);
  }, [participants, settings]);

  // Keep global winner sound effect synchronized with the active raffle's configuration
  useEffect(() => {
    setWinnerSound(settings.winnerSound || 'fanfare');
  }, [settings.winnerSound]);

  // Compute live raffle status for organizer's private raffle
  const computed = useMemo(() => {
    return computeRaffle(participants, settings, winners);
  }, [participants, settings, winners]);

  // Derived states for the Search / Public Consultation tab (externalRaffle is already normalized on entry)
  const viewedSettings = useMemo<RaffleSettings>(() => {
    return externalRaffle ? externalRaffle.settings : settings;
  }, [externalRaffle, settings]);

  const viewedParticipants = useMemo<Participant[]>(() => {
    return externalRaffle ? externalRaffle.participants : participants;
  }, [externalRaffle, participants]);

  const viewedWinners = useMemo<Winner[]>(() => {
    return externalRaffle ? externalRaffle.winners : winners;
  }, [externalRaffle, winners]);

  const viewedComputed = useMemo(() => {
    if (!externalRaffle) return computed;
    const res = computeRaffle(externalRaffle.participants, externalRaffle.settings, externalRaffle.winners);
    if (externalRaffle.participants.length === 0 && typeof externalRaffle.usedCount === 'number') {
      return { ...res, usedCount: externalRaffle.usedCount };
    }
    return res;
  }, [externalRaffle, computed]);

  // Sound toggle handler (stable across animation frames)
  const handleToggleSound = useCallback(() => {
    setSoundActive((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      if (next) {
        playCoinChime();
      }
      return next;
    });
  }, []);

  // Participant management actions (memoized so ParticipantManager skips re-renders during draw ticks)
  const handleAddParticipant = useCallback(
    (name: string, coins: number) => {
      const cleanName = name.trim();
      if (!cleanName) return;

      setParticipants((prev) => {
        const existingIdx = prev.findIndex((p) => p.name.toLowerCase() === cleanName.toLowerCase());
        if (existingIdx >= 0) {
          const updated = [...prev];
          updated[existingIdx] = {
            ...updated[existingIdx],
            coins: updated[existingIdx].coins + coins,
          };
          return updated;
        }
        return [
          ...prev,
          {
            id: generateUid(),
            name: cleanName,
            coins,
            addedAt: Date.now(),
          },
        ];
      });
    },
    [setParticipants]
  );

  const handleUpdateCoins = useCallback(
    (id: string, coins: number) => {
      setParticipants((prev) =>
        prev.map((p) => (p.id === id ? { ...p, coins: Math.max(0, coins) } : p))
      );
    },
    [setParticipants]
  );

  const handleRemoveParticipant = useCallback(
    (id: string) => {
      setParticipants((prev) => prev.filter((p) => p.id !== id));
    },
    [setParticipants]
  );

  const handleClearAllParticipants = useCallback(() => {
    setParticipants([]);
    setWinners([]);
    setDisplayNumber('?');
  }, [setParticipants, setWinners]);

  const handleBulkAdd = useCallback(
    (list: { name: string; coins: number }[], replace: boolean) => {
      setParticipants((prev) => {
        const base = replace ? [] : [...prev];
        list.forEach((item) => {
          const idx = base.findIndex((p) => p.name.toLowerCase() === item.name.toLowerCase());
          if (idx >= 0) {
            base[idx] = { ...base[idx], coins: base[idx].coins + item.coins };
          } else {
            base.push({
              id: generateUid(),
              name: item.name,
              coins: item.coins,
              addedAt: Date.now(),
            });
          }
        });
        return base;
      });
    },
    [setParticipants]
  );

  // Winner actions
  const handleRemoveWinner = useCallback(
    (winnerId: string) => {
      setWinners((prev) => prev.filter((w) => w.id !== winnerId));
    },
    [setWinners]
  );

  const handleClearWinners = useCallback(() => {
    setWinners([]);
  }, [setWinners]);

  // Wheel spin start & conclusion handlers (isolated from drum draw to prevent double-draws)
  const handleWheelSpinStart = useCallback(() => {
    setIsDrawing(true);
  }, []);

  const handleWheelSpinEnd = useCallback(
    (chosenTicket: { number: number; participantId: string; name: string }) => {
      setDisplayNumber(chosenTicket.number);
      setIsDrawing(false);

      const newWinner: Winner = {
        id: generateUid(),
        participantId: chosenTicket.participantId,
        name: chosenTicket.name,
        number: chosenTicket.number,
        prize: settings.currentPrize || 'Roleta da Fortuna',
        drawnAt: Date.now(),
      };

      const targetId = activeRaffleIdRef.current;
      setRaffles((prev) =>
        prev.map((r) =>
          r.id === targetId
            ? {
                ...r,
                winners: [newWinner, ...r.winners],
                participants: r.settings.clearParticipantsOnFinish ? [] : r.participants,
                updatedAt: Date.now(),
              }
            : r
        )
      );
      if (!isStageFullscreenOpenRef.current) {
        setCelebrationWinner(newWinner);
        setShowDrawOverlay(true);
      }
    },
    [settings.currentPrize]
  );

  // Traditional Ticket Draw execution
  const drawingRef = useRef(false);
  const handleDrawRef = useRef<((overridePrizeName?: string) => void) | null>(null);

  const launchNextSequentialPrize = useCallback(() => {
    const pending = sequentialNextPrizeRef.current;
    if (!pending || drawingRef.current) return;

    if (sequentialIntervalRef.current !== null) {
      clearInterval(sequentialIntervalRef.current);
      sequentialIntervalRef.current = null;
    }
    sequentialNextPrizeRef.current = null;
    setSequentialTransition(null);

    if (pending.raffleId !== activeRaffleIdRef.current) return;

    setRaffles((prev) =>
      prev.map((r) =>
        r.id === pending.raffleId
          ? {
              ...r,
              settings: {
                ...r.settings,
                currentPrize: pending.name,
                prizeName: pending.name,
              },
              updatedAt: Date.now(),
            }
          : r
      )
    );

    if (settingsRef.current.soundEnabled !== false) {
      playTick(1.45);
    }
    handleDrawRef.current?.(pending.name);
  }, []);

  const handleDraw = useCallback((overridePrizeName?: unknown) => {
    if (drawingRef.current || isDrawing) return;
    const pool = computed.eligibleTickets;
    if (pool.length === 0) return;

    // Clear any lingering sequential transition countdown before spinning
    if (sequentialIntervalRef.current !== null) {
      clearInterval(sequentialIntervalRef.current);
      sequentialIntervalRef.current = null;
    }
    sequentialNextPrizeRef.current = null;
    setSequentialTransition(null);

    const liveSettings = settingsRef.current;
    const resolvedPrizeName =
      typeof overridePrizeName === 'string' && overridePrizeName.trim()
        ? overridePrizeName.trim()
        : liveSettings.currentPrize || liveSettings.prizeName || 'Prêmio Oficial';

    drawingRef.current = true;
    setIsDrawing(true);
    setDrawProgress(0);
    setDisplayCandidateName('');
    setDrawingPrizeName(resolvedPrizeName);
    if (!isStageFullscreenOpenRef.current) {
      setCelebrationWinner(null);
      setShowDrawOverlay(true);
    }

    const winningIndex = secureRandomInt(pool.length);
    const chosenTicket = pool[winningIndex];
    const targetRaffleId = activeRaffleIdRef.current;

    const duration = liveSettings.spinDuration || 3000;
    const startTime = performance.now();
    let lastSwapAt = startTime - 50;
    let lastProgressAt = startTime;
    let tickCount = 0;

    if (drumRafRef.current !== null) {
      cancelAnimationFrame(drumRafRef.current);
      drumRafRef.current = null;
    }

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);

      if (progress >= 1) {
        drumRafRef.current = null;
        const latestSettings = settingsRef.current;
        setDrawProgress(1);
        setDisplayNumber(chosenTicket.number);
        setDisplayCandidateName(chosenTicket.name);
        setIsDrawing(false);
        drawingRef.current = false;

        const newWinner: Winner = {
          id: generateUid(),
          participantId: chosenTicket.participantId,
          name: chosenTicket.name,
          number: chosenTicket.number,
          prize: resolvedPrizeName,
          drawnAt: Date.now(),
        };

        const remainingEligibleCount = latestSettings.exclude
          ? pool.filter((ticket) => ticket.participantId !== chosenTicket.participantId).length
          : pool.length;

        const nextSequential = resolveSequentialNextStep({
          drawMode: latestSettings.drawMode,
          autoSequentialPrizes: latestSettings.autoSequentialPrizes,
          prizes: latestSettings.prizes,
          currentPrizeName: resolvedPrizeName,
          remainingEligibleCount,
          sequentialPrizeDelayMs: latestSettings.sequentialPrizeDelayMs,
          now: Date.now(),
        });

        const hasQueuedNextDraw = nextSequential?.status === 'countdown';

        setRaffles((prev) =>
          prev.map((r) =>
            r.id === targetRaffleId
              ? {
                  ...r,
                  winners: [newWinner, ...r.winners],
                  participants:
                    r.settings.clearParticipantsOnFinish && !hasQueuedNextDraw
                      ? []
                      : r.participants,
                  updatedAt: Date.now(),
                }
              : r
          )
        );
        if (!isStageFullscreenOpenRef.current) {
          setCelebrationWinner(newWinner);
          setShowDrawOverlay(true);
        }
        if (latestSettings.soundEnabled !== false) {
          playWinnerFanfare(latestSettings.winnerSound);
        }
        triggerHaptic('success');
        fireWinnerConfetti();

        if (nextSequential?.status === 'countdown' && nextSequential.nextPrizeName) {
          const startedAt = Date.now();
          const delayMs = nextSequential.delayMs;
          sequentialNextPrizeRef.current = {
            name: nextSequential.nextPrizeName,
            raffleId: targetRaffleId,
          };
          setSequentialTransition({
            ...nextSequential,
            startedAt,
            remainingMs: delayMs,
          });

          sequentialIntervalRef.current = setInterval(() => {
            const remaining = Math.max(0, delayMs - (Date.now() - startedAt));
            if (remaining <= 0) {
              launchNextSequentialPrize();
            } else {
              setSequentialTransition((prev) =>
                prev && prev.status === 'countdown' ? { ...prev, remainingMs: remaining } : prev
              );
            }
          }, 50);
        } else if (nextSequential?.status === 'completed') {
          setSequentialTransition(nextSequential);
        }
        return;
      }

      const swapInterval = 35 + Math.pow(progress, 2.5) * 220;
      if (now - lastSwapAt >= swapInterval) {
        const randomTicket = pool[secureRandomInt(pool.length)];
        setDisplayNumber(randomTicket.number);
        setDisplayCandidateName(randomTicket.name);
        if (!isStageFullscreenOpenRef.current) {
          setDrawProgress(progress);
        }
        lastSwapAt = now;
        lastProgressAt = now;

        tickCount++;
        if (tickCount % 2 === 0 && settingsRef.current.soundEnabled !== false) {
          playTick(1 + progress * 0.4);
        }
      } else if (!isStageFullscreenOpenRef.current && now - lastProgressAt >= 48) {
        setDrawProgress(progress);
        lastProgressAt = now;
      }

      drumRafRef.current = requestAnimationFrame(step);
    };

    drumRafRef.current = requestAnimationFrame(step);
  }, [isDrawing, computed.eligibleTickets, launchNextSequentialPrize]);

  useEffect(() => {
    handleDrawRef.current = handleDraw;
  }, [handleDraw]);

  const activeSequentialContext = useMemo(
    () =>
      getActiveSequentialContext({
        drawMode: settings.drawMode,
        autoSequentialPrizes: settings.autoSequentialPrizes,
        prizes: settings.prizes,
        currentPrizeName:
          (isDrawing && drawingPrizeName) ||
          settings.currentPrize ||
          settings.prizeName ||
          'Prêmio Oficial',
        sequentialPrizeDelayMs: settings.sequentialPrizeDelayMs,
      }),
    [
      settings.drawMode,
      settings.autoSequentialPrizes,
      settings.prizes,
      settings.currentPrize,
      settings.prizeName,
      settings.sequentialPrizeDelayMs,
      isDrawing,
      drawingPrizeName,
    ]
  );

  // Multi-Raffle Workspace Management Actions (decoupled from multiDrawStates ticks via ref)
  const handleSelectRaffle = useCallback((raffleId: string) => {
    const target = rafflesRef.current.find((r) => r.id === raffleId);
    if (!target) return;
    cancelSequentialTransition();
    setActiveRaffleId(raffleId);
    const slot = multiDrawStatesRef.current[raffleId];
    setDisplayNumber(slot?.displayNumber ?? (target.winners.length > 0 ? target.winners[0].number : '?'));
  }, [cancelSequentialTransition]);

  const handleSubmitWorkspaceModal = useCallback(
    (values: RaffleWorkspaceFormValues) => {
      if (workspaceModalState.mode === 'edit' && workspaceModalState.target) {
        const targetId = workspaceModalState.target.id;
        setRaffles((prev) =>
          prev.map((r) => {
            if (r.id !== targetId) return r;
            return {
              ...r,
              name: values.name,
              accentColor: values.accentColor,
              settings: {
                ...r.settings,
                raffleTitle: values.name,
                currentPrize: values.currentPrize,
                prizeName: values.currentPrize,
                prizeImage: values.prizeImage,
                rate: values.rate,
                total: values.total,
                drawMode: values.drawMode,
                spinDuration: values.spinDuration,
                exclude: values.exclude,
                clearParticipantsOnFinish: values.clearParticipantsOnFinish,
                raffleCode: values.raffleCode,
              },
              updatedAt: Date.now(),
            };
          })
        );
        return;
      }

      // Create new independent raffle workspace
      const baseSettings = createBaseDefaultSettings();
      const newSettings: RaffleSettings = {
        ...baseSettings,
        raffleTitle: values.name,
        currentPrize: values.currentPrize,
        prizeName: values.currentPrize,
        prizeImage: values.prizeImage,
        rate: values.rate,
        total: values.total,
        drawMode: values.drawMode,
        spinDuration: values.spinDuration,
        exclude: values.exclude,
        clearParticipantsOnFinish: values.clearParticipantsOnFinish,
        raffleCode: values.raffleCode,
        organizerName: activeRaffle.settings.organizerName || baseSettings.organizerName,
        supportPixKey: activeRaffle.settings.supportPixKey,
        supportPaypalEmail: activeRaffle.settings.supportPaypalEmail,
        seed: secureRandomInt(1_000_000) + 1,
      };

      let initialParticipants: Participant[] = [];
      if (values.participantSource === 'copy_active') {
        initialParticipants = activeRaffle.participants.map((p) => ({
          ...p,
          id: generateUid(),
          addedAt: Date.now(),
        }));
      } else if (values.participantSource === 'sample') {
        initialParticipants = INITIAL_SAMPLE_PARTICIPANTS.map((p) => ({
          ...p,
          id: generateUid(),
        }));
      }

      const newWorkspace = createDefaultWorkspace(
        newSettings,
        initialParticipants,
        [],
        generateSafeRaffleId(),
        values.name,
        values.accentColor
      );

      setRaffles((prev) => [...prev, newWorkspace]);
      setActiveRaffleId(newWorkspace.id);
      setDisplayNumber('?');
      // Automatically reveal Simultaneous Multi-Raffle mode when creating a second+ raffle
      if (rafflesRef.current.length >= 1) {
        setMesaViewMode('multi');
      }
    },
    [workspaceModalState, activeRaffle]
  );

  const handleDuplicateRaffle = useCallback((raffleId: string) => {
    const source = rafflesRef.current.find((r) => r.id === raffleId);
    if (!source) return;
    const nextIdx = rafflesRef.current.length;
    const nextColor = DEFAULT_RAFFLE_ACCENT_HEXES[nextIdx % DEFAULT_RAFFLE_ACCENT_HEXES.length];
    const freshCode = generateRaffleCode();
    const copyName = `${source.name} (Cópia)`;
    const cloned = createDefaultWorkspace(
      {
        ...source.settings,
        raffleTitle: copyName,
        raffleCode: freshCode,
        seed: secureRandomInt(1_000_000) + 1,
      },
      source.participants.map((p) => ({ ...p, id: generateUid() })),
      [],
      generateSafeRaffleId(),
      copyName,
      nextColor
    );

    setRaffles((prev) => [...prev, cloned]);
    setActiveRaffleId(cloned.id);
    setDisplayNumber('?');
  }, []);

  const handleDeleteRaffle = useCallback(
    (raffleId: string) => {
      if (rafflesRef.current.length <= 1) return;
      const remaining = rafflesRef.current.filter((r) => r.id !== raffleId);
      if (remaining.length === 0) return;

      setRaffles(remaining);
      if (activeRaffleIdRef.current === raffleId) {
        const nextActive = remaining[0];
        setActiveRaffleId(nextActive.id);
        setDisplayNumber(nextActive.winners.length > 0 ? nextActive.winners[0].number : '?');
      }

      setMultiDrawStates((prev) => {
        const copy = { ...prev };
        delete copy[raffleId];
        return copy;
      });
      const activeRaf = multiDrawRafsRef.current.get(raffleId);
      if (activeRaf !== undefined) {
        cancelAnimationFrame(activeRaf);
        multiDrawRafsRef.current.delete(raffleId);
      }
      delete multiDrawingRefs.current[raffleId];

      // Delete cloud doc if authenticated & hydrated
      if (
        currentUser &&
        currentUserUidRef.current === currentUser.uid &&
        isCloudHydratedRef.current &&
        hydratedUidRef.current === currentUser.uid &&
        localOwnerUidRef.current === currentUser.uid &&
        isValidRaffleDocId(raffleId)
      ) {
        const docPath = `users/${currentUser.uid}/raffles/${raffleId}`;
        lastSyncedRaffleMapRef.current.delete(raffleId);
        deleteDoc(doc(db, 'users', currentUser.uid, 'raffles', raffleId)).catch((err) => {
          handleFirestoreError(err, OperationType.DELETE, docPath);
        });
      }
    },
    [currentUser]
  );

  const handleUpdateRaffleSettingsById = useCallback(
    (raffleId: string, patch: Partial<RaffleSettings>) => {
      setRaffles((prev) =>
        prev.map((r) => {
          if (r.id !== raffleId) return r;
          const nextSettings = { ...r.settings, ...patch };
          return {
            ...r,
            name:
              patch.raffleTitle && patch.raffleTitle !== r.settings.raffleTitle
                ? patch.raffleTitle
                : r.name,
            settings: nextSettings,
            updatedAt: Date.now(),
          };
        })
      );
    },
    []
  );

  const handleAddParticipantToRaffle = useCallback(
    (raffleId: string, name: string, coins: number) => {
      const cleanName = name.trim();
      if (!cleanName) return;

      setRaffles((prev) =>
        prev.map((r) => {
          if (r.id !== raffleId) return r;
          const existingIdx = r.participants.findIndex(
            (p) => p.name.toLowerCase() === cleanName.toLowerCase()
          );
          let nextParticipants: Participant[];
          if (existingIdx >= 0) {
            nextParticipants = [...r.participants];
            nextParticipants[existingIdx] = {
              ...nextParticipants[existingIdx],
              coins: nextParticipants[existingIdx].coins + coins,
            };
          } else {
            nextParticipants = [
              ...r.participants,
              {
                id: generateUid(),
                name: cleanName,
                coins,
                addedAt: Date.now(),
              },
            ];
          }
          return { ...r, participants: nextParticipants, updatedAt: Date.now() };
        })
      );
    },
    []
  );

  const handleClearRaffleWinnersById = useCallback((raffleId: string) => {
    setRaffles((prev) =>
      prev.map((r) => (r.id === raffleId ? { ...r, winners: [], updatedAt: Date.now() } : r))
    );
    setMultiDrawStates((prev) => ({
      ...prev,
      [raffleId]: { isDrawing: false, displayNumber: '?' },
    }));
    if (activeRaffleIdRef.current === raffleId) {
      setDisplayNumber('?');
    }
  }, []);

  // Independent per-raffle draw for Simultaneous Multi-Raffle Mode (VSync requestAnimationFrame)
  const handleDrawForRaffleId = useCallback((raffleId: string) => {
    if (multiDrawingRefs.current[raffleId]) return;
    const targetRaffle = rafflesRef.current.find((r) => r.id === raffleId);
    if (!targetRaffle) return;

    const targetComputed = computeRaffle(
      targetRaffle.participants,
      targetRaffle.settings,
      targetRaffle.winners
    );
    const pool = targetComputed.eligibleTickets;
    if (pool.length === 0) return;

    multiDrawingRefs.current[raffleId] = true;
    setMultiDrawStates((prev) => ({
      ...prev,
      [raffleId]: { isDrawing: true, displayNumber: prev[raffleId]?.displayNumber ?? '?' },
    }));

    const winningIndex = secureRandomInt(pool.length);
    const chosenTicket = pool[winningIndex];
    const duration = Math.min(targetRaffle.settings.spinDuration || 2200, 3500);
    const startTime = performance.now();
    let lastSwapAt = startTime - 50;
    let tickCount = 0;

    const existingRaf = multiDrawRafsRef.current.get(raffleId);
    if (existingRaf !== undefined) {
      cancelAnimationFrame(existingRaf);
      multiDrawRafsRef.current.delete(raffleId);
    }

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);

      if (progress >= 1) {
        multiDrawRafsRef.current.delete(raffleId);
        multiDrawingRefs.current[raffleId] = false;
        setMultiDrawStates((prev) => ({
          ...prev,
          [raffleId]: { isDrawing: false, displayNumber: chosenTicket.number },
        }));

        if (activeRaffleIdRef.current === raffleId) {
          setDisplayNumber(chosenTicket.number);
        }

        const newWinner: Winner = {
          id: generateUid(),
          participantId: chosenTicket.participantId,
          name: chosenTicket.name,
          number: chosenTicket.number,
          prize: targetRaffle.settings.currentPrize || targetRaffle.name || 'Prêmio Oficial',
          drawnAt: Date.now(),
        };

        setRaffles((prev) =>
          prev.map((r) =>
            r.id === raffleId
              ? {
                  ...r,
                  winners: [newWinner, ...r.winners],
                  participants: r.settings.clearParticipantsOnFinish ? [] : r.participants,
                  updatedAt: Date.now(),
                }
              : r
          )
        );
        if (targetRaffle.settings.soundEnabled !== false) {
          playWinnerFanfare(targetRaffle.settings.winnerSound);
        }
        fireWinnerConfetti();
        return;
      }

      const swapInterval = 45 + Math.pow(progress, 2.3) * 200;
      if (now - lastSwapAt >= swapInterval) {
        const randomTicket = pool[secureRandomInt(pool.length)];
        setMultiDrawStates((prev) => ({
          ...prev,
          [raffleId]: { isDrawing: true, displayNumber: randomTicket.number },
        }));
        lastSwapAt = now;

        tickCount++;
        if (tickCount % 3 === 0) {
          playTick(1 + progress * 0.4);
        }
      }

      const nextRafId = requestAnimationFrame(step);
      multiDrawRafsRef.current.set(raffleId, nextRafId);
    };

    const initialRafId = requestAnimationFrame(step);
    multiDrawRafsRef.current.set(raffleId, initialRafId);
  }, []);

  const handleDrawAllEligible = useCallback(() => {
    const eligibleIds = rafflesRef.current
      .filter((r) => {
        if (multiDrawingRefs.current[r.id]) return false;
        const c = computeRaffle(r.participants, r.settings, r.winners);
        return c.eligibleTickets.length > 0;
      })
      .map((r) => r.id);

    eligibleIds.forEach((id, idx) => {
      setTimeout(() => {
        handleDrawForRaffleId(id);
      }, idx * 260);
    });
  }, [handleDrawForRaffleId]);

  const handleStageAction = useCallback((action: StageActionId) => {
    if (action === 'presentation') {
      setModalState((prev) => openPrimaryModal(prev, { type: 'presentation' }));
    } else if (action === 'obs') {
      setModalState((prev) => openPrimaryModal(prev, { type: 'obs-overlay' }));
    } else if (action === 'prize-queue') {
      setModalState((prev) => openPrimaryModal(prev, { type: 'prize-queue' }));
    } else if (action === 'print') {
      setModalState((prev) => openPrimaryModal(prev, { type: 'print-sheet' }));
    }
  }, []);

  const handleRequestSignOut = useCallback(() => {
    setModalState((prev) => openPrimaryModal(prev, { type: 'account' }));
    setSignOutRequestSeq((prev) => prev + 1);
  }, []);

  const participantsSectionRef = useRef<HTMLDivElement | null>(null);
  const drawArenaSectionRef = useRef<HTMLDivElement | null>(null);

  const handleScrollToParticipants = useCallback(() => {
    setMobileWorkspaceTab('participants');
    setTimeout(() => {
      participantsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, []);

  // Stable UI & workspace callbacks routed through centralized modal orchestrator
  const handleOpenCreateWorkspace = useCallback(() => {
    setModalState((prev) =>
      openPrimaryModal(prev, { type: 'workspace', mode: 'create', target: null })
    );
  }, []);

  const handleOpenEditWorkspace = useCallback((raffle: RaffleWorkspace) => {
    setModalState((prev) =>
      openPrimaryModal(prev, { type: 'workspace', mode: 'edit', target: raffle })
    );
  }, []);

  const handleOpenPresentation = useCallback(() => {
    setModalState((prev) => openPrimaryModal(prev, { type: 'presentation' }));
  }, []);

  const handleOpenObs = useCallback(() => {
    setModalState((prev) => openPrimaryModal(prev, { type: 'obs-overlay' }));
  }, []);

  const handleOpenSettings = useCallback(() => {
    setModalState((prev) => openPrimaryModal(prev, { type: 'settings' }));
  }, []);

  const handleOpenPrizeConfig = useCallback(() => {
    setModalState((prev) => openPrimaryModal(prev, { type: 'prize-config' }));
  }, []);

  const handleOpenHistoryTab = useCallback(() => {
    setActiveTab('history');
  }, []);

  const handleUpdateActiveSettings = useCallback(
    (patch: Partial<RaffleSettings>) => {
      setSettings((s) => ({ ...s, ...patch }));
    },
    [setSettings]
  );

  const handleOpenBattleRoyale = useCallback(() => {
    setModalState((prev) => openPrimaryModal(prev, { type: 'battle-royale' }));
  }, []);

  const handleOpenVictoryCardForActive = useCallback(
    (w: Winner) => {
      setModalState((prev) =>
        openPrimaryModal(prev, { type: 'victory-card', winner: w, raffleId: activeRaffle.id })
      );
    },
    [activeRaffle.id]
  );

  const handleOpenAccount = useCallback(() => {
    setModalState((prev) => openContextualSubmodal(prev, { type: 'account' }));
  }, []);

  const handleOpenFinder = useCallback(() => {
    setModalState((prev) => openPrimaryModal(prev, { type: 'finder' }));
  }, []);

  const handleOpenFinderShortcut = useCallback(() => {
    setModalState((prev) => {
      const blockingDraw = showDrawOverlay && !isStageFullscreenOpenRef.current;
      if (!canTriggerShortcutModal(prev, 'finder', blockingDraw)) {
        return prev;
      }
      if (prev.primary?.type === 'finder') {
        return closeModalByType(prev, 'finder');
      }
      return openPrimaryModal(prev, { type: 'finder' });
    });
  }, [showDrawOverlay]);

  const handleOpenMobileDrawer = useCallback(() => {
    setModalState((prev) => openMobileDrawerSafe(prev));
  }, []);

  const handleCloseMobileDrawer = useCallback(() => {
    setModalState((prev) => (prev.mobileDrawerOpen ? { ...prev, mobileDrawerOpen: false } : prev));
  }, []);

  const handleToggleSidebarCollapsed = useCallback(() => {
    setIsSidebarCollapsed((prev) => !prev);
  }, []);

  const handleOpenMonteCarlo = useCallback(() => {
    setModalState((prev) => openPrimaryModal(prev, { type: 'monte-carlo' }));
  }, []);

  const handleOpenPrizeQueue = useCallback(() => {
    setModalState((prev) => openPrimaryModal(prev, { type: 'prize-queue' }));
  }, []);

  const handleOpenLegalModal = useCallback((tab: LegalTabId) => {
    setModalState((prev) => openContextualSubmodal(prev, { type: 'legal', tab }));
  }, []);

  const handleRestoreState = useCallback(
    (state: { settings: RaffleSettings; participants: Participant[]; winners: Winner[] }) => {
      setSettings(state.settings);
      setParticipants(state.participants);
      setWinners(state.winners);
    },
    [setSettings, setParticipants, setWinners]
  );

  const handleResetToSample = useCallback(() => {
    setParticipants(INITIAL_SAMPLE_PARTICIPANTS);
    setWinners([]);
    setDisplayNumber('?');
  }, [setParticipants, setWinners]);

  const handleResetCoinsOnly = useCallback(() => {
    setParticipants((prev) => prev.map((p) => ({ ...p, coins: 0 })));
  }, [setParticipants]);

  const handleOpenSingleFromArena = useCallback(
    (id: string) => {
      handleSelectRaffle(id);
      setMesaViewMode('single');
    },
    [handleSelectRaffle]
  );

  const handleOpenVictoryCardByRaffle = useCallback((raffleId: string, winner: Winner) => {
    setModalState((prev) =>
      openPrimaryModal(prev, { type: 'victory-card', winner, raffleId })
    );
  }, []);

  const handleOpenCertificateByRaffle = useCallback((raffleId: string, winner: Winner) => {
    setModalState((prev) =>
      openPrimaryModal(prev, { type: 'certificate', winner, raffleId })
    );
  }, []);

  // Per-room incremental memoized computeRaffle summary map (skips inactive unchanged rooms & draw animation ticks)
  const raffleSummariesById = useMemo<Record<string, ComputedRaffle>>(() => {
    const prevCache = raffleSummaryCacheRef.current;
    const nextCache = new Map<
      string,
      {
        participants: Participant[];
        settings: RaffleSettings;
        winners: Winner[];
        result: ComputedRaffle;
      }
    >();
    const map: Record<string, ComputedRaffle> = {};

    for (const r of raffles) {
      let summary: ComputedRaffle;
      if (r.id === activeRaffle.id) {
        summary = computed;
      } else {
        const cached = prevCache.get(r.id);
        if (
          cached &&
          cached.participants === r.participants &&
          cached.settings === r.settings &&
          cached.winners === r.winners
        ) {
          summary = cached.result;
        } else {
          summary = computeRaffle(r.participants, r.settings, r.winners);
        }
      }
      map[r.id] = summary;
      nextCache.set(r.id, {
        participants: r.participants,
        settings: r.settings,
        winners: r.winners,
        result: summary,
      });
    }

    raffleSummaryCacheRef.current = nextCache;
    return map;
  }, [raffles, activeRaffle.id, computed]);

  const latestWinner = useMemo(() => (winners.length > 0 ? winners[0] : null), [winners]);

  const selectedCardContext = useMemo(() => {
    const cardRaffle = selectedWinnerForCard
      ? raffles.find((r) => r.id === selectedWinnerForCard.raffleId) || activeRaffle
      : activeRaffle;
    const participant = selectedWinnerForCard
      ? cardRaffle.participants.find((p) => p.id === selectedWinnerForCard.winner.participantId)
      : undefined;
    return { cardRaffle, participant };
  }, [selectedWinnerForCard, raffles, activeRaffle]);

  const selectedCertRaffle = useMemo(
    () =>
      selectedWinnerForCertificate
        ? raffles.find((r) => r.id === selectedWinnerForCertificate.raffleId) || activeRaffle
        : activeRaffle,
    [selectedWinnerForCertificate, raffles, activeRaffle]
  );

  const handleOpenCertificateForActive = useCallback(
    (winner: Winner) => {
      setModalState((prev) =>
        openPrimaryModal(prev, { type: 'certificate', winner, raffleId: activeRaffle.id })
      );
    },
    [activeRaffle.id]
  );

  const handleOpenLatestCertificate = useCallback(() => {
    if (latestWinner) {
      setModalState((prev) =>
        openPrimaryModal(prev, { type: 'certificate', winner: latestWinner, raffleId: activeRaffle.id })
      );
    } else {
      setActiveTab('history');
    }
  }, [latestWinner, activeRaffle.id]);

  const selectedCertSummary = useMemo(
    () => raffleSummariesById[selectedCertRaffle.id] || computed,
    [raffleSummariesById, selectedCertRaffle.id, computed]
  );

  // Memoized DrawCelebrationOverlay callbacks so React.memo skips unnecessary re-renders
  const handleCloseDrawOverlay = useCallback(() => {
    cancelSequentialTransition();
    stopWinnerConfetti();
    setShowDrawOverlay(false);
    setCelebrationWinner(null);
  }, [cancelSequentialTransition]);

  const handleOverlayVictoryCard = useCallback(
    (winner: Winner) => {
      cancelSequentialTransition();
      stopWinnerConfetti();
      setShowDrawOverlay(false);
      setCelebrationWinner(null);
      setModalState((prev) =>
        openPrimaryModal(prev, { type: 'victory-card', winner, raffleId: activeRaffleIdRef.current })
      );
    },
    [cancelSequentialTransition]
  );

  const handleOverlayCertificate = useCallback(
    (winner: Winner) => {
      cancelSequentialTransition();
      stopWinnerConfetti();
      setShowDrawOverlay(false);
      setCelebrationWinner(null);
      setModalState((prev) =>
        openPrimaryModal(prev, { type: 'certificate', winner, raffleId: activeRaffleIdRef.current })
      );
    },
    [cancelSequentialTransition]
  );

  const isDrawOverlayVisible =
    showDrawOverlay && !isPresentationOpen && !isObsOverlayOpen && !isBattleRoyaleOpen;

  const isSpotlightTourActive = isOnboardingOpen && onboardingState.currentStage === 4;
  const isAnyModalBlocking =
    !isSpotlightTourActive && hasActiveModalOverlay(modalState, isDrawOverlayVisible);

  const appShellRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const shell = appShellRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (!shell) return;
    shell.inert = isAnyModalBlocking;
  }, [isAnyModalBlocking]);

  return (
    <>
    <div
      ref={appShellRef}
      aria-hidden={isAnyModalBlocking || undefined}
      className="min-h-[100dvh] gio-ambient-canvas text-gio-text-primary flex flex-col xl:flex-row font-sans"
    >
      {/* Mobile (< 768px — Image 1) & Tablet (768px..1279px — Image 3) Full-Width Sticky Header */}
      <Topbar
        variant="mobile-tablet"
        activeTab={activeTab}
        raffleTitle={settings.raffleTitle || 'Sorteio GIO DA SORTE'}
        raffleCode={settings.raffleCode || 'GIO-7492'}
        isViewingExternalRaffle={isViewingExternalRaffle}
        soundEnabled={soundActive}
        onToggleSound={handleToggleSound}
        onOpenPresentation={handleOpenPresentation}
        onOpenRaffleFinder={handleOpenFinder}
        onOpenRaffleFinderShortcut={handleOpenFinderShortcut}
        onOpenMobileDrawer={handleOpenMobileDrawer}
        isMobileDrawerOpen={isMobileDrawerOpen}
        currentUser={currentUser}
        onOpenAccount={handleOpenAccount}
        onRequestSignOut={handleRequestSignOut}
        onToggleSidebar={handleToggleSidebarCollapsed}
      />

      {/* Mobile Full Navigation Drawer (< 768px) */}
      <MobileDrawer
        isOpen={isMobileDrawerOpen}
        onClose={handleCloseMobileDrawer}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onStageAction={handleStageAction}
        currentUser={currentUser}
        syncStatus={syncStatus}
        onOpenAccount={handleOpenAccount}
        onRequestSignOut={handleRequestSignOut}
        participantsCount={participants.length}
        raffleCode={settings.raffleCode || 'GIO-7492'}
        hasWinner={Boolean(latestWinner)}
        onOpenLatestCertificate={handleOpenLatestCertificate}
        onOpenOnboarding={handleOpenOnboardingManual}
      />

      {/* Tablet & Desktop Shell Body: Visible Left Sidebar (md+) + Main Viewport */}
      <div className="flex-1 min-w-0 flex">
        <Sidebar
          activeTab={activeTab}
          mesaViewMode={mesaViewMode}
          onSelectTab={setActiveTab}
          onChangeViewMode={setMesaViewMode}
          onScrollToParticipants={handleScrollToParticipants}
          onStageAction={handleStageAction}
          collapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggleSidebarCollapsed}
          currentUser={currentUser}
          syncStatus={syncStatus}
          onOpenAccount={handleOpenAccount}
          onRequestSignOut={handleRequestSignOut}
          participantsCount={participants.length}
          rafflesCount={raffles.length}
          hasWinner={Boolean(latestWinner)}
          onOpenLatestCertificate={handleOpenLatestCertificate}
        />

        {/* Right Shell Column (Desktop Topbar + Main Content + Discreet Footer) */}
        <div className="flex-1 min-w-0 flex flex-col min-h-[calc(100dvh-4rem)] xl:min-h-[100dvh]">
          <Topbar
            variant="desktop"
            activeTab={activeTab}
            raffleTitle={settings.raffleTitle || 'Sorteio GIO DA SORTE'}
            raffleCode={settings.raffleCode || 'GIO-7492'}
            isViewingExternalRaffle={isViewingExternalRaffle}
            soundEnabled={soundActive}
            onToggleSound={handleToggleSound}
            onOpenPresentation={handleOpenPresentation}
            onOpenRaffleFinder={handleOpenFinder}
            onOpenRaffleFinderShortcut={handleOpenFinderShortcut}
            onOpenMobileDrawer={handleOpenMobileDrawer}
            isMobileDrawerOpen={isMobileDrawerOpen}
            currentUser={currentUser}
            onOpenAccount={handleOpenAccount}
            onRequestSignOut={handleRequestSignOut}
          />

          {/* Main Content Area */}
          <main className="flex-1 max-w-[1440px] mx-auto w-full px-3 sm:px-5 lg:px-6 xl:px-7 py-4 sm:py-5 xl:py-6 pb-28 md:pb-8">
            <h1 className="sr-only">
              {`${t.nav.tabTitles[activeTab] || 'GIO DA SORTE'} — GIO DA SORTE`}
            </h1>
            {activeTab === 'draw' && (
              <div className="space-y-4 sm:space-y-5">
                {mesaViewMode === 'multi' ? (
                  <Suspense fallback={<TabLoadingFallback variant="arena" />}>
                    <MultiRaffleArena
                      raffles={raffles}
                      activeRaffleId={activeRaffle.id}
                      drawStates={multiDrawStates}
                      onOpenSingle={handleOpenSingleFromArena}
                      onOpenCreate={handleOpenCreateWorkspace}
                      onOpenEdit={handleOpenEditWorkspace}
                      onDuplicateRaffle={handleDuplicateRaffle}
                      onDeleteRaffle={handleDeleteRaffle}
                      onUpdateRaffleSettings={handleUpdateRaffleSettingsById}
                      onAddParticipantToRaffle={handleAddParticipantToRaffle}
                      onDrawRaffle={handleDrawForRaffleId}
                      onDrawAllEligible={handleDrawAllEligible}
                      onClearRaffleWinners={handleClearRaffleWinnersById}
                      onOpenVictoryCard={handleOpenVictoryCardByRaffle}
                      onOpenCertificate={handleOpenCertificateByRaffle}
                    />
                  </Suspense>
                ) : (
                  <>
                    {/* 1. Primary Focal Anchor: Prêmio em Disputa Spotlight */}
                    <RaffleSummaryStrip
                      activeRaffle={activeRaffle}
                      computed={computed}
                      settings={settings}
                      winners={winners}
                      onUpdateSettings={handleUpdateActiveSettings}
                      onOpenPrizeConfig={handleOpenPrizeConfig}
                      onOpenPresentation={handleOpenPresentation}
                      onOpenObs={handleOpenObs}
                      onOpenPrizeQueue={handleOpenPrizeQueue}
                      onOpenSettings={handleOpenSettings}
                      onOpenHistory={handleOpenHistoryTab}
                    />

                    {/* Mobile / Tablet Focused Workspace Switcher (< lg) */}
                    {!isOnboardingOpen && (
                      <div
                        role="tablist"
                        aria-label="Áreas do sorteio"
                        className="lg:hidden grid grid-cols-2 gap-1 p-1 rounded-[var(--gio-radius-md)] bg-[#061026]/90 border border-[#3461B8]/40"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={mobileWorkspaceTab === 'draw'}
                          onClick={() => {
                            triggerHaptic('light');
                            setMobileWorkspaceTab('draw');
                          }}
                          className={`min-h-[44px] px-3 rounded-[calc(var(--gio-radius-md)-2px)] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer ${
                            mobileWorkspaceTab === 'draw'
                              ? 'bg-[#0866F5] text-white shadow-sm'
                              : 'text-[#9FB3D1] hover:text-white'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Palco do Sorteio</span>
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={mobileWorkspaceTab === 'participants'}
                          onClick={() => {
                            triggerHaptic('light');
                            setMobileWorkspaceTab('participants');
                          }}
                          className={`min-h-[44px] px-3 rounded-[calc(var(--gio-radius-md)-2px)] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap tabular-nums gio-transition cursor-pointer ${
                            mobileWorkspaceTab === 'participants'
                              ? 'bg-[#0866F5] text-white shadow-sm'
                              : 'text-[#9FB3D1] hover:text-white'
                          }`}
                        >
                          <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Participantes ({participants.length})</span>
                        </button>
                      </div>
                    )}

                    {/* 2. Main Interactive Workspace (Stage + Participants) */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 xl:gap-6 items-start">
                      <div
                        ref={drawArenaSectionRef}
                        data-onboarding="stage-draw-arena"
                        className={`lg:col-span-5 lg:sticky lg:top-24 space-y-4 min-w-0 scroll-mt-20 ${
                          !isOnboardingOpen && mobileWorkspaceTab !== 'draw' ? 'hidden lg:block' : 'block'
                        }`}
                      >
                        {activeContextualTip === 'draw' && (
                          <ContextualTipBanner
                            tipId="draw"
                            onDismiss={handleDismissContextualTip}
                            onOpenTutorial={handleOpenOnboardingManual}
                          />
                        )}
                        <DrawSection
                          computed={computed}
                          settings={settings}
                          winners={winners}
                          isDrawing={isDrawing}
                          currentDisplayNumber={displayNumber}
                          sequentialContext={activeSequentialContext}
                          sequentialTransition={sequentialTransition}
                          onSkipSequentialDelay={launchNextSequentialPrize}
                          onCancelSequential={cancelSequentialTransition}
                          onDraw={handleDraw}
                          onWheelSpinStart={handleWheelSpinStart}
                          onWheelSpinEnd={handleWheelSpinEnd}
                          onUpdateSettings={handleUpdateActiveSettings}
                          onOpenBattleRoyale={handleOpenBattleRoyale}
                          onOpenVictoryCard={handleOpenVictoryCardForActive}
                          onOpenCertificate={handleOpenCertificateForActive}
                          onOpenMonteCarlo={handleOpenMonteCarlo}
                          onOpenPrizeQueue={handleOpenPrizeQueue}
                          onOpenSettings={handleOpenSettings}
                          onGoToParticipants={handleScrollToParticipants}
                        />
                      </div>

                      <div
                        ref={participantsSectionRef}
                        data-onboarding="section-participants"
                        className={`lg:col-span-7 space-y-5 min-w-0 scroll-mt-20 ${
                          !isOnboardingOpen && mobileWorkspaceTab !== 'participants' ? 'hidden lg:block' : 'block'
                        }`}
                      >
                        {activeContextualTip === 'participants' && (
                          <ContextualTipBanner
                            tipId="participants"
                            onDismiss={handleDismissContextualTip}
                            onOpenTutorial={handleOpenOnboardingManual}
                          />
                        )}
                        <ParticipantManager
                          participants={participants}
                          computed={computed}
                          settings={settings}
                          winners={winners}
                          onAddParticipant={handleAddParticipant}
                          onUpdateCoins={handleUpdateCoins}
                          onRemoveParticipant={handleRemoveParticipant}
                          onClearAll={handleClearAllParticipants}
                          onBulkAdd={handleBulkAdd}
                          onSetParticipants={setParticipants}
                        />
                        <RecentWinnersCard
                          winners={winners}
                          settings={settings}
                          onRemoveWinner={handleRemoveWinner}
                          onClearWinners={handleClearWinners}
                          onOpenVictoryCard={handleOpenVictoryCardForActive}
                          onOpenCertificate={handleOpenCertificateForActive}
                          onOpenHistory={handleOpenHistoryTab}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === 'search' && (
              <Suspense fallback={<TabLoadingFallback variant="search" />}>
                <TicketSearch
                  computed={viewedComputed}
                  settings={viewedSettings}
                  winners={viewedWinners}
                  participants={viewedParticipants}
                  onUpdateSettings={
                    isViewingExternalRaffle
                      ? undefined
                      : handleUpdateActiveSettings
                  }
                  onLoadPublicRaffle={handleLoadPublicRaffle}
                  onResetToLocal={handleResetToLocal}
                  isViewingExternalRaffle={isViewingExternalRaffle}
                  currentUser={currentUser}
                  onOpenFinder={handleOpenFinder}
                />
              </Suspense>
            )}

            {activeTab === 'stats' && (
              <div data-onboarding="stats-root" className="space-y-4">
                {activeContextualTip === 'stats' && (
                  <ContextualTipBanner
                    tipId="stats"
                    onDismiss={handleDismissContextualTip}
                    onOpenTutorial={handleOpenOnboardingManual}
                  />
                )}
                <Suspense fallback={<TabLoadingFallback variant="stats" />}>
                  <StatsProbabilities computed={computed} settings={settings} winners={winners} />
                </Suspense>
              </div>
            )}

            {activeTab === 'history' && (
              <div data-onboarding="history-root" className="space-y-4">
                {activeContextualTip === 'history' && (
                  <ContextualTipBanner
                    tipId="history"
                    onDismiss={handleDismissContextualTip}
                    onOpenTutorial={handleOpenOnboardingManual}
                  />
                )}
                <Suspense fallback={<TabLoadingFallback variant="history" />}>
                  <DrawHistoryTab
                    winners={winners}
                    settings={settings}
                    onRemoveWinner={handleRemoveWinner}
                    onClearWinners={handleClearWinners}
                    onOpenVictoryCard={handleOpenVictoryCardForActive}
                    onOpenCertificate={handleOpenCertificateForActive}
                  />
                </Suspense>
              </div>
            )}

            {activeTab === 'help' && (
              <Suspense fallback={<TabLoadingFallback variant="default" />}>
                <HowItWorks
                  settings={settings}
                  onOpenOnboarding={handleOpenOnboardingManual}
                  onStartTour={handleStartOnboardingTour}
                  onRestartOnboarding={handleRestartOnboarding}
                  onResetContextualTips={handleResetContextualTips}
                  onboardingCompleted={onboardingState.completed}
                  dismissedTipsCount={dismissedTipsCount}
                />
              </Suspense>
            )}

            {activeTab === 'support' && (
              <Suspense fallback={<TabLoadingFallback variant="default" />}>
                <SupportTab
                  settings={settings}
                  onUpdateSettings={handleUpdateActiveSettings}
                />
              </Suspense>
            )}
          </main>

          {/* Discreet Luminous Footer */}
          <footer className="border-t border-[#244482]/35 bg-[#060E24]/70 backdrop-blur-md py-4 pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-5 text-center text-xs text-[#9FB3D1]">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center justify-between gap-3">
              <span>GIO DA SORTE · Distribuição e sorteio proporcional com garantia criptográfica</span>
              <nav aria-label="Links legais e transparência" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                <button
                  type="button"
                  onClick={() => handleOpenLegalModal('privacy')}
                  className="min-h-[44px] inline-flex items-center px-2.5 rounded-md hover:text-white text-[#9FB3D1] font-medium gio-transition underline underline-offset-4 cursor-pointer"
                >
                  Privacidade
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenLegalModal('terms')}
                  className="min-h-[44px] inline-flex items-center px-2.5 rounded-md hover:text-white text-[#9FB3D1] font-medium gio-transition underline underline-offset-4 cursor-pointer"
                >
                  Termos de Uso
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenLegalModal('refund')}
                  className="min-h-[44px] inline-flex items-center px-2.5 rounded-md hover:text-white text-[#9FB3D1] font-medium gio-transition underline underline-offset-4 cursor-pointer"
                >
                  Reembolso
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConsentInitialCustomize(true);
                    setIsConsentBannerOpen(true);
                  }}
                  className="min-h-[44px] inline-flex items-center px-2.5 rounded-md hover:text-white text-[#9FB3D1] font-medium gio-transition underline underline-offset-4 cursor-pointer"
                >
                  Preferências de Cookies
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenLegalModal('corporate')}
                  className="min-h-[44px] inline-flex items-center px-2.5 rounded-md hover:text-white text-[#9FB3D1] font-medium gio-transition underline underline-offset-4 cursor-pointer"
                >
                  Empresa &amp; Licenças
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('support')}
                  className="min-h-[44px] inline-flex items-center px-2.5 rounded-md hover:text-[#00A9FF] text-white font-semibold gio-transition gap-1 underline underline-offset-4 cursor-pointer"
                >
                  <span>Apoiar o Projeto</span>
                </button>
              </nav>
            </div>
          </footer>
        </div>
      </div>

      {/* Mobile Floating Curved Bottom Navigation (< 768px — Reference Image 1) */}
      <BottomNavigation
        activeTab={activeTab}
        mesaViewMode={mesaViewMode}
        onSelectTab={setActiveTab}
        onChangeViewMode={setMesaViewMode}
        onOpenCreate={handleOpenCreateWorkspace}
        onOpenAccount={handleOpenAccount}
      />
    </div>

      {/* Global Public Raffle Finder Modal */}
      {isFinderOpen && (
        <Suspense fallback={null}>
          <RaffleFinderModal
            isOpen={isFinderOpen}
            onClose={() => setModalState((prev) => closeModalByType(prev, 'finder'))}
            onSelectRaffle={handleLoadPublicRaffle}
            currentCode={viewedSettings.raffleCode}
            onResetToLocal={handleResetToLocal}
            isViewingExternal={isViewingExternalRaffle}
          />
        </Suspense>
      )}

      {/* Account / Cloud Sync Modal (z-[100] primary, or z-[110] when opened as authorized submodal of Onboarding) */}
      {isAccountOpen && (
        <Suspense fallback={null}>
          <AccountModal
            isOpen={isAccountOpen}
            zIndexClass={isAccountSubmodal ? MODAL_Z_INDEX.submodal : MODAL_Z_INDEX.primary}
            onClose={() => {
              setModalState((prev) => closeModalByType(prev, 'account'));
              setSignOutRequestSeq(0);
            }}
            currentUser={currentUser}
            syncStatus={syncStatus}
            onSaveToCloud={saveToCloud}
            onLoadFromCloud={loadFromCloud}
            settings={settings}
            participants={participants}
            winners={winners}
            signOutRequestSeq={signOutRequestSeq}
            onUpdateSettings={handleUpdateActiveSettings}
            soundEnabled={soundActive}
            onToggleSound={handleToggleSound}
            onOpenLegalTab={handleOpenLegalModal}
            onOpenCookieSettings={() => {
              setConsentInitialCustomize(true);
              setIsConsentBannerOpen(true);
            }}
          />
        </Suspense>
      )}

      {/* Fullscreen Presentation Modal (Modo Telão — stays mounted for 160ms exit animation) */}
      <PresentationModal
        isOpen={isPresentationOpen}
        onClose={() => {
          cancelSequentialTransition();
          setModalState((prev) => closeModalByType(prev, 'presentation'));
        }}
        computed={computed}
        settings={settings}
        latestWinner={winners.length > 0 ? winners[0] : null}
        currentDisplayNumber={displayNumber}
        isDrawing={isDrawing}
        sequentialContext={activeSequentialContext}
        sequentialTransition={sequentialTransition}
        onSkipSequentialDelay={launchNextSequentialPrize}
        onCancelSequential={cancelSequentialTransition}
        onDraw={handleDraw}
        soundEnabled={soundActive}
        onToggleSound={handleToggleSound}
      />

      {/* Battle Royale Elimination Tournament Modal */}
      {isBattleRoyaleOpen && (
        <Suspense fallback={null}>
          <BattleRoyaleModal
            isOpen={isBattleRoyaleOpen}
            onClose={() => setModalState((prev) => closeModalByType(prev, 'battle-royale'))}
            computed={computed}
            settings={settings}
            onRecordWinner={(winner) => {
              const targetId = activeRaffleIdRef.current;
              setRaffles((prev) =>
                prev.map((r) =>
                  r.id === targetId
                    ? {
                        ...r,
                        winners: [winner, ...r.winners],
                        participants: r.settings.clearParticipantsOnFinish ? [] : r.participants,
                        updatedAt: Date.now(),
                      }
                    : r
                )
              );
            }}
          />
        </Suspense>
      )}

      {/* Social Media VIP Victory Card Modal with Full Customization Editor */}
      {selectedWinnerForCard && (
        <Suspense fallback={null}>
          <VictoryCardModal
            isOpen={Boolean(selectedWinnerForCard)}
            onClose={() => setModalState((prev) => closeModalByType(prev, 'victory-card'))}
            winner={selectedWinnerForCard.winner}
            participant={selectedCardContext.participant}
            settings={selectedCardContext.cardRaffle.settings}
            rosterHash={rosterHash}
          />
        </Suspense>
      )}

      {/* Official Winner Certificate PDF Modal */}
      {selectedWinnerForCertificate && (
        <Suspense fallback={null}>
          <WinnerCertificateModal
            isOpen={Boolean(selectedWinnerForCertificate)}
            onClose={() => setModalState((prev) => closeModalByType(prev, 'certificate'))}
            winner={selectedWinnerForCertificate.winner}
            winners={selectedCertRaffle.winners}
            onSelectWinner={(w) =>
              setModalState((prev) =>
                openPrimaryModal(prev, {
                  type: 'certificate',
                  winner: w,
                  raffleId: selectedCertRaffle.id,
                })
              )
            }
            settings={selectedCertRaffle.settings}
            raffleRoomName={selectedCertRaffle.name}
            rosterHash={rosterHash}
            totalEligibleTickets={selectedCertSummary.eligibleTickets.length}
            totalParticipants={selectedCertRaffle.participants.length}
            participants={selectedCertRaffle.participants}
          />
        </Suspense>
      )}

      {/* Create / Personalize Multi-Raffle Workspace Modal */}
      {workspaceModalState.isOpen && (
        <Suspense fallback={null}>
          <RaffleWorkspaceModal
            isOpen={workspaceModalState.isOpen}
            onClose={() => setModalState((prev) => closeModalByType(prev, 'workspace'))}
            mode={workspaceModalState.mode}
            initialRaffle={workspaceModalState.target}
            activeRaffleName={activeRaffle.name}
            activeParticipantCount={activeRaffle.participants.length}
            existingCount={raffles.length}
            onSubmit={handleSubmitWorkspaceModal}
          />
        </Suspense>
      )}

      {/* Monte Carlo & Fairness Audit Modal */}
      {isMonteCarloOpen && (
        <Suspense fallback={null}>
          <MonteCarloModal
            isOpen={isMonteCarloOpen}
            onClose={() => setModalState((prev) => closeModalByType(prev, 'monte-carlo'))}
            computed={computed}
            settings={settings}
            participants={participants}
          />
        </Suspense>
      )}

      {/* Prize Configuration Modal */}
      {isPrizeModalOpen && (
        <Suspense fallback={null}>
          <PrizeConfigModal
            isOpen={isPrizeModalOpen}
            onClose={() => setModalState((prev) => closeModalByType(prev, 'prize-config'))}
            currentPrizeName={settings.prizeName || settings.currentPrize || 'Prêmio Principal'}
            currentPrizeImage={settings.prizeImage}
            onSavePrize={(name, image) => {
              handleUpdateActiveSettings({
                prizeName: name,
                currentPrize: name,
                prizeImage: image,
              });
            }}
          />
        </Suspense>
      )}

      {/* Settings, Rules & Backup Modal */}
      {isSettingsModalOpen && (
        <Suspense fallback={null}>
          <SettingsBackupModal
            isOpen={isSettingsModalOpen}
            onClose={() => setModalState((prev) => closeModalByType(prev, 'settings'))}
            settings={settings}
            participants={participants}
            winners={winners}
            computed={computed}
            onUpdateSettings={handleUpdateActiveSettings}
            onRestoreState={handleRestoreState}
            onResetToSample={handleResetToSample}
            onResetCoinsOnly={handleResetCoinsOnly}
          />
        </Suspense>
      )}

      {/* Prize Queue & Podium Modal */}
      {isPrizeQueueOpen && (
        <Suspense fallback={null}>
          <PrizeQueueModal
            isOpen={isPrizeQueueOpen}
            onClose={() => setModalState((prev) => closeModalByType(prev, 'prize-queue'))}
            settings={settings}
            winners={winners}
            onUpdateSettings={handleUpdateActiveSettings}
            onSetCurrentPrize={(pName) =>
              setSettings((s) => ({ ...s, currentPrize: pName, prizeName: pName }))
            }
          />
        </Suspense>
      )}

      {/* OBS Studio Transparent Stream Overlay Modal */}
      {isObsOverlayOpen && (
        <Suspense fallback={null}>
          <ObsOverlayModal
            isOpen={isObsOverlayOpen}
            onClose={() => {
              cancelSequentialTransition();
              setModalState((prev) => closeModalByType(prev, 'obs-overlay'));
            }}
            computed={computed}
            settings={settings}
            latestWinner={winners.length > 0 ? winners[0] : null}
            currentDisplayNumber={displayNumber}
            isDrawing={isDrawing}
            sequentialContext={activeSequentialContext}
            sequentialTransition={sequentialTransition}
            onSkipSequentialDelay={launchNextSequentialPrize}
            onCancelSequential={cancelSequentialTransition}
            onDraw={handleDraw}
            contextualTip={
              activeContextualTip === 'obs' ? (
                <ContextualTipBanner
                  tipId="obs"
                  compact
                  onDismiss={handleDismissContextualTip}
                  onOpenTutorial={handleOpenOnboardingManual}
                />
              ) : undefined
            }
          />
        </Suspense>
      )}

      {/* Print Sheet Modal */}
      {isPrintSheetOpen && (
        <Suspense fallback={null}>
          <PrintSheetModal
            isOpen={isPrintSheetOpen}
            onClose={() => setModalState((prev) => closeModalByType(prev, 'print-sheet'))}
            computed={computed}
            settings={settings}
          />
        </Suspense>
      )}

      {/* Fullscreen On-Screen Draw & Winner Celebration Overlay */}
      {isDrawOverlayVisible && (
        <DrawCelebrationOverlay
          isOpen={isDrawOverlayVisible}
          isDrawing={isDrawing}
          currentDisplayNumber={displayNumber}
          currentCandidateName={displayCandidateName}
          drawProgress={drawProgress}
          winner={celebrationWinner}
          prizeName={
            (isDrawing && drawingPrizeName) ||
            settings.prizeName ||
            settings.currentPrize ||
            'Prêmio Oficial'
          }
          prizeImage={settings.prizeImage}
          eligibleCount={computed.eligibleTickets.length}
          sequentialContext={activeSequentialContext}
          sequentialTransition={sequentialTransition}
          onSkipSequentialDelay={launchNextSequentialPrize}
          onCancelSequential={cancelSequentialTransition}
          onClose={handleCloseDrawOverlay}
          onGenerateVictoryCard={handleOverlayVictoryCard}
          onGenerateCertificate={handleOverlayCertificate}
        />
      )}

      {/* Central Legal, Privacidade, Cookies, Reembolso e Licenças (z-[110] when submodal of Account/Login) */}
      {legalModalTab !== null && (
        <Suspense fallback={null}>
          <LegalDocsModal
            isOpen={legalModalTab !== null}
            zIndexClass={isLegalSubmodal ? MODAL_Z_INDEX.submodal : MODAL_Z_INDEX.primary}
            onClose={() => setModalState((prev) => closeModalByType(prev, 'legal'))}
            initialTab={legalModalTab}
            onOpenCookieSettings={() => {
              setModalState((prev) => closeModalByType(prev, 'legal'));
              setConsentInitialCustomize(true);
              setIsConsentBannerOpen(true);
            }}
          />
        </Suspense>
      )}

      {/* Non-Dark-Pattern Privacy & Browser Storage Consent Banner */}
      {isConsentBannerOpen && (
        <CookieConsentBanner
          isOpen={isConsentBannerOpen}
          initialCustomize={consentInitialCustomize}
          initialPreferences={{
            preferences: consentState?.preferences ?? false,
            historyCache: consentState?.historyCache ?? false,
          }}
          onAcceptAll={() => {
            const next = saveConsent({ preferences: true, historyCache: true });
            setConsentState(next);
            setIsConsentBannerOpen(false);
            setConsentInitialCustomize(false);
          }}
          onRejectOptional={() => {
            const next = saveConsent({ preferences: false, historyCache: false });
            setConsentState(next);
            setIsConsentBannerOpen(false);
            setConsentInitialCustomize(false);
          }}
          onSaveCustom={(prefs) => {
            const next = saveConsent(prefs);
            setConsentState(next);
            setIsConsentBannerOpen(false);
            setConsentInitialCustomize(false);
          }}
          onOpenLegalTab={handleOpenLegalModal}
          onDismissWithoutSaving={
            consentState !== null
              ? () => {
                  setIsConsentBannerOpen(false);
                  setConsentInitialCustomize(false);
                }
              : undefined
          }
        />
      )}

      {/* Intelligent Onboarding Flow (Stages 1, 2, 3, 5, 6) */}
      {isOnboardingOpen && onboardingState.currentStage !== 4 && (
        <Suspense fallback={null}>
          <OnboardingModal
            isOpen
            stage={onboardingState.currentStage}
            currentUser={currentUser}
            syncStatus={syncStatus}
            reducedMotionOverride={onboardingState.reducedMotionOverride}
            onToggleReducedMotion={handleToggleOnboardingReducedMotion}
            onChangeStage={handleChangeOnboardingStage}
            onStartTour={handleStartOnboardingTour}
            onOpenAccount={handleOpenAccount}
            onSelectTab={setActiveTab}
            onStageAction={handleStageAction}
            onApplyFirstRaffleSetup={handleApplyFirstRaffleSetup}
            onComplete={handleCompleteOnboarding}
            onSkip={handleSkipOnboarding}
            onRestart={handleRestartOnboarding}
          />
        </Suspense>
      )}

      {/* Stage 4 Real-DOM Interactive Spotlight Tour */}
      {isOnboardingOpen && onboardingState.currentStage === 4 && (
        <Suspense fallback={null}>
          <OnboardingTourOverlay
            isOpen
            stepIndex={onboardingState.tourStepIndex}
            reducedMotionOverride={onboardingState.reducedMotionOverride}
            onChangeStep={handleOnboardingTourStepChange}
            onSelectTab={setActiveTab}
            onBackToStages={() => handleChangeOnboardingStage(3)}
            onFinishTourToSetup={handleFinishTourToSetup}
            onSkip={handleSkipOnboarding}
          />
        </Suspense>
      )}
    </>
  );
}
