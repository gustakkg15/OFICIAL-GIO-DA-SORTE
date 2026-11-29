import React from 'react';

export type BadgeVariant = 'active' | 'inactive' | 'success' | 'warning' | 'danger' | 'neutral';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
}

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  active:
    'bg-[#2563EB]/14 text-[#93C5FD] border border-[#3B82F6]/30',
  inactive:
    'bg-white/[0.04] text-gio-text-muted border border-white/[0.08]',
  success:
    'bg-[#16A34A]/14 text-[#4ADE80] border border-[#22C55E]/30',
  warning:
    'bg-[#F59E0B]/12 text-[#FBBF24] border border-[#F59E0B]/30',
  danger:
    'bg-[#EF4444]/12 text-rose-300 border border-[#EF4444]/30',
  neutral:
    'bg-white/[0.05] text-gio-text-secondary border border-white/[0.1]',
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
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0',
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
