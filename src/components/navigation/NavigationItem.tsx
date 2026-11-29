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
          'relative w-full flex items-center rounded-lg min-h-[40px] text-[13px] gio-transition cursor-pointer select-none',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60A5FA]',
          collapsed ? 'justify-center px-2' : 'justify-start gap-2.5 px-2.5',
          isActive
            ? 'bg-white/[0.09] text-white font-semibold'
            : 'text-gio-text-secondary hover:bg-white/[0.05] hover:text-gio-text-primary font-medium',
        ].join(' ')}
      >
        <Icon
          className={[
            'w-[17px] h-[17px] shrink-0 gio-transition',
            isActive ? 'text-[#60A5FA]' : 'text-gio-text-muted group-hover:text-gio-text-primary',
          ].join(' ')}
          aria-hidden="true"
        />

        {!collapsed && (
          <>
            <span className="truncate flex-1 text-left">{item.label}</span>
            {badgeText && (
              <span
                className={[
                  'text-[11px] font-mono font-medium px-1.5 py-0.5 rounded-md tabular-nums shrink-0',
                  isActive
                    ? 'bg-white/[0.12] text-white'
                    : 'bg-white/[0.05] text-gio-text-secondary',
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
          className="pointer-events-none opacity-0 scale-95 origin-left group-hover:opacity-100 group-hover:scale-100 group-focus-within:opacity-100 group-focus-within:scale-100 transition-[opacity,transform] duration-150 ease-[var(--gio-ease-out)] absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5 rounded-lg bg-gio-surface border border-white/[0.12] text-gio-text-primary text-xs font-medium whitespace-nowrap shadow-[var(--gio-shadow-md)] z-50"
        >
          {item.label}
        </span>
      )}
    </div>
  );
};
