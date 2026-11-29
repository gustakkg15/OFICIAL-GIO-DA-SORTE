import React, { useId } from 'react';
import { Ticket, Users, Coins, Trophy } from 'lucide-react';

export interface KpiMetricItem {
  id: string;
  label: string;
  value: string | number;
  badgeText: string;
  accent: 'emerald' | 'blue' | 'violet' | 'gold';
  points: number[];
  onClick?: () => void;
}

const ACCENT_MAP = {
  emerald: {
    panel: 'gio-glass-panel-emerald',
    stroke: '#35D07F',
    fillStart: 'rgba(53, 208, 127, 0.36)',
    fillEnd: 'rgba(53, 208, 127, 0)',
    badgeColor: 'text-[#35D07F]',
    iconColor: 'text-[#FCD34D]',
    Icon: Trophy,
  },
  blue: {
    panel: 'gio-glass-panel-blue',
    stroke: '#00C2FF',
    fillStart: 'rgba(0, 194, 255, 0.38)',
    fillEnd: 'rgba(8, 102, 245, 0)',
    badgeColor: 'text-[#35D07F]',
    iconColor: 'text-[#38BDF8]',
    Icon: Users,
  },
  violet: {
    panel: 'gio-glass-panel-violet',
    stroke: '#B37BFF',
    fillStart: 'rgba(168, 85, 247, 0.38)',
    fillEnd: 'rgba(139, 92, 246, 0)',
    badgeColor: 'text-[#35D07F]',
    iconColor: 'text-[#C084FC]',
    Icon: Ticket,
  },
  gold: {
    panel: 'gio-glass-panel-gold',
    stroke: '#F5B942',
    fillStart: 'rgba(245, 185, 66, 0.36)',
    fillEnd: 'rgba(245, 185, 66, 0)',
    badgeColor: 'text-[#35D07F]',
    iconColor: 'text-[#FCD34D]',
    Icon: Coins,
  },
};

function buildSparklinePaths(values: number[], width = 88, height = 36) {
  const safe = values.length >= 2 ? values : [1, 2, 1.6, 2.8, 2.5, 4];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = max - min || 1;
  const padX = 4;
  const padY = 6;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const coords = safe.map((v, i) => {
    const x = padX + (i / (safe.length - 1)) * usableW;
    const y = height - padY - ((v - min) / span) * usableH;
    return { x, y };
  });

  let line = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const cx = ((prev.x + curr.x) / 2).toFixed(1);
    line += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }

  const area = `${line} L ${(width - padX).toFixed(1)} ${height} L ${padX.toFixed(1)} ${height} Z`;
  return { line, area };
}

const MiniSparkline: React.FC<{
  points: number[];
  stroke: string;
  fillStart: string;
  fillEnd: string;
  className?: string;
}> = ({ points, stroke, fillStart, fillEnd, className = 'w-full h-full block' }) => {
  const uid = useId();
  const gradId = `spark-grad-${uid.replace(/:/g, '')}`;
  const glowId = `spark-glow-${uid.replace(/:/g, '')}`;
  const { line, area } = buildSparklinePaths(points);

  return (
    <svg
      viewBox="0 0 88 36"
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillStart} />
          <stop offset="100%" stopColor={fillEnd} />
        </linearGradient>
        <filter id={glowId} x="-15%" y="-25%" width="130%" height="150%">
          <feGaussianBlur stdDeviation="1.8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path d={area} fill={`url(#${gradId})`} />
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        filter={`url(#${glowId})`}
      />
    </svg>
  );
};

export interface KpiSparklineStripProps {
  items: KpiMetricItem[];
  layout?: 'desktop-4' | 'mobile-3';
}

/**
 * Luminous KPI Sparkline Cards
 * - desktop-4: 2 cols on portrait tablet, 4 cols on landscape tablet & desktop (Images 2 & 3)
 * - mobile-3: 3 compact cards in a row (Mobile Image 1 "Destaques") with zero text/sparkline collision
 * - Uses CSS container queries (@container) so narrow 4-column cards at 1024px–1380px never crush values
 */
