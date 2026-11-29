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
 * Floating Curved Mobile Bottom Navigation Bar (Reference Image 1)
 * 5-slot thumb-zone dock with glowing active blue pill spotlight and central raised "+" FAB.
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
      className="md:hidden fixed bottom-[max(0.625rem,env(safe-area-inset-bottom))] inset-x-3 z-40 pointer-events-none"
    >
      <div
        data-onboarding="nav-bottom-bar"
        className="pointer-events-auto relative max-w-md mx-auto rounded-[28px] bg-[#081530]/92 backdrop-blur-2xl border border-[#3B7CEB]/45 shadow-[0_14px_38px_rgba(2,6,20,0.88),0_0_24px_rgba(8,102,245,0.28),inset_0_1px_0_rgba(255,255,255,0.16)] px-1.5 min-[375px]:px-2 py-1.5"
      >
        <div className="grid grid-cols-5 items-center gap-0.5">
          {/* 1. Home */}
          <button
            type="button"
            onClick={() => {
              onSelectTab('draw');
              onChangeViewMode?.('single');
            }}
            aria-current={isHomeActive ? 'page' : undefined}
            className={[
              'min-h-[48px] min-[375px]:min-h-[50px] min-w-0 rounded-[18px] min-[375px]:rounded-[20px] flex flex-col items-center justify-center gap-0.5 text-[9.5px] min-[375px]:text-[10.5px] leading-tight font-semibold gio-transition active:scale-[0.95] cursor-pointer',
              isHomeActive
                ? 'bg-gradient-to-b from-[#0866F5]/45 to-[#0131CD]/70 text-white border border-[#5CA4FF]/60 shadow-[0_0_18px_rgba(0,180,255,0.45)] font-bold'
                : 'text-[#9FB3D1] hover:text-white',
            ].join(' ')}
          >
            <Home className="w-[18px] h-[18px] min-[375px]:w-[19px] min-[375px]:h-[19px] shrink-0" aria-hidden="true" />
            <span className="truncate max-w-full px-0.5">{t.nav.home}</span>
          </button>

          {/* 2. Raffles */}
          <button
            type="button"
            onClick={() => {
              onSelectTab('draw');
              onChangeViewMode?.('multi');
            }}
            aria-current={isSorteiosActive ? 'page' : undefined}
            className={[
              'min-h-[48px] min-[375px]:min-h-[50px] min-w-0 rounded-[18px] min-[375px]:rounded-[20px] flex flex-col items-center justify-center gap-0.5 text-[9.5px] min-[375px]:text-[10.5px] leading-tight font-semibold gio-transition active:scale-[0.95] cursor-pointer',
              isSorteiosActive
                ? 'bg-gradient-to-b from-[#0866F5]/45 to-[#0131CD]/70 text-white border border-[#5CA4FF]/60 shadow-[0_0_18px_rgba(0,180,255,0.45)] font-bold'
                : 'text-[#9FB3D1] hover:text-white',
            ].join(' ')}
          >
            <Layers className="w-[18px] h-[18px] min-[375px]:w-[19px] min-[375px]:h-[19px] shrink-0" aria-hidden="true" />
            <span className="truncate max-w-full px-0.5">{t.nav.raffles}</span>
          </button>

          {/* 3. Central Raised Luminous "+" Orb FAB (Image 1 Centerpiece) */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenCreate}
              aria-label={t.hero.newRaffle}
              className="-mt-6 w-[52px] h-[52px] min-[375px]:w-[56px] min-[375px]:h-[56px] rounded-full bg-gradient-to-br from-[#00D2FF] via-[#0866F5] to-[#A855F7] border-2 border-white/60 text-white flex items-center justify-center shadow-[0_8px_28px_rgba(8,102,245,0.78),0_0_24px_rgba(168,85,247,0.55)] active:scale-[0.94] gio-transition cursor-pointer shrink-0"
            >
              <Plus className="w-6 h-6 min-[375px]:w-7 min-[375px]:h-7 stroke-[2.8]" aria-hidden="true" />
            </button>
          </div>

          {/* 4. Analytics / Odds */}
          <button
            type="button"
            data-onboarding="nav-bottom-stats"
            onClick={() => onSelectTab('stats')}
            aria-current={isStatsActive ? 'page' : undefined}
            className={[
              'min-h-[48px] min-[375px]:min-h-[50px] min-w-0 rounded-[18px] min-[375px]:rounded-[20px] flex flex-col items-center justify-center gap-0.5 text-[9.5px] min-[375px]:text-[10.5px] leading-tight font-semibold gio-transition active:scale-[0.95] cursor-pointer',
              isStatsActive
                ? 'bg-gradient-to-b from-[#0866F5]/45 to-[#0131CD]/70 text-white border border-[#5CA4FF]/60 shadow-[0_0_18px_rgba(0,180,255,0.45)] font-bold'
                : 'text-[#9FB3D1] hover:text-white',
            ].join(' ')}
          >
            <BarChart3 className="w-[18px] h-[18px] min-[375px]:w-[19px] min-[375px]:h-[19px] shrink-0" aria-hidden="true" />
            <span className="truncate max-w-full px-0.5">{t.nav.chances}</span>
          </button>

          {/* 5. Account / Profile */}
          <button
            type="button"
            data-onboarding="nav-bottom-account"
            onClick={onOpenAccount}
            aria-label={t.nav.manageAccount}
            className="min-h-[48px] min-[375px]:min-h-[50px] min-w-0 rounded-[18px] min-[375px]:rounded-[20px] flex flex-col items-center justify-center gap-0.5 text-[9.5px] min-[375px]:text-[10.5px] leading-tight font-semibold text-[#9FB3D1] hover:text-white gio-transition active:scale-[0.95] cursor-pointer"
          >
            <User className="w-[18px] h-[18px] min-[375px]:w-[19px] min-[375px]:h-[19px] shrink-0" aria-hidden="true" />
            <span className="truncate max-w-full px-0.5">{t.nav.account}</span>
          </button>
        </div>
      </div>
    </nav>
  );
});
