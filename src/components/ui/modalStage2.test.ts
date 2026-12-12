import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  INITIAL_MODAL_ORCHESTRATOR_STATE,
  MODAL_Z_INDEX,
  canTriggerShortcutModal,
  closeModalByType,
  closeTopOverlay,
  hasActiveModalOverlay,
  isAuthorizedSubmodalPair,
  openContextualSubmodal,
  openMobileDrawerSafe,
  openPrimaryModal,
} from '../../utils/modalOrchestrator';
import {
  getModalStackDepth,
  isTopModalInStack,
  pushModalToStack,
  removeModalFromStack,
  resetModalStack,
} from './modalStack';
import { FOCUSABLE_SELECTOR } from './useModalFocusTrap';
import type { Winner } from '../../types';

const ROOT = process.cwd();
const readSource = (relativePath: string) => readFileSync(resolve(ROOT, relativePath), 'utf8');

const MOCK_WINNER: Winner = {
  id: 'w-1',
  number: 42,
  participantId: 'p-1',
  name: 'Ana Silva',
  prize: 'iPhone 16',
  drawnAt: 1700000000000,
};

describe('Stage 2 — Centralized Modal Orchestrator', () => {
  it('opens and closes primary modals deterministically', () => {
    const opened = openPrimaryModal(INITIAL_MODAL_ORCHESTRATOR_STATE, { type: 'settings' });
    expect(opened.primary).toEqual({ type: 'settings' });
    expect(opened.submodal).toBeNull();
    expect(opened.mobileDrawerOpen).toBe(false);
    expect(hasActiveModalOverlay(opened)).toBe(true);

    const closed = closeModalByType(opened, 'settings');
    expect(closed.primary).toBeNull();
    expect(closed.submodal).toBeNull();
    expect(hasActiveModalOverlay(closed)).toBe(false);
  });

  it('prevents unintended multi-modal overlap by replacing non-child primary modals and closing the drawer', () => {
    const withDrawer = openMobileDrawerSafe(INITIAL_MODAL_ORCHESTRATOR_STATE);
    expect(withDrawer.mobileDrawerOpen).toBe(true);

    const withSettings = openPrimaryModal(withDrawer, { type: 'settings' });
    expect(withSettings.primary?.type).toBe('settings');
    expect(withSettings.mobileDrawerOpen).toBe(false);

    // Opening another independent primary modal replaces settings instead of stacking
    const withCertificate = openPrimaryModal(withSettings, {
      type: 'certificate',
      winner: MOCK_WINNER,
      raffleId: 'r-1',
    });
    expect(withCertificate.primary?.type).toBe('certificate');
    expect(withCertificate.submodal).toBeNull();

    // Opening MobileDrawer while a primary modal is active is blocked
    const drawerAttempt = openMobileDrawerSafe(withCertificate);
    expect(drawerAttempt.mobileDrawerOpen).toBe(false);
  });

  it('preserves authorized submodal flows (Login -> Terms, Onboarding -> Account -> Terms)', () => {
    expect(isAuthorizedSubmodalPair('account', 'legal')).toBe(true);
    expect(isAuthorizedSubmodalPair('onboarding', 'account')).toBe(true);
    expect(isAuthorizedSubmodalPair('settings', 'legal')).toBe(false);

    // 1. Account -> Legal (Terms of Use from Login)
    const accountOpen = openPrimaryModal(INITIAL_MODAL_ORCHESTRATOR_STATE, { type: 'account' });
    const withTerms = openContextualSubmodal(accountOpen, { type: 'legal', tab: 'terms' });
    expect(withTerms.primary).toEqual({ type: 'account' });
    expect(withTerms.submodal).toEqual({ type: 'legal', tab: 'terms' });

    // Closing Legal leaves Account intact underneath
    const afterClosingTerms = closeModalByType(withTerms, 'legal');
    expect(afterClosingTerms.primary).toEqual({ type: 'account' });
    expect(afterClosingTerms.submodal).toBeNull();

    // 2. Onboarding -> Account
    const onboardingOpen = openPrimaryModal(INITIAL_MODAL_ORCHESTRATOR_STATE, { type: 'onboarding' });
    const withAccountSub = openContextualSubmodal(onboardingOpen, { type: 'account' });
    expect(withAccountSub.primary).toEqual({ type: 'onboarding' });
    expect(withAccountSub.submodal).toEqual({ type: 'account' });

    // 3. Onboarding -> Account -> Legal promotes Account to primary so Terms stays layered over Login
    const promoted = openContextualSubmodal(withAccountSub, { type: 'legal', tab: 'privacy' });
    expect(promoted.primary).toEqual({ type: 'account' });
    expect(promoted.submodal).toEqual({ type: 'legal', tab: 'privacy' });

    // Closing top overlay unwinds submodal first, then primary
    const step1 = closeTopOverlay(promoted);
    expect(step1.submodal).toBeNull();
    expect(step1.primary).toEqual({ type: 'account' });
    const step2 = closeTopOverlay(step1);
    expect(step2.primary).toBeNull();
  });

  it('enforces strict ascending z-index hierarchy across overlay layers', () => {
    const parseZ = (cls: string) => Number(cls.match(/z-\[(\d+)\]/)?.[1] ?? 0);
    expect(parseZ(MODAL_Z_INDEX.drawer)).toBeLessThan(parseZ(MODAL_Z_INDEX.consentBanner));
    expect(parseZ(MODAL_Z_INDEX.consentBanner)).toBeLessThan(parseZ(MODAL_Z_INDEX.primary));
    expect(parseZ(MODAL_Z_INDEX.primary)).toBeLessThan(parseZ(MODAL_Z_INDEX.submodal));
    expect(parseZ(MODAL_Z_INDEX.submodal)).toBeLessThan(parseZ(MODAL_Z_INDEX.toast));
  });

  it('guards Cmd/Ctrl+K keyboard shortcut from opening Finder over active dialogs or draw celebration', () => {
    expect(canTriggerShortcutModal(INITIAL_MODAL_ORCHESTRATOR_STATE, 'finder', false)).toBe(true);
    expect(canTriggerShortcutModal(INITIAL_MODAL_ORCHESTRATOR_STATE, 'finder', true)).toBe(false);

    const presentationOpen = openPrimaryModal(INITIAL_MODAL_ORCHESTRATOR_STATE, {
      type: 'presentation',
    });
    expect(canTriggerShortcutModal(presentationOpen, 'finder', false)).toBe(false);

    const accountWithLegal = openContextualSubmodal(
      openPrimaryModal(INITIAL_MODAL_ORCHESTRATOR_STATE, { type: 'account' }),
      { type: 'legal', tab: 'terms' }
    );
    expect(canTriggerShortcutModal(accountWithLegal, 'finder', false)).toBe(false);

    // Finder itself can toggle closed via Cmd/Ctrl+K
    const finderOpen = openPrimaryModal(INITIAL_MODAL_ORCHESTRATOR_STATE, { type: 'finder' });
    expect(canTriggerShortcutModal(finderOpen, 'finder', false)).toBe(true);
  });
});

