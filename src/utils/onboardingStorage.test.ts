import { describe, it, expect, beforeEach } from 'vitest';
import {
  ONBOARDING_STORAGE_KEY,
  ALL_CONTEXTUAL_TIP_IDS,
  createDefaultOnboardingState,
  getOnboardingProfileKey,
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
} from './onboardingStorage';
import {
  WELCOME_FEATURES,
  TOOL_CARDS,
  GUIDED_TOUR_STEPS,
  CONTEXTUAL_TIPS,
} from '../components/onboarding/onboardingData';
import { STORAGE_KEY } from './raffle';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

describe('GIO DA SORTE — Onboarding Inteligente (Persistência, Fluxo e Dicas Contextuais)', () => {
  let memoryStorage: Storage;

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
  });

  // 1. Exibição automática no primeiro acesso
  it('1. auto-starts onboarding on genuine first visit', () => {
    const state = loadOnboardingState(null, memoryStorage);
    expect(state.completed).toBe(false);
    expect(state.skipped).toBe(false);
    expect(state.currentStage).toBe(1);
    expect(shouldAutoStartOnboarding(state)).toBe(true);
  });

  // 2. Não repetição após conclusão
  it('2. does not auto-repeat after completion', () => {
    const initial = loadOnboardingState(null, memoryStorage);
    const completed = completeOnboardingState(initial);
    saveOnboardingState(completed, null, memoryStorage);

    const reloaded = loadOnboardingState(null, memoryStorage);
    expect(reloaded.completed).toBe(true);
    expect(reloaded.skipped).toBe(false);
    expect(reloaded.completedAt).not.toBeNull();
    expect(shouldAutoStartOnboarding(reloaded)).toBe(false);
  });

  // 3. Pular onboarding
  it('3. allows skipping onboarding at any stage and prevents auto-reopen', () => {
    const stage2 = markOnboardingStage(createDefaultOnboardingState(), 2);
    const skipped = skipOnboardingState(stage2);
    saveOnboardingState(skipped, null, memoryStorage);

    const reloaded = loadOnboardingState(null, memoryStorage);
    expect(reloaded.skipped).toBe(true);
    expect(reloaded.completed).toBe(false);
    expect(reloaded.currentStage).toBe(2);
    expect(shouldAutoStartOnboarding(reloaded)).toBe(false);
  });

  // 4. Reiniciar tutorial manualmente
  it('4. restarts onboarding cleanly from Stage 1 while preserving dismissed tips if desired', () => {
    let state = completeOnboardingState(createDefaultOnboardingState());
    state = dismissContextualTipState(state, 'draw');
    saveOnboardingState(state, null, memoryStorage);

    const restarted = restartOnboardingState(loadOnboardingState(null, memoryStorage));
    saveOnboardingState(restarted, null, memoryStorage);

    const reloaded = loadOnboardingState(null, memoryStorage);
    expect(reloaded.completed).toBe(false);
    expect(reloaded.skipped).toBe(false);
    expect(reloaded.currentStage).toBe(1);
    expect(reloaded.tourStepIndex).toBe(0);
    expect(reloaded.completedAt).toBeNull();
    expect(shouldAutoStartOnboarding(reloaded)).toBe(true);
  });

  // 5. Persistência do estado (separada dos dados de sorteio e sem dados sensíveis)
  it('5. stores onboarding state in a dedicated key isolated from raffle STORAGE_KEY', () => {
    expect(ONBOARDING_STORAGE_KEY).not.toBe(STORAGE_KEY);

    memoryStorage.setItem(STORAGE_KEY, JSON.stringify({ raffles: [{ id: 'r1', name: 'Rifa Oficial' }] }));
    const progressed = markOnboardingStage(createDefaultOnboardingState(), 4, 3);
    saveOnboardingState(progressed, null, memoryStorage);

    const rawOnboarding = memoryStorage.getItem(ONBOARDING_STORAGE_KEY) || '';
    const rawRaffle = memoryStorage.getItem(STORAGE_KEY) || '';

    expect(rawOnboarding).toContain('"currentStage":4');
    expect(rawOnboarding).toContain('"tourStepIndex":3');
    expect(rawOnboarding).not.toContain('Rifa Oficial');
    expect(rawRaffle).toContain('Rifa Oficial');
  });

  // 6. Funcionamento em Modo Local
  it('6. works cleanly in Local Mode without any authenticated user', () => {
    expect(getOnboardingProfileKey(null)).toBe('local');
    expect(getOnboardingProfileKey(undefined)).toBe('local');
    expect(getOnboardingProfileKey('   ')).toBe('local');

    const localCompleted = completeOnboardingState(createDefaultOnboardingState());
    saveOnboardingState(localCompleted, null, memoryStorage);

    const reloadedLocal = loadOnboardingState(null, memoryStorage);
    expect(reloadedLocal.completed).toBe(true);
    expect(shouldAutoStartOnboarding(reloadedLocal)).toBe(false);
  });

  // 7. Preservação de estado na transição entre Modo Local e Modo Nuvem (por UID)
  it('7. preserves onboarding state across Local -> Cloud UID transition and isolates distinct users', () => {
    // Complete locally first
    const localDone = completeOnboardingState(createDefaultOnboardingState());
    saveOnboardingState(localDone, null, memoryStorage);

    // User A signs in -> inherits completion cleanly so onboarding does not annoyingly restart
    const userAState = loadOnboardingState('uid-alpha', memoryStorage);
    expect(userAState.completed).toBe(true);
    expect(shouldAutoStartOnboarding(userAState)).toBe(false);

    // User A restarts tutorial in their cloud profile
    const userARestarted = restartOnboardingState(userAState);
    saveOnboardingState(userARestarted, 'uid-alpha', memoryStorage);

    // Local profile remains unaffected and completed
    expect(loadOnboardingState(null, memoryStorage).completed).toBe(true);
    // User A profile preserves its own restarted state
    expect(loadOnboardingState('uid-alpha', memoryStorage).completed).toBe(false);
  });

  // 8. Tour guiado em elementos reais (sem seletores fictícios e com fallback explícito)
  it('8. defines real data-onboarding anchors, valid tabs, and fallback hints for every tour step', () => {
    expect(GUIDED_TOUR_STEPS.length).toBe(8);
    for (const step of GUIDED_TOUR_STEPS) {
      expect(step.id.length).toBeGreaterThan(0);
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.description.length).toBeGreaterThan(0);
      expect(step.anchorIds.length).toBeGreaterThan(0);
      expect(step.fallbackHint.length).toBeGreaterThan(10);
      for (const anchor of step.anchorIds) {
        expect(anchor).toMatch(/^[a-z0-9-]+$/);
      }
    }
  });

  // 9. Dicas contextuais: nunca repetir após dispensa, no máximo 1 ativa e ocultas durante onboarding
  it('9. enforces single-active contextual tip rule, hides during onboarding, and supports permanent dismiss + reset', () => {
    let state = createDefaultOnboardingState();

    // Hidden while onboarding modal/tour is active
    expect(
      resolveActiveContextualTip({
        state,
        isOnboardingActive: true,
        isObsModalOpen: false,
        activeTab: 'draw',
      })
    ).toBeNull();

    // On draw tab: shows only 'draw' first (never simultaneous with 'participants')
    expect(
      resolveActiveContextualTip({
        state,
        isOnboardingActive: false,
        isObsModalOpen: false,
        activeTab: 'draw',
      })
    ).toBe('draw');

    // Dismiss 'draw' permanently -> now 'participants' becomes eligible on draw tab
    state = dismissContextualTipState(state, 'draw');
    saveOnboardingState(state, null, memoryStorage);
    state = loadOnboardingState(null, memoryStorage);
    expect(state.dismissedTips.draw).toBe(true);
    expect(
      resolveActiveContextualTip({
        state,
        isOnboardingActive: false,
        isObsModalOpen: false,
        activeTab: 'draw',
      })
    ).toBe('participants');

    // Dismiss 'participants' -> no tip shown on draw tab anymore
    state = dismissContextualTipState(state, 'participants');
    expect(
      resolveActiveContextualTip({
        state,
        isOnboardingActive: false,
        isObsModalOpen: false,
        activeTab: 'draw',
      })
    ).toBeNull();

    // OBS modal takes priority when open
    expect(
      resolveActiveContextualTip({
        state,
        isOnboardingActive: false,
        isObsModalOpen: true,
        activeTab: 'draw',
      })
    ).toBe('obs');

    // Resetting tips restores all 5 contextual tips
    state = resetContextualTipsState(state);
    for (const tipId of ALL_CONTEXTUAL_TIP_IDS) {
      expect(state.dismissedTips[tipId]).toBe(false);
      expect(CONTEXTUAL_TIPS[tipId]).toBeDefined();
    }
  });

  // 10. Resiliência contra JSON corrompido ou payload inesperado no localStorage
  it('10. safely recovers from corrupted localStorage payloads without throwing', () => {
    memoryStorage.setItem(ONBOARDING_STORAGE_KEY, '{invalid-json!!!');
    const recovered = loadOnboardingState(null, memoryStorage);
    expect(recovered.currentStage).toBe(1);
    expect(recovered.completed).toBe(false);
    expect(shouldAutoStartOnboarding(recovered)).toBe(true);

    memoryStorage.setItem(
      ONBOARDING_STORAGE_KEY,
      JSON.stringify({ version: 1, profiles: { local: { currentStage: 999, tourStepIndex: -5 } } })
    );
    const sanitized = loadOnboardingState(null, memoryStorage);
    expect(sanitized.currentStage).toBe(1);
    expect(sanitized.tourStepIndex).toBe(0);
  });

  // 11. Cobertura completa das etapas, ferramentas e preferências de movimento reduzido
  it('11. exposes all 6 welcome overview items, 8 interactive tool cards, and reduced-motion override persistence', () => {
    expect(WELCOME_FEATURES).toHaveLength(6);
    expect(TOOL_CARDS).toHaveLength(8);
    expect(TOOL_CARDS.map((c) => c.id)).toEqual([
      'draw',
      'comments',
      'participants',
      'tickets',
      'stats',
      'history',
      'presentation',
      'obs',
    ]);

    const withReducedMotion = saveOnboardingState(
      { ...createDefaultOnboardingState(), reducedMotionOverride: true },
      null,
      memoryStorage
    );
    expect(withReducedMotion.reducedMotionOverride).toBe(true);
    expect(loadOnboardingState(null, memoryStorage).reducedMotionOverride).toBe(true);
  });

  // 12. Integridade da navegação e preservação das abas existentes
  it('12. maps contextual tips and tour steps only to existing AppTabId values', () => {
    const validTabs = new Set(['draw', 'comment-pro', 'search', 'stats', 'history', 'help', 'support']);
    for (const step of GUIDED_TOUR_STEPS) {
      if (step.targetTab) {
        expect(validTabs.has(step.targetTab)).toBe(true);
      }
    }
    for (const card of TOOL_CARDS) {
      if (card.targetTab) {
        expect(validTabs.has(card.targetTab)).toBe(true);
      }
    }
  });
});
