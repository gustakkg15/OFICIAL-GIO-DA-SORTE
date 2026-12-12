import React from 'react';
import { Home, Layers, Plus, BarChart3, User } from 'lucide-react';
import { AppTabId } from './navConfig';
import type { MesaViewMode } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';

export interface BottomNavigationProps {
  activeTab: AppTabId;
  mesaViewMode?: MesaViewMode;
  onSelectTab: (tab: AppTabId) => void;
  onChangeViewMode?: (mode: MesaViewMode) => void;
  onOpenCreate: () => void;
  onOpenAccount: () => void;
}

/**
 * Clean Matte Mobile Bottom Navigation Bar
 * 5-slot thumb-zone dock with solid cobalt active state and clean central "+" action.
 */
export const BottomNavigation: React.FC<BottomNavigationProps> = React.memo(({
  activeTab,
  mesaViewMode = 'single',
  onSelectTab,
  onChangeViewMode,
  onOpenCreate,
  onOpenAccount,
}) => {
  const { t } = useLanguage();
  const isHomeActive = activeTab === 'draw' && mesaViewMode === 'single';
  const isSorteiosActive = activeTab === 'draw' && mesaViewMode === 'multi';
  const isStatsActive = activeTab === 'stats' || activeTab === 'history';

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] inset-x-3 z-40 pointer-events-none"
    >
      <div
        data-onboarding="nav-bottom-bar"
        className="pointer-events-auto relative max-w-md mx-auto rounded-2xl bg-[#050D20]/94 backdrop-blur-md border border-white/[0.12] shadow-[var(--gio-shadow-lg)] px-1.5 py-1.5"
      >
        <div className="grid grid-cols-5 items-center gap-0.5">
          <button
            type="button"
            onClick={() => {
              onSelectTab('draw');
              onChangeViewMode?.('single');
            }}
            aria-current={isHomeActive ? 'page' : undefined}
            className={[
              'min-h-[48px] min-w-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] leading-tight gio-transition active:scale-[0.96] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]',
              isHomeActive
                ? 'bg-[#0866F5]/18 text-white font-semibold'
                : 'text-gio-text-secondary hover:text-gio-text-primary font-medium',
            ].join(' ')}
          >
            <Home
              className={`w-[18px] h-[18px] shrink-0 ${isHomeActive ? 'text-[#00A9FF]' : ''}`}
              aria-hidden="true"
            />
            <span className="truncate max-w-full px-0.5">{t.nav.home}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectTab('draw');
              onChangeViewMode?.('multi');
            }}
            aria-current={isSorteiosActive ? 'page' : undefined}
            className={[
              'min-h-[48px] min-w-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] leading-tight gio-transition active:scale-[0.96] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]',
              isSorteiosActive
                ? 'bg-[#0866F5]/18 text-white font-semibold'
                : 'text-gio-text-secondary hover:text-gio-text-primary font-medium',
            ].join(' ')}
          >
            <Layers
              className={`w-[18px] h-[18px] shrink-0 ${isSorteiosActive ? 'text-[#00A9FF]' : ''}`}
              aria-hidden="true"
            />
            <span className="truncate max-w-full px-0.5">{t.nav.raffles}</span>
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenCreate}
              aria-label={t.hero.newRaffle}
              className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-gradient-to-br from-[#0866F5] to-[#00A9FF] hover:brightness-110 border border-white/[0.18] text-white flex items-center justify-center shadow-[var(--gio-shadow-primary)] active:scale-[0.95] gio-transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            data-onboarding="nav-bottom-stats"
            onClick={() => onSelectTab('stats')}
            aria-current={isStatsActive ? 'page' : undefined}
            className={[
              'min-h-[48px] min-w-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] leading-tight gio-transition active:scale-[0.96] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]',
              isStatsActive
                ? 'bg-[#0866F5]/18 text-white font-semibold'
                : 'text-gio-text-secondary hover:text-gio-text-primary font-medium',
            ].join(' ')}
          >
            <BarChart3
              className={`w-[18px] h-[18px] shrink-0 ${isStatsActive ? 'text-[#00A9FF]' : ''}`}
              aria-hidden="true"
            />
            <span className="truncate max-w-full px-0.5">{t.nav.chances}</span>
          </button>

          <button
            type="button"
            data-onboarding="nav-bottom-account"
            onClick={onOpenAccount}
            aria-label={t.nav.manageAccount}
            className="min-h-[48px] min-w-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] leading-tight font-medium text-gio-text-secondary hover:text-gio-text-primary gio-transition active:scale-[0.96] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
          >
            <User className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            <span className="truncate max-w-full px-0.5">{t.nav.account}</span>
          </button>
        </div>
      </div>
    </nav>
  );
});
