import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { Play, Sparkles } from 'lucide-react';
import { ComputedRaffle, Winner, RaffleSettings } from '../types';
import { playWheelTick, playWinnerFanfare } from '../utils/audio';
import { fireWinnerConfetti } from '../utils/confetti';
import { secureRandomInt } from '../utils/raffle';
import { triggerHaptic } from '../utils/haptics';

interface FortuneWheelProps {
  computed: ComputedRaffle;
  settings: RaffleSettings;
  isDrawing: boolean;
  onSpinStart: () => void;
  onSpinEnd: (winnerTicket: { number: number; participantId: string; name: string }) => void;
  latestWinner: Winner | null;
}

const SLICE_COLORS = [
  '#f59e0b',
  '#10b981',
  '#6366f1',
  '#ec4899',
  '#06b6d4',
  '#8b5cf6',
  '#f97316',
  '#14b8a6',
  '#e11d48',
  '#3b82f6',
  '#84cc16',
  '#d97706',
];

const CANVAS_SIZE = 440;
const TWO_PI = Math.PI * 2;
const NEEDLE_ANGLE = (3 * Math.PI) / 2;

export const FortuneWheel: React.FC<FortuneWheelProps> = React.memo(({
  computed,
  settings,
  isDrawing,
  onSpinStart,
  onSpinEnd,
  latestWinner,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wheelBufferRef = useRef<HTMLCanvasElement | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const [activeContender, setActiveContender] = useState<string | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const onSpinEndRef = useRef(onSpinEnd);
  onSpinEndRef.current = onSpinEnd;

  // Memoize eligible slices & total tickets so unrelated re-renders do zero work
  const eligibleSlices = useMemo(
    () => computed.allocations.filter((a) => a.assignedTickets > 0),
    [computed.allocations]
  );

  const totalEligibleTickets = useMemo(
    () => eligibleSlices.reduce((acc, a) => acc + a.assignedTickets, 0),
    [eligibleSlices]
  );

  const spinStateRef = useRef<{
    spinning: boolean;
    angle: number;
    targetAngle: number;
    chosenTicket: { number: number; participantId: string; name: string } | null;
    lastTickSlice: number;
    lastContenderUpdateAt: number;
  }>({
    spinning: false,
    angle: 0,
    targetAngle: 0,
    chosenTicket: null,
    lastTickSlice: -1,
    lastContenderUpdateAt: 0,
  });

  // Calculate slice boundaries only when participants/allocations change
  const slicesWithAngles = useMemo(() => {
    let startAngle = 0;
    return eligibleSlices.map((item, idx) => {
      const sliceAngle =
        totalEligibleTickets > 0 ? (item.assignedTickets / totalEligibleTickets) * TWO_PI : 0;
      const midAngle = startAngle + sliceAngle / 2;
      const slice = {
        item,
        startAngle,
        endAngle: startAngle + sliceAngle,
        midAngle,
        color: SLICE_COLORS[idx % SLICE_COLORS.length],
      };
      startAngle += sliceAngle;
      return slice;
    });
  }, [eligibleSlices, totalEligibleTickets]);

  // Pre-render static wheel bitmap (slices, labels, pegs) into an offscreen canvas.
  // Eliminates expensive arc/text/stroke rasterization during the 60fps spin loop.
  useEffect(() => {
    const buffer = wheelBufferRef.current || document.createElement('canvas');
    buffer.width = CANVAS_SIZE;
    buffer.height = CANVAS_SIZE;
    wheelBufferRef.current = buffer;

    const bctx = buffer.getContext('2d');
    if (!bctx) return;

    const center = CANVAS_SIZE / 2;
    const radius = center - 28;

    bctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    bctx.save();
    bctx.translate(center, center);

    if (slicesWithAngles.length === 0) {
      bctx.fillStyle = '#1e293b';
      bctx.beginPath();
      bctx.arc(0, 0, radius, 0, TWO_PI);
      bctx.fill();
    } else {
      for (let i = 0; i < slicesWithAngles.length; i++) {
        const slice = slicesWithAngles[i];
        bctx.beginPath();
        bctx.moveTo(0, 0);
        bctx.arc(0, 0, radius, slice.startAngle, slice.endAngle);
        bctx.closePath();
        bctx.fillStyle = slice.color;
        bctx.fill();

        bctx.strokeStyle = 'rgba(15, 23, 42, 0.4)';
        bctx.lineWidth = 2;
        bctx.stroke();

        const sliceSpan = slice.endAngle - slice.startAngle;
        if (sliceSpan > 0.08) {
          bctx.save();
          bctx.rotate(slice.midAngle);
          bctx.textAlign = 'right';
          bctx.fillStyle = '#0f172a';
          bctx.font = 'bold 13.5px "Outfit", system-ui, sans-serif';

          const maxTextWidth = Math.max(48, radius - 64);
          const displayName =
            slice.item.participant.name.length > 14
              ? `${slice.item.participant.name.slice(0, 12)}…`
              : slice.item.participant.name;

          bctx.fillText(displayName, radius - 18, 4, maxTextWidth);

          if (sliceSpan > 0.18) {
            bctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
            bctx.font = 'bold 11px "JetBrains Mono", monospace';
            bctx.fillText(`${slice.item.winProbability}%`, radius - 18, 19, maxTextWidth);
          }
          bctx.restore();
        }
      }

      // Bake rim pegs into rotating bitmap so per-frame draw is a single drawImage call
      const pegCount = Math.max(12, Math.min(36, slicesWithAngles.length * 2));
      for (let i = 0; i < pegCount; i++) {
        const ang = (i / pegCount) * TWO_PI;
        const px = Math.cos(ang) * (radius - 2);
        const py = Math.sin(ang) * (radius - 2);
        bctx.beginPath();
        bctx.arc(px, py, 3.5, 0, TWO_PI);
        bctx.fillStyle = '#ffffff';
        bctx.fill();
        bctx.strokeStyle = '#0c4a6e';
        bctx.lineWidth = 1;
        bctx.stroke();
      }
    }

    bctx.restore();
  }, [slicesWithAngles]);

  // Ultra-fast single-blit 60fps canvas renderer (zero React state updates per frame)
  const drawWheel = useCallback((rotation: number) => {
    const canvas = canvasRef.current;
    const buffer = wheelBufferRef.current;
    if (!canvas || !buffer) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const center = CANVAS_SIZE / 2;
    const radius = center - 28;

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // 1. Blit pre-rendered wheel bitmap at current rotation
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(rotation);
    ctx.drawImage(buffer, -center, -center);
    ctx.restore();

    // 2. Static Sapphire Outer Ring + Central Hub
    ctx.save();
    ctx.translate(center, center);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TWO_PI);
    ctx.lineWidth = 14;
    const rimGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
    rimGrad.addColorStop(0, '#1d4ed8');
    rimGrad.addColorStop(0.5, '#38bdf8');
    rimGrad.addColorStop(1, '#2563eb');
    ctx.strokeStyle = rimGrad;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, TWO_PI);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, TWO_PI);
    ctx.fillStyle = '#2563eb';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 1);
    ctx.restore();

    // 3. Static Top Fixed Pointer Needle
    ctx.save();
    ctx.translate(center, 6);
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 28);
    ctx.closePath();
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 5, 3, 0, TWO_PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }, []);

  // Redraw static frame when slices update
  useEffect(() => {
    drawWheel(spinStateRef.current.angle);
  }, [slicesWithAngles, drawWheel]);

  // Cancel any active animation frame on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      spinStateRef.current.spinning = false;
    };
  }, []);

  // O(log N) binary search for slice lookup during 60fps spin
  const findSliceAtAngle = useCallback(
    (normalizedAngle: number): number => {
      let low = 0;
      let high = slicesWithAngles.length - 1;
      while (low <= high) {
        const mid = (low + high) >> 1;
        const s = slicesWithAngles[mid];
        if (normalizedAngle < s.startAngle) {
          high = mid - 1;
        } else if (normalizedAngle >= s.endAngle) {
          low = mid + 1;
        } else {
          return mid;
        }
      }
      return -1;
    },
    [slicesWithAngles]
  );

  // Spin execution driven exclusively by requestAnimationFrame (zero per-frame React re-renders)
  const startSpin = useCallback(() => {
    if (spinStateRef.current.spinning || isDrawing) return;
    const pool = computed.eligibleTickets;
    if (pool.length === 0) return;

    onSpinStart();

    const chosenTicket = pool[secureRandomInt(pool.length)];
    const chosenSlice = slicesWithAngles.find(
      (s) => s.item.participant.id === chosenTicket.participantId
    );

    const startAngle = spinStateRef.current.angle;
    const targetMid = chosenSlice ? chosenSlice.midAngle : 0;
    const extraRotations = (7 + secureRandomInt(300) / 100) * TWO_PI;
    const targetAngle =
      startAngle + extraRotations + (NEEDLE_ANGLE - ((startAngle + targetMid) % TWO_PI));

    spinStateRef.current = {
      spinning: true,
      angle: startAngle,
      targetAngle,
      chosenTicket,
      lastTickSlice: -1,
      lastContenderUpdateAt: 0,
    };

    const startTime = performance.now();
    const duration = 4500;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);

      const easeOut = 1 - Math.pow(1 - progress, 3.5);
      const newAngle = startAngle + (targetAngle - startAngle) * easeOut;

      spinStateRef.current.angle = newAngle;
      drawWheel(newAngle);

      const normalizedAngle = (NEEDLE_ANGLE - (newAngle % TWO_PI) + TWO_PI * 2) % TWO_PI;
      const currentSliceIdx = findSliceAtAngle(normalizedAngle);

      if (currentSliceIdx !== -1 && currentSliceIdx !== spinStateRef.current.lastTickSlice) {
        spinStateRef.current.lastTickSlice = currentSliceIdx;
        if (now - spinStateRef.current.lastContenderUpdateAt >= 60 || progress > 0.72) {
          spinStateRef.current.lastContenderUpdateAt = now;
          setActiveContender(slicesWithAngles[currentSliceIdx].item.participant.name);
        }
        if (settingsRef.current.soundEnabled !== false) {
          playWheelTick(Math.max(0.04, 0.15 * (1 - progress)));
        }
      }

      if (progress < 1) {
        rafIdRef.current = requestAnimationFrame(animate);
      } else {
        rafIdRef.current = null;
        spinStateRef.current.spinning = false;
        if (settingsRef.current.soundEnabled !== false) {
          playWinnerFanfare(settingsRef.current.winnerSound);
        }
        triggerHaptic('success');
        fireWinnerConfetti();
        if (spinStateRef.current.chosenTicket) {
          onSpinEndRef.current(spinStateRef.current.chosenTicket);
        }
      }
    };

    rafIdRef.current = requestAnimationFrame(animate);
  }, [isDrawing, computed.eligibleTickets, onSpinStart, slicesWithAngles, drawWheel, findSliceAtAngle]);

  const canSpin = !isDrawing && computed.eligibleTickets.length > 0;

  return (
    <div className="flex flex-col items-center justify-center space-y-4 w-full min-w-0 [contain:layout_style]">
      {/* Current Pointer Name Badge */}
      <div className="min-h-[32px] w-full flex items-center justify-center px-1">
        {isDrawing && activeContender ? (
          <div className="max-w-full px-3.5 py-1 rounded-full bg-[#0866F5]/25 text-[#CFE1FF] font-bold text-xs border border-[#7CA0FF]/55 shadow-[0_0_16px_rgba(8,102,245,0.28)] truncate">
            Passando por: {activeContender}
          </div>
        ) : latestWinner ? (
          <div className="max-w-full px-3.5 py-1 rounded-full bg-[#018D3E]/25 text-[#35D07F] font-bold text-xs border border-[#35D07F]/45 shadow-[0_0_16px_rgba(32,201,151,0.24)] truncate">
            Vencedor: {latestWinner.name} (Bilhete #{latestWinner.number})
          </div>
        ) : (
          <div className="text-xs font-medium text-[#A8B6CE] text-center">
            {eligibleSlices.length} fatias proporcionais às moedas
          </div>
        )}
      </div>

      {/* Canvas Wheel — Single-Blit 60fps GPU Layer */}
      <div className="relative w-full max-w-[356px] mx-auto aspect-square p-2 rounded-full bg-[#050D20]/90 border-2 border-[#7CA0FF]/35 shadow-[0_0_36px_rgba(8,102,245,0.32),0_16px_42px_rgba(2,6,18,0.65)]">
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="w-full h-full block rounded-full cursor-pointer select-none will-change-transform"
          onClick={() => {
            if (canSpin) {
              triggerHaptic('medium');
            }
            startSpin();
          }}
        />
      </div>

      {/* Spin Button — Strictly Official Blue */}
      <button
        type="button"
        disabled={!canSpin}
        onClick={() => {
          triggerHaptic('medium');
          startSpin();
        }}
        className={`w-full max-w-sm min-h-[52px] py-3.5 px-6 rounded-full font-display font-black text-base sm:text-lg flex items-center justify-center gap-2.5 gio-transition active:scale-[0.98] ${
          canSpin
            ? 'gio-btn-luminous text-white cursor-pointer'
            : 'bg-[var(--gio-disabled-bg)] text-[var(--gio-disabled-text)] border border-[var(--gio-disabled-border)] cursor-not-allowed'
        }`}
      >
        {isDrawing ? (
          <>
            <Sparkles className="w-5 h-5 animate-spin text-white" aria-hidden="true" />
            <span>Girando a Roleta...</span>
          </>
        ) : (
          <>
            <Play className="w-5 h-5 fill-white" aria-hidden="true" />
            <span>Girar Roleta da Fortuna</span>
          </>
        )}
      </button>
    </div>
  );
});

FortuneWheel.displayName = 'FortuneWheel';
