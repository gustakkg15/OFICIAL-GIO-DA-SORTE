import React from 'react';

export type BadgeVariant = 'active' | 'inactive' | 'success' | 'warning' | 'danger' | 'neutral';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
}

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  active:
    'bg-[#0866F5]/22 text-[#93C5FD] border border-[#3898FF]/45 shadow-[0_0_12px_rgba(8,102,245,0.22)]',
  inactive:
    'bg-[#12213D]/70 text-gio-text-muted border border-gio-border',
  success:
    'bg-[#018D3E]/25 text-[#35D07F] border border-[#20C997]/45 shadow-[0_0_12px_rgba(32,201,151,0.2)]',
  warning:
    'bg-[#F5B942]/16 text-[#FCD34D] border border-[#F5B942]/40',
  danger:
    'bg-[#F05262]/20 text-rose-300 border border-[#F05262]/45',
  neutral:
    'bg-[#12213D]/85 text-gio-text-secondary border border-[#3875E0]/30',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  icon,
  className = '',
  children,
  ...rest
}) => {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide whitespace-nowrap shrink-0',
        BADGE_VARIANTS[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {icon && <span className="shrink-0 inline-flex items-center">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
