/**
 * Responsive typography sizing helpers for raffle ticket numbers.
 * Ensures single-digit (#6) and multi-digit (#1000000) ticket numbers
 * always fit cleanly inside perforated tickets, circular drums, and badges
 * without clipping or horizontal overflow.
 */

export type TicketDisplayContext =
  | 'stage-desktop'
  | 'stage-mobile'
  | 'drum-circle'
  | 'celebration-ticket'
  | 'presentation'
  | 'obs'
  | 'multi-slot'
  | 'search-badge';

export function getTicketDisplayCharCount(value: number | string, includeHash = false): number {
  const str = String(value ?? '').trim();
  return str.length + (includeHash && !str.startsWith('#') ? 1 : 0);
}

export function getDynamicTicketFontClass(
  value: number | string,
  context: TicketDisplayContext,
  includeHash = false
): string {
  const len = getTicketDisplayCharCount(value, includeHash);

  switch (context) {
    case 'stage-desktop':
      if (len <= 3) return 'text-5xl sm:text-6xl';
      if (len <= 5) return 'text-4xl sm:text-5xl';
      if (len <= 7) return 'text-2xl sm:text-4xl';
      return 'text-xl sm:text-3xl';

    case 'stage-mobile':
      if (len <= 3) return 'text-[34px] min-[375px]:text-4xl';
      if (len <= 5) return 'text-2xl min-[375px]:text-3xl';
      if (len <= 7) return 'text-xl min-[375px]:text-2xl';
      return 'text-base min-[375px]:text-lg';

    case 'drum-circle':
      if (len <= 3) return 'text-4xl sm:text-5xl';
      if (len <= 5) return 'text-3xl sm:text-4xl';
      if (len <= 7) return 'text-xl sm:text-2xl';
      return 'text-base sm:text-xl';

    case 'celebration-ticket':
      if (len <= 3) return 'text-4xl sm:text-5xl';
      if (len <= 5) return 'text-3xl sm:text-4xl';
      if (len <= 7) return 'text-2xl sm:text-3xl';
      return 'text-lg sm:text-2xl';

    case 'presentation':
      if (len <= 3) return 'text-6xl sm:text-8xl md:text-[112px]';
      if (len <= 5) return 'text-5xl sm:text-7xl md:text-[88px]';
      if (len <= 7) return 'text-3xl sm:text-5xl md:text-7xl';
      return 'text-2xl sm:text-4xl md:text-5xl';

    case 'obs':
      if (len <= 3) return 'text-7xl sm:text-8xl';
      if (len <= 5) return 'text-5xl sm:text-7xl';
      if (len <= 7) return 'text-4xl sm:text-5xl';
      return 'text-2xl sm:text-4xl';

    case 'multi-slot':
      if (len <= 4) return 'text-xl sm:text-2xl';
      if (len <= 6) return 'text-base sm:text-xl';
      return 'text-sm sm:text-base';

    case 'search-badge':
      if (len <= 4) return 'text-xl sm:text-2xl';
      if (len <= 6) return 'text-lg sm:text-xl';
      return 'text-sm sm:text-base';
  }
}

export function formatCompactAxisValue(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    const m = value / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    const k = value / 1_000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return String(value);
}
