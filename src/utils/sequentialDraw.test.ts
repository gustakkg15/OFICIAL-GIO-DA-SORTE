import { describe, expect, it } from 'vitest';
import {
  clampSequentialDelayMs,
  formatSequentialDelaySeconds,
  getActiveSequentialContext,
  resolveSequentialNextStep,
} from './sequentialDraw';
import type { PrizeTier } from '../types';

const samplePrizes: PrizeTier[] = [
  { id: 'p1', name: '1º Lugar - Smartphone', rank: 1 },
  { id: 'p2', name: '2º Lugar - Fone Bluetooth', rank: 2 },
  { id: 'p3', name: '3º Lugar - Gift Card R$ 100', rank: 3 },
];

describe('sequentialDraw utilities', () => {
  it('clamps delay values safely within 500ms..10000ms and defaults to 2500ms', () => {
    expect(clampSequentialDelayMs(undefined)).toBe(2500);
    expect(clampSequentialDelayMs(100)).toBe(500);
    expect(clampSequentialDelayMs(4000)).toBe(4000);
    expect(clampSequentialDelayMs(99999)).toBe(10000);
  });

  it('formats delay durations in pt-BR seconds with 1 decimal', () => {
    expect(formatSequentialDelaySeconds(1500)).toBe('1,5s');
    expect(formatSequentialDelaySeconds(2500)).toBe('2,5s');
    expect(formatSequentialDelaySeconds(4000)).toBe('4,0s');
    expect(formatSequentialDelaySeconds(6000)).toBe('6,0s');
    expect(formatSequentialDelaySeconds(0)).toBe('0,0s');
  });

  it('schedules countdown for next prize in drum sequential mode with configured delay', () => {
    const result = resolveSequentialNextStep({
      drawMode: 'drum',
      autoSequentialPrizes: true,
      prizes: samplePrizes,
      currentPrizeName: '1º Lugar - Smartphone',
      remainingEligibleCount: 5,
      sequentialPrizeDelayMs: 4000,
      now: 1000,
    });

    expect(result).not.toBeNull();
    expect(result?.status).toBe('countdown');
    expect(result?.completedStep).toBe(1);
    expect(result?.nextStep).toBe(2);
    expect(result?.nextPrizeName).toBe('2º Lugar - Fone Bluetooth');
    expect(result?.delayMs).toBe(4000);
    expect(result?.remainingMs).toBe(4000);
    expect(result?.startedAt).toBe(1000);
  });

  it('starts from the first queued prize when currentPrize is outside the queue', () => {
    const result = resolveSequentialNextStep({
      drawMode: 'drum',
      autoSequentialPrizes: true,
      prizes: samplePrizes,
      currentPrizeName: 'Prêmio Bônus Inicial',
      remainingEligibleCount: 3,
      sequentialPrizeDelayMs: 1500,
      now: 2000,
    });

    expect(result?.status).toBe('countdown');
    expect(result?.completedStep).toBe(0);
    expect(result?.nextStep).toBe(1);
    expect(result?.nextPrizeName).toBe('1º Lugar - Smartphone');
    expect(result?.delayMs).toBe(1500);
  });

  it('returns completed status when the last queued prize finishes', () => {
    const result = resolveSequentialNextStep({
      drawMode: 'drum',
      autoSequentialPrizes: true,
      prizes: samplePrizes,
      currentPrizeName: '3º Lugar - Gift Card R$ 100',
      remainingEligibleCount: 5,
      sequentialPrizeDelayMs: 2500,
    });

    expect(result?.status).toBe('completed');
    expect(result?.completedStep).toBe(3);
    expect(result?.totalPrizes).toBe(3);
    expect(result?.nextPrizeName).toBeUndefined();
  });

  it('returns null when no eligible tickets remain or mode is not drum', () => {
    expect(
      resolveSequentialNextStep({
        drawMode: 'drum',
        autoSequentialPrizes: true,
        prizes: samplePrizes,
        currentPrizeName: '1º Lugar - Smartphone',
        remainingEligibleCount: 0,
        sequentialPrizeDelayMs: 2500,
      })
    ).toBeNull();

    expect(
      resolveSequentialNextStep({
        drawMode: 'wheel',
        autoSequentialPrizes: true,
        prizes: samplePrizes,
        currentPrizeName: '1º Lugar - Smartphone',
        remainingEligibleCount: 10,
        sequentialPrizeDelayMs: 2500,
      })
    ).toBeNull();
  });

  it('builds active spinning context with upcoming prize preview', () => {
    const ctx = getActiveSequentialContext({
      drawMode: 'drum',
      autoSequentialPrizes: true,
      prizes: samplePrizes,
      currentPrizeName: '2º Lugar - Fone Bluetooth',
      sequentialPrizeDelayMs: 6000,
    });

    expect(ctx).not.toBeNull();
    expect(ctx?.currentStep).toBe(2);
    expect(ctx?.totalPrizes).toBe(3);
    expect(ctx?.upcomingPrizeName).toBe('3º Lugar - Gift Card R$ 100');
    expect(ctx?.delayMs).toBe(6000);
  });
});
