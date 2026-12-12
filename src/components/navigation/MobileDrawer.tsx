import React, { useRef } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { X, Copy, Check, Compass, FileBadge2 } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AppTabId, NAV_GROUPS, StageActionId } from './navConfig';
import { NavigationItem } from './NavigationItem';
import { UserProfileCard } from './UserProfileCard';
import { GioLogo } from '../ui/GioLogo';
import { LanguageSelector } from '../ui/LanguageSelector';
import { OverlayPortal } from '../ui/OverlayPortal';
import { useModalFocusTrap } from '../ui/useModalFocusTrap';
import { IconSwap, useToast } from '../ui/motion';
import { useLanguage } from '../../i18n/LanguageContext';
import { useCopyFeedback } from '../../utils/clipboardFeedback';
import { getStage3Feedback } from '../../utils/feedbackI18n';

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
  const { t, locale } = useLanguage();
  const fb = getStage3Feedback(locale);
  const toast = useToast();
  const { isCopied, copy } = useCopyFeedback(2000);
  const prefersReducedMotion = useReducedMotion();
  const drawerRef = useRef<HTMLDivElement>(null);

  useModalFocusTrap({
    isOpen,
    containerRef: drawerRef,
    onClose,
    closeOnEscape: true,
  });

  const cleanCode = raffleCode?.trim();
  const copiedCode = isCopied('drawer-raffle-code');

  const handleCopyCode = async () => {
    if (!cleanCode) return;
    const result = await copy('drawer-raffle-code', cleanCode);
    if (result.skipped) return;
    if (result.ok) {
      toast.success(fb.copyCodeSuccess(cleanCode));
    } else {
      toast.error(fb.copyError);
    }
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
              transition={{ duration: prefersReducedMotion ? 0.1 : 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="fixed inset-0 bg-[#050D20]/82 backdrop-blur-md"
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
                  ? { opacity: 0, transition: { duration: 0.1 } }
                  : {
                      transform: 'translateX(-100%)',
                      opacity: 0.85,
                      transition: { duration: 0.16, ease: [0.32, 0.72, 0, 1] },
                    }
              }
              transition={{ duration: prefersReducedMotion ? 0.12 : 0.2, ease: [0.32, 0.72, 0, 1] }}
              className="relative z-10 w-[290px] max-w-[86vw] h-full bg-[#050D20] border-r border-white/[0.12] shadow-[var(--gio-shadow-lg)] flex flex-col focus:outline-none overscroll-contain"
            >
              {/* Drawer Header */}
              <div className="pt-[env(safe-area-inset-top)] border-b border-white/[0.08] shrink-0">
                <div className="h-16 px-4 flex items-center justify-between gap-2">
                  <GioLogo size="sm" />
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={t.common.close}
                    className="min-w-[44px] min-h-[44px] rounded-xl text-gio-text-secondary hover:text-gio-text-primary hover:bg-white/[0.08] active:scale-[0.96] flex items-center justify-center gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Public Raffle Code shortcut */}
              {cleanCode && (
                <div className="px-4 py-2 border-b border-white/[0.08] bg-gio-bg-deep flex items-center justify-between gap-2 min-w-0">
                  <span className="text-[11px] font-medium text-gio-text-secondary truncate">{t.nav.publicCode}</span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="min-h-[44px] px-3 py-1.5 rounded-lg bg-gio-surface border border-white/[0.12] hover:border-[#00A9FF]/45 text-xs font-mono font-semibold text-[#00A9FF] active:scale-[0.97] gio-transition inline-flex items-center gap-1.5 shrink-0 max-w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                  >
                    <span className="truncate">#{cleanCode}</span>
                    <IconSwap iconKey={copiedCode ? 'copied' : 'copy'}>
                      {copiedCode ? (
                        <Check className="w-3.5 h-3.5 text-[#20C997] shrink-0" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                    </IconSwap>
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
                className="w-full min-h-[44px] px-3 rounded-lg bg-[#20C997]/14 hover:bg-[#20C997]/22 border border-[#20C997]/35 text-[#20C997] text-xs font-semibold flex items-center gap-2.5 active:scale-[0.985] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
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
                className="w-full min-h-[44px] px-3 rounded-lg bg-gio-surface hover:bg-gio-surface-elevated border border-white/[0.1] text-gio-text-primary text-xs font-semibold flex items-center gap-2.5 active:scale-[0.985] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
              >
                <Compass className="w-4 h-4 text-[#00A9FF] shrink-0" aria-hidden="true" />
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
