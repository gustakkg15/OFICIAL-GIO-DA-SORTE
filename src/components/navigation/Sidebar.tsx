import React, { useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Home,
  Ticket,
  Users,
  BarChart3,
  Award,
  Layers,
  ChevronDown,
  Tv,
  Video,
  Trophy,
  Printer,
  HelpCircle,
  Heart,
  MessageSquareText,
  Cloud,
  HardDrive,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Search,
  FileBadge2,
} from 'lucide-react';
import { AppTabId, StageActionId } from './navConfig';
import { GioLogo } from '../ui/GioLogo';
import type { MesaViewMode } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';

export interface SidebarProps {
  activeTab: AppTabId;
  mesaViewMode?: MesaViewMode;
  onSelectTab: (tab: AppTabId) => void;
  onChangeViewMode?: (mode: MesaViewMode) => void;
  onScrollToParticipants?: () => void;
  onStageAction: (action: StageActionId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  currentUser: FirebaseUser | null;
  syncStatus: 'synced' | 'saving' | 'offline' | 'error';
  onOpenAccount: () => void;
  onRequestSignOut: () => void;
  participantsCount: number;
  rafflesCount?: number;
  hasWinner?: boolean;
  onOpenLatestCertificate?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = React.memo(({
  activeTab,
  mesaViewMode = 'single',
  onSelectTab,
  onChangeViewMode,
  onScrollToParticipants,
  onStageAction,
  collapsed,
  onToggleCollapse,
  currentUser,
  syncStatus,
  onOpenAccount,
  onRequestSignOut,
  participantsCount,
  rafflesCount = 1,
  hasWinner = false,
  onOpenLatestCertificate,
}) => {
  const { t } = useLanguage();
  const [stageMenuOpen, setStageMenuOpen] = useState(false);

  const navItems: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    isActive: boolean;
    onClick: () => void;
    badge?: string;
    onboardingAnchor?: string;
  }[] = [
    {
      id: 'dashboard',
      label: t.nav.dashboard,
      icon: Home,
      isActive: activeTab === 'draw' && mesaViewMode === 'single',
      onClick: () => {
        onSelectTab('draw');
        onChangeViewMode?.('single');
      },
      onboardingAnchor: 'nav-draw',
    },
    {
      id: 'sorteios',
      label: t.nav.raffles,
      icon: Layers,
      isActive: activeTab === 'draw' && mesaViewMode === 'multi',
      onClick: () => {
        onSelectTab('draw');
        onChangeViewMode?.('multi');
      },
      badge: rafflesCount > 1 ? String(rafflesCount) : undefined,
    },
    {
      id: 'participantes',
      label: t.nav.participants,
      icon: Users,
      isActive: false,
      onClick: () => {
        onSelectTab('draw');
        onChangeViewMode?.('single');
        onScrollToParticipants?.();
      },
      badge: participantsCount > 0 ? String(participantsCount) : undefined,
      onboardingAnchor: 'nav-participants',
    },
    {
      id: 'bilhetes',
      label: t.nav.tickets,
      icon: Search,
      isActive: activeTab === 'search',
      onClick: () => onSelectTab('search'),
    },
    {
      id: 'chances',
      label: t.nav.chances,
      icon: BarChart3,
      isActive: activeTab === 'stats',
      onClick: () => onSelectTab('stats'),
      onboardingAnchor: 'nav-stats',
    },
    {
      id: 'resultados',
      label: t.nav.results,
      icon: Award,
      isActive: activeTab === 'history',
      onClick: () => onSelectTab('history'),
      onboardingAnchor: 'nav-history',
    },
    {
      id: 'comentarios',
      label: t.nav.comments,
      icon: MessageSquareText,
      isActive: activeTab === 'comment-pro',
      onClick: () => onSelectTab('comment-pro'),
      onboardingAnchor: 'nav-comment-pro',
    },
  ];

  const stageItems: { id: StageActionId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'presentation', label: t.nav.presentationMode, icon: Tv },
    { id: 'obs', label: t.nav.obsOverlay, icon: Video },
    { id: 'prize-queue', label: t.nav.prizePodium, icon: Trophy },
    { id: 'print', label: t.nav.printTickets, icon: Printer },
  ];

  return (
    <aside
      aria-label="Sidebar Navigation"
      className={[
        'hidden md:flex flex-col shrink-0 sticky top-16 xl:top-0 h-[calc(100dvh-4rem)] xl:h-[100dvh] z-30 select-none',
        'bg-[#060E24]/88 backdrop-blur-xl border-r border-[#244482]/45',
        'transition-[width] duration-200 ease-out relative overflow-hidden',
        collapsed ? 'w-[76px]' : 'w-[216px] xl:w-[254px]',
      ].join(' ')}
    >
      {/* Subtle Ambient Blue Edge Plume (Reference Images 2 & 3) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-14 top-6 w-36 h-48 rounded-full bg-[#00B4FF]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-10 bottom-12 w-32 h-36 rounded-full bg-[#20C997]/15 blur-3xl"
      />

      {/* Desktop-Only Top Logo Header (On Tablet md..xl logo sits in the full-width top header per Image 3) */}
      <div
        className={[
          'hidden xl:flex items-center h-[74px] shrink-0 relative z-10',
          collapsed ? 'justify-center px-2' : 'justify-between gap-2 px-3.5',
        ].join(' ')}
      >
        <GioLogo compact={collapsed} size="md" />
        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={t.nav.collapseSidebar}
            title={t.nav.collapseSidebar}
            className="w-8 h-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-gio-text-secondary hover:text-white active:scale-[0.95] flex items-center justify-center gio-transition cursor-pointer shrink-0"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {collapsed && (
        <div className="hidden xl:flex justify-center pb-2 relative z-10">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={t.nav.expandSidebar}
            title={t.nav.expandSidebar}
            className="w-10 h-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-gio-text-secondary hover:text-white active:scale-[0.95] flex items-center justify-center gio-transition cursor-pointer"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Primary Vertical Navigation */}
      <nav
        aria-label={t.nav.dashboard}
        data-onboarding="nav-main-sidebar"
        className="flex-1 overflow-y-auto overscroll-contain px-3 py-3 xl:py-2 space-y-1 relative z-10"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              data-onboarding={item.onboardingAnchor}
              onClick={item.onClick}
              aria-current={item.isActive ? 'page' : undefined}
              title={collapsed ? item.label : undefined}
              className={[
                'w-full min-h-[44px] flex items-center rounded-2xl text-[13.5px] font-semibold active:scale-[0.98] gio-transition cursor-pointer',
                collapsed ? 'justify-center px-2' : 'justify-start gap-3 px-3.5',
                item.isActive
                  ? 'gio-btn-nav-active text-white font-bold'
                  : 'text-[#C8D8F0] hover:text-white hover:bg-white/[0.06] border border-transparent',
              ].join(' ')}
            >
              <Icon
                className={[
                  'w-[18px] h-[18px] shrink-0',
                  item.isActive ? 'text-white' : 'text-[#8DA8D6]',
                ].join(' ')}
                aria-hidden="true"
              />
              {!collapsed && (
                <>
                  <span className="truncate flex-1 text-left">{item.label}</span>
                  {item.badge && (
                    <span
                      className={[
                        'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full tabular-nums',
                        item.isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-[#12213D] text-[#7CA0FF] border border-[#3875E0]/35',
                      ].join(' ')}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}

        {/* Quick Shortcut to Official Winner PDF Certificate when a winner is confirmed */}
        {hasWinner && onOpenLatestCertificate && (
          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenLatestCertificate}
              title={collapsed ? t.certificate.modalTitle : undefined}
              className={[
                'w-full min-h-[44px] flex items-center rounded-2xl text-[13px] font-bold active:scale-[0.98] gio-transition cursor-pointer',
                'bg-[#018D3E]/20 hover:bg-[#018D3E]/35 border border-[#35D07F]/45 text-[#E8FFF2] shadow-[0_6px_18px_rgba(1,141,62,0.22)]',
                collapsed ? 'justify-center px-2' : 'justify-start gap-3 px-3.5',
              ].join(' ')}
            >
              <FileBadge2 className="w-[18px] h-[18px] text-[#35D07F] shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate flex-1 text-left">Certificado PDF</span>}
            </button>
          </div>
        )}

        {/* Expandable Stage & Broadcast Accordion */}
        <div className="pt-1" data-onboarding="nav-stage-lives">
          <button
            type="button"
            onClick={() => {
              if (collapsed) {
                onStageAction('presentation');
              } else {
                setStageMenuOpen((prev) => !prev);
              }
            }}
            aria-expanded={!collapsed && stageMenuOpen}
            title={collapsed ? t.nav.stageAndLives : undefined}
            className={[
              'w-full min-h-[44px] flex items-center rounded-2xl text-[13.5px] font-semibold text-[#C8D8F0] hover:text-white hover:bg-white/[0.06] active:scale-[0.98] gio-transition cursor-pointer',
              collapsed ? 'justify-center px-2' : 'justify-between gap-3 px-3.5',
            ].join(' ')}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Tv className="w-[18px] h-[18px] text-[#8DA8D6] shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">{t.nav.stageAndLives}</span>}
            </span>
            {!collapsed && (
              <ChevronDown
                className={`w-4 h-4 text-[#8DA8D6] shrink-0 transition-transform duration-200 ${
                  stageMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            )}
          </button>

          {!collapsed && stageMenuOpen && (
            <div className="mt-1 ml-3 pl-3 border-l border-[#294D94]/50 space-y-1">
              {stageItems.map((stage) => {
                const StageIcon = stage.icon;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => onStageAction(stage.id)}
                    className="w-full min-h-[44px] px-3 rounded-xl flex items-center gap-2.5 text-xs font-medium text-[#9FB3D1] hover:text-white hover:bg-white/[0.06] active:scale-[0.98] gio-transition cursor-pointer"
                  >
                    <StageIcon className="w-3.5 h-3.5 text-[#7CA0FF] shrink-0" aria-hidden="true" />
                    <span className="truncate">{stage.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* How It Works */}
        <button
          type="button"
          onClick={() => onSelectTab('help')}
          aria-current={activeTab === 'help' ? 'page' : undefined}
          title={collapsed ? t.nav.howItWorks : undefined}
          className={[
            'w-full min-h-[44px] flex items-center rounded-2xl text-[13.5px] font-semibold active:scale-[0.98] gio-transition cursor-pointer',
            collapsed ? 'justify-center px-2' : 'justify-start gap-3 px-3.5',
            activeTab === 'help'
              ? 'gio-btn-nav-active text-white font-bold'
              : 'text-[#C8D8F0] hover:text-white hover:bg-white/[0.06] border border-transparent',
          ].join(' ')}
        >
          <HelpCircle
            className={`w-[18px] h-[18px] shrink-0 ${activeTab === 'help' ? 'text-white' : 'text-[#8DA8D6]'}`}
            aria-hidden="true"
          />
          {!collapsed && <span className="truncate">{t.nav.howItWorks}</span>}
        </button>
      </nav>

      {/* Bottom Real Account / Cloud Sync Card & Support Card */}
      <div
        data-onboarding="nav-account-sidebar"
        className={`relative z-10 shrink-0 ${collapsed ? 'p-2 space-y-2' : 'p-3 space-y-2.5'}`}
      >
        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onOpenAccount}
              aria-label={t.nav.manageAccount}
              className="w-11 h-11 rounded-2xl gio-glass-panel-blue flex items-center justify-center text-[#7CA0FF] hover:text-white cursor-pointer"
            >
              {currentUser ? <Cloud className="w-5 h-5 text-[#35D07F]" /> : <HardDrive className="w-5 h-5" />}
            </button>
            {currentUser && (
              <button
                type="button"
                onClick={onRequestSignOut}
                aria-label={t.nav.signOut}
                className="w-11 h-11 rounded-xl bg-white/[0.04] hover:bg-rose-500/20 text-gio-text-secondary hover:text-rose-300 flex items-center justify-center cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Real Cloud Sync & Account Glass Card */}
            <div className="gio-glass-panel-blue rounded-[20px] p-3.5 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#F5B942]/15 border border-[#F5B942]/45 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(245,185,66,0.22)]">
                  {currentUser ? (
                    <ShieldCheck className="w-4 h-4 text-[#FCD34D]" aria-hidden="true" />
                  ) : (
                    <Ticket className="w-4 h-4 text-[#FCD34D]" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white truncate">
                    {currentUser ? t.common.cloudActive : t.common.localMode}
                  </div>
                  <div className="text-[11px] text-[#9FB3D1] truncate">
                    {currentUser
                      ? syncStatus === 'saving'
                        ? t.common.savingChanges
                        : syncStatus === 'offline'
                        ? t.common.offline
                        : syncStatus === 'error'
                        ? t.common.syncError
                        : t.common.synced
                      : t.common.savedInBrowser}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenAccount}
                className="w-full min-h-[44px] px-3 rounded-full bg-gradient-to-r from-[#0866F5]/30 to-[#0131CD]/40 hover:from-[#0866F5]/50 hover:to-[#0131CD]/60 border border-[#5CA4FF]/55 text-white text-xs font-bold active:scale-[0.97] gio-transition cursor-pointer shadow-[0_0_14px_rgba(8,102,245,0.28)]"
              >
                {currentUser ? t.nav.manageAccount : t.nav.connectCloud}
              </button>
            </div>

            {/* Desktop Support / Help Footer Card */}
            <button
              type="button"
              onClick={() => onSelectTab('support')}
              className="hidden xl:flex w-full items-center gap-2.5 px-3.5 py-2.5 rounded-[18px] gio-glass-panel hover:border-[#3898FF]/55 active:scale-[0.98] text-left gio-transition cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-[#0866F5]/20 border border-[#3898FF]/40 flex items-center justify-center shrink-0">
                <Heart className="w-4 h-4 text-[#7CA0FF]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{t.nav.needHelp}</div>
                <div className="text-[11px] text-[#9FB3D1] truncate">{t.nav.supportAndHelp}</div>
              </div>
            </button>
          </>
        )}
      </div>
    </aside>
  );
});
