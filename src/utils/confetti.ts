import confetti from 'canvas-confetti';

const activeConfettiTimers = new Set<ReturnType<typeof setTimeout>>();

function isReducedMotionPreferred(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function scheduleConfettiWave(delayMs: number, fn: () => void) {
  const timer = setTimeout(() => {
    activeConfettiTimers.delete(timer);
    fn();
  }, delayMs);
  activeConfettiTimers.add(timer);
}

/**
 * Cancels all scheduled confetti waves and clears any active canvas-confetti particles.
 */
export function stopWinnerConfetti() {
  for (const timer of activeConfettiTimers) {
    clearTimeout(timer);
  }
  activeConfettiTimers.clear();

  if (typeof window !== 'undefined' && typeof confetti?.reset === 'function') {
    confetti.reset();
  }
}

const GIO_CELEBRATION_COLORS = [
  '#0131CD', // Azul oficial GIO
  '#0866F5', // Azul elétrico
  '#38BDF8', // Ciano luminoso
  '#2CE07A', // Verde vitória
  '#F5B942', // Dourado destaque
  '#FFFFFF', // Branco puro
];

const GIO_GOLD_ACCENT_COLORS = ['#F5B942', '#FDE047', '#38BDF8', '#FFFFFF', '#0866F5'];

/**
 * Triggers a multi-wave confetti spectacle (center burst + twin side cannons + top star shower)
 * calibrated to GIO DA SORTE's dark sapphire & gold palette.
 */
export function fireWinnerConfetti() {
  if (typeof window === 'undefined') return;
  if (isReducedMotionPreferred()) return;

  stopWinnerConfetti();

  const fire = (opts: confetti.Options) => {
    const confettiFn = (confetti as any).default || confetti;
    if (typeof confettiFn === 'function') {
      confettiFn({
        zIndex: 999999,
        disableForReducedMotion: true,
        ...opts,
      });
    }
  };

  // Wave 1 (t = 0ms): High central firework burst above the winner card
  fire({
    particleCount: 100,
    spread: 70,
    startVelocity: 54,
    origin: { x: 0.5, y: 0.34 },
    colors: GIO_CELEBRATION_COLORS,
    shapes: ['square', 'circle'],
    scalar: 1.05,
  });

  fire({
    particleCount: 120,
    spread: 125,
    startVelocity: 46,
    decay: 0.91,
    origin: { x: 0.5, y: 0.38 },
    colors: GIO_CELEBRATION_COLORS,
    shapes: ['square', 'circle', 'star'],
    scalar: 0.95,
  });

  // Wave 2 (t = 180ms): Twin lower side cannons crossing inward
  scheduleConfettiWave(180, () => {
    fire({
      particleCount: 75,
      angle: 58,
      spread: 64,
      startVelocity: 62,
      origin: { x: 0.06, y: 0.72 },
      colors: GIO_CELEBRATION_COLORS,
      scalar: 1.1,
    });
    fire({
      particleCount: 75,
      angle: 122,
      spread: 64,
      startVelocity: 62,
      origin: { x: 0.94, y: 0.72 },
      colors: GIO_CELEBRATION_COLORS,
      scalar: 1.1,
    });
  });

  // Wave 3 (t = 480ms): Wide gold & cyan second cannon wave
  scheduleConfettiWave(480, () => {
    fire({
      particleCount: 65,
      angle: 66,
      spread: 80,
      startVelocity: 52,
      decay: 0.92,
      origin: { x: 0.14, y: 0.68 },
      colors: GIO_GOLD_ACCENT_COLORS,
      shapes: ['star', 'square', 'circle'],
      scalar: 1.15,
    });
    fire({
      particleCount: 65,
      angle: 114,
      spread: 80,
      startVelocity: 52,
      decay: 0.92,
      origin: { x: 0.86, y: 0.68 },
      colors: GIO_GOLD_ACCENT_COLORS,
      shapes: ['star', 'square', 'circle'],
      scalar: 1.15,
    });
  });

  // Wave 4 (t = 860ms): Overhead celebration rain across viewport
  scheduleConfettiWave(860, () => {
    [0.24, 0.5, 0.76].forEach((xPos) => {
      fire({
        particleCount: 45,
        angle: 270,
        spread: 145,
        startVelocity: 26,
        gravity: 0.82,
        ticks: 260,
        origin: { x: xPos, y: 0.02 },
        colors: GIO_CELEBRATION_COLORS,
        shapes: ['square', 'circle'],
        scalar: 0.95,
      });
    });
  });

  // Wave 5 (t = 1450ms): Final twin golden star fanfare burst
  scheduleConfettiWave(1450, () => {
    fire({
      particleCount: 55,
      angle: 55,
      spread: 68,
      startVelocity: 54,
      decay: 0.93,
      origin: { x: 0.08, y: 0.76 },
      colors: GIO_GOLD_ACCENT_COLORS,
      shapes: ['star', 'circle'],
      scalar: 1.2,
    });
    fire({
      particleCount: 55,
      angle: 125,
      spread: 68,
      startVelocity: 54,
      decay: 0.93,
      origin: { x: 0.92, y: 0.76 },
      colors: GIO_GOLD_ACCENT_COLORS,
      shapes: ['star', 'circle'],
      scalar: 1.2,
    });
  });
}

/**
 * Fires an immediate extra twin-cannon + center confetti burst (e.g. from the "Mais Confetes" button).
 */
export function fireExtraConfettiBurst() {
  if (typeof window === 'undefined') return;
  if (isReducedMotionPreferred()) return;

  const fire = (opts: confetti.Options) => {
    const confettiFn = (confetti as any).default || confetti;
    if (typeof confettiFn === 'function') {
      confettiFn({
        zIndex: 999999,
        disableForReducedMotion: true,
        ...opts,
      });
    }
  };

  fire({
    particleCount: 80,
    spread: 95,
    startVelocity: 50,
    origin: { x: 0.5, y: 0.58 },
    colors: GIO_CELEBRATION_COLORS,
    shapes: ['star', 'square', 'circle'],
    scalar: 1.1,
  });

  fire({
    particleCount: 60,
    angle: 60,
    spread: 65,
    startVelocity: 60,
    origin: { x: 0.08, y: 0.74 },
    colors: GIO_GOLD_ACCENT_COLORS,
    scalar: 1.1,
  });

  fire({
    particleCount: 60,
    angle: 120,
    spread: 65,
    startVelocity: 60,
    origin: { x: 0.92, y: 0.74 },
    colors: GIO_GOLD_ACCENT_COLORS,
    scalar: 1.1,
  });
}
