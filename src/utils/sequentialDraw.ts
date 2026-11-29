import type {
  DrawMode,
  PrizeTier,
  SequentialRunContext,
  SequentialTransitionState,
} from '../types';

export const DEFAULT_SEQUENTIAL_DELAY_MS = 2500;
export const MIN_SEQUENTIAL_DELAY_MS = 500;
export const MAX_SEQUENTIAL_DELAY_MS = 10000;

export function clampSequentialDelayMs(delayMs?: number): number {
  if (typeof delayMs !== 'number' || !Number.isFinite(delayMs)) {
    return DEFAULT_SEQUENTIAL_DELAY_MS;
  }
  return Math.max(MIN_SEQUENTIAL_DELAY_MS, Math.min(MAX_SEQUENTIAL_DELAY_MS, Math.round(delayMs)));
}

export function formatSequentialDelaySeconds(ms: number): string {
  const seconds = Math.max(0, ms) / 1000;
  return `${seconds.toFixed(1).replace('.', ',')}s`;
}

export interface ResolveSequentialParams {
  drawMode: DrawMode;
  autoSequentialPrizes?: boolean;
  prizes?: PrizeTier[];
  currentPrizeName: string;
  remainingEligibleCount: number;
  sequentialPrizeDelayMs?: number;
  now?: number;
}

/**
 * Resolves the next sequential transition state after a drum draw completes.
 * Returns:
 * - status: 'countdown' when another queued prize is scheduled after the configured delay
 * - status: 'completed' when the last prize in the queue was just drawn
 * - null when sequential drum mode is inactive or no eligible tickets remain for the next prize
 */
export function resolveSequentialNextStep({
  drawMode,
  autoSequentialPrizes,
  prizes = [],
  currentPrizeName,
  remainingEligibleCount,
  sequentialPrizeDelayMs,
  now = Date.now(),
}: ResolveSequentialParams): SequentialTransitionState | null {
  if (drawMode !== 'drum' || !autoSequentialPrizes || prizes.length === 0) {
    return null;
  }

  const delayMs = clampSequentialDelayMs(sequentialPrizeDelayMs);
  const normalizedCurrent = currentPrizeName.trim();
  const currentIdx = prizes.findIndex((p) => p.name.trim() === normalizedCurrent);

  const nextIdx = currentIdx >= 0 ? currentIdx + 1 : 0;

  if (nextIdx < prizes.length) {
    if (remainingEligibleCount <= 0) {
      return null;
    }

    const nextPrize = prizes[nextIdx];
    return {
      status: 'countdown',
      totalPrizes: prizes.length,
      completedStep: currentIdx >= 0 ? currentIdx + 1 : 0,
      nextStep: nextIdx + 1,
      completedPrizeName: normalizedCurrent || 'Prêmio Oficial',
      nextPrizeName: nextPrize.name,
      nextPrizeIndex: nextIdx,
      delayMs,
      remainingMs: delayMs,
      startedAt: now,
      prizes,
    };
  }

  if (currentIdx === prizes.length - 1) {
    return {
      status: 'completed',
      totalPrizes: prizes.length,
      completedStep: prizes.length,
      completedPrizeName: prizes[currentIdx].name,
      delayMs,
      remainingMs: 0,
      startedAt: now,
      prizes,
    };
  }

  return null;
}

/**
 * Returns active step context while a sequential drum draw is spinning.
 */
export function getActiveSequentialContext({
  drawMode,
  autoSequentialPrizes,
  prizes = [],
  currentPrizeName,
  sequentialPrizeDelayMs,
}: Omit<ResolveSequentialParams, 'remainingEligibleCount' | 'now'>): SequentialRunContext | null {
  if (drawMode !== 'drum' || !autoSequentialPrizes || prizes.length === 0) {
    return null;
  }

  const delayMs = clampSequentialDelayMs(sequentialPrizeDelayMs);
  const normalizedCurrent = currentPrizeName.trim();
  const currentIndex = prizes.findIndex((p) => p.name.trim() === normalizedCurrent);
  const nextIdx = currentIndex >= 0 ? currentIndex + 1 : 0;
  const upcomingPrize = nextIdx < prizes.length ? prizes[nextIdx] : undefined;

  return {
    currentStep: currentIndex >= 0 ? currentIndex + 1 : 0,
    totalPrizes: prizes.length,
    currentIndex,
    currentPrizeName: normalizedCurrent || prizes[0].name,
    upcomingPrizeName: upcomingPrize?.name,
    delayMs,
    prizes,
  };
}