describe('Stage 2 — LIFO Modal Stack & Escape / Focus Management', () => {
  beforeEach(() => {
    resetModalStack();
  });

  it('tracks topmost modal in LIFO order so Escape only dismisses the active submodal', () => {
    pushModalToStack('account-modal-1');
    expect(getModalStackDepth()).toBe(1);
    expect(isTopModalInStack('account-modal-1')).toBe(true);

    pushModalToStack('legal-docs-2');
    expect(getModalStackDepth()).toBe(2);
    expect(isTopModalInStack('account-modal-1')).toBe(false);
    expect(isTopModalInStack('legal-docs-2')).toBe(true);

    removeModalFromStack('legal-docs-2');
    expect(getModalStackDepth()).toBe(1);
    expect(isTopModalInStack('account-modal-1')).toBe(true);

    removeModalFromStack('account-modal-1');
    expect(getModalStackDepth()).toBe(0);
  });

  it('provides complete keyboard focusable element selector and focusin containment in useModalFocusTrap', () => {
    expect(FOCUSABLE_SELECTOR).toContain('button:not([disabled])');
    expect(FOCUSABLE_SELECTOR).toContain('[href]');
    expect(FOCUSABLE_SELECTOR).toContain('input:not([disabled])');
    expect(FOCUSABLE_SELECTOR).toContain('select:not([disabled])');
    expect(FOCUSABLE_SELECTOR).toContain('textarea:not([disabled])');

    const hookSrc = readSource('src/components/ui/useModalFocusTrap.ts');
    expect(hookSrc).toContain("addEventListener('focusin'");
    expect(hookSrc).toContain("e.key === 'Escape'");
    expect(hookSrc).toContain("e.key === 'Tab'");
    expect(hookSrc).toContain('isTopModalInStack');
    expect(hookSrc).toContain('previousFocused.focus');
  });
});

