/**
 * Dedicated Onboarding & Contextual Tips Persistence Manager — GIO DA SORTE
 *
 * Strictly isolated from raffle data (STORAGE_KEY) and Firestore/Auth rules.
 * Stores only non-sensitive UI guidance state per profile key ('local' or 'user:<uid>').
 */

export const ONBOARDING_STORAGE_KEY = 'gio_da_sorte_onboarding_v1';

export type OnboardingStage = 1 | 2 | 3 | 4 | 5 | 6;

export type ContextualTipId = 'draw' | 'participants' | 'stats' | 'history' | 'obs';

export interface OnboardingState {
  version: 1;
  completed: boolean;
  skipped: boolean;
  currentStage: OnboardingStage;
  tourStepIndex: number;
  dismissedTips: Record<ContextualTipId, boolean>;
  reducedMotionOverride: boolean | null;
  startedAt: number | null;
  updatedAt: number;
  completedAt: number | null;
}

interface OnboardingStorageEnvelope {
  version: 1;
  profiles: Record<string, OnboardingState>;
}

export const ALL_CONTEXTUAL_TIP_IDS: readonly ContextualTipId[] = [
  'draw',
  'participants',
  'stats',
  'history',
  'obs',
] as const;

export function getOnboardingProfileKey(uid: string | null | undefined): string {
  const cleanUid = typeof uid === 'string' ? uid.trim() : '';
  return cleanUid ? `user:${cleanUid}` : 'local';
}

export function createDefaultDismissedTips(): Record<ContextualTipId, boolean> {
  return {
    draw: false,
    participants: false,
    stats: false,
    history: false,
    obs: false,
  };
}

export function createDefaultOnboardingState(now: number = Date.now()): OnboardingState {
  return {
    version: 1,
    completed: false,
    skipped: false,
    currentStage: 1,
    tourStepIndex: 0,
    dismissedTips: createDefaultDismissedTips(),
    reducedMotionOverride: null,
    startedAt: null,
    updatedAt: now,
    completedAt: null,
  };
}

function clampStage(val: unknown): OnboardingStage {
  if (typeof val === 'number' && Number.isInteger(val) && val >= 1 && val <= 6) {
    return val as OnboardingStage;
  }
  return 1;
}

function clampTourStepIndex(val: unknown): number {
  if (typeof val === 'number' && Number.isInteger(val) && val >= 0 && val <= 50) {
    return val;
  }
  return 0;
}

function sanitizeOnboardingState(raw: unknown, fallbackNow: number = Date.now()): OnboardingState {
  const base = createDefaultOnboardingState(fallbackNow);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return base;
  }

  const rec = raw as Record<string, unknown>;
  const rawTips =
    rec.dismissedTips && typeof rec.dismissedTips === 'object' && !Array.isArray(rec.dismissedTips)
      ? (rec.dismissedTips as Record<string, unknown>)
      : {};

  const dismissedTips = createDefaultDismissedTips();
  for (const id of ALL_CONTEXTUAL_TIP_IDS) {
    dismissedTips[id] = rawTips[id] === true;
  }

  return {
    version: 1,
    completed: rec.completed === true,
    skipped: rec.skipped === true,
    currentStage: clampStage(rec.currentStage),
    tourStepIndex: clampTourStepIndex(rec.tourStepIndex),
    dismissedTips,
    reducedMotionOverride:
      typeof rec.reducedMotionOverride === 'boolean' ? rec.reducedMotionOverride : null,
    startedAt: typeof rec.startedAt === 'number' && Number.isFinite(rec.startedAt) ? rec.startedAt : null,
    updatedAt: typeof rec.updatedAt === 'number' && Number.isFinite(rec.updatedAt) ? rec.updatedAt : fallbackNow,
    completedAt:
      typeof rec.completedAt === 'number' && Number.isFinite(rec.completedAt) ? rec.completedAt : null,
  };
}

function getStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function readEnvelope(storage?: Storage): OnboardingStorageEnvelope {
  const store = getStorage(storage);
  if (!store) {
    return { version: 1, profiles: {} };
  }

  try {
    const raw = store.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return { version: 1, profiles: {} };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { version: 1, profiles: {} };
    }
    const rawProfiles =
      parsed.profiles && typeof parsed.profiles === 'object' && !Array.isArray(parsed.profiles)
        ? (parsed.profiles as Record<string, unknown>)
        : {};

    const profiles: Record<string, OnboardingState> = {};
    for (const [key, value] of Object.entries(rawProfiles)) {
      if (key === 'local' || key.startsWith('user:')) {
        profiles[key] = sanitizeOnboardingState(value);
      }
    }
    return { version: 1, profiles };
  } catch {
    return { version: 1, profiles: {} };
  }
}

