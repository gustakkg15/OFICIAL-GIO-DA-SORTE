import React from 'react';
import { NavItemConfig } from './navConfig';

export interface NavigationItemProps {
  item: NavItemConfig;
  isActive: boolean;
  collapsed?: boolean;
  onClick: () => void;
  badgeText?: string;
}

export const NavigationItem: React.FC<NavigationItemProps> = ({
  item,
  isActive,
  collapsed = false,
  onClick,
  badgeText,
}) => {
  const Icon = item.icon;

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={onClick}
        aria-current={isActive ? 'page' : undefined}
        aria-label={collapsed ? item.label : undefined}
        className={[
          'relative w-full flex items-center rounded-2xl min-h-[44px] text-sm font-semibold active:scale-[0.98] gio-transition cursor-pointer select-none',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]',
          collapsed ? 'justify-center px-2' : 'justify-start gap-3 px-3.5',
          isActive
            ? 'gio-btn-nav-active text-white font-bold'
            : 'text-[#C8D8F0] hover:bg-white/[0.06] hover:text-white border border-transparent',
        ].join(' ')}
      >
        <Icon
          className={[
            'w-[18px] h-[18px] shrink-0 gio-transition',
            isActive ? 'text-white' : 'text-[#8DA8D6] group-hover:text-[#7CA0FF]',
          ].join(' ')}
          aria-hidden="true"
        />

        {!collapsed && (
          <>
            <span className="truncate flex-1 text-left">{item.label}</span>
            {badgeText && (
              <span
                className={[
                  'text-[10px] font-mono font-bold px-2 py-0.5 rounded-full tabular-nums shrink-0',
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-[#12213D] text-[#7CA0FF] border border-[#3875E0]/35',
                ].join(' ')}
              >
                {badgeText}
              </span>
            )}
          </>
        )}
      </button>

      {collapsed && (
        <span
          role="tooltip"
          className="pointer-events-none opacity-0 scale-95 origin-left group-hover:opacity-100 group-hover:scale-100 group-focus-within:opacity-100 group-focus-within:scale-100 transition-[opacity,transform] duration-150 ease-[var(--gio-ease-out)] absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5 rounded-xl bg-[#12213D] border border-[#3898FF]/45 text-white text-xs font-semibold whitespace-nowrap shadow-[var(--gio-shadow-md)] z-50"
        >
          {item.label}
        </span>
      )}
    </div>
  );
};
