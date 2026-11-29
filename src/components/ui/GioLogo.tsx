import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';

export const OFFICIAL_LOGO_URL = '/assets/aistudio/Logo__G__neon_com_trevo_verde_a2633fdd.png';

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
        ? 'w-8 h-8 min-[360px]:w-9 min-[360px]:h-9 rounded-xl'
        : 'w-7 h-7 min-[360px]:w-[30px] min-[360px]:h-[30px] min-[375px]:w-8 min-[375px]:h-8 min-[400px]:w-9 min-[400px]:h-9 rounded-[10px] min-[375px]:rounded-xl'
      : size === 'lg'
      ? 'w-12 h-12 rounded-2xl'
      : 'w-10 h-10 rounded-xl';

  const titleSize =
    size === 'sm'
      ? showSubtitle
        ? 'text-[13.5px] min-[360px]:text-[15px] min-[375px]:text-[15.5px]'
        : 'text-[13px] min-[360px]:text-[14.5px] min-[375px]:text-[15.5px] min-[390px]:text-[16.5px] min-[414px]:text-[17.5px]'
      : size === 'lg'
      ? 'text-xl'
      : 'text-[17px]';

  const subSize = size === 'sm' ? 'text-[9.5px] min-[360px]:text-[10px]' : 'text-[10.5px]';

  return (
    <div className={`inline-flex items-center gap-1.5 min-[375px]:gap-2 min-[400px]:gap-2.5 select-none min-w-0 ${className}`}>
      <div
        className={`${iconSize} shrink-0 overflow-hidden border border-[#7CA0FF]/40 bg-[#050D20] shadow-[0_0_16px_rgba(0,210,255,0.38)]`}
      >
        <img
          src={OFFICIAL_LOGO_URL}
          alt="GIO DA SORTE"
          className="w-full h-full object-cover scale-[1.08]"
          draggable={false}
        />
      </div>

      {!compact && (
        <div className="min-w-0 leading-none">
          <div
            className={`font-display font-black italic tracking-[-0.015em] whitespace-nowrap inline-flex items-baseline gap-[0.24em] min-[375px]:gap-[0.26em] pr-1.5 drop-shadow-[0_1px_10px_rgba(124,160,255,0.22)] ${titleSize}`}
          >
            <span className="text-white">GIO</span>
            <span className="text-[#7CA0FF]">DA</span>
            <span className="text-white">SORTE</span>
          </div>
          {showSubtitle && (
            <div className={`text-[#9FB3D1] font-medium tracking-normal truncate mt-0.5 ${subSize}`}>
              {t.common.brandSubtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
