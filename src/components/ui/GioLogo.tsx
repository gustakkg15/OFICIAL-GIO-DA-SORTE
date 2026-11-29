import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';

const BASE_URL = import.meta.env.BASE_URL || '/';
export const OFFICIAL_LOGO_URL = `${BASE_URL}assets/aistudio/Logo__G__neon_com_trevo_verde_a2633fdd.png`;

export interface GioLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  className?: string;
}

/**
 * Official GIO DA SORTE Logo Emblem & Wordmark
 */
export const GioLogo: React.FC<GioLogoProps> = ({
  compact = false,
  size = 'md',
  showSubtitle = true,
  className = '',
}) => {
  const { t } = useLanguage();

  const iconSize =
    size === 'sm'
      ? showSubtitle
        ? 'w-8 h-8 rounded-lg'
        : 'w-7 h-7 min-[375px]:w-8 min-[375px]:h-8 rounded-lg'
      : size === 'lg'
      ? 'w-11 h-11 rounded-xl'
      : 'w-9 h-9 rounded-lg';

  const titleSize =
    size === 'sm'
      ? showSubtitle
        ? 'text-[14px] min-[375px]:text-[15px]'
        : 'text-[14px] min-[375px]:text-[15.5px]'
      : size === 'lg'
      ? 'text-xl'
      : 'text-[16px]';

  const subSize = size === 'sm' ? 'text-[10px]' : 'text-[11px]';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none min-w-0 ${className}`}>
      <div
        className={`${iconSize} shrink-0 overflow-hidden border border-white/[0.14] bg-[#0D1017]`}
      >
        <img
          src={OFFICIAL_LOGO_URL}
          alt="GIO DA SORTE"
          className="w-full h-full object-cover scale-[1.06]"
          draggable={false}
        />
      </div>

      {!compact && (
        <div className="min-w-0 leading-none">
          <div
            className={`font-display font-bold tracking-[-0.02em] whitespace-nowrap inline-flex items-baseline gap-[0.22em] ${titleSize}`}
          >
            <span className="text-gio-text-primary">GIO</span>
            <span className="text-[#60A5FA]">DA</span>
            <span className="text-gio-text-primary">SORTE</span>
          </div>
          {showSubtitle && (
            <div className={`text-gio-text-muted font-medium tracking-normal truncate mt-0.5 ${subSize}`}>
              {t.common.brandSubtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
