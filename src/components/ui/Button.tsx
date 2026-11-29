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
    'bg-gradient-to-r from-[#0866F5] via-[#0131CD] to-[#2563EB] hover:brightness-110 active:brightness-95 text-white border border-white/25 shadow-[var(--gio-shadow-primary)]',
  secondary:
    'bg-[#12213D]/85 hover:bg-[#182E57] active:bg-[#0B1730] text-gio-text-primary border border-[#3875E0]/35 shadow-[var(--gio-shadow-sm)]',
  success:
    'gio-btn-emerald-cta text-white',
  danger:
    'bg-[#F05262]/90 hover:bg-[#DC2626] active:bg-[#B91C1C] text-white border border-rose-300/30 shadow-[0_6px_20px_-4px_rgba(240,82,98,0.45)]',
  ghost:
    'bg-transparent hover:bg-[#12213D]/70 active:bg-[#172B52] text-gio-text-secondary hover:text-white border border-transparent',
  icon:
    'bg-[#0F1E3C]/85 hover:bg-[#172D56] active:bg-[#0B1730] text-gio-text-secondary hover:text-white border border-[#3875E0]/35 shadow-[var(--gio-shadow-sm)]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-1.5 text-xs rounded-full gap-1.5 min-h-[38px] sm:min-h-[36px]',
  md: 'px-4.5 py-2.5 text-xs sm:text-sm rounded-full gap-2 min-h-[44px]',
  lg: 'px-6 py-3.5 text-base rounded-full gap-2.5 min-h-[48px]',
};

const ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'p-2 rounded-xl min-w-[38px] min-h-[38px] sm:min-w-[36px] sm:min-h-[36px]',
  md: 'p-2.5 rounded-full min-w-[44px] min-h-[44px]',
  lg: 'p-3 rounded-full min-w-[48px] min-h-[48px]',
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
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]',
        'active:scale-[0.97] disabled:active:scale-100',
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
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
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