export const KpiSparklineStrip: React.FC<KpiSparklineStripProps> = React.memo(({
  items,
  layout = 'desktop-4',
}) => {
  const isMobileCompact = layout === 'mobile-3';
  const gridClass = isMobileCompact
    ? 'grid grid-cols-3 gap-2'
    : 'grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5';

  return (
    <section aria-label="Indicadores principais da plataforma" className={gridClass}>
      {items.map((item) => {
        const cfg = ACCENT_MAP[item.accent];
        const Icon = cfg.Icon;
        const valLen = String(item.value).length;

        const valueSizeClass = isMobileCompact
          ? valLen > 7
            ? 'text-[11.5px] min-[375px]:text-[13.5px]'
            : valLen > 5
            ? 'text-[13px] min-[375px]:text-[15px]'
            : 'text-[15px] min-[375px]:text-[17px]'
          : valLen > 7
          ? 'text-[16px] @[188px]:text-[18px] @[215px]:text-[20px]'
          : 'text-[19px] @[188px]:text-[21px] @[215px]:text-[24px]';

        return (
          <div
            key={item.id}
            role={item.onClick ? 'button' : undefined}
            tabIndex={item.onClick ? 0 : undefined}
            onClick={item.onClick}
            onKeyDown={(e) => {
              if (item.onClick && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                item.onClick();
              }
            }}
            className={[
              cfg.panel,
              '@container relative rounded-[20px] flex flex-col justify-between overflow-hidden min-w-0 gio-transition',
              isMobileCompact ? 'p-2.5 min-h-[104px]' : 'p-3.5 sm:p-4 min-h-[114px]',
              item.onClick ? 'cursor-pointer hover:brightness-110 active:scale-[0.98]' : '',
            ].join(' ')}
          >
            {/* Header Row */}
            <div className="relative z-10 flex items-center gap-1.5 min-w-0">
              <Icon
                className={`${isMobileCompact ? 'w-3.5 h-3.5' : 'w-4 h-4'} ${cfg.iconColor} shrink-0`}
                aria-hidden="true"
              />
              <span
                className={[
                  'font-semibold text-[#D6E4FA] truncate',
                  isMobileCompact ? 'text-[9.5px] min-[375px]:text-[10.5px]' : 'text-[11.5px] lg:text-xs',
                ].join(' ')}
              >
                {item.label}
              </span>
            </div>

            {isMobileCompact ? (
              /* Mobile 3-col: clean vertical stack so value & badge are 100% visible above the sparkline */
              <div className="relative z-10 mt-2 space-y-1.5 min-w-0">
                <div className="min-w-0">
                  <div
                    className={`font-display font-black text-white tabular-nums leading-tight tracking-tight truncate ${valueSizeClass}`}
                  >
                    {item.value}
                  </div>
                  <div
                    className={`font-bold mt-0.5 truncate tabular-nums text-[9px] min-[375px]:text-[9.5px] ${cfg.badgeColor}`}
                  >
                    {item.badgeText}
                  </div>
                </div>
                <div aria-hidden="true" className="w-full h-[22px] min-[375px]:h-[26px]">
                  <MiniSparkline
                    points={item.points}
                    stroke={cfg.stroke}
                    fillStart={cfg.fillStart}
                    fillEnd={cfg.fillEnd}
                  />
                </div>
              </div>
            ) : (
              /* Tablet / Desktop: container-aware layout — stacks sparkline underneath when card < 188px (e.g. 1280px col-span-8) and places side-by-side when >= 188px */
              <div className="relative z-10 mt-2 flex flex-col @[188px]:flex-row @[188px]:items-end @[188px]:justify-between gap-1.5 @[188px]:gap-2 min-w-0">
                <div className="min-w-0 flex-1">
                  <div
                    className={`font-display font-black text-white tabular-nums leading-tight tracking-tight truncate ${valueSizeClass}`}
                  >
                    {item.value}
                  </div>
                  <div
                    className={`font-bold mt-0.5 @[188px]:mt-1 truncate tabular-nums text-[10.5px] lg:text-[11px] ${cfg.badgeColor}`}
                  >
                    {item.badgeText}
                  </div>
                </div>

                <div
                  aria-hidden="true"
                  className="pointer-events-none shrink-0 w-full h-[22px] @[188px]:w-[58px] @[215px]:w-[72px] @[188px]:h-[32px] opacity-95"
                >
                  <MiniSparkline
                    points={item.points}
                    stroke={cfg.stroke}
                    fillStart={cfg.fillStart}
                    fillEnd={cfg.fillEnd}
                  />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
});
KpiSparklineStrip.displayName = 'KpiSparklineStrip';