describe('Stage 2 — Modal, Stage Dialogs, Accessibility & Reduced Motion Contracts', () => {
  it('upgrades Modal.tsx with AnimatePresence (200ms in / 160ms out), official backdrop, ARIA, 44px close, and reduced motion', () => {
    const src = readSource('src/components/ui/Modal.tsx');
    expect(src).toContain('AnimatePresence');
    expect(src).toContain('useReducedMotion');
    expect(src).toContain('useModalFocusTrap');
    expect(src).toContain('duration: 0.2');
    expect(src).toContain('duration: 0.16');
    expect(src).toContain('bg-[#050D20]/82');
    expect(src).toContain('backdrop-blur-md');
    expect(src).toContain('role="dialog"');
    expect(src).toContain('aria-modal="true"');
    expect(src).toContain('aria-labelledby');
    expect(src).toContain('aria-describedby');
    expect(src).toContain('min-w-[44px] min-h-[44px]');
    expect(src).toContain('zIndexClass');
  });

  it('standardizes Stage Modals (Presentation, BattleRoyale, ObsOverlay) with dialog ARIA, focus trap, Escape, and AnimatePresence', () => {
    const stageFiles = [
      'src/components/PresentationModal.tsx',
      'src/components/BattleRoyaleModal.tsx',
      'src/components/ObsOverlayModal.tsx',
    ];
    for (const file of stageFiles) {
      const src = readSource(file);
      expect(src).toContain('AnimatePresence');
      expect(src).toContain('useReducedMotion');
      expect(src).toContain('useModalFocusTrap');
      expect(src).toContain('role="dialog"');
      expect(src).toContain('aria-modal="true"');
      expect(src).toContain('aria-labelledby');
      expect(src).toContain('aria-describedby');
      expect(src).toContain('max-h-[100dvh]');
      expect(src).not.toContain('animate-in fade-in');
      expect(src).not.toContain('animate-in zoom-in-95');
    }
  });

  it('wires centralized orchestration, submodal z-index, and background aria-hidden/inert in App.tsx', () => {
    const appSrc = readSource('src/App.tsx');
    expect(appSrc).toContain('openPrimaryModal');
    expect(appSrc).toContain('openContextualSubmodal');
    expect(appSrc).toContain('closeModalByType');
    expect(appSrc).toContain('canTriggerShortcutModal');
    expect(appSrc).toContain('MODAL_Z_INDEX.submodal');
    expect(appSrc).toContain('aria-hidden={isAnyModalBlocking || undefined}');
    expect(appSrc).toContain('shell.inert = isAnyModalBlocking');
  });

  it('keeps AccountModal and OnboardingModal coordinated with modalStack without overlapping z-index', () => {
    const accountSrc = readSource('src/components/AccountModal.tsx');
    expect(accountSrc).toContain('isTopModalInStack');
    expect(accountSrc).toContain('zIndexClass = \'z-[100]\'');

    const onboardingSrc = readSource('src/components/onboarding/OnboardingModal.tsx');
    expect(onboardingSrc).toContain('isTopModalInStack');
    expect(onboardingSrc).toContain('z-[100]');
    expect(onboardingSrc).not.toContain('z-[120]');
  });
});

