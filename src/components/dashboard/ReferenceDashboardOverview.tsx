import React, { useMemo, useState } from 'react';
import {
  Users,
  Ticket,
  BarChart3,
  Award,
  Crown,
  Play,
  Eye,
  SlidersHorizontal,
  Copy,
  ChevronRight,
  Coins,
  CheckCircle2,
  ShieldCheck,
  Tv,
  Sparkles,
  Calendar,
  Layers,
} from 'lucide-react';
import { ComputedRaffle, RaffleWorkspace, Winner } from '../../types';
import { computeRaffle } from '../../utils/raffle';

/* ==========================================================================
 * 1. SPARKLINE KPI CARD (Fiel às 3 referências: Mobile, Tablet & Desktop)
 * ========================================================================== */
export interface SparklineKpiProps {
  title: string;
  value: string | number;
  badgeText: string;
  tone: 'emerald' | 'blue' | 'violet' | 'gold';
  icon: React.ReactNode;
  points: number[];
  onClick?: () => void;
}

const SPARKLINE_PALETTES = {
  emerald: {
    cardClass: 'gio-card-emerald',
    stroke: '#35D07F',
    fillStart: 'rgba(53, 208, 127, 0.36)',
    fillEnd: 'rgba(1, 141, 62, 0)',
    badgeClass: 'text-[#35D07F]',
    iconClass: 'text-[#35D07F]',
    glow: 'rgba(53, 208, 127, 0.75)',
  },
  blue: {
    cardClass: 'gio-card-blue',
    stroke: '#38BDF8',
    fillStart: 'rgba(56, 189, 248, 0.36)',
    fillEnd: 'rgba(8, 102, 245, 0)',
    badgeClass: 'text-[#35D07F]',
    iconClass: 'text-[#60A5FA]',
    glow: 'rgba(56, 189, 248, 0.78)',
  },
  violet: {
    cardClass: 'gio-card-violet',
    stroke: '#A78BFA',
    fillStart: 'rgba(167, 139, 250, 0.38)',
    fillEnd: 'rgba(99, 102, 241, 0)',
    badgeClass: 'text-[#35D07F]',
    iconClass: 'text-[#C4B5FD]',
    glow: 'rgba(167, 139, 250, 0.80)',
  },
  gold: {
    cardClass: 'gio-card-gold',
    stroke: '#FCD34D',
    fillStart: 'rgba(252, 211, 77, 0.34)',
    fillEnd: 'rgba(245, 185, 66, 0)',
    badgeClass: 'text-[#35D07F]',
    iconClass: 'text-[#FCD34D]',
    glow: 'rgba(252, 211, 77, 0.78)',
  },
} as const;

function buildSmoothPath(values: number[], width: number, height: number, padY = 6): {
  line: string;
  area: string;
  lastX: number;
  lastY: number;
} {
  const safe = values.length >= 2 ? values : [0, Math.max(1, values[0] ?? 1)];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const range = Math.max(1, max - min);
  const usableH = height - padY * 2;
  const stepX = width / (safe.length - 1);

  const coords = safe.map((v, i) => ({
    x: Number((i * stepX).toFixed(2)),
    y: Number((height - padY - ((v - min) / range) * usableH).toFixed(2)),
  }));

  let line = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = Number(((p0.x + p1.x) / 2).toFixed(2));
    line += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }

  const last = coords[coords.length - 1];
  const area = `${line} L ${last.x} ${height} L ${coords[0].x} ${height} Z`;
  return { line, area, lastX: last.x, lastY: last.y };
}

