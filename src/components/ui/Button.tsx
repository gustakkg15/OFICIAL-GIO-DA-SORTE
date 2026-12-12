import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'icon';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#0866F5] hover:bg-[#0131CD] active:bg-[#01259E] text-white border border-white/[0.14] shadow-[var(--gio-shadow-primary)]',
  secondary:
    'bg-gio-surface-elevated hover:bg-gio-surface-interactive active:bg-gio-bg-deep text-gio-text-primary border border-white/[0.1] hover:border-white/[0.18]',
  success:
    'gio-btn-emerald-cta text-white',
  danger:
    'bg-[#DC2626] hover:bg-[#B91C1C] active:bg-[#991B1B] text-white border border-white/[0.12]',
  ghost:
    'bg-transparent hover:bg-white/[0.06] active:bg-white/[0.1] text-gio-text-secondary hover:text-gio-text-primary border border-transparent',
  icon:
    'bg-gio-surface-elevated hover:bg-gio-surface-interactive active:bg-gio-bg-deep text-gio-text-secondary hover:text-gio-text-primary border border-white/[0.1] hover:border-white/[0.18]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-xs rounded-lg gap-1.5 min-h-[44px]',
  md: 'px-4 py-2.5 text-xs sm:text-sm rounded-lg gap-2 min-h-[44px]',
  lg: 'px-5 py-3 text-sm sm:text-base rounded-xl gap-2 min-h-[48px]',
};

const ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'p-2.5 rounded-lg min-w-[44px] min-h-[44px]',
  md: 'p-2.5 rounded-lg min-w-[44px] min-h-[44px]',
  lg: 'p-3 rounded-xl min-w-[48px] min-h-[48px]',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  const isDisabled = disabled || loading;
  const sizeStyles = variant === 'icon' ? ICON_SIZE_CLASSES[size] : SIZE_CLASSES[size];

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading}
      className={[
        'inline-flex items-center justify-center font-semibold whitespace-nowrap shrink-0 select-none gio-transition cursor-pointer',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00A9FF]',
        'active:scale-[0.985] disabled:active:scale-100',
        isDisabled
          ? 'bg-[var(--gio-disabled-bg)] text-[var(--gio-disabled-text)] border border-[var(--gio-disabled-border)] shadow-none cursor-not-allowed opacity-70'
          : VARIANT_CLASSES[variant],
        sizeStyles,
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {loading ? (
        <Loader2
          className="w-4 h-4 animate-spin shrink-0"
          data-functional-spinner="true"
          aria-hidden="true"
        />
      ) : (
        leftIcon && <span className="shrink-0 inline-flex items-center">{leftIcon}</span>
      )}
      {children && <span className="truncate">{children}</span>}
      {!loading && rightIcon && <span className="shrink-0 inline-flex items-center">{rightIcon}</span>}
    </button>
  );
};

export interface IconButtonProps extends Omit<ButtonProps, 'variant' | 'leftIcon' | 'rightIcon'> {
  icon: React.ReactNode;
  'aria-label': string;
}

export const IconButton: React.FC<IconButtonProps> = ({ icon, size = 'md', className = '', ...rest }) => {
  return (
    <Button variant="icon" size={size} className={className} {...rest}>
      {icon}
    </Button>
  );
};
