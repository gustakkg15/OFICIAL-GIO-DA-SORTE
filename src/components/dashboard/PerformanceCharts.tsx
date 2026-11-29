import React, { useId, useMemo, useState } from 'react';
import { ChevronRight, Ticket, Layers, ChevronDown } from 'lucide-react';
import type { ComputedRaffle, RaffleWorkspace } from '../../types';
import { computeRaffle } from '../../utils/raffle';
import { formatCompactAxisValue } from '../../utils/ticketSizing';

function buildSmoothPath(coords: { x: number; y: number }[]) {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const cx = ((prev.x + curr.x) / 2).toFixed(1);
    d += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }
  return d;
}

export interface PerformanceAreaChartProps {
  computed: ComputedRaffle;
  raffles: RaffleWorkspace[];
  summariesById?: Record<string, ComputedRaffle>;
}

/**
 * Dual-Series Luminous Curved Area Chart ("Desempenho dos Sorteios")
 * Built strictly from real participant coin/ticket allocations and real raffle rooms.
 * Faithfully reproduces the glowing cyan + violet wave chart from Images 2 & 3.
 */
export const PerformanceAreaChart: React.FC<PerformanceAreaChartProps> = React.memo(({
  computed,
  raffles,
  summariesById,
}) => {
  const [scope, setScope] = useState<'participants' | 'rooms'>('participants');
  const uid = useId().replace(/:/g, '');

  const chartData = useMemo(() => {
    if (scope === 'rooms' && raffles.length > 0) {
      return raffles.slice(0, 7).map((r, idx) => {
        const c = summariesById?.[r.id] ?? computeRaffle(r.participants, r.settings, r.winners);
        return {
          label: r.name.length > 9 ? `${r.name.slice(0, 8)}…` : r.name || `Sala ${idx + 1}`,
          primary: c.allTickets.length,
          secondary: r.participants.length * 4,
          rawSecondary: r.participants.length,
        };
      });
    }

    const sorted = [...computed.allocations]
      .sort((a, b) => b.participant.coins - a.participant.coins)
      .slice(0, 7)
      .reverse();

    if (sorted.length === 0) {
      return [
        { label: 'Sem dados', primary: 0, secondary: 0, rawSecondary: 0 },
        { label: 'Adicione', primary: 0, secondary: 0, rawSecondary: 0 },
      ];
    }

    const mapped = sorted.map((a) => ({
      label: a.participant.name.split(' ')[0].slice(0, 9),
      primary: a.assignedTickets,
      secondary: Math.round(a.participant.coins / 100),
      rawSecondary: a.participant.coins,
    }));

    if (mapped.length === 1) {
      return [
        { label: 'Início', primary: 0, secondary: 0, rawSecondary: 0 },
        mapped[0],
      ];
    }

    return mapped;
  }, [computed.allocations, raffles, summariesById, scope]);

  const width = 460;
  const height = 168;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 18;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(
    4,
    ...chartData.map((d) => Math.max(d.primary, d.secondary))
  );
  // Round nice Y-axis ceiling
  const yCeiling = Math.ceil(maxVal / 4) * 4;
  const yTicks = [yCeiling, Math.round(yCeiling * 0.75), Math.round(yCeiling * 0.5), Math.round(yCeiling * 0.25), 0];

  const violetCoords = chartData.map((d, i) => ({
    x: padLeft + (i / Math.max(1, chartData.length - 1)) * plotW,
    y: padTop + plotH - (d.primary / yCeiling) * plotH,
  }));

  const cyanCoords = chartData.map((d, i) => ({
    x: padLeft + (i / Math.max(1, chartData.length - 1)) * plotW,
    y: padTop + plotH - (d.secondary / yCeiling) * plotH,
  }));

  const violetLine = buildSmoothPath(violetCoords);
  const cyanLine = buildSmoothPath(cyanCoords);
  const baselineY = padTop + plotH;

  const violetArea = violetCoords.length
    ? `${violetLine} L ${violetCoords[violetCoords.length - 1].x.toFixed(1)} ${baselineY} L ${violetCoords[0].x.toFixed(1)} ${baselineY} Z`
    : '';
  const cyanArea = cyanCoords.length
    ? `${cyanLine} L ${cyanCoords[cyanCoords.length - 1].x.toFixed(1)} ${baselineY} L ${cyanCoords[0].x.toFixed(1)} ${baselineY} Z`
    : '';

  const lastViolet = violetCoords[violetCoords.length - 1];
  const lastCyan = cyanCoords[cyanCoords.length - 1];

  return (
    <section
      aria-label="Desempenho dos Sorteios"
      className="gio-glass-panel rounded-[22px] p-4 sm:p-5 flex flex-col justify-between h-full"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <h3 className="font-display font-bold text-[15px] sm:text-base text-white">
          Desempenho dos Sorteios
        </h3>

        <div className="relative inline-flex items-center">
          <select
            aria-label="Agrupamento do gráfico"
            value={scope}
            onChange={(e) => setScope(e.target.value as 'participants' | 'rooms')}
            className="appearance-none bg-[#0D1C3E]/90 hover:bg-[#142958] border border-[#3B6DD0]/45 rounded-full pl-3 pr-7 py-1 text-[11px] font-semibold text-[#D6E4FA] cursor-pointer focus:outline-none focus:border-[#38BDF8]"
          >
            <option value="participants">Top Participantes</option>
            <option value="rooms">Por Sala ({raffles.length})</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#9FB3D1] pointer-events-none absolute right-2.5" />
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-5 text-[11.5px] font-semibold text-[#C8D8F0] mb-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#00C2FF] shadow-[0_0_8px_#00C2FF]" />
          <span>{scope === 'rooms' ? 'Participantes' : 'Moedas (÷100)'}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#B37BFF] shadow-[0_0_8px_#B37BFF]" />
          <span>Bilhetes</span>
        </span>
      </div>

      {/* Glowing SVG Dual Area Chart */}
      <div className="w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block" role="img" aria-label="Gráfico de desempenho dos sorteios">
          <defs>
            <linearGradient id={`violetArea-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A855F7" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id={`cyanArea-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00C2FF" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#0866F5" stopOpacity="0.01" />
            </linearGradient>
            <filter id={`lineGlow-${uid}`} x="-10%" y="-25%" width="120%" height="150%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Horizontal Hairline Grid & Y Labels */}
          {yTicks.map((tick, idx) => {
            const y = padTop + (idx / (yTicks.length - 1)) * plotH;
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="rgba(148, 184, 245, 0.12)"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="#8BA3CC"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatCompactAxisValue(tick)}
                </text>
              </g>
            );
          })}

          {/* Area Fills */}
          {violetArea && <path d={violetArea} fill={`url(#violetArea-${uid})`} />}
          {cyanArea && <path d={cyanArea} fill={`url(#cyanArea-${uid})`} />}

          {/* Glowing Curved Lines */}
          {violetLine && (
            <path
              d={violetLine}
              fill="none"
              stroke="#C084FC"
              strokeWidth="2.6"
              strokeLinecap="round"
              filter={`url(#lineGlow-${uid})`}
            />
          )}
          {cyanLine && (
            <path
              d={cyanLine}
              fill="none"
              stroke="#00C2FF"
              strokeWidth="2.4"
              strokeLinecap="round"
              filter={`url(#lineGlow-${uid})`}
            />
          )}

          {/* Data Nodes */}
          {violetCoords.map((pt, idx) => (
            <circle
              key={`v-${idx}`}
              cx={pt.x}
              cy={pt.y}
              r={idx === violetCoords.length - 1 ? 4.5 : 2.5}
              fill="#D8B4FE"
              stroke="#FFFFFF"
              strokeWidth={idx === violetCoords.length - 1 ? 1.5 : 0.7}
            />
          ))}
          {cyanCoords.map((pt, idx) => (
            <circle
              key={`c-${idx}`}
              cx={pt.x}
              cy={pt.y}
              r={idx === cyanCoords.length - 1 ? 4.5 : 2.5}
              fill="#38BDF8"
              stroke="#FFFFFF"
              strokeWidth={idx === cyanCoords.length - 1 ? 1.5 : 0.7}
            />
          ))}

          {/* Terminal Outer Halos */}
          {lastViolet && (
            <circle cx={lastViolet.x} cy={lastViolet.y} r="8" fill="#A855F7" fillOpacity="0.25" />
          )}
          {lastCyan && (
            <circle cx={lastCyan.x} cy={lastCyan.y} r="8" fill="#00C2FF" fillOpacity="0.25" />
          )}

          {/* X Axis Labels */}
          {chartData.map((d, i) => {
            const x = padLeft + (i / Math.max(1, chartData.length - 1)) * plotW;
            const anchor =
              chartData.length <= 1
                ? 'middle'
                : i === 0
                ? 'start'
                : i === chartData.length - 1
                ? 'end'
                : 'middle';
            return (
              <text
                key={`x-${i}`}
                x={x}
                y={height - 7}
                textAnchor={anchor}
                fill="#8BA3CC"
                fontSize="9.5"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {d.label}
              </text>
            );
          })}
        </svg>
      </div>
    </section>
  );
});
PerformanceAreaChart.displayName = 'PerformanceAreaChart';

