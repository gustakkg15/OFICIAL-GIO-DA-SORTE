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
} from 'lucide-react';
import { AppTabId, TAB_META } from './navConfig';
import { GioLogo } from '../ui/GioLogo';
import { LanguageSelector } from '../ui/LanguageSelector';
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
  onOpenMobileDrawer: () => void;
  isMobileDrawerOpen: boolean;
  currentUser: FirebaseUser | null;
  onOpenAccount: () => void;
  onToggleSidebar?: () => void;
  variant?: 'mobile-tablet' | 'desktop';
}

export const Topbar: React.FC<TopbarProps> = React.memo(({
  activeTab,
  soundEnabled,
  onToggleSound,
  onOpenRaffleFinder,
  onOpenMobileDrawer,
  isMobileDrawerOpen,
  currentUser,
  onOpenAccount,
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
    'comment-pro': t.nav.tabTitles.commentPro,
    help: t.nav.tabTitles.help,
    support: t.nav.tabTitles.support,
  };
  const localizedTabTitle = tabTitleMap[activeTab] || meta.title;

  // Global Cmd+K / Ctrl+K shortcut for Raffle Finder
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenRaffleFinder();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onOpenRaffleFinder]);

  // =========================================================================
  // 1. MOBILE (< 768px — Image 1) & TABLET (768px..1279px — Image 3) TOPBAR
  // =========================================================================
  if (variant === 'mobile-tablet') {
    return (
      <header className="xl:hidden sticky top-0 z-40 pt-[env(safe-area-inset-top)] bg-[#061026]/82 backdrop-blur-xl border-b border-[#2A4C90]/40 shrink-0">
        <div className="h-16 px-2 min-[375px]:px-2.5 min-[390px]:px-3 sm:px-5 flex items-center justify-between gap-1 min-[375px]:gap-1.5 min-[400px]:gap-2">
        <h1 className="sr-only">
          {activeTab === 'draw' ? `${t.nav.greetingPrefix}, ${displayName}` : localizedTabTitle}
        </h1>
        {/* Left: Menu Button (opens drawer on mobile, toggles sidebar on tablet) + Orbital Logo on Tablet */}
        <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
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
            className="w-9 h-9 min-[375px]:w-10 min-[375px]:h-10 min-[414px]:w-[42px] min-[414px]:h-[42px] sm:w-[44px] sm:h-[44px] rounded-xl min-[375px]:rounded-2xl bg-[#0D1E42]/80 hover:bg-[#142A57] border border-[#3B7CEB]/45 text-white flex items-center justify-center active:scale-[0.95] gio-transition cursor-pointer shadow-[0_0_16px_rgba(8,102,245,0.22)] shrink-0"
          >
            <Menu className="w-[18px] h-[18px] min-[375px]:w-5 min-[375px]:h-5" aria-hidden="true" />
          </button>

          {/* Tablet left-aligned Orbital Logo (Image 3) */}
          <div className="hidden md:flex items-center">
            <GioLogo size="md" />
          </div>
        </div>

        {/* Mobile Brand Lockup — Single-line crisp wordmark with full visibility */}
        <div className="md:hidden flex items-center justify-start pl-0.5 min-[400px]:justify-center min-[400px]:pl-0 min-w-0 flex-1">
          <GioLogo size="sm" showSubtitle={false} />
        </div>

        {/* Right: Circular Glass Action Buttons (Language >= sm, Search, Sound, Profile) */}
        <div className="flex items-center gap-1 min-[390px]:gap-1.5 sm:gap-2.5 shrink-0">
          {isInstallable && !isInstalled && (
            <button
              type="button"
              onClick={() => install()}
              aria-label={t.common.install}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-full gio-btn-emerald-cta text-white text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.common.install}</span>
            </button>
          )}

          {/* Language Switcher Dropdown (visible >= 640px; on phones available inside MobileDrawer & AccountModal) */}
          <div className="hidden sm:block">
            <LanguageSelector variant="dropdown" />
          </div>

          <button
            type="button"
            onClick={onOpenRaffleFinder}
            aria-label={t.common.searchAria}
            className="w-9 h-9 min-[375px]:w-10 min-[375px]:h-10 min-[414px]:w-[42px] min-[414px]:h-[42px] sm:w-[44px] sm:h-[44px] rounded-full bg-[#0D1E42]/80 hover:bg-[#152D5C] border border-[#3B7CEB]/40 text-[#C8D8F0] hover:text-white active:scale-[0.95] flex items-center justify-center gio-transition cursor-pointer shrink-0"
          >
            <Search className="w-4 h-4 min-[375px]:w-[17px] min-[375px]:h-[17px] sm:w-[18px] sm:h-[18px]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? t.common.soundOn : t.common.soundOff}
            title={soundEnabled ? t.common.soundOn : t.common.soundOff}
            className="relative w-9 h-9 min-[375px]:w-10 min-[375px]:h-10 min-[414px]:w-[42px] min-[414px]:h-[42px] sm:w-[44px] sm:h-[44px] rounded-full bg-[#0D1E42]/80 hover:bg-[#152D5C] border border-[#3B7CEB]/40 text-[#C8D8F0] hover:text-white active:scale-[0.95] flex items-center justify-center gio-transition cursor-pointer shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 min-[375px]:w-[17px] min-[375px]:h-[17px] sm:w-[18px] sm:h-[18px] text-[#7CA0FF]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 min-[375px]:w-[17px] min-[375px]:h-[17px] sm:w-[18px] sm:h-[18px] text-[#859BC0]" aria-hidden="true" />
            )}
          </button>

          {/* Mobile Circular Avatar / Tablet Expanded Profile Pill */}
          <button
            type="button"
            data-onboarding="nav-account-mobile"
            onClick={onOpenAccount}
            aria-label={currentUser ? `${t.nav.account}: ${displayName}` : t.nav.manageAccount}
            className="flex items-center gap-2.5 min-h-[36px] min-[375px]:min-h-[40px] min-[414px]:min-h-[42px] sm:min-h-[44px] md:pl-1.5 md:pr-3 rounded-full md:bg-[#0D1E42]/75 md:hover:bg-[#152D5C] md:border md:border-[#3B7CEB]/40 active:scale-[0.96] gio-transition cursor-pointer shrink-0"
          >
            <div className="relative w-9 h-9 min-[375px]:w-10 min-[375px]:h-10 min-[414px]:w-[42px] min-[414px]:h-[42px] sm:w-[44px] sm:h-[44px] md:w-9 md:h-9 rounded-full bg-gradient-to-br from-[#0866F5]/40 to-[#0131CD]/70 border border-[#5CA4FF]/60 flex items-center justify-center overflow-hidden shadow-[0_0_14px_rgba(8,102,245,0.35)]">
              {currentUser?.photoURL && !avatarFailed ? (
                <img
                  src={currentUser.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserIcon className="w-5 h-5 text-[#93C5FD]" aria-hidden="true" />
              )}
              {currentUser && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#35D07F] ring-2 ring-[#050D20]"
                />
              )}
            </div>

            <div className="hidden md:flex flex-col items-start text-left leading-tight">
              <span className="text-xs font-bold text-white max-w-[120px] truncate">{displayName}</span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#7CA0FF]">
                {currentUser ? (
                  <>
                    <Cloud className="w-2.5 h-2.5 text-[#35D07F]" aria-hidden="true" />
                    <span className="text-[#35D07F]">{t.common.cloudActive}</span>
                  </>
                ) : (
                  <span>{t.common.localMode}</span>
                )}
              </span>
            </div>

            <ChevronDown className="hidden md:block w-3.5 h-3.5 text-[#9FB3D1]" aria-hidden="true" />
          </button>
        </div>
        </div>
      </header>
    );
  }

  // =========================================================================
  // 2. DESKTOP (>= 1280px — Image 2) TOPBAR (Inside right shell column)
  // =========================================================================
  return (
    <header className="hidden xl:flex sticky top-0 z-40 h-[76px] px-7 bg-[#061026]/72 backdrop-blur-xl border-b border-[#244482]/35 items-center justify-between gap-6 shrink-0">
      {/* Left: Personal Greeting (Image 2) */}
      <div className="min-w-0 flex-1">
        <h1 className="font-display font-extrabold text-[19px] 2xl:text-[20px] text-white tracking-tight truncate">
          {activeTab === 'draw' ? `${t.nav.greetingPrefix}, ${displayName}` : localizedTabTitle}
        </h1>
        <p className="text-xs text-[#9FB3D1] truncate mt-0.5">
          {activeTab === 'draw'
            ? t.nav.dashboardSubtitle
            : `${localizedTabTitle} · ${t.nav.sectionSubtitle}`}
        </p>
      </div>

      {/* Right: Global Search Pill + Language Switcher + Sound + Profile Pill */}
      <div className="flex items-center gap-2 2xl:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenRaffleFinder}
          aria-label={t.common.searchAria}
          className="w-[220px] xl:w-[250px] 2xl:w-[340px] h-11 px-4 rounded-full bg-[#0A1734]/85 hover:bg-[#10224A] border border-[#3461B8]/45 hover:border-[#4E89F7]/65 active:scale-[0.98] flex items-center justify-between gap-2.5 text-left gio-transition cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
        >
          <span className="flex items-center gap-2.5 text-xs text-[#9FB3D1] truncate">
            <Search className="w-4 h-4 text-[#7CA0FF] shrink-0" aria-hidden="true" />
            <span className="truncate">{t.common.searchPlaceholder}</span>
          </span>
          <kbd className="px-2 py-0.5 rounded-lg bg-[#142750] border border-[#3B6DD0]/40 text-[10px] font-mono font-bold text-[#9FB3D1] shrink-0">
            ⌘ K
          </kbd>
        </button>

        {isInstallable && !isInstalled && (
          <button
            type="button"
            onClick={() => install()}
            className="h-10 px-3.5 rounded-full gio-btn-emerald-cta text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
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
          className="w-11 h-11 rounded-full bg-[#0C1B3B]/85 hover:bg-[#142A57] border border-[#3461B8]/45 text-[#C8D8F0] hover:text-white active:scale-[0.95] flex items-center justify-center gio-transition cursor-pointer"
        >
          {soundEnabled ? (
            <Volume2 className="w-[18px] h-[18px] text-[#7CA0FF]" aria-hidden="true" />
          ) : (
            <VolumeX className="w-[18px] h-[18px] text-[#859BC0]" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          data-onboarding="nav-account-desktop"
          onClick={onOpenAccount}
          aria-label={t.nav.manageAccount}
          className="flex items-center gap-2.5 pl-1.5 pr-3.5 h-11 rounded-full bg-[#0C1B3B]/85 hover:bg-[#142A57] border border-[#3461B8]/45 active:scale-[0.97] gio-transition cursor-pointer"
        >
          <div className="relative w-8 h-8 rounded-full bg-gradient-to-br from-[#0866F5]/50 to-[#0131CD]/80 border border-[#60A5FA]/60 flex items-center justify-center overflow-hidden">
            {currentUser?.photoURL && !avatarFailed ? (
              <img
                src={currentUser.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon className="w-4 h-4 text-[#93C5FD]" aria-hidden="true" />
            )}
          </div>
          <div className="flex flex-col items-start text-left leading-tight">
            <span className="text-xs font-bold text-white max-w-[130px] truncate">{displayName}</span>
            <span className="text-[10px] font-bold text-[#7CA0FF]">
              {currentUser ? t.common.cloudAccount : t.common.localMode}
            </span>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-[#9FB3D1]" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
});