function writeEnvelope(envelope: OnboardingStorageEnvelope, storage?: Storage): boolean {
  const store = getStorage(storage);
  if (!store) return false;
  try {
    store.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

/**
 * Loads onboarding state for a given authenticated uid (or 'local' when unauthenticated).
 * When a user signs into Cloud Mode on a browser where they already completed or skipped
 * onboarding locally (and have no user-scoped record yet), their local progress is cleanly
 * inherited without mutating or deleting the 'local' profile.
 */
export function loadOnboardingState(
  uid?: string | null,
  storage?: Storage
): OnboardingState {
  const profileKey = getOnboardingProfileKey(uid);
  const envelope = readEnvelope(storage);

  if (envelope.profiles[profileKey]) {
    return sanitizeOnboardingState(envelope.profiles[profileKey]);
  }

  // Carry over local onboarding progress on first cloud sign-in in this browser
  if (profileKey !== 'local' && envelope.profiles.local) {
    const inherited = sanitizeOnboardingState({
      ...envelope.profiles.local,
      updatedAt: Date.now(),
    });
    envelope.profiles[profileKey] = inherited;
    writeEnvelope(envelope, storage);
    return inherited;
  }

  return createDefaultOnboardingState();
}

export function saveOnboardingState(
  state: OnboardingState,
  uid?: string | null,
  storage?: Storage
): OnboardingState {
  const profileKey = getOnboardingProfileKey(uid);
  const sanitized = sanitizeOnboardingState({
    ...state,
    updatedAt: Date.now(),
  });
  const envelope = readEnvelope(storage);
  envelope.profiles[profileKey] = sanitized;
  writeEnvelope(envelope, storage);
  return sanitized;
}

export function shouldAutoStartOnboarding(state: OnboardingState): boolean {
  return !state.completed && !state.skipped;
}

export function markOnboardingStage(
  state: OnboardingState,
  stage: OnboardingStage,
  tourStepIndex?: number
): OnboardingState {
  const now = Date.now();
  return {
    ...state,
    currentStage: stage,
    tourStepIndex: typeof tourStepIndex === 'number' ? clampTourStepIndex(tourStepIndex) : state.tourStepIndex,
    startedAt: state.startedAt ?? now,
    updatedAt: now,
  };
}

export function completeOnboardingState(state: OnboardingState): OnboardingState {
  const now = Date.now();
  return {
    ...state,
    completed: true,
    skipped: false,
    currentStage: 6,
    startedAt: state.startedAt ?? now,
    completedAt: now,
    updatedAt: now,
  };
}

export function skipOnboardingState(state: OnboardingState): OnboardingState {
  const now = Date.now();
  return {
    ...state,
    skipped: true,
    startedAt: state.startedAt ?? now,
    updatedAt: now,
  };
}

export function restartOnboardingState(state: OnboardingState): OnboardingState {
  const now = Date.now();
  return {
    ...state,
    completed: false,
    skipped: false,
    currentStage: 1,
    tourStepIndex: 0,
    startedAt: now,
    completedAt: null,
    updatedAt: now,
  };
}

export function dismissContextualTipState(
  state: OnboardingState,
  tipId: ContextualTipId
): OnboardingState {
  return {
    ...state,
    dismissedTips: {
      ...state.dismissedTips,
      [tipId]: true,
    },
    updatedAt: Date.now(),
  };
}

export function resetContextualTipsState(state: OnboardingState): OnboardingState {
  return {
    ...state,
    dismissedTips: createDefaultDismissedTips(),
    updatedAt: Date.now(),
  };
}

/**
 * Guarantees at most ONE contextual tip is eligible at any moment, and never while
 * the main onboarding flow or interactive tour is active.
 */
export function resolveActiveContextualTip(params: {
  state: OnboardingState;
  isOnboardingActive: boolean;
  isObsModalOpen: boolean;
  activeTab: string;
  isParticipantsSectionFocused?: boolean;
}): ContextualTipId | null {
  const { state, isOnboardingActive, isObsModalOpen, activeTab, isParticipantsSectionFocused } = params;

  if (isOnboardingActive) return null;

  // Priority 1: OBS Overlay modal when open
  if (isObsModalOpen) {
    return state.dismissedTips.obs ? null : 'obs';
  }

  // Priority 2: Active tab mapping (strictly 1 tip at a time)
  if (activeTab === 'stats') {
    return state.dismissedTips.stats ? null : 'stats';
  }
  if (activeTab === 'history') {
    return state.dismissedTips.history ? null : 'history';
  }
  if (activeTab === 'draw') {
    if (isParticipantsSectionFocused && !state.dismissedTips.participants) {
      return 'participants';
    }
    if (!state.dismissedTips.draw) {
      return 'draw';
    }
    if (!state.dismissedTips.participants) {
      return 'participants';
    }
    return null;
  }

  return null;
}