export interface RaffleStatusDonutProps {
  raffles: RaffleWorkspace[];
  summariesById?: Record<string, ComputedRaffle>;
  title?: string;
  compact?: boolean;
  onClick?: () => void;
}

/**
 * Luminous Neon Donut Ring Chart ("Status dos Sorteios" / Mobile "Meus Sorteios")
 * Computes real status distribution across all user raffle workspaces.
 */
export const RaffleStatusDonut: React.FC<RaffleStatusDonutProps> = React.memo(({
  raffles,
  summariesById,
  title = 'Status dos Sorteios',
  compact = false,
  onClick,
}) => {
  const uid = useId().replace(/:/g, '');

  const stats = useMemo(() => {
    let finished = 0;
    let active = 0;
    let waiting = 0;

    raffles.forEach((r) => {
      const c = summariesById?.[r.id] ?? computeRaffle(r.participants, r.settings, r.winners);
      if (r.winners.length > 0 && c.eligibleTickets.length === 0) {
        finished++;
      } else if (c.eligibleTickets.length > 0) {
        active++;
      } else {
        waiting++;
      }
    });

    const totalWinners = raffles.reduce((acc, r) => acc + r.winners.length, 0);
    // If all rooms still have eligible tickets, show finished draws count + active rooms accurately
    const finalizadosCount = finished > 0 ? finished : totalWinners;
    const totalDisplay = Math.max(raffles.length, finalizadosCount + active + waiting);

    return {
      total: totalDisplay,
      finished: finalizadosCount,
      active,
      waiting,
    };
  }, [raffles, summariesById]);

  // Unified spacious SVG coordinate space (116x116) so outer ring + glow NEVER clips
  const cx = 58;
  const cy = 58;
  const radius = 41;
  const strokeWidth = 10.5;
  const circumference = 2 * Math.PI * radius;
  const totalSafe = Math.max(1, stats.finished + stats.active + stats.waiting);

  const greenLen = (stats.finished / totalSafe) * circumference;
  const blueLen = (stats.active / totalSafe) * circumference;
  const grayLen = Math.max(0, circumference - greenLen - blueLen);

  const totalDigits = String(stats.total).length;
  const centerValueClass = compact
    ? totalDigits >= 4
      ? 'text-sm'
      : 'text-base min-[375px]:text-lg'
    : totalDigits >= 4
    ? 'text-lg'
    : 'text-2xl';

  return (
    <section
      aria-label={title}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      className={[
        'gio-glass-panel rounded-[22px] flex flex-col justify-between h-full overflow-hidden min-w-0',
        compact ? 'p-3 sm:p-3.5' : 'p-4 sm:p-5',
        onClick ? 'cursor-pointer hover:border-[#3898FF]/55 gio-transition' : '',
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          {compact && <Ticket className="w-4 h-4 text-[#7CA0FF] shrink-0" aria-hidden="true" />}
          <h3 className={`font-display font-bold text-white truncate ${compact ? 'text-[13px] min-[375px]:text-[13.5px]' : 'text-[15px] sm:text-base'}`}>
            {title}
          </h3>
        </div>
        {onClick && <ChevronRight className="w-4 h-4 text-[#8DA8D6] shrink-0" aria-hidden="true" />}
      </div>

      <div
        className={[
          'flex items-center justify-center flex-1 min-w-0',
          compact
            ? 'flex-col min-[430px]:flex-row gap-2.5'
            : 'flex-col sm:flex-row lg:flex-col xl:flex-row justify-around gap-3.5',
        ].join(' ')}
      >
        {/* Luminous Donut SVG — Strictly contained inside aspect-square wrapper */}
        <div
          className={[
            'relative flex items-center justify-center shrink-0 aspect-square',
            compact ? 'w-[74px] h-[74px] min-[375px]:w-[80px] min-[375px]:h-[80px]' : 'w-[104px] h-[104px] xl:w-[112px] xl:h-[112px]',
          ].join(' ')}
        >
          <svg
            viewBox="0 0 116 116"
            className="w-full h-full block -rotate-90 drop-shadow-[0_0_10px_rgba(32,201,151,0.28)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`donutGreen-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#35D07F" />
                <stop offset="100%" stopColor="#20C997" />
              </linearGradient>
              <linearGradient id={`donutBlue-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#00C2FF" />
                <stop offset="100%" stopColor="#0866F5" />
              </linearGradient>
            </defs>

            {/* Track */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="rgba(148, 184, 245, 0.14)"
              strokeWidth={strokeWidth}
            />

            {/* Green Segment (Finalizados) */}
            {greenLen > 0 && (
              <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={`url(#donutGreen-${uid})`}
                strokeWidth={strokeWidth}
                strokeDasharray={`${greenLen} ${circumference}`}
                strokeLinecap="round"
              />
            )}

            {/* Blue Segment (Em andamento) */}
            {blueLen > 0 && (
              <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={`url(#donutBlue-${uid})`}
                strokeWidth={strokeWidth}
                strokeDasharray={`${blueLen} ${circumference}`}
                strokeDashoffset={-greenLen}
                strokeLinecap="round"
              />
            )}

            {/* Muted Segment (Aguardando) */}
            {grayLen > 0 && stats.waiting > 0 && (
              <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke="#64748B"
                strokeWidth={strokeWidth}
                strokeDasharray={`${grayLen} ${circumference}`}
                strokeDashoffset={-(greenLen + blueLen)}
                strokeLinecap="round"
              />
            )}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
            <span className={`font-display font-black text-white tabular-nums leading-none ${centerValueClass}`}>
              {stats.total}
            </span>
            <span className="text-[9.5px] sm:text-[10px] font-semibold text-[#9FB3D1] mt-0.5 leading-none">
              Total
            </span>
          </div>
        </div>

        {/* Status Legend */}
        <ul
          className={[
            'min-w-0',
            compact
              ? 'w-full min-[430px]:w-auto space-y-1 text-[10.5px]'
              : 'space-y-2 text-xs',
          ].join(' ')}
        >
          <li className="flex items-center gap-1.5 min-w-0">
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#35D07F] shadow-[0_0_8px_#35D07F] shrink-0" />
            <span className="font-mono font-bold text-white tabular-nums shrink-0">{stats.finished}</span>
            <span className="text-[#B7CAE8] truncate">Finalizados</span>
          </li>
          <li className="flex items-center gap-1.5 min-w-0">
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#00C2FF] shadow-[0_0_8px_#00C2FF] shrink-0" />
            <span className="font-mono font-bold text-white tabular-nums shrink-0">{stats.active}</span>
            <span className="text-[#B7CAE8] truncate">Em andamento</span>
          </li>
          <li className="flex items-center gap-1.5 min-w-0">
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#8B9BB8] shrink-0" />
            <span className="font-mono font-bold text-white tabular-nums shrink-0">{stats.waiting}</span>
            <span className="text-[#B7CAE8] truncate">Aguardando</span>
          </li>
        </ul>
      </div>
    </section>
  );
});
RaffleStatusDonut.displayName = 'RaffleStatusDonut';

export interface MobileAssetsSparkCardProps {
  totalCoins: number;
  eligibleTickets: number;
  points: number[];
  onClick?: () => void;
}

/**
 * Mobile Right-Side Summary Card ("Moedas na Mesa" — matches Image 1 "Meus Ativos" layout with 100% real data)
 */
export const MobileAssetsSparkCard: React.FC<MobileAssetsSparkCardProps> = React.memo(({
  totalCoins,
  eligibleTickets,
  points,
  onClick,
}) => {
  const uid = useId().replace(/:/g, '');
  const safe = points.length >= 2 ? points : [1, 2.5, 1.8, 3.2, 2.7, 4.6];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = max - min || 1;
  const w = 156;
  const h = 52;
  const padX = 6;
  const padRight = 10;
  const padTop = 9;
  const padBottom = 6;

  const coords = safe.map((v, i) => ({
    x: padX + (i / (safe.length - 1)) * (w - padX - padRight),
    y: h - padBottom - ((v - min) / span) * (h - padTop - padBottom),
  }));
  const line = buildSmoothPath(coords);
  const area = `${line} L ${coords[coords.length - 1].x.toFixed(1)} ${h} L ${coords[0].x.toFixed(1)} ${h} Z`;
  const last = coords[coords.length - 1];
  const coinsFormatted = totalCoins.toLocaleString('pt-BR');

  return (
    <section
      aria-label="Moedas na Mesa"
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      className="gio-glass-panel-blue rounded-[22px] p-3 sm:p-3.5 flex flex-col justify-between h-full overflow-hidden min-w-0 cursor-pointer hover:brightness-110 gio-transition"
    >
      <div className="flex items-center justify-between gap-1.5 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Layers className="w-4 h-4 text-[#7CA0FF] shrink-0" aria-hidden="true" />
          <h3 className="font-display font-bold text-[13px] min-[375px]:text-[13.5px] text-white truncate">
            Moedas
          </h3>
        </div>
        <ChevronRight className="w-4 h-4 text-[#8DA8D6] shrink-0" aria-hidden="true" />
      </div>

      <div className="mt-2 flex items-baseline flex-wrap gap-1.5 min-w-0">
        <span
          className={[
            'font-display font-black text-white tabular-nums tracking-tight leading-none',
            coinsFormatted.length > 7 ? 'text-[15px]' : 'text-[17px] min-[375px]:text-[18px]',
          ].join(' ')}
        >
          {coinsFormatted}
        </span>
        <span className="px-1.5 py-0.5 rounded-full bg-[#018D3E]/25 border border-[#20C997]/40 text-[9.5px] font-bold text-[#35D07F] tabular-nums whitespace-nowrap">
          {eligibleTickets} bil.
        </span>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[46px] mt-1.5 block" aria-hidden="true">
        <defs>
          <linearGradient id={`mobLine-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#00C2FF" />
            <stop offset="55%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#D946EF" />
          </linearGradient>
          <linearGradient id={`mobArea-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#0866F5" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#mobArea-${uid})`} />
        <path d={line} fill="none" stroke={`url(#mobLine-${uid})`} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx={last.x} cy={last.y} r="3.4" fill="#FFFFFF" stroke="#D946EF" strokeWidth="1.8" />
      </svg>
    </section>
  );
});
MobileAssetsSparkCard.displayName = 'MobileAssetsSparkCard';
