import React from 'react';

export type CardVariant = 'default' | 'statistic' | 'highlight' | 'interactive';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  accent?: 'primary' | 'success' | 'violet' | 'gold' | 'none';
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: 'gio-glass-panel',
  statistic: 'gio-glass-panel',
  highlight: 'gio-glass-panel-blue',
  interactive:
    'gio-glass-panel hover:border-[#3898FF]/60 hover:shadow-[0_14px_34px_-10px_rgba(8,102,245,0.42)] gio-transition cursor-pointer',
};

const PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-7',
};

export const Card: React.FC<CardProps> = ({
  variant = 'default',
  padding = 'md',
  accent = 'none',
  className = '',
  children,
  ...rest
}) => {
  const accentOverride =
    accent === 'primary'
      ? 'gio-glass-panel-blue'
      : accent === 'success'
      ? 'gio-glass-panel-emerald'
      : accent === 'violet'
      ? 'gio-glass-panel-violet'
      : accent === 'gold'
      ? 'gio-glass-panel-gold'
      : '';

  return (
    <div
      className={[
        'rounded-[22px]',
        accentOverride || VARIANT_CLASSES[variant],
        PADDING_CLASSES[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
};

export interface StatisticCardProps {
  label: string;
  value: React.ReactNode;
  subtext?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: 'default' | 'primary' | 'success' | 'warning';
  className?: string;
  onClick?: () => void;
}

export const StatisticCard: React.FC<StatisticCardProps> = ({
  label,
  value,
  subtext,
  icon,
  tone = 'default',
  className = '',
  onClick,
}) => {
  const valueToneClass =
    tone === 'primary'
      ? 'text-[#7CA0FF]'
      : tone === 'success'
      ? 'text-[#35D07F]'
      : tone === 'warning'
      ? 'text-[#FCD34D]'
      : 'text-white';

  const accent =
    tone === 'primary'
      ? 'primary'
      : tone === 'success'
      ? 'success'
      : tone === 'warning'
      ? 'gold'
      : 'none';

  const interactiveProps = onClick
    ? {
        role: 'button' as const,
        tabIndex: 0,
        onClick,
        onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        },
      }
    : {};

  return (
    <Card
      variant={onClick ? 'interactive' : 'statistic'}
      accent={accent}
      padding="sm"
      className={`space-y-1.5 min-w-0 overflow-hidden ${className}`}
      {...interactiveProps}
    >
      <div className="flex items-center justify-between gap-2 text-gio-text-secondary min-w-0">
        <span className="text-xs font-semibold truncate">{label}</span>
        {icon && <span className="text-gio-text-muted shrink-0">{icon}</span>}
      </div>
      <div className={`font-display font-black text-xl sm:text-2xl xl:text-[26px] leading-tight tabular-nums tracking-tight break-words ${valueToneClass}`}>
        {value}
      </div>
      {subtext && <div className="text-[11px] text-gio-text-secondary/90 truncate">{subtext}</div>}
    </Card>
  );
};
