import React, { useEffect, useRef } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { X, Copy, Check, Compass, FileBadge2 } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AppTabId, NAV_GROUPS, StageActionId } from './navConfig';
import { NavigationItem } from './NavigationItem';
import { UserProfileCard } from './UserProfileCard';
import { GioLogo } from '../ui/GioLogo';
import { LanguageSelector } from '../ui/LanguageSelector';
import { OverlayPortal } from '../ui/OverlayPortal';
import { useLanguage } from '../../i18n/LanguageContext';

export interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: AppTabId;
  onSelectTab: (tab: AppTabId) => void;
  onStageAction: (action: StageActionId) => void;
  currentUser: FirebaseUser | null;
  syncStatus: 'synced' | 'saving' | 'offline' | 'error';
  onOpenAccount: () => void;
  onRequestSignOut: () => void;
  participantsCount: number;
  raffleCode: string;
  hasWinner?: boolean;
  onOpenLatestCertificate?: () => void;
  onOpenOnboarding?: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const MobileDrawer: React.FC<MobileDrawerProps> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  onStageAction,
  currentUser,
  syncStatus,
  onOpenAccount,
  onRequestSignOut,
  participantsCount,
  raffleCode,
  hasWinner = false,
  onOpenLatestCertificate,
  onOpenOnboarding,
}) => {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const drawerRef = useRef<HTMLDivElement>(null);
  const [copiedCode, setCopiedCode] = React.useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const previousFocused = document.activeElement as HTMLElement | null;

    const timer = setTimeout(() => {
      const container = drawerRef.current;
      if (!container) return;
      const focusables = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = Array.from(drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
          (el) => el.offsetParent !== null
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocused && typeof previousFocused.focus === 'function') {
        previousFocused.focus();
      }
    };
  }, [isOpen, onClose]);

  const cleanCode = raffleCode?.trim();
  const handleCopyCode = () => {
    if (!cleanCode) return;
    navigator.clipboard.writeText(cleanCode).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    });
  };

  const localizedItemLabel = (tabId?: AppTabId, stageAction?: StageActionId, fallback?: string): string => {
    if (tabId === 'draw') return t.nav.tabTitles.draw;
    if (tabId === 'search') return t.nav.tabTitles.search;
    if (tabId === 'stats') return t.nav.tabTitles.stats;
    if (tabId === 'history') return t.nav.tabTitles.history;
    if (tabId === 'help') return t.nav.howItWorks;
    if (tabId === 'support') return t.nav.supportAndHelp;
    if (stageAction === 'presentation') return t.nav.presentationMode;
    if (stageAction === 'obs') return t.nav.obsOverlay;
    if (stageAction === 'prize-queue') return t.nav.prizePodium;
    if (stageAction === 'print') return t.nav.printTickets;
    return fallback || '';
  };

  return (
    <OverlayPortal isOpen={isOpen}>
      <AnimatePresence>
        {isOpen && (
          <div
            className="fixed inset-0 z-[90] md:hidden flex"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation Drawer"
          >
            {/* Backdrop */}
            <motion.div
              onClick={onClose}
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.12 : 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            />

            {/* Slide-over Panel */}
            <motion.div
              ref={drawerRef}
              tabIndex={-1}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { transform: 'translateX(-100%)', opacity: 0.94 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { transform: 'translateX(0%)', opacity: 1 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0, transition: { duration: 0.12 } }
                  : {
                      transform: 'translateX(-100%)',
                      opacity: 0.85,
                      transition: { duration: 0.2, ease: [0.32, 0.72, 0, 1] },
                    }
              }
              transition={{ duration: prefersReducedMotion ? 0.14 : 0.26, ease: [0.32, 0.72, 0, 1] }}
              className="relative z-10 w-[290px] max-w-[86vw] h-full bg-[#0C0E14] border-r border-white/[0.1] shadow-[var(--gio-shadow-lg)] flex flex-col focus:outline-none overscroll-contain"
            >
              {/* Drawer Header */}
              <div className="pt-[env(safe-area-inset-top)] border-b border-white/[0.08] shrink-0">
                <div className="h-16 px-4 flex items-center justify-between gap-2">
                  <GioLogo size="sm" />
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={t.common.close}
                    className="min-w-[40px] min-h-[40px] rounded-lg text-gio-text-secondary hover:text-gio-text-primary hover:bg-white/[0.08] active:scale-[0.96] flex items-center justify-center gio-transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Public Raffle Code shortcut */}
              {cleanCode && (
                <div className="px-4 py-2.5 border-b border-white/[0.08] bg-gio-bg-deep flex items-center justify-between gap-2 min-w-0">
                  <span className="text-[11px] font-medium text-gio-text-secondary truncate">{t.nav.publicCode}</span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-gio-surface border border-white/[0.1] hover:border-white/[0.18] text-xs font-mono font-semibold text-[#60A5FA] active:scale-[0.97] gio-transition inline-flex items-center gap-1.5 shrink-0 max-w-full cursor-pointer"
                  >
                    <span className="truncate">#{cleanCode}</span>
                    {copiedCode ? (
                      <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>
                </div>
              )}

              {/* Quick 3-Language Switcher Row */}
              <div className="px-4 py-2.5 border-b border-white/[0.08] bg-gio-bg-deep/60 flex items-center justify-between gap-2 min-w-0">
                <span className="text-[11px] font-medium text-gio-text-secondary truncate">{t.common.language}</span>
                <div className="shrink-0">
                  <LanguageSelector variant="compact" />
                </div>
              </div>

              {/* Navigation Groups */}
              <nav aria-label="Mobile Menu" className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.id} className="space-y-0.5">
              <div className="px-2.5 pb-1 text-[11px] font-medium text-gio-text-muted">
                {group.id === 'palco'
                  ? t.nav.stageAndLives
                  : group.id === 'sistema'
                  ? t.nav.needHelp
                  : t.nav.dashboard}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = Boolean(item.tabId && activeTab === item.tabId);
                  const badgeText =
                    item.tabId === 'draw' && participantsCount > 0 ? String(participantsCount) : undefined;
                  const localizedItem = {
                    ...item,
                    label: localizedItemLabel(item.tabId, item.stageAction, item.label),
                  };

                  return (
                    <NavigationItem
                      key={item.id}
                      item={localizedItem}
                      isActive={isActive}
                      badgeText={badgeText}
                      onClick={() => {
                        if (item.tabId) {
                          onSelectTab(item.tabId);
                        } else if (item.stageAction) {
                          onStageAction(item.stageAction);
                        }
                        onClose();
                      }}
                    />
                  );
                })}
              </div>
            </div>
          ))}

          {hasWinner && onOpenLatestCertificate && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLatestCertificate();
                }}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#16A34A]/14 hover:bg-[#16A34A]/22 border border-[#22C55E]/30 text-[#4ADE80] text-xs font-semibold flex items-center gap-2.5 active:scale-[0.985] gio-transition cursor-pointer"
              >
                <FileBadge2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Certificado do Vencedor (PDF)</span>
              </button>
            </div>
          )}

          {onOpenOnboarding && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenOnboarding();
                }}
                className="w-full min-h-[42px] px-3 rounded-lg bg-gio-surface hover:bg-gio-surface-elevated border border-white/[0.1] text-gio-text-primary text-xs font-semibold flex items-center gap-2.5 active:scale-[0.985] gio-transition cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#60A5FA] shrink-0" aria-hidden="true" />
                <span className="truncate">Abrir Tutorial &amp; Tour Guiado</span>
              </button>
            </div>
          )}
        </nav>

        {/* Footer Account Card */}
        <div className="p-3 border-t border-white/[0.08] bg-gio-bg-deep pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <UserProfileCard
            currentUser={currentUser}
            syncStatus={syncStatus}
            onOpenAccount={() => {
              onClose();
              onOpenAccount();
            }}
            onRequestSignOut={() => {
              onClose();
              onRequestSignOut();
            }}
          />
        </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </OverlayPortal>
  );
};
