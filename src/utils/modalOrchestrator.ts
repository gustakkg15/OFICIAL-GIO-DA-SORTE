import type { LegalTabId } from '../components/LegalDocsModal';
import type { RaffleWorkspace, Winner } from '../types';

/**
 * GIO DA SORTE — Centralized Modal Orchestrator (Stage 2)
 *
 * Replaces 17 independent uncoordinated boolean modal states with a deterministic
 * two-layer model:
 *  - `primary`: at most ONE primary modal/stage dialog open at any time (`z-[100]`)
 *  - `submodal`: an explicitly authorized contextual submodal layered safely above
 *    its parent (`z-[110]`), such as Terms/Privacy opened from Login/Account, or
 *    Account opened during Onboarding.
 *  - `mobileDrawerOpen`: automatically dismissed whenever any primary modal opens.
 */

export type PrimaryModalState =
  | { type: 'finder' }
  | { type: 'account' }
  | { type: 'presentation' }
  | { type: 'battle-royale' }
  | { type: 'victory-card'; winner: Winner; raffleId: string }
  | { type: 'certificate'; winner: Winner; raffleId: string }
  | { type: 'workspace'; mode: 'create' | 'edit'; target: RaffleWorkspace | null }
  | { type: 'monte-carlo' }
  | { type: 'prize-config' }
  | { type: 'settings' }
  | { type: 'prize-queue' }
  | { type: 'obs-overlay' }
  | { type: 'print-sheet' }
  | { type: 'legal'; tab: LegalTabId }
  | { type: 'onboarding' };

export type AuthorizedSubmodalState =
  | { type: 'legal'; tab: LegalTabId }
  | { type: 'account' };

export interface ModalOrchestratorState {
  primary: PrimaryModalState | null;
  submodal: AuthorizedSubmodalState | null;
  mobileDrawerOpen: boolean;
}

export const MODAL_Z_INDEX = {
  drawer: 'z-[90]',
  consentBanner: 'z-[95]',
  primary: 'z-[100]',
  submodal: 'z-[110]',
  toast: 'z-[115]',
} as const;

export const INITIAL_MODAL_ORCHESTRATOR_STATE: ModalOrchestratorState = {
  primary: null,
  submodal: null,
  mobileDrawerOpen: false,
};

/**
 * Authorized parent -> child submodal pairs.
 * Any other open request replaces the primary modal instead of stacking arbitrarily.
 */
export function isAuthorizedSubmodalPair(
  parentType: PrimaryModalState['type'] | null,
  childType: AuthorizedSubmodalState['type']
): boolean {
  if (parentType === 'account' && childType === 'legal') return true;
  if (parentType === 'onboarding' && childType === 'account') return true;
  return false;
}

/**
 * Opens a primary modal cleanly, automatically closing any previously open
 * primary modal, submodal, and the mobile navigation drawer.
 */
export function openPrimaryModal(
  _state: ModalOrchestratorState,
  nextPrimary: PrimaryModalState
): ModalOrchestratorState {
  return {
    primary: nextPrimary,
    submodal: null,
    mobileDrawerOpen: false,
  };
}

/**
 * Opens an authorized submodal when a valid parent is open (preserving the parent
 * underneath at z-[100] and placing the submodal at z-[110]), or opens it as a
 * primary modal when no compatible parent is active.
 */
export function openContextualSubmodal(
  state: ModalOrchestratorState,
  submodal: AuthorizedSubmodalState
): ModalOrchestratorState {
  if (state.primary && isAuthorizedSubmodalPair(state.primary.type, submodal.type)) {
    return {
      ...state,
      submodal,
      mobileDrawerOpen: false,
    };
  }

  // If AccountModal was opened as a submodal of Onboarding and the user opens Legal Terms,
  // promote AccountModal to primary so Terms stays cleanly layered over Login.
  if (state.submodal?.type === 'account' && submodal.type === 'legal') {
    return {
      primary: { type: 'account' },
      submodal,
      mobileDrawerOpen: false,
    };
  }

  return openPrimaryModal(state, submodal);
}

/**
 * Closes a specific modal type cleanly, respecting submodal vs primary layering.
 */
export function closeModalByType(
  state: ModalOrchestratorState,
  type: PrimaryModalState['type']
): ModalOrchestratorState {
  if (state.submodal?.type === type) {
    return { ...state, submodal: null };
  }
  if (state.primary?.type === type) {
    return { ...state, primary: null, submodal: null };
  }
  return state;
}

/**
 * Closes the topmost active overlay (submodal -> primary -> mobile drawer).
 */
export function closeTopOverlay(state: ModalOrchestratorState): ModalOrchestratorState {
  if (state.submodal) return { ...state, submodal: null };
  if (state.primary) return { ...state, primary: null };
  if (state.mobileDrawerOpen) return { ...state, mobileDrawerOpen: false };
  return state;
}

/**
 * Opens the mobile drawer only when no blocking primary modal is active.
 */
export function openMobileDrawerSafe(state: ModalOrchestratorState): ModalOrchestratorState {
  if (state.primary || state.submodal) return state;
  return { ...state, mobileDrawerOpen: true };
}

/**
 * Guards global keyboard shortcuts (e.g. Cmd/Ctrl+K) so they never open a modal
 * on top of an already open dialog, stage mode, or active draw celebration.
 */
export function canTriggerShortcutModal(
  state: ModalOrchestratorState,
  target: 'finder',
  extraBlockingOverlayActive = false
): boolean {
  if (extraBlockingOverlayActive) return false;
  if (state.submodal) return false;
  if (!state.primary) return true;
  // Allow Cmd/Ctrl+K to toggle Finder itself closed when Finder is the active dialog
  return state.primary.type === target;
}

export function hasActiveModalOverlay(
  state: ModalOrchestratorState,
  extraBlockingOverlayActive = false
): boolean {
  return Boolean(
    state.primary || state.submodal || state.mobileDrawerOpen || extraBlockingOverlayActive
  );
}
