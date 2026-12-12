import React, { useEffect, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  Menu,
  Search,
  Volume2,
  VolumeX,
  ChevronDown,
  User as UserIcon,
  Download,
  Cloud,
  LogOut,
} from 'lucide-react';
import { AppTabId, TAB_META } from './navConfig';
import { GioLogo } from '../ui/GioLogo';
import { LanguageSelector } from '../ui/LanguageSelector';
import { MaskedRevealImage } from '../ui/motion';
import { usePWAInstall } from '../../utils/usePWAInstall';
import { useLanguage } from '../../i18n/LanguageContext';

export interface TopbarProps {
  activeTab: AppTabId;
  raffleTitle: string;
  raffleCode: string;
  isViewingExternalRaffle: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenPresentation: () => void;
  onOpenRaffleFinder: () => void;
  onOpenRaffleFinderShortcut?: () => void;
  onOpenMobileDrawer: () => void;
  isMobileDrawerOpen: boolean;
  currentUser: FirebaseUser | null;
  onOpenAccount: () => void;
  onRequestSignOut?: () => void;
  onToggleSidebar?: () => void;
  variant?: 'mobile-tablet' | 'desktop';
}

export const Topbar: React.FC<TopbarProps> = React.memo(({
  activeTab,
  raffleTitle,
  soundEnabled,
  onToggleSound,
  onOpenRaffleFinder,
  onOpenRaffleFinderShortcut,
  onOpenMobileDrawer,
  isMobileDrawerOpen,
  currentUser,
  onOpenAccount,
  onRequestSignOut,
  onToggleSidebar,
  variant = 'desktop',
}) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const { t } = useLanguage();
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [currentUser?.photoURL]);

  const displayName = currentUser?.displayName?.trim() || t.common.organizerFallback;
  const meta = TAB_META[activeTab];

  const tabTitleMap: Record<AppTabId, string> = {
    draw: t.nav.tabTitles.draw,
    search: t.nav.tabTitles.search,
    stats: t.nav.tabTitles.stats,
    history: t.nav.tabTitles.history,
    help: t.nav.tabTitles.help,
    support: t.nav.tabTitles.support,
  };
  const localizedTabTitle = tabTitleMap[activeTab] || meta.title;

  useEffect(() => {
    // Register global Cmd/Ctrl+K shortcut once (desktop instance is always mounted in App)
    if (variant !== 'desktop') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        (onOpenRaffleFinderShortcut ?? onOpenRaffleFinder)();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [variant, onOpenRaffleFinder, onOpenRaffleFinderShortcut]);

  // =========================================================================
  // 1. MOBILE (< 768px) & TABLET (768px..1279px) TOPBAR
  // =========================================================================
  if (variant === 'mobile-tablet') {
    return (
      <header className="xl:hidden sticky top-0 z-40 pt-[env(safe-area-inset-top)] bg-gio-bg/95 backdrop-blur-sm border-b border-white/[0.08] shrink-0">
        <div className="h-16 px-3 sm:px-5 flex items-center justify-between gap-2">
          <span className="sr-only">{localizedTabTitle}</span>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              data-onboarding="nav-main-mobile-trigger"
              onClick={() => {
                if (window.innerWidth >= 768 && onToggleSidebar) {
                  onToggleSidebar();
                } else {
                  onOpenMobileDrawer();
                }
              }}
              aria-expanded={isMobileDrawerOpen}
              aria-label={t.nav.expandSidebar}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-gio-surface hover:bg-gio-surface-elevated border border-white/[0.1] text-gio-text-primary flex items-center justify-center active:scale-[0.96] gio-transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
            >
              <Menu className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>

            <div className="hidden md:flex items-center">
              <GioLogo size="md" />
            </div>
          </div>

          <div className="md:hidden flex items-center justify-start pl-0.5 min-[400px]:justify-center min-[400px]:pl-0 min-w-0 flex-1">
            <GioLogo size="sm" showSubtitle={false} />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isInstallable && !isInstalled && (
              <button
                type="button"
                onClick={() => install()}
                aria-label={t.common.install}
                className="hidden sm:inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl gio-btn-emerald-cta text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.common.install}</span>
              </button>
            )}

            <div className="hidden sm:block">
              <LanguageSelector variant="dropdown" />
            </div>

            <button
              type="button"
              onClick={onOpenRaffleFinder}
              aria-label={t.common.searchAria}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-gio-surface hover:bg-gio-surface-elevated border border-white/[0.1] text-gio-text-secondary hover:text-gio-text-primary active:scale-[0.96] flex items-center justify-center gio-transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? t.common.soundOn : t.common.soundOff}
              title={soundEnabled ? t.common.soundOn : t.common.soundOff}
              className="relative min-w-[44px] min-h-[44px] rounded-xl bg-gio-surface hover:bg-gio-surface-elevated border border-white/[0.1] text-gio-text-secondary hover:text-gio-text-primary active:scale-[0.96] flex items-center justify-center gio-transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#00A9FF]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-gio-text-muted" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              data-onboarding="nav-account-mobile"
              onClick={onOpenAccount}
              aria-label={currentUser ? `${t.nav.account}: ${displayName}` : t.nav.manageAccount}
              className="flex items-center justify-center gap-2 min-w-[44px] min-h-[44px] md:pl-1.5 md:pr-2.5 rounded-xl md:bg-gio-surface md:hover:bg-gio-surface-elevated md:border md:border-white/[0.1] active:scale-[0.97] gio-transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
            >
              <div className="relative w-9 h-9 md:w-7 md:h-7 rounded-lg bg-gio-surface-elevated border border-white/[0.12] flex items-center justify-center overflow-hidden">
                {currentUser?.photoURL && !avatarFailed ? (
                  <MaskedRevealImage
                    src={currentUser.photoURL}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    containerClassName="w-full h-full"
                    className="w-full h-full object-cover"
                    fallback={<UserIcon className="w-4 h-4 text-gio-text-secondary" aria-hidden="true" />}
                  />
                ) : (
                  <UserIcon className="w-4 h-4 text-gio-text-secondary" aria-hidden="true" />
                )}
                {currentUser && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-gio-success-bright ring-2 ring-gio-bg"
                  />
                )}
              </div>

              <div className="hidden md:flex flex-col items-start text-left leading-tight">
                <span className="text-xs font-semibold text-gio-text-primary max-w-[120px] truncate">{displayName}</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-gio-text-muted">
                  {currentUser ? (
                    <>
                      <Cloud className="w-2.5 h-2.5 text-gio-success-text" aria-hidden="true" />
                      <span className="text-gio-success-text">{t.common.cloudActive}</span>
                    </>
                  ) : (
                    <span>{t.common.localMode}</span>
                  )}
                </span>
              </div>

              <ChevronDown className="hidden md:block w-3.5 h-3.5 text-gio-text-muted" aria-hidden="true" />
            </button>

            {currentUser && onRequestSignOut && (
              <button
                type="button"
                onClick={onRequestSignOut}
                aria-label={t.nav.signOut}
                title={t.nav.signOut}
                className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t.nav.signOut}</span>
              </button>
            )}
          </div>
        </div>
      </header>
    );
  }

  // =========================================================================
  // 2. DESKTOP (>= 1280px) TOPBAR
  // =========================================================================
  return (
    <header className="hidden xl:flex sticky top-0 z-40 h-16 px-7 bg-gio-bg/95 backdrop-blur-sm border-b border-white/[0.08] items-center justify-between gap-6 shrink-0">
      <div className="min-w-0 flex items-center gap-2.5 flex-1">
        <span className="font-display font-bold text-[17px] text-gio-text-primary tracking-tight truncate">
          {localizedTabTitle}
        </span>
        {raffleTitle && (
          <>
            <span aria-hidden="true" className="text-white/15">/</span>
            <span className="text-xs font-medium text-gio-text-secondary truncate max-w-[280px]">
              {raffleTitle}
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenRaffleFinder}
          aria-label={t.common.searchAria}
          className="w-[220px] xl:w-[240px] 2xl:w-[290px] min-h-[44px] px-3.5 rounded-xl bg-gio-surface hover:bg-gio-surface-elevated border border-white/[0.1] hover:border-white/[0.18] active:scale-[0.99] flex items-center justify-between gap-2 text-left gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
        >
          <span className="flex items-center gap-2 text-xs text-gio-text-muted truncate">
            <Search className="w-3.5 h-3.5 text-gio-text-muted shrink-0" aria-hidden="true" />
            <span className="truncate">{t.common.searchPlaceholder}</span>
          </span>
          <kbd className="px-1.5 py-0.5 rounded bg-gio-bg-deep border border-white/[0.1] text-[10px] font-mono font-medium text-gio-text-muted shrink-0">
            ⌘K
          </kbd>
        </button>

        {isInstallable && !isInstalled && (
          <button
            type="button"
            onClick={() => install()}
            className="min-h-[44px] px-3.5 rounded-xl gio-btn-emerald-cta text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.common.install}</span>
          </button>
        )}

        <LanguageSelector variant="dropdown" />

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? t.common.soundOn : t.common.soundOff}
          title={soundEnabled ? t.common.soundOn : t.common.soundOff}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-gio-surface hover:bg-gio-surface-elevated border border-white/[0.1] hover:border-white/[0.18] text-gio-text-secondary hover:text-gio-text-primary active:scale-[0.96] flex items-center justify-center gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-[#00A9FF]" aria-hidden="true" />
          ) : (
            <VolumeX className="w-4 h-4 text-gio-text-muted" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          data-onboarding="nav-account-desktop"
          onClick={onOpenAccount}
          aria-label={t.nav.manageAccount}
          className="flex items-center gap-2 pl-2 pr-3 min-h-[44px] rounded-xl bg-gio-surface hover:bg-gio-surface-elevated border border-white/[0.1] hover:border-white/[0.18] active:scale-[0.985] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
        >
          <div className="relative w-7 h-7 rounded-md bg-gio-surface-elevated border border-white/[0.12] flex items-center justify-center overflow-hidden">
            {currentUser?.photoURL && !avatarFailed ? (
              <MaskedRevealImage
                src={currentUser.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                containerClassName="w-full h-full"
                className="w-full h-full object-cover"
                fallback={<UserIcon className="w-3.5 h-3.5 text-gio-text-secondary" aria-hidden="true" />}
              />
            ) : (
              <UserIcon className="w-3.5 h-3.5 text-gio-text-secondary" aria-hidden="true" />
            )}
          </div>
          <div className="flex flex-col items-start text-left leading-tight">
            <span className="text-xs font-semibold text-gio-text-primary max-w-[120px] truncate">{displayName}</span>
            <span className="text-[10px] font-medium text-gio-text-muted">
              {currentUser ? t.common.cloudAccount : t.common.localMode}
            </span>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-gio-text-muted" aria-hidden="true" />
        </button>

        {currentUser && onRequestSignOut && (
          <button
            type="button"
            onClick={onRequestSignOut}
            aria-label={t.nav.signOut}
            title={t.nav.signOut}
            className="min-h-[44px] px-3.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.nav.signOut}</span>
          </button>
        )}
      </div>
    </header>
  );
});
