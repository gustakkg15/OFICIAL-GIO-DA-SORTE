import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isMobileHapticsSupported, triggerHaptic } from './haptics';

describe('Mobile Haptic Feedback Utility', () => {
  const originalNavigator = globalThis.navigator;
  const originalWindow = globalThis.window;

  const mockMobileEnv = (opts: {
    vibrate?: ReturnType<typeof vi.fn>;
    coarsePointer?: boolean;
    reducedMotion?: boolean;
    maxTouchPoints?: number;
  }) => {
    const vibrateMock = opts.vibrate ?? vi.fn(() => true);
    vi.stubGlobal('navigator', {
      vibrate: vibrateMock,
      maxTouchPoints: opts.maxTouchPoints ?? 5,
    });
    vi.stubGlobal('window', {
      matchMedia: vi.fn((query: string) => ({
        matches:
          query === '(prefers-reduced-motion: reduce)'
            ? Boolean(opts.reducedMotion)
            : query === '(pointer: coarse)'
            ? opts.coarsePointer ?? true
            : false,
      })),
    });
    return vibrateMock;
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalNavigator !== undefined) {
      Object.defineProperty(globalThis, 'navigator', { value: originalNavigator, configurable: true });
    }
    if (originalWindow !== undefined) {
      Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true });
    }
  });

  it('triggers navigator.vibrate with preset and custom patterns on mobile touch devices', () => {
    const vibrateMock = mockMobileEnv({ coarsePointer: true, maxTouchPoints: 5 });

    expect(isMobileHapticsSupported()).toBe(true);
    expect(triggerHaptic('light')).toBe(true);
    expect(vibrateMock).toHaveBeenCalledWith(12);

    expect(triggerHaptic('medium')).toBe(true);
    expect(vibrateMock).toHaveBeenCalledWith(24);

    expect(triggerHaptic('success')).toBe(true);
    expect(vibrateMock).toHaveBeenCalledWith([24, 40, 48]);

    expect(triggerHaptic(35)).toBe(true);
    expect(vibrateMock).toHaveBeenCalledWith(35);
  });

  it('does not vibrate on non-touch desktop environments', () => {
    const vibrateMock = mockMobileEnv({ coarsePointer: false, maxTouchPoints: 0 });

    expect(isMobileHapticsSupported()).toBe(false);
    expect(triggerHaptic('medium')).toBe(false);
    expect(vibrateMock).not.toHaveBeenCalled();
  });

  it('respects prefers-reduced-motion accessibility preference', () => {
    const vibrateMock = mockMobileEnv({ coarsePointer: true, reducedMotion: true });

    expect(isMobileHapticsSupported()).toBe(false);
    expect(triggerHaptic('medium')).toBe(false);
    expect(vibrateMock).not.toHaveBeenCalled();
  });

  it('fails gracefully when navigator.vibrate is unavailable or throws', () => {
    vi.stubGlobal('navigator', { maxTouchPoints: 5 });
    vi.stubGlobal('window', {
      matchMedia: vi.fn(() => ({ matches: true })),
    });
    expect(triggerHaptic('medium')).toBe(false);

    const throwingVibrate = vi.fn(() => {
      throw new Error('Blocked');
    });
    mockMobileEnv({ vibrate: throwingVibrate, coarsePointer: true });
    expect(triggerHaptic('medium')).toBe(false);
  });
});
