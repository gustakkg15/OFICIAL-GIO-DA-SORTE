import React from 'react';
import { OFFICIAL_LOGO_URL } from './GioLogo';

export interface GioBrandLogoProps {
  /** Compact renders only the emblem (e.g. collapsed sidebar) */
  compact?: boolean;
  /** Subtitle line shown below the wordmark */
  subtitle?: string;
  /** Hide subtitle on narrow mobile screens (< 640px) to prevent header crowding */
  hideSubtitleOnMobile?: boolean;
  /** Size preset */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Official GIO DA SORTE Brand Logo used in Presentation / Stage headers.
 */
export const GioBrandLogo: React.FC<GioBrandLogoProps> = ({
  compact = false,
  subtitle,
  hideSubtitleOnMobile = false,
  size = 'md',
  className = '',
}) => {
  const iconSizes = {
    sm: 'w-8 h-8 rounded-xl',
    md: 'w-10 h-10 rounded-xl',
    lg: 'w-12 h-12 rounded-2xl',
  }[size];

  const titleSizes = {
    sm: 'text-[13px] sm:text-[15px]',
    md: 'text-[15px] sm:text-base',
    lg: 'text-lg sm:text-xl',
  }[size];

  return (
    <div className={`flex w-full max-w-full overflow-hidden items-center gap-2 sm:gap-2.5 min-w-0 select-none ${className}`}>
      <div
        className={`${iconSizes} shrink-0 overflow-hidden border border-[#7CA0FF]/35 bg-[#050D20] shadow-[0_4px_16px_rgba(8,102,245,0.45)]`}
      >
        <img
          src={OFFICIAL_LOGO_URL}
          alt="GIO DA SORTE"
          className="w-full h-full object-cover scale-[1.08]"
          draggable={false}
        />
      </div>

      {!compact && (
        <div className="min-w-0 flex-1 leading-none">
          <div className={`font-display font-black tracking-tight text-gio-white truncate ${titleSizes}`}>
            <span>GIO </span>
            <span className="text-[#7CA0FF]">DA</span>
            <span> SORTE</span>
          </div>
          {subtitle && (
            <div
              className={`text-[10.5px] font-medium text-gio-text-secondary truncate mt-1 ${
                hideSubtitleOnMobile ? 'hidden sm:block' : ''
              }`}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
