import React from 'react';
import { Lightbulb, X, Compass } from 'lucide-react';
import { CONTEXTUAL_TIPS } from './onboardingData';
import type { ContextualTipId } from '../../utils/onboardingStorage';

export interface ContextualTipBannerProps {
  tipId: ContextualTipId;
  onDismiss: (tipId: ContextualTipId) => void;
  onOpenTutorial?: () => void;
  compact?: boolean;
  className?: string;
}

export const ContextualTipBanner: React.FC<ContextualTipBannerProps> = React.memo(({
  tipId,
  onDismiss,
  onOpenTutorial,
  compact = false,
  className = '',
}) => {
  const tip = CONTEXTUAL_TIPS[tipId];
  if (!tip) return null;

  return (
    <aside
      role="region"
      aria-label={tip.badge}
      data-contextual-tip={tipId}
      className={[
        'relative overflow-hidden rounded-2xl border border-[#00D2FF]/35 bg-[#091734]/92 backdrop-blur-xl',
        'shadow-[0_12px_32px_rgba(3,8,24,0.52),inset_0_1px_0_rgba(255,255,255,0.1)]',
        compact ? 'p-3' : 'p-3.5 sm:p-4',
        className,
      ].join(' ')}
    >
      {/* Subtle luminous cyan top hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#00D2FF]/70 to-transparent"
      />

      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#00D2FF]/15 border border-[#00D2FF]/40 flex items-center justify-center shrink-0 text-[#00D2FF]">
          <Lightbulb className="w-4 h-4" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#00D2FF] truncate">
              {tip.badge}
            </span>
            <button
              type="button"
              onClick={() => onDismiss(tipId)}
              aria-label={`Dispensar ${tip.badge}`}
              className="min-w-[36px] min-h-[36px] -mr-1.5 -mt-1.5 rounded-xl flex items-center justify-center text-[#9FB3D1] hover:text-white hover:bg-white/10 active:scale-[0.95] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <h3 className="text-sm font-display font-bold text-white leading-snug">
            {tip.title}
          </h3>
          <p className="text-xs text-[#C8D8F0] leading-relaxed">
            {tip.description}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onDismiss(tipId)}
              className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-[#0866F5] to-[#0131CD] hover:brightness-110 border border-[#5CA4FF]/45 text-white text-xs font-bold active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
            >
              Entendi, não mostrar novamente
            </button>

            {onOpenTutorial && (
              <button
                type="button"
                onClick={onOpenTutorial}
                className="min-h-[40px] px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-[#C8D8F0] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 active:scale-[0.97] gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D2FF]"
              >
                <Compass className="w-3.5 h-3.5 text-[#00D2FF]" aria-hidden="true" />
                <span>Rever tutorial</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
});