describe('Stage 2 — Fitts Law (>= 44px), Official Palette & Mobile/Tablet Responsiveness', () => {
  it('enforces >= 44px touch targets and official colors in Button.tsx and BottomNavigation.tsx', () => {
    const buttonSrc = readSource('src/components/ui/Button.tsx');
    expect(buttonSrc).toContain('bg-[#0866F5]');
    expect(buttonSrc).toContain('min-h-[44px]');
    expect(buttonSrc).toContain('min-w-[44px]');
    expect(buttonSrc).toContain('data-functional-spinner="true"');
    expect(buttonSrc).not.toContain('#2563EB');

    const bottomNavSrc = readSource('src/components/navigation/BottomNavigation.tsx');
    expect(bottomNavSrc).toContain('bg-[#050D20]/94');
    expect(bottomNavSrc).toContain('from-[#0866F5] to-[#00A9FF]');
    expect(bottomNavSrc).toContain('min-w-[44px]');
    expect(bottomNavSrc).not.toContain('#11141C');
    expect(bottomNavSrc).not.toContain('#2563EB');
  });

  it('enforces >= 44px touch targets across Topbar, MobileDrawer, RaffleSummaryStrip, DrawSection, ParticipantManager, MultiRaffleArena, and CookieConsentBanner', () => {
    const topbarSrc = readSource('src/components/navigation/Topbar.tsx');
    expect(topbarSrc).toContain("if (variant !== 'desktop') return;");
    expect(topbarSrc).toContain('min-w-[44px] min-h-[44px]');
    expect(topbarSrc).not.toContain('w-9 h-9 sm:w-10 sm:h-10');

    const drawerSrc = readSource('src/components/navigation/MobileDrawer.tsx');
    expect(drawerSrc).toContain('useModalFocusTrap');
    expect(drawerSrc).toContain('bg-[#050D20]/82 backdrop-blur-md');
    expect(drawerSrc).toContain('min-w-[44px] min-h-[44px]');
    expect(drawerSrc).not.toContain('min-h-[34px]');

    const stripSrc = readSource('src/components/RaffleSummaryStrip.tsx');
    expect(stripSrc).toContain('grid-cols-2 sm:flex sm:flex-wrap');
    expect(stripSrc).toContain('min-h-[44px]');
    expect(stripSrc).not.toContain('min-h-[40px]');

    const drawSrc = readSource('src/components/DrawSection.tsx');
    expect(drawSrc).toContain('min-h-[44px]');
    expect(drawSrc).toContain('data-functional-spinner="true"');
    expect(drawSrc).not.toContain('min-h-[40px]');

    const participantSrc = readSource('src/components/ParticipantManager.tsx');
    expect(participantSrc).toContain('min-w-[44px] min-h-[44px]');
    expect(participantSrc).not.toContain('min-h-[36px]');
    expect(participantSrc).not.toContain('min-w-[38px]');
    expect(participantSrc).not.toContain('#2563EB');

    const arenaSrc = readSource('src/components/MultiRaffleArena.tsx');
    expect(arenaSrc).toContain('lg:grid-cols-2');
    expect(arenaSrc).toContain('min-h-[44px] min-w-[44px]');
    expect(arenaSrc).not.toContain('h-10 w-10');

    const consentSrc = readSource('src/components/CookieConsentBanner.tsx');
    expect(consentSrc).toContain('bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-5');
    expect(consentSrc).toContain('min-w-[44px] min-h-[44px]');
    expect(consentSrc).not.toContain('min-h-[38px]');
    expect(consentSrc).not.toContain('min-w-[36px]');
  });
});