export const SparklineKpiCard: React.FC<SparklineKpiProps> = ({
  title,
  value,
  badgeText,
  tone,
  icon,
  points,
  onClick,
}) => {
  const palette = SPARKLINE_PALETTES[tone];
  const gradId = `spark-${tone}-${title.replace(/[^a-zA-Z0-9]/g, '')}`;
  const pathData = useMemo(() => buildSmoothPath(points, 96, 40, 6), [points]);

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={[
        palette.cardClass,
        'p-3.5 sm:p-4 flex flex-col justify-between gap-2 min-w-0 gio-transition',
        onClick ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-0' : '',
      ].join(' ')}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className={`shrink-0 ${palette.iconClass}`}>{icon}</span>
        <span className="text-[11.5px] sm:text-xs font-semibold text-[#C9D7EE] truncate">
          {title}
        </span>
      </div>

      <div className="flex items-end justify-between gap-2 min-w-0">
        <div className="min-w-0 space-y-1">
          <div className="font-display font-black text-xl sm:text-2xl text-white tabular-nums tracking-tight leading-none truncate">
            {value}
          </div>
          <div className={`text-[10.5px] font-bold tabular-nums truncate ${palette.badgeClass}`}>
            {badgeText}
          </div>
        </div>

        <svg
          viewBox="0 0 96 40"
          className="w-[74px] sm:w-[88px] h-9 shrink-0 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.fillStart} />
              <stop offset="100%" stopColor={palette.fillEnd} />
            </linearGradient>
          </defs>
          <path d={pathData.area} fill={`url(#${gradId})`} />
          <path
            d={pathData.line}
            fill="none"
            stroke={palette.stroke}
            strokeWidth="2.4"
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 5px ${palette.glow})` }}
          />
          <circle
            cx={pathData.lastX}
            cy={pathData.lastY}
            r="3"
            fill="#FFFFFF"
            stroke={palette.stroke}
            strokeWidth="2"
          />
        </svg>
      </div>
    </div>
  );
};

/* ==========================================================================
 * 2. MOBILE 4-TILE SHORTCUT ROW (Imagem 1 — Participantes, Bilhetes, Chances, Resultados)
 * ========================================================================== */
export interface MobileQuickShortcutRowProps {
  activeShortcut: 'participants' | 'tickets' | 'stats' | 'history';
  onSelectShortcut: (id: 'participants' | 'tickets' | 'stats' | 'history') => void;
}

export const MobileQuickShortcutRow: React.FC<MobileQuickShortcutRowProps> = ({
  activeShortcut,
  onSelectShortcut,
}) => {
  const items: {
    id: 'participants' | 'tickets' | 'stats' | 'history';
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'participants',
      label: 'Participantes',
      icon: <Users className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />,
    },
    {
      id: 'tickets',
      label: 'Bilhetes',
      icon: <Ticket className="w-5 h-5 text-[#93C5FD]" aria-hidden="true" />,
    },
    {
      id: 'stats',
      label: 'Chances',
      icon: <BarChart3 className="w-5 h-5 text-[#7CA0FF]" aria-hidden="true" />,
    },
    {
      id: 'history',
      label: 'Resultados',
      icon: <Award className="w-5 h-5 text-[#FCD34D]" aria-hidden="true" />,
    },
  ];

  return (
    <section
      aria-label="Atalhos rápidos da Mesa"
      className="grid grid-cols-4 gap-2 sm:gap-2.5 md:hidden"
    >
      {items.map((item) => {
        const isActive = activeShortcut === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectShortcut(item.id)}
            className={[
              'min-h-[76px] px-1.5 py-2.5 flex flex-col items-center justify-center gap-1.5 gio-transition cursor-pointer text-center overflow-hidden',
              isActive ? 'gio-tile-glass-active' : 'gio-tile-glass',
            ].join(' ')}
          >
            <span className="shrink-0">{item.icon}</span>
            <span className="text-[10.5px] sm:text-[11.5px] font-bold text-white leading-tight truncate max-w-full">
              {item.label}
            </span>
          </button>
        );
      })}
    </section>
  );
};

/* ==========================================================================
 * 3. STATUS DONUT RING CARD ("Status dos Sorteios" / "Meus Sorteios")
 * ========================================================================== */
export interface StatusDonutCardProps {
  title: string;
  raffles: RaffleWorkspace[];
  compact?: boolean;
  onClick?: () => void;
}

export const StatusDonutCard: React.FC<StatusDonutCardProps> = ({
  title,
  raffles,
  compact = false,
  onClick,
}) => {
  const stats = useMemo(() => {
    let finished = 0;
    let active = 0;
    let draft = 0;

    raffles.forEach((r) => {
      const c = computeRaffle(r.participants, r.settings, r.winners);
      if (r.winners.length > 0 && c.eligibleTickets.length === 0) {
        finished += 1;
      } else if (c.eligibleTickets.length > 0) {
        active += 1;
      } else if (r.winners.length > 0) {
        finished += 1;
      } else {
        draft += 1;
      }
    });

    const total = raffles.length;
    return { total, finished, active, draft };
  }, [raffles]);

  const radius = compact ? 30 : 42;
  const stroke = compact ? 9 : 12;
  const size = compact ? 76 : 108;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  const safeTotal = Math.max(1, stats.total);
  const finishedLen = (stats.finished / safeTotal) * circumference;
  const activeLen = (stats.active / safeTotal) * circumference;
  const draftLen = Math.max(0, circumference - finishedLen - activeLen);

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={[
        'gio-card-blue p-3.5 sm:p-5 flex flex-col justify-between gap-3 h-full',
        onClick ? 'cursor-pointer hover:border-[#60A5FA]/55 gio-transition' : '',
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {compact && <Ticket className="w-4 h-4 text-[#7CA0FF] shrink-0" aria-hidden="true" />}
          <h3 className="font-display font-bold text-xs sm:text-base text-white truncate">
            {title}
          </h3>
        </div>
        {onClick && <ChevronRight className="w-4 h-4 text-[#9BB0D1] shrink-0" aria-hidden="true" />}
      </div>

      <div className="flex items-center justify-between gap-2 sm:gap-5 my-auto">
        {/* Glowing Donut Ring */}
        <div className="relative shrink-0 flex items-center justify-center" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90 drop-shadow-[0_0_12px_rgba(32,201,151,0.32)]"
            aria-hidden="true"
          >
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="rgba(148,163,184,0.16)"
              strokeWidth={stroke}
            />
            {stats.draft > 0 && (
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#64748B"
                strokeWidth={stroke}
                strokeDasharray={`${draftLen} ${circumference}`}
                strokeDashoffset={-(finishedLen + activeLen)}
                strokeLinecap="round"
              />
            )}
            {stats.active > 0 && (
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#0EA5E9"
                strokeWidth={stroke}
                strokeDasharray={`${activeLen} ${circumference}`}
                strokeDashoffset={-finishedLen}
                strokeLinecap="round"
              />
            )}
            {stats.finished > 0 && (
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#35D07F"
                strokeWidth={stroke}
                strokeDasharray={`${finishedLen} ${circumference}`}
                strokeDashoffset={0}
                strokeLinecap="round"
              />
            )}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
            <span className={`font-display font-black text-white tabular-nums ${compact ? 'text-base' : 'text-2xl'}`}>
              {stats.total}
            </span>
            <span className="text-[9.5px] sm:text-[10.5px] font-medium text-[#9BB0D1] mt-0.5">
              Total
            </span>
          </div>
        </div>

        {/* Status Breakdown Legend */}
        <div className="flex-1 min-w-0 space-y-1.5 sm:space-y-2.5 text-[11px] sm:text-xs">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#35D07F] shadow-[0_0_8px_rgba(53,208,127,0.9)] shrink-0" />
            <span className="font-bold text-white tabular-nums">{stats.finished}</span>
            <span className="text-[#B8C7E0] truncate">Finalizados</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_rgba(56,189,248,0.9)] shrink-0" />
            <span className="font-bold text-white tabular-nums">{stats.active}</span>
            <span className="text-[#B8C7E0] truncate">Em andamento</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#64748B] shrink-0" />
            <span className="font-bold text-white tabular-nums">{stats.draft}</span>
            <span className="text-[#B8C7E0] truncate">Aguardando</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
 * 4. DUAL LUMINOUS AREA CHART ("Desempenho dos Sorteios" — Imagens 2 & 3)
 * ========================================================================== */
export interface PerformanceChartCardProps {
  raffles: RaffleWorkspace[];
  activeRaffle: RaffleWorkspace;
}

export const PerformanceChartCard: React.FC<PerformanceChartCardProps> = ({
  raffles,
  activeRaffle,
}) => {
  const [seriesMode, setSeriesMode] = useState<'participants' | 'rooms'>('participants');

  const chartData = useMemo(() => {
    if (seriesMode === 'rooms' && raffles.length >= 2) {
      return raffles.slice(0, 7).map((r) => {
        const c = computeRaffle(r.participants, r.settings, r.winners);
        return {
          label: r.name.length > 9 ? `${r.name.slice(0, 8)}…` : r.name,
          primary: r.participants.length,
          secondary: c.allTickets.length,
        };
      });
    }

    // Default: real top participants distribution in active raffle (or across rooms)
    const computed = computeRaffle(
      activeRaffle.participants,
      activeRaffle.settings,
      activeRaffle.winners
    );
    const ranked = [...computed.allocations]
      .sort((a, b) => b.participant.coins - a.participant.coins)
      .slice(0, 7);

    if (ranked.length >= 2) {
      return ranked.map((item) => ({
        label: item.participant.name.split(' ')[0].slice(0, 8),
        primary: Math.max(
          1,
          Math.round(item.participant.coins / Math.max(1, activeRaffle.settings.rate))
        ),
        secondary: item.assignedTickets,
      }));
    }

    // Graceful real baseline when fewer than 2 participants exist
    const singleTickets = computed.allTickets.length;
    const singleParts = activeRaffle.participants.length;
    return [
      { label: 'Início', primary: 0, secondary: 0 },
      { label: 'Atual', primary: singleParts, secondary: singleTickets },
    ];
  }, [seriesMode, raffles, activeRaffle]);

  const width = 440;
  const height = 148;
  const padX = 16;
  const padY = 16;

  const maxValue = useMemo(() => {
    const all = chartData.flatMap((d) => [d.primary, d.secondary]);
    return Math.max(4, ...all);
  }, [chartData]);

  const buildSeries = (vals: number[]) => {
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;
    const stepX = vals.length > 1 ? usableW / (vals.length - 1) : usableW;
    const pts = vals.map((v, i) => ({
      x: Number((padX + i * stepX).toFixed(1)),
      y: Number((height - padY - (v / maxValue) * usableH).toFixed(1)),
      value: v,
    }));

    let line = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = Number(((p0.x + p1.x) / 2).toFixed(1));
      line += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }

    const last = pts[pts.length - 1];
    const area = `${line} L ${last.x} ${height - padY} L ${pts[0].x} ${height - padY} Z`;
    return { line, area, pts };
  };

  const primarySeries = useMemo(
    () => buildSeries(chartData.map((d) => d.primary)),
    [chartData, maxValue]
  );
  const secondarySeries = useMemo(
    () => buildSeries(chartData.map((d) => d.secondary)),
    [chartData, maxValue]
  );

  const yTicks = [maxValue, Math.round(maxValue * 0.66), Math.round(maxValue * 0.33), 0];

  return (
    <div className="gio-card-violet p-4 sm:p-5 flex flex-col justify-between gap-3 h-full">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display font-bold text-sm sm:text-base text-white">
          Desempenho dos Sorteios
        </h3>

        <div className="inline-flex items-center p-0.5 rounded-full bg-[#050D20]/75 border border-white/[0.12] text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setSeriesMode('participants')}
            className={`px-2.5 py-1 rounded-full gio-transition cursor-pointer ${
              seriesMode === 'participants'
                ? 'bg-[#0866F5]/35 text-white border border-[#7CA0FF]/40'
                : 'text-[#9BB0D1] hover:text-white'
            }`}
          >
            Top Concorrentes
          </button>
          <button
            type="button"
            onClick={() => setSeriesMode('rooms')}
            className={`px-2.5 py-1 rounded-full gio-transition cursor-pointer ${
              seriesMode === 'rooms'
                ? 'bg-[#0866F5]/35 text-white border border-[#7CA0FF]/40'
                : 'text-[#9BB0D1] hover:text-white'
            }`}
          >
            Por Sala
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-5 text-[11.5px] font-semibold text-[#C9D7EE]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8] shadow-[0_0_8px_rgba(56,189,248,0.9)]" />
          <span>{seriesMode === 'rooms' ? 'Participantes' : 'Cotas / Moedas'}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#A78BFA] shadow-[0_0_8px_rgba(167,139,250,0.9)]" />
          <span>Bilhetes</span>
        </span>
      </div>

      {/* Luminous Dual-Curve SVG */}
      <div className="flex items-stretch gap-2.5 min-w-0">
        <div className="flex flex-col justify-between py-2 text-[10px] font-mono text-[#7C93B8] tabular-nums text-right shrink-0 w-7">
          {yTicks.map((tick, idx) => (
            <span key={idx}>{tick}</span>
          ))}
        </div>

        <div className="flex-1 min-w-0">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-[136px] sm:h-[148px] overflow-visible"
            role="img"
            aria-label="Gráfico de desempenho de participantes e bilhetes"
          >
            <defs>
              <linearGradient id="gio-chart-violet" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(167, 139, 250, 0.36)" />
                <stop offset="100%" stopColor="rgba(124, 58, 237, 0)" />
              </linearGradient>
              <linearGradient id="gio-chart-blue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(56, 189, 248, 0.34)" />
                <stop offset="100%" stopColor="rgba(1, 49, 205, 0)" />
              </linearGradient>
            </defs>

            {/* Horizontal hairline grid */}
            {[0, 0.33, 0.66, 1].map((ratio, idx) => {
              const y = padY + ratio * (height - padY * 2);
              return (
                <line
                  key={idx}
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="rgba(148, 163, 184, 0.12)"
                  strokeWidth="1"
                />
              );
            })}

            {/* Secondary Violet Area + Luminous Curve (Bilhetes) */}
            <path d={secondarySeries.area} fill="url(#gio-chart-violet)" />
            <path
              d={secondarySeries.line}
              fill="none"
              stroke="#C084FC"
              strokeWidth="2.8"
              strokeLinecap="round"
              style={{ filter: 'drop-shadow(0 0 8px rgba(192,132,252,0.75))' }}
            />

            {/* Primary Cyan-Blue Area + Luminous Curve */}
            <path d={primarySeries.area} fill="url(#gio-chart-blue)" />
            <path
              d={primarySeries.line}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.6"
              strokeLinecap="round"
              style={{ filter: 'drop-shadow(0 0 8px rgba(56,189,248,0.75))' }}
            />

            {/* Luminous Data Points */}
            {secondarySeries.pts.map((pt, idx) => (
              <circle
                key={`s-${idx}`}
                cx={pt.x}
                cy={pt.y}
                r={idx === secondarySeries.pts.length - 1 ? 4.5 : 2.8}
                fill={idx === secondarySeries.pts.length - 1 ? '#FFFFFF' : '#C084FC'}
                stroke="#C084FC"
                strokeWidth="2"
              />
            ))}
            {primarySeries.pts.map((pt, idx) => (
              <circle
                key={`p-${idx}`}
                cx={pt.x}
                cy={pt.y}
                r={idx === primarySeries.pts.length - 1 ? 4.5 : 2.8}
                fill={idx === primarySeries.pts.length - 1 ? '#FFFFFF' : '#38BDF8'}
                stroke="#38BDF8"
                strokeWidth="2"
              />
            ))}
          </svg>

          {/* X Axis Labels */}
          <div className="flex items-center justify-between px-2 pt-1 text-[10px] font-medium text-[#8BA2C7] gap-1">
            {chartData.map((d, idx) => (
              <span key={idx} className="truncate text-center">
                {d.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
 * 5. CAPABILITIES SPOTLIGHT CARD (Top-Right Desktop Slot — 100% Real Features)
 * ========================================================================== */
export interface CapabilitiesSpotlightCardProps {
  onOpenPresentation: () => void;
  onOpenMonteCarlo: () => void;
}

export const CapabilitiesSpotlightCard: React.FC<CapabilitiesSpotlightCardProps> = ({
  onOpenPresentation,
  onOpenMonteCarlo,
}) => {
  const features = [
    'Sorteios ilimitados e Modo Múltiplos',
    'Motor CSPRNG auditável em tempo real',
    'Modo Telão e OBS Overlay Chroma',
    'Certificado oficial PDF & Card Vitória',
  ];

  return (
    <div className="gio-card-blue p-5 flex flex-col justify-between gap-3 h-full relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-[radial-gradient(circle,rgba(8,102,245,0.42)_0%,rgba(245,185,66,0.16)_52%,transparent_76%)] blur-2xl"
      />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Crown className="w-5 h-5 text-[#FCD34D] fill-[#F5B942]/25 shrink-0" aria-hidden="true" />
          <h3 className="font-display font-extrabold text-base text-white">Arena Oficial</h3>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#018D3E]/25 border border-[#35D07F]/40 text-[10.5px] font-bold text-[#35D07F]">
          <ShieldCheck className="w-3 h-3" aria-hidden="true" />
          Ativo
        </span>
      </div>

      <p className="relative z-10 text-xs text-[#B8C7E0]">
        Recursos oficiais liberados na sua mesa de sorteios ao vivo.
      </p>

      <div className="relative z-10 flex items-end justify-between gap-2">
        <ul className="space-y-1.5 text-[11.5px] font-medium text-[#D9E5F7] flex-1 min-w-0">
          {features.map((feat) => (
            <li key={feat} className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#35D07F] shrink-0" aria-hidden="true" />
              <span className="truncate">{feat}</span>
            </li>
          ))}
        </ul>

        {/* Sculpted Golden Crown Emblem */}
        <svg
          viewBox="0 0 88 74"
          fill="none"
          className="w-[68px] h-[58px] shrink-0 drop-shadow-[0_8px_18px_rgba(245,185,66,0.45)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="gio-crown-gold" x1="12" y1="14" x2="76" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF3B0" />
              <stop offset="45%" stopColor="#FCD34D" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <path
            d="M12 54L8 24L29 37L44 14L59 37L80 24L76 54C75.5 57.5 72.6 60 69 60H19C15.4 60 12.5 57.5 12 54Z"
            fill="url(#gio-crown-gold)"
            stroke="#FEF08A"
            strokeWidth="1.5"
          />
          <circle cx="8" cy="21" r="4" fill="#FFF3B0" />
          <circle cx="44" cy="11" r="4.5" fill="#FFF3B0" />
          <circle cx="80" cy="21" r="4" fill="#FFF3B0" />
          <rect x="18" y="48" width="52" height="6" rx="3" fill="#B45309" opacity="0.45" />
          <circle cx="44" cy="51" r="3" fill="#38BDF8" />
        </svg>
      </div>

      <div className="relative z-10 flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={onOpenPresentation}
          className="flex-1 min-h-[34px] px-3 rounded-full bg-[#0866F5]/22 hover:bg-[#0131CD] border border-[#7CA0FF]/35 text-[11px] font-bold text-white flex items-center justify-center gap-1.5 gio-transition cursor-pointer"
        >
          <Tv className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Modo Telão</span>
        </button>
        <button
          type="button"
          onClick={onOpenMonteCarlo}
          className="flex-1 min-h-[34px] px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.14] text-[11px] font-bold text-[#C9D7EE] hover:text-white flex items-center justify-center gap-1.5 gio-transition cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#35D07F]" aria-hidden="true" />
          <span>Auditoria</span>
        </button>
      </div>
    </div>
  );
};

/* ==========================================================================
 * 6. LIVE RAFFLE CARD ("Sorteio em Andamento" — Imagens 2 & 3)
 * ========================================================================== */
export interface LiveRaffleCardProps {
  activeRaffle: RaffleWorkspace;
  computed: ComputedRaffle;
  onJumpToStage: () => void;
  onOpenPresentation: () => void;
}

export const LiveRaffleCard: React.FC<LiveRaffleCardProps> = ({
  activeRaffle,
  computed,
  onJumpToStage,
  onOpenPresentation,
}) => {
  const eligible = computed.eligibleTickets.length;
  const capacity = Math.max(1, activeRaffle.settings.total || 100);
  const progressPct = Math.min(100, Math.round((eligible / capacity) * 100));
  const prizeLabel =
    activeRaffle.settings.prizeName || activeRaffle.settings.currentPrize || '1º Prêmio';

  return (
    <div className="gio-card-emerald p-4 sm:p-5 flex flex-col justify-between gap-3.5 h-full">
      {/* Header + AO VIVO pill */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-[#35D07F] shadow-[0_0_10px_rgba(53,208,127,0.9)] shrink-0" />
          <h3 className="font-display font-bold text-sm sm:text-base text-white truncate">
            Sorteio em Andamento
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-600/90 border border-rose-400/50 text-[10px] font-extrabold tracking-wider text-white uppercase shrink-0 shadow-[0_0_14px_rgba(244,63,94,0.55)]">
          <span className="w-1.5 h-1.5 rounded-full bg-white" />
          AO VIVO
        </span>
      </div>

      {/* Inner Live Room Box */}
      <div className="rounded-2xl bg-[#07122B]/82 border border-white/[0.1] p-3.5 space-y-3">
        <div className="flex items-center gap-3">
          {/* 3D Prize Image or Sculpted Gift Box */}
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1A2D54] to-[#0B1730] border border-[#FCD34D]/35 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_6px_18px_rgba(245,185,66,0.22)]">
            {activeRaffle.settings.prizeImage ? (
              <img
                src={activeRaffle.settings.prizeImage}
                alt={prizeLabel}
                className="w-full h-full object-cover"
              />
            ) : (
              <svg viewBox="0 0 48 48" fill="none" className="w-9 h-9" aria-hidden="true">
                <rect x="8" y="20" width="32" height="22" rx="4" fill="#DC2626" />
                <rect x="6" y="14" width="36" height="8" rx="3" fill="#EF4444" />
                <rect x="21" y="14" width="6" height="28" fill="#FCD34D" />
                <path d="M24 14C20 8 13 8 13 12C13 15 20 15 24 14Z" fill="#FDE047" />
                <path d="M24 14C28 8 35 8 35 12C35 15 28 15 24 14Z" fill="#F5B942" />
              </svg>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="font-display font-extrabold text-sm sm:text-base text-white truncate">
              {activeRaffle.name}
            </div>
            <div className="text-[11.5px] text-[#B8C7E0] truncate mt-0.5 tabular-nums">
              {prizeLabel} · {activeRaffle.participants.length}{' '}
              {activeRaffle.participants.length === 1 ? 'Participante' : 'Participantes'}
            </div>
          </div>
        </div>

        {/* Glowing Progress Bar */}
        <div className="space-y-1.5">
          <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#35D07F] via-[#22D3EE] to-[#0866F5] shadow-[0_0_12px_rgba(53,208,127,0.75)] transition-[width] duration-300 ease-[var(--gio-ease-out)]"
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#A8B6CE] tabular-nums">
            <span>Taxa: {activeRaffle.settings.rate} moedas/bilhete</span>
            <span className="text-white font-mono">
              {eligible.toLocaleString('pt-BR')} / {capacity.toLocaleString('pt-BR')} bilhetes
            </span>
          </div>
        </div>
      </div>

      {/* Glowing Emerald CTA Buttons */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onJumpToStage}
          className="flex-1 min-h-[44px] px-4 rounded-full gio-btn-live-emerald text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 gio-transition cursor-pointer whitespace-nowrap"
        >
          <Play className="w-4 h-4 fill-white shrink-0" aria-hidden="true" />
          <span>Acompanhar ao Vivo</span>
        </button>

        <button
          type="button"
          onClick={onOpenPresentation}
          title="Abrir Modo Telão"
          aria-label="Abrir Modo Telão"
          className="w-11 h-11 rounded-full bg-[#12213D]/85 hover:bg-[#0131CD] border border-white/[0.14] hover:border-[#7CA0FF]/50 text-[#93C5FD] hover:text-white flex items-center justify-center gio-transition cursor-pointer shrink-0"
        >
          <Tv className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

/* ==========================================================================
 * 7. LATEST WINNER CARD ("Último Ganhador" — Imagens 2 & 3)
 * ========================================================================== */
export interface LatestWinnerCardProps {
  latestWinner: Winner | null;
  raffleName: string;
  onViewResult: () => void;
}

export const LatestWinnerCard: React.FC<LatestWinnerCardProps> = ({
  latestWinner,
  raffleName,
  onViewResult,
}) => {
  const initials = latestWinner
    ? latestWinner.name
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p.charAt(0).toUpperCase())
        .join('')
    : '?';

  return (
    <div className="gio-card-violet p-4 sm:p-5 flex flex-col justify-between gap-3.5 h-full relative overflow-hidden">
      {/* Subtle golden confetti specks matching reference */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-9 right-5 w-2.5 h-1.5 rounded-sm bg-[#FCD34D] rotate-25 opacity-85"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-16 right-8 w-2 h-1.5 rounded-sm bg-[#F5B942] -rotate-18 opacity-75"
      />

      <div className="flex items-center gap-2">
        <span className="w-8 h-8 rounded-full bg-[#F5B942]/18 border border-[#FCD34D]/45 flex items-center justify-center shrink-0">
          <Crown className="w-4 h-4 text-[#FCD34D]" aria-hidden="true" />
        </span>
        <h3 className="font-display font-bold text-sm sm:text-base text-white">
          Último Ganhador
        </h3>
      </div>

      {latestWinner ? (
        <div className="flex items-center gap-3 min-w-0 my-auto">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#0866F5] to-[#0131CD] border-2 border-[#7CA0FF]/65 flex items-center justify-center font-display font-black text-sm text-white shrink-0 shadow-[0_0_18px_rgba(8,102,245,0.55)]">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-display font-extrabold text-base sm:text-lg text-white truncate">
              {latestWinner.name}
            </div>
            <div className="text-[11.5px] text-[#B8C7E0] truncate tabular-nums">
              Bilhete #{latestWinner.number} · {latestWinner.prize || raffleName}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-xs text-[#9BB0D1] py-2 my-auto">
          Nenhum ganhador sorteado ainda nesta sala. Realize o primeiro sorteio no palco abaixo.
        </div>
      )}

      <button
        type="button"
        onClick={onViewResult}
        className="w-full min-h-[40px] px-4 rounded-full bg-[#091836]/85 hover:bg-[#0131CD] border border-[#7CA0FF]/40 hover:border-[#93C5FD]/65 text-xs font-bold text-white flex items-center justify-center gap-1.5 gio-transition cursor-pointer whitespace-nowrap"
      >
        <span>{latestWinner ? 'Ver Resultado Completo' : 'Abrir Histórico'}</span>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};

/* ==========================================================================
 * 8. RECENT RAFFLES TABLE ("Sorteios Recentes" — Imagens 2 & 3)
 * ========================================================================== */
export interface RecentRafflesTableProps {
  raffles: RaffleWorkspace[];
  activeRaffleId: string;
  onSelectRaffle: (id: string) => void;
  onOpenEdit: (raffle: RaffleWorkspace) => void;
  onDuplicateRaffle: (id: string) => void;
  onViewAll: () => void;
}

export const RecentRafflesTable: React.FC<RecentRafflesTableProps> = ({
  raffles,
  activeRaffleId,
  onSelectRaffle,
  onOpenEdit,
  onDuplicateRaffle,
  onViewAll,
}) => {
  const formatShortDate = (ts: number) => {
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(new Date(ts || Date.now()));
    } catch {
      return 'Hoje';
    }
  };

  return (
    <div className="gio-glass rounded-[24px] p-4 sm:p-5 space-y-3.5 overflow-hidden">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display font-bold text-sm sm:text-base text-white">
          Sorteios Recentes
        </h3>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-bold text-[#7CA0FF] hover:text-white inline-flex items-center gap-1 gio-transition cursor-pointer"
        >
          <span>Ver todos</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="overflow-x-auto -mx-2 px-2">
        <table className="w-full text-left border-collapse min-w-[540px]">
          <thead>
            <tr className="border-b border-white/[0.08] text-[11px] font-semibold text-[#8BA2C7]">
              <th className="py-2 pr-3">#</th>
              <th className="py-2 pr-3">Sorteio</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Participantes</th>
              <th className="py-2 pr-3">Bilhetes</th>
              <th className="py-2 pr-3">Data</th>
              <th className="py-2 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06] text-xs">
            {raffles.slice(0, 5).map((r) => {
              const c = computeRaffle(r.participants, r.settings, r.winners);
              const isSelected = r.id === activeRaffleId;
              const isFinished = r.winners.length > 0 && c.eligibleTickets.length === 0;
              const isRunning = c.eligibleTickets.length > 0;
              const codeLabel = r.settings.raffleCode || r.id.slice(0, 6).toUpperCase();

              return (
                <tr
                  key={r.id}
                  className={[
                    'gio-transition',
                    isSelected ? 'bg-[#0866F5]/10' : 'hover:bg-white/[0.03]',
                  ].join(' ')}
                >
                  <td className="py-2.5 pr-3 font-mono text-[11px] font-bold text-[#93B4FF] whitespace-nowrap">
                    #{codeLabel}
                  </td>
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => onSelectRaffle(r.id)}
                      className="flex items-center gap-2 font-bold text-white hover:text-[#7CA0FF] gio-transition cursor-pointer text-left max-w-[190px]"
                    >
                      <span className="w-6 h-6 rounded-lg bg-[#12213D] border border-white/[0.1] flex items-center justify-center shrink-0">
                        <Award
                          className="w-3.5 h-3.5"
                          style={{ color: r.accentColor || '#FCD34D' }}
                          aria-hidden="true"
                        />
                      </span>
                      <span className="truncate">{r.name}</span>
                    </button>
                  </td>
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    {isRunning ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#018D3E]/25 border border-[#35D07F]/40 text-[10.5px] font-bold text-[#35D07F]">
                        Em andamento
                      </span>
                    ) : isFinished ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#0131CD]/30 border border-[#7CA0FF]/40 text-[10.5px] font-bold text-[#93C5FD]">
                        Finalizado
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.12] text-[10.5px] font-semibold text-[#9BB0D1]">
                        Aguardando
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 tabular-nums text-[#D9E5F7] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#7CA0FF]" aria-hidden="true" />
                      {r.participants.length.toLocaleString('pt-BR')}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 tabular-nums text-[#D9E5F7] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <Ticket className="w-3.5 h-3.5 text-[#C4B5FD]" aria-hidden="true" />
                      {c.allTickets.length.toLocaleString('pt-BR')}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 tabular-nums text-[#9BB0D1] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#7C93B8]" aria-hidden="true" />
                      {formatShortDate(r.updatedAt || r.createdAt)}
                    </span>
                  </td>
                  <td className="py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onSelectRaffle(r.id)}
                        title="Abrir sala na mesa"
                        aria-label={`Abrir ${r.name}`}
                        className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-[#0131CD] text-[#A8B6CE] hover:text-white flex items-center justify-center gio-transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenEdit(r)}
                        title="Configurar sala"
                        aria-label={`Configurar ${r.name}`}
                        className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-[#0131CD] text-[#A8B6CE] hover:text-white flex items-center justify-center gio-transition cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateRaffle(r.id)}
                        title="Duplicar sala"
                        aria-label={`Duplicar ${r.name}`}
                        className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-[#0131CD] text-[#A8B6CE] hover:text-white flex items-center justify-center gio-transition cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ==========================================================================
 * 9. MOBILE INSIGHTS DECK (Imagem 1: "Meus Sorteios" + "Pool de Moedas" + "Portfólios em Destaque")
 * ========================================================================== */
export interface MobileInsightsDeckProps {
  raffles: RaffleWorkspace[];
  activeRaffle: RaffleWorkspace;
  computed: ComputedRaffle;
  onOpenMultiMode: () => void;
  onOpenStats: () => void;
  onJumpToParticipants: () => void;
}

export const MobileInsightsDeck: React.FC<MobileInsightsDeckProps> = ({
  raffles,
  activeRaffle,
  computed,
  onOpenMultiMode,
  onOpenStats,
  onJumpToParticipants,
}) => {
  const totals = useMemo(() => {
    let totalParticipants = 0;
    let totalTickets = 0;
    let totalCoins = 0;
    const participantSeries: number[] = [];
    const ticketSeries: number[] = [];
    const coinSeries: number[] = [];

    raffles.forEach((r) => {
      const c = computeRaffle(r.participants, r.settings, r.winners);
      totalParticipants += r.participants.length;
      totalTickets += c.allTickets.length;
      const roomCoins = r.participants.reduce((acc, p) => acc + (p.coins || 0), 0);
      totalCoins += roomCoins;
      participantSeries.push(r.participants.length);
      ticketSeries.push(c.allTickets.length);
      coinSeries.push(roomCoins);
    });

    // If only 1 room, build smooth trend from its participants' real coin/ticket values
    if (raffles.length === 1 && computed.allocations.length >= 2) {
      const top = computed.allocations.slice(0, 6);
      return {
        activeRooms: raffles.length,
        totalParticipants,
        totalTickets,
        totalCoins,
        roomSpark: [1, Math.max(1, raffles.length), Math.max(1, raffles.length)],
        participantSpark: top.map((_, idx) => idx + 1),
        ticketSpark: top.map((item) => Math.max(1, item.assignedTickets)),
        coinSpark: top.map((item) => Math.max(10, item.participant.coins)),
      };
    }

    return {
      activeRooms: raffles.length,
      totalParticipants,
      totalTickets,
      totalCoins,
      roomSpark: [1, Math.max(1, raffles.length - 1), Math.max(1, raffles.length)],
      participantSpark: participantSeries.length >= 2 ? participantSeries : [0, totalParticipants],
      ticketSpark: ticketSeries.length >= 2 ? ticketSeries : [0, totalTickets],
      coinSpark: coinSeries.length >= 2 ? coinSeries : [0, totalCoins],
    };
  }, [raffles, computed.allocations]);

  const coinAreaPath = useMemo(() => buildSmoothPath(totals.coinSpark, 150, 56, 8), [totals.coinSpark]);

  return (
    <section aria-label="Resumo e estatísticas da conta" className="md:hidden space-y-4">
      {/* Row 1: Two side-by-side glass insight cards ("Meus Sorteios" | "Pool de Moedas") */}
      <div className="grid grid-cols-2 gap-3">
        <StatusDonutCard
          title="Meus Sorteios"
          raffles={raffles}
          compact
          onClick={onOpenMultiMode}
        />

        {/* Right card: Real Coins Pool + Glowing Curve (replaces fake currency from mockup with 100% real coins) */}
        <button
          type="button"
          onClick={onOpenStats}
          className="gio-card-violet p-3.5 flex flex-col justify-between gap-2 text-left cursor-pointer hover:border-[#A78BFA]/55 gio-transition overflow-hidden"
        >
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <Layers className="w-4 h-4 text-[#A78BFA] shrink-0" aria-hidden="true" />
              <span className="font-display font-bold text-xs text-white truncate">
                Moedas no Pool
              </span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-[#9BB0D1] shrink-0" aria-hidden="true" />
          </div>

          <div className="space-y-0.5">
            <div className="font-display font-black text-lg text-white tabular-nums leading-none">
              {totals.totalCoins.toLocaleString('pt-BR')}
            </div>
            <div className="text-[10px] font-bold text-[#35D07F] tabular-nums">
              {activeRaffle.settings.rate} moedas/bilhete
            </div>
          </div>

          <svg viewBox="0 0 150 56" className="w-full h-12 overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id="gio-mob-coins-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(167, 139, 250, 0.42)" />
                <stop offset="100%" stopColor="rgba(56, 189, 248, 0)" />
              </linearGradient>
              <linearGradient id="gio-mob-coins-line" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#C084FC" />
              </linearGradient>
            </defs>
            <path d={coinAreaPath.area} fill="url(#gio-mob-coins-area)" />
            <path
              d={coinAreaPath.line}
              fill="none"
              stroke="url(#gio-mob-coins-line)"
              strokeWidth="2.5"
              strokeLinecap="round"
              style={{ filter: 'drop-shadow(0 0 6px rgba(192,132,252,0.7))' }}
            />
            <circle
              cx={coinAreaPath.lastX}
              cy={coinAreaPath.lastY}
              r="3.2"
              fill="#FFFFFF"
              stroke="#C084FC"
              strokeWidth="2"
            />
          </svg>
        </button>
      </div>

      {/* Row 2: "Resumo em Destaque" (3 glowing sparkline cards matching Image 1 bottom strip) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="font-display font-bold text-sm text-white">Resumo em Destaque</h3>
          <button
            type="button"
            onClick={onOpenMultiMode}
            className="text-xs font-bold text-[#93C5FD] hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
          >
            <span>Ver todos</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div
            onClick={onOpenMultiMode}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenMultiMode();
              }
            }}
            className="gio-card-emerald p-2.5 space-y-1.5 cursor-pointer"
          >
            <div className="flex items-center gap-1 min-w-0">
              <Award className="w-3.5 h-3.5 text-[#FCD34D] shrink-0" aria-hidden="true" />
              <span className="text-[10px] font-semibold text-[#CBD8EE] truncate">Salas Ativas</span>
            </div>
            <div className="font-display font-black text-lg text-white tabular-nums leading-none">
              {totals.activeRooms}
            </div>
            <div className="text-[9.5px] font-bold text-[#35D07F] truncate">Ao vivo</div>
          </div>

          <div
            onClick={onJumpToParticipants}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onJumpToParticipants();
              }
            }}
            className="gio-card-blue p-2.5 space-y-1.5 cursor-pointer"
          >
            <div className="flex items-center gap-1 min-w-0">
              <Users className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
              <span className="text-[10px] font-semibold text-[#CBD8EE] truncate">Participantes</span>
            </div>
            <div className="font-display font-black text-lg text-white tabular-nums leading-none">
              {totals.totalParticipants.toLocaleString('pt-BR')}
            </div>
            <div className="text-[9.5px] font-bold text-[#35D07F] truncate">Na mesa</div>
          </div>

          <div
            onClick={onOpenStats}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenStats();
              }
            }}
            className="gio-card-violet p-2.5 space-y-1.5 cursor-pointer"
          >
            <div className="flex items-center gap-1 min-w-0">
              <Ticket className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" aria-hidden="true" />
              <span className="text-[10px] font-semibold text-[#CBD8EE] truncate">Bilhetes</span>
            </div>
            <div className="font-display font-black text-lg text-white tabular-nums leading-none">
              {totals.totalTickets.toLocaleString('pt-BR')}
            </div>
            <div className="text-[9.5px] font-bold text-[#35D07F] truncate">Emitidos</div>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ==========================================================================
 * 10. COMPLETE DESKTOP & TABLET REFERENCE BENTO OVERVIEW (Imagens 2 & 3)
 * ========================================================================== */
export interface DesktopTabletOverviewProps {
  raffles: RaffleWorkspace[];
  activeRaffle: RaffleWorkspace;
  computed: ComputedRaffle;
  latestWinner: Winner | null;
  onSelectRaffle: (id: string) => void;
  onOpenCreate: () => void;
  onOpenEdit: (raffle: RaffleWorkspace) => void;
  onDuplicateRaffle: (id: string) => void;
  onOpenPresentation: () => void;
  onOpenMonteCarlo: () => void;
  onJumpToStage: () => void;
  onViewLatestWinner: () => void;
  onOpenMultiMode: () => void;
  onOpenStats: () => void;
}

export const DesktopTabletOverview: React.FC<DesktopTabletOverviewProps> = ({
  raffles,
  activeRaffle,
  computed,
  latestWinner,
  onSelectRaffle,
  onOpenEdit,
  onDuplicateRaffle,
  onOpenPresentation,
  onOpenMonteCarlo,
  onJumpToStage,
  onViewLatestWinner,
  onOpenMultiMode,
  onOpenStats,
}) => {
  const aggregate = useMemo(() => {
    let totalParticipants = 0;
    let totalTickets = 0;
    let totalCoins = 0;
    const partPts: number[] = [];
    const ticketPts: number[] = [];
    const coinPts: number[] = [];

    raffles.forEach((r) => {
      const c = computeRaffle(r.participants, r.settings, r.winners);
      totalParticipants += r.participants.length;
      totalTickets += c.allTickets.length;
      const roomCoins = r.participants.reduce((s, p) => s + (p.coins || 0), 0);
      totalCoins += roomCoins;
      partPts.push(r.participants.length);
      ticketPts.push(c.allTickets.length);
      coinPts.push(roomCoins);
    });

    const allocations = computed.allocations;
    const fallbackSeries = (vals: number[], fallback: number) => {
      if (vals.length >= 3) return vals;
      if (allocations.length >= 3) {
        return allocations.slice(0, 5).map((item) => Math.max(1, item.assignedTickets));
      }
      return [
        Math.max(1, Math.round(fallback * 0.45)),
        Math.max(1, Math.round(fallback * 0.72)),
        Math.max(1, fallback),
      ];
    };

    return {
      totalRooms: raffles.length,
      totalParticipants,
      totalTickets,
      totalCoins,
      roomSeries: [1, Math.max(1, raffles.length), Math.max(2, raffles.length + 1)],
      partSeries: fallbackSeries(partPts, totalParticipants),
      ticketSeries: fallbackSeries(ticketPts, totalTickets),
      coinSeries:
        coinPts.length >= 3
          ? coinPts
          : allocations.length >= 3
            ? allocations.slice(0, 5).map((item) => Math.max(10, item.participant.coins))
            : [
                Math.max(10, Math.round(totalCoins * 0.4)),
                Math.max(10, Math.round(totalCoins * 0.75)),
                Math.max(10, totalCoins),
              ],
    };
  }, [raffles, computed.allocations]);

  const kpiCards = (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-3.5">
      <SparklineKpiCard
        title="Sorteios Ativos"
        value={aggregate.totalRooms}
        badgeText={`${computed.eligibleTickets.length} elegíveis`}
        tone="emerald"
        icon={<Ticket className="w-4 h-4" aria-hidden="true" />}
        points={aggregate.roomSeries}
        onClick={onOpenMultiMode}
      />
      <SparklineKpiCard
        title="Participantes"
        value={aggregate.totalParticipants.toLocaleString('pt-BR')}
        badgeText={`Sala: ${activeRaffle.participants.length}`}
        tone="blue"
        icon={<Users className="w-4 h-4" aria-hidden="true" />}
        points={aggregate.partSeries}
        onClick={onJumpToStage}
      />
      <SparklineKpiCard
        title="Bilhetes Emitidos"
        value={aggregate.totalTickets.toLocaleString('pt-BR')}
        badgeText={`Taxa ${activeRaffle.settings.rate}m`}
        tone="violet"
        icon={<Ticket className="w-4 h-4" aria-hidden="true" />}
        points={aggregate.ticketSeries}
        onClick={onOpenStats}
      />
      <SparklineKpiCard
        title="Moedas no Pool"
        value={aggregate.totalCoins.toLocaleString('pt-BR')}
        badgeText={`${activeRaffle.winners.length} ganhadores`}
        tone="gold"
        icon={<Coins className="w-4 h-4" aria-hidden="true" />}
        points={aggregate.coinSeries}
        onClick={onOpenStats}
      />
    </div>
  );

  return (
    <div className="hidden md:block space-y-4">
      {/* TABLET LAYOUT (md to < xl) — Exact Image 3 composition */}
      <div className="xl:hidden space-y-4">
        {kpiCards}

        <div className="grid grid-cols-12 gap-4 items-stretch">
          <div className="col-span-7">
            <PerformanceChartCard raffles={raffles} activeRaffle={activeRaffle} />
          </div>
          <div className="col-span-5">
            <StatusDonutCard title="Status dos Sorteios" raffles={raffles} />
          </div>
        </div>

        <div className="grid grid-cols-12 gap-4 items-stretch">
          <div className="col-span-7">
            <LiveRaffleCard
              activeRaffle={activeRaffle}
              computed={computed}
              onJumpToStage={onJumpToStage}
              onOpenPresentation={onOpenPresentation}
            />
          </div>
          <div className="col-span-5">
            <LatestWinnerCard
              latestWinner={latestWinner}
              raffleName={activeRaffle.name}
              onViewResult={onViewLatestWinner}
            />
          </div>
        </div>

        <RecentRafflesTable
          raffles={raffles}
          activeRaffleId={activeRaffle.id}
          onSelectRaffle={onSelectRaffle}
          onOpenEdit={onOpenEdit}
          onDuplicateRaffle={onDuplicateRaffle}
          onViewAll={onOpenMultiMode}
        />
      </div>

      {/* DESKTOP LAYOUT (xl+) — Exact Image 2 asymmetric 8/4 Bento composition */}
      <div className="hidden xl:grid xl:grid-cols-12 gap-4 items-start">
        {/* Left Main 8-column Analytics & Table Stack */}
        <div className="xl:col-span-8 space-y-4 min-w-0">
          {kpiCards}

          <div className="grid grid-cols-12 gap-4 items-stretch">
            <div className="col-span-7">
              <PerformanceChartCard raffles={raffles} activeRaffle={activeRaffle} />
            </div>
            <div className="col-span-5">
              <StatusDonutCard title="Status dos Sorteios" raffles={raffles} />
            </div>
          </div>

          <RecentRafflesTable
            raffles={raffles}
            activeRaffleId={activeRaffle.id}
            onSelectRaffle={onSelectRaffle}
            onOpenEdit={onOpenEdit}
            onDuplicateRaffle={onDuplicateRaffle}
            onViewAll={onOpenMultiMode}
          />
        </div>

        {/* Right 4-column Live Arena & Winner Stack */}
        <div className="xl:col-span-4 space-y-4 min-w-0">
          <LiveRaffleCard
            activeRaffle={activeRaffle}
            computed={computed}
            onJumpToStage={onJumpToStage}
            onOpenPresentation={onOpenPresentation}
          />

          <LatestWinnerCard
            latestWinner={latestWinner}
            raffleName={activeRaffle.name}
            onViewResult={onViewLatestWinner}
          />
        </div>
      </div>
    </div>
  );
};
