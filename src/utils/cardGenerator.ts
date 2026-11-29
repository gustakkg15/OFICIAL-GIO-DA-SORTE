import { Winner, Participant, RaffleSettings } from '../types';

export type VictoryCardThemeId =
  | 'royal'
  | 'gold'
  | 'emerald'
  | 'ruby'
  | 'amethyst'
  | 'platinum'
  | 'sapphire'
  | 'midnight';

export type VictoryCardTemplateId = 'gala' | 'ticket' | 'editorial';
export type VictoryCardAspectRatio = '16:9' | '1:1' | '9:16';
export type VictoryCardConfettiStyle = 'festive' | 'minimal' | 'none';
export type VictoryCardPrizeFontId = 'outfit' | 'playfair' | 'oswald' | 'cinzel' | 'mono';

export interface PrizeFontOption {
  id: VictoryCardPrizeFontId;
  label: string;
  styleDesc: string;
  fontFamily: string;
  weight: string;
}

export const PRIZE_FONT_OPTIONS: PrizeFontOption[] = [
  { id: 'outfit', label: 'Outfit', styleDesc: 'Moderna', fontFamily: '"Outfit", sans-serif', weight: '800' },
  { id: 'playfair', label: 'Playfair Display', styleDesc: 'Editorial', fontFamily: '"Playfair Display", Georgia, serif', weight: '800' },
  { id: 'oswald', label: 'Oswald', styleDesc: 'Impacto', fontFamily: '"Oswald", sans-serif', weight: '700' },
  { id: 'cinzel', label: 'Cinzel', styleDesc: 'Gala', fontFamily: '"Cinzel", Georgia, serif', weight: '800' },
  { id: 'mono', label: 'JetBrains Mono', styleDesc: 'Digital', fontFamily: '"JetBrains Mono", monospace', weight: '700' },
];

export interface VictoryCardCustomization {
  template?: VictoryCardTemplateId;
  title?: string;
  subtitle?: string;
  badgeLabel?: string;
  winnerName?: string;
  ticketNumber?: number | string;
  prize?: string;
  prizeFont?: VictoryCardPrizeFontId;
  customMessage?: string;
  organizerSignature?: string;
  theme?: VictoryCardThemeId;
  customAccent?: string;
  customBgStart?: string;
  customBgMid?: string;
  customBgEnd?: string;
  aspectRatio?: VictoryCardAspectRatio;
  confettiStyle?: VictoryCardConfettiStyle;
  showHash?: boolean;
  showDate?: boolean;
  showStats?: boolean;
  showSeal?: boolean;
  showPrizeImage?: boolean;
  customImage?: string | null;
}

export interface ThemePalette {
  id: string;
  label: string;
  swatch: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  surface: string;
  surfaceSoft: string;
  glow1: string;
  glow2: string;
  border: string;
  borderSoft: string;
  accent: string;
  accentBright: string;
  accentText: string;
  ticketStart: string;
  ticketMid: string;
  ticketEnd: string;
  confettiColors: string[];
}

export const CARD_THEMES: Record<string, ThemePalette> = {
  royal: {
    id: 'royal',
    label: 'Royal GIO',
    swatch: '#0131CD',
    bgStart: '#030714',
    bgMid: '#0A1533',
    bgEnd: '#040711',
    surface: '#0D1733',
    surfaceSoft: 'rgba(13, 23, 51, 0.78)',
    glow1: 'rgba(1, 49, 205, 0.42)',
    glow2: 'rgba(56, 189, 248, 0.16)',
    border: '#2D60FF',
    borderSoft: 'rgba(124, 160, 255, 0.32)',
    accent: '#4F83FF',
    accentBright: '#93B4FF',
    accentText: '#DBEAFE',
    ticketStart: '#012499',
    ticketMid: '#0131CD',
    ticketEnd: '#1D4ED8',
    confettiColors: ['#4F83FF', '#93B4FF', '#FBBF24', '#38BDF8', '#FFFFFF'],
  },
  gold: {
    id: 'gold',
    label: 'Ouro Gala',
    swatch: '#F59E0B',
    bgStart: '#0B0906',
    bgMid: '#1C160B',
    bgEnd: '#070604',
    surface: '#1A140C',
    surfaceSoft: 'rgba(26, 20, 12, 0.8)',
    glow1: 'rgba(245, 158, 11, 0.35)',
    glow2: 'rgba(251, 191, 36, 0.14)',
    border: '#D97706',
    borderSoft: 'rgba(251, 191, 36, 0.34)',
    accent: '#F59E0B',
    accentBright: '#FDE68A',
    accentText: '#FEF3C7',
    ticketStart: '#92400E',
    ticketMid: '#D97706',
    ticketEnd: '#B45309',
    confettiColors: ['#FBBF24', '#FDE68A', '#F59E0B', '#FFFBEB', '#D97706'],
  },
  emerald: {
    id: 'emerald',
    label: 'Esmeralda',
    swatch: '#018D3E',
    bgStart: '#02120C',
    bgMid: '#05291B',
    bgEnd: '#020B08',
    surface: '#072419',
    surfaceSoft: 'rgba(7, 36, 25, 0.8)',
    glow1: 'rgba(1, 141, 62, 0.42)',
    glow2: 'rgba(44, 224, 122, 0.16)',
    border: '#059669',
    borderSoft: 'rgba(52, 211, 153, 0.34)',
    accent: '#10B981',
    accentBright: '#6EE7B7',
    accentText: '#D1FAE5',
    ticketStart: '#065F46',
    ticketMid: '#018D3E',
    ticketEnd: '#059669',
    confettiColors: ['#34D399', '#6EE7B7', '#FBBF24', '#10B981', '#FFFFFF'],
  },
  ruby: {
    id: 'ruby',
    label: 'Rubi Imperial',
    swatch: '#E11D48',
    bgStart: '#140408',
    bgMid: '#2B0913',
    bgEnd: '#0C0205',
    surface: '#240A12',
    surfaceSoft: 'rgba(36, 10, 18, 0.8)',
    glow1: 'rgba(225, 29, 72, 0.38)',
    glow2: 'rgba(251, 113, 133, 0.16)',
    border: '#E11D48',
    borderSoft: 'rgba(253, 164, 175, 0.34)',
    accent: '#FB7185',
    accentBright: '#FECDD3',
    accentText: '#FFF1F2',
    ticketStart: '#881337',
    ticketMid: '#E11D48',
    ticketEnd: '#BE123C',
    confettiColors: ['#FB7185', '#FDA4AF', '#FBBF24', '#F43F5E', '#FFFFFF'],
  },
  amethyst: {
    id: 'amethyst',
    label: 'Ametista',
    swatch: '#7C3AED',
    bgStart: '#090614',
    bgMid: '#180E33',
    bgEnd: '#06040D',
    surface: '#160E2B',
    surfaceSoft: 'rgba(22, 14, 43, 0.8)',
    glow1: 'rgba(124, 58, 237, 0.38)',
    glow2: 'rgba(192, 132, 252, 0.16)',
    border: '#7C3AED',
    borderSoft: 'rgba(196, 181, 253, 0.34)',
    accent: '#A78BFA',
    accentBright: '#DDD6FE',
    accentText: '#F5F3FF',
    ticketStart: '#4C1D95',
    ticketMid: '#7C3AED',
    ticketEnd: '#6D28D9',
    confettiColors: ['#A78BFA', '#C4B5FD', '#FBBF24', '#818CF8', '#FFFFFF'],
  },
  platinum: {
    id: 'platinum',
    label: 'Obsidiana',
    swatch: '#CBD5E1',
    bgStart: '#07090E',
    bgMid: '#131722',
    bgEnd: '#05060A',
    surface: '#111621',
    surfaceSoft: 'rgba(17, 22, 33, 0.82)',
    glow1: 'rgba(226, 232, 240, 0.18)',
    glow2: 'rgba(148, 163, 184, 0.10)',
    border: '#94A3B8',
    borderSoft: 'rgba(226, 232, 240, 0.28)',
    accent: '#CBD5E1',
    accentBright: '#F8FAFC',
    accentText: '#F1F5F9',
    ticketStart: '#1E293B',
    ticketMid: '#334155',
    ticketEnd: '#1E293B',
    confettiColors: ['#F8FAFC', '#CBD5E1', '#94A3B8', '#FBBF24', '#E2E8F0'],
  },
};

export const CARD_DIMENSIONS: Record<VictoryCardAspectRatio, { width: number; height: number; label: string }> = {
  '16:9': { width: 1280, height: 720, label: '1280×720' },
  '1:1': { width: 1080, height: 1080, label: '1080×1080' },
  '9:16': { width: 1080, height: 1920, label: '1080×1920' },
};

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(79, 131, 255, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function mixHex(hex: string, targetHex: string, ratio: number): string {
  const parse = (h: string) => {
    const clean = h.replace('#', '').trim();
    const full =
      clean.length === 3
        ? clean
            .split('')
            .map((c) => c + c)
            .join('')
        : clean;
    if (!/^[0-9a-fA-F]{6}$/.test(full)) return [79, 131, 255];
    return [
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16),
    ];
  };
  const [r1, g1, b1] = parse(hex);
  const [r2, g2, b2] = parse(targetHex);
  const r = Math.round(r1 + (r2 - r1) * ratio);
  const g = Math.round(g1 + (g2 - g1) * ratio);
  const b = Math.round(b1 + (b2 - b1) * ratio);
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
}

function isValidHexColor(val?: string): val is string {
  return Boolean(val && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(val.trim()));
}

function resolveTheme(
  themeId?: VictoryCardThemeId,
  customAccent?: string,
  customBgStart?: string,
  customBgMid?: string,
  customBgEnd?: string
): ThemePalette {
  const normalizedId =
    themeId === 'sapphire' ? 'royal' : themeId === 'midnight' ? 'amethyst' : themeId || 'royal';
  const base = CARD_THEMES[normalizedId] || CARD_THEMES.royal;

  let resolved: ThemePalette = { ...base };

  if (isValidHexColor(customAccent)) {
    const accent = customAccent.trim();
    const bright = mixHex(accent, '#FFFFFF', 0.48);
    const deep = mixHex(accent, '#040711', 0.35);
    resolved = {
      ...resolved,
      glow1: hexToRgba(accent, 0.38),
      glow2: hexToRgba(bright, 0.16),
      border: accent,
      borderSoft: hexToRgba(bright, 0.36),
      accent,
      accentBright: bright,
      accentText: mixHex(accent, '#FFFFFF', 0.82),
      ticketStart: deep,
      ticketMid: accent,
      ticketEnd: mixHex(accent, '#000000', 0.2),
      confettiColors: [accent, bright, '#FBBF24', '#FFFFFF', mixHex(accent, '#FFFFFF', 0.25)],
    };
  }

  const hasStart = isValidHexColor(customBgStart);
  const hasMid = isValidHexColor(customBgMid);
  const hasEnd = isValidHexColor(customBgEnd);

  if (hasStart || hasMid || hasEnd) {
    const bgStart = hasStart ? customBgStart!.trim() : resolved.bgStart;
    const bgEnd = hasEnd ? customBgEnd!.trim() : resolved.bgEnd;
    const bgMid = hasMid ? customBgMid!.trim() : mixHex(bgStart, bgEnd, 0.5);
    resolved = {
      ...resolved,
      bgStart,
      bgMid,
      bgEnd,
    };
  }

  return resolved;
}

function loadImageSafe(src?: string | null): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function seededRandom(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxSize: number,
  minSize: number,
  weight: string,
  family: string
): number {
  let size = maxSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) {
      return size;
    }
    size -= 2;
  }
  return minSize;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        // Fill remaining words into last line and truncate cleanly if needed
        break;
      }
    }
  }
  if (current) {
    lines.push(current);
  }

  // Ensure truncation with ellipsis if still wider than maxWidth
  return lines.slice(0, maxLines).map((line) => {
    if (ctx.measureText(line).width <= maxWidth) return line;
    let trimmed = line;
    while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    return `${trimmed}…`;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  borderColor: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

  // Subtle bottom sheen scrim
  const scrim = ctx.createLinearGradient(x, y, x, y + h);
  scrim.addColorStop(0, 'rgba(255,255,255,0.06)');
  scrim.addColorStop(0.65, 'rgba(0,0,0,0)');
  scrim.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = scrim;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // Outer crisp metallic frame
  ctx.save();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.stroke();

  // Inner subtle highlight stroke
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, w - 4, h - 4, Math.max(0, radius - 2));
  ctx.stroke();
  ctx.restore();
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: ThemePalette,
  template: VictoryCardTemplateId
) {
  const cx = w / 2;
  const cy = h / 2;

  // Base deep rich gradient
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, theme.bgStart);
  bgGrad.addColorStop(0.5, theme.bgMid);
  bgGrad.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Architectural micro-dot matrix texture
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  const step = 34;
  for (let gx = step; gx < w; gx += step) {
    for (let gy = step; gy < h; gy += step) {
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  }
  ctx.restore();

  // Primary atmospheric spotlight glow
  const glowCenterX = template === 'editorial' && w > h ? w * 0.28 : cx;
  const glowCenterY = template === 'gala' ? h * 0.36 : cy * 0.85;
  const rad1 = ctx.createRadialGradient(
    glowCenterX,
    glowCenterY,
    20,
    glowCenterX,
    glowCenterY,
    Math.max(w, h) * 0.62
  );
  rad1.addColorStop(0, theme.glow1);
  rad1.addColorStop(0.55, theme.glow2);
  rad1.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rad1;
  ctx.fillRect(0, 0, w, h);

  // Subtle corner counter-glow
  const rad2 = ctx.createRadialGradient(w * 0.88, h * 0.88, 10, w * 0.88, h * 0.88, Math.max(w, h) * 0.42);
  rad2.addColorStop(0, theme.glow2);
  rad2.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rad2;
  ctx.fillRect(0, 0, w, h);

  // Subtle sunburst architectural rays for gala/editorial
  if (template === 'gala') {
    ctx.save();
    ctx.translate(cx, h * 0.32);
    const rayCount = 24;
    for (let i = 0; i < rayCount; i++) {
      const angle = (i / rayCount) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, Math.max(w, h) * 0.65, angle, angle + (Math.PI * 2) / (rayCount * 2.6));
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.014)';
      ctx.fill();
    }
    ctx.restore();
  } else if (template === 'editorial') {
    // Diagonal editorial light beam
    ctx.save();
    const beam = ctx.createLinearGradient(0, 0, w * 0.7, h);
    beam.addColorStop(0, 'rgba(255,255,255,0.035)');
    beam.addColorStop(0.5, 'rgba(255,255,255,0.01)');
    beam.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(w * 0.15, 0);
    ctx.lineTo(w * 0.58, 0);
    ctx.lineTo(w * 0.26, h);
    ctx.lineTo(-w * 0.12, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawConfettiAtmosphere(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: ThemePalette,
  style: VictoryCardConfettiStyle
) {
  if (style === 'none') return;

  const rand = seededRandom(20261118);

  if (style === 'minimal') {
    const count = 34;
    for (let i = 0; i < count; i++) {
      const x = rand() * w;
      const y = rand() * h;
      // Keep center text corridor quieter
      const distCenter = Math.hypot((x - w / 2) / (w * 0.4), (y - h / 2) / (h * 0.35));
      if (distCenter < 0.75) continue;
      const r = 1.2 + rand() * 2.2;
      ctx.save();
      ctx.globalAlpha = 0.25 + rand() * 0.45;
      ctx.fillStyle = i % 2 === 0 ? theme.accentBright : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  // Festive: geometric foil ribbons + 4-point star glints framed around edges & top
  const pieceCount = h > w ? 95 : 70;
  for (let i = 0; i < pieceCount; i++) {
    const x = rand() * w;
    const y = rand() * h;
    // Leave safe readability window in center
    const normX = Math.abs(x - w / 2) / (w / 2);
    const normY = Math.abs(y - h * 0.5) / (h / 2);
    if (normX < 0.54 && normY < 0.42) continue;

    const color = theme.confettiColors[Math.floor(rand() * theme.confettiColors.length)];
    const kind = rand();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.globalAlpha = 0.38 + rand() * 0.48;
    ctx.fillStyle = color;

    if (kind < 0.58) {
      // Foil ribbon strip
      const rw = 10 + rand() * 14;
      const rh = 3.5 + rand() * 4;
      ctx.beginPath();
      ctx.roundRect(-rw / 2, -rh / 2, rw, rh, 2);
      ctx.fill();
    } else if (kind < 0.82) {
      // Diamond metallic flake
      const s = 4 + rand() * 5;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.7, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.7, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      // 4-point crisp star glint
      const s = 5 + rand() * 7;
      ctx.beginPath();
      for (let p = 0; p < 8; p++) {
        const rad = p % 2 === 0 ? s : s * 0.28;
        const ang = (p * Math.PI) / 4;
        if (p === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawArchitecturalFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: ThemePalette,
  margin: number
) {
  const inner = margin + 12;

  ctx.save();
  // Outer hairline frame
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(margin, margin, w - margin * 2, h - margin * 2, 20);
  ctx.stroke();

  // Inner refined frame
  ctx.strokeStyle = theme.borderSoft;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(inner, inner, w - inner * 2, h - inner * 2, 14);
  ctx.stroke();

  // Art-deco geometric L-brackets at corners
  const bracketLen = 28;
  const inset = margin + 22;
  ctx.strokeStyle = theme.accentBright;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';

  const drawCorner = (x: number, y: number, dx: number, dy: number) => {
    ctx.beginPath();
    ctx.moveTo(x + dx * bracketLen, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * bracketLen);
    ctx.stroke();

    // Accent jewel dot
    ctx.fillStyle = theme.accentBright;
    ctx.beginPath();
    ctx.arc(x + dx * 8, y + dy * 8, 2.5, 0, Math.PI * 2);
    ctx.fill();
  };

  drawCorner(inset, inset, 1, 1);
  drawCorner(w - inset, inset, -1, 1);
  drawCorner(inset, h - inset, 1, -1);
  drawCorner(w - inset, h - inset, -1, -1);
  ctx.restore();
}

function drawTrophyEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  theme: ThemePalette,
  scale = 1
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Outer radial halo
  const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 44);
  halo.addColorStop(0, hexToRgba(theme.accent, 0.35));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fill();

  // Medallion base circle
  const medGrad = ctx.createLinearGradient(-26, -26, 26, 26);
  medGrad.addColorStop(0, theme.surface);
  medGrad.addColorStop(1, theme.bgStart);
  ctx.fillStyle = medGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();

  // Double ring
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = hexToRgba(theme.accentBright, 0.45);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, Math.PI * 2);
  ctx.stroke();

  // Vector Trophy Cup icon
  ctx.fillStyle = theme.accentBright;
  ctx.strokeStyle = theme.accentBright;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Cup bowl
  ctx.beginPath();
  ctx.moveTo(-9, -10);
  ctx.lineTo(9, -10);
  ctx.lineTo(7, 1);
  ctx.quadraticCurveTo(0, 7, -7, 1);
  ctx.closePath();
  ctx.fill();

  // Handles
  ctx.beginPath();
  ctx.moveTo(-9, -8);
  ctx.quadraticCurveTo(-15, -7, -14, -2);
  ctx.quadraticCurveTo(-13, 2, -7.5, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(9, -8);
  ctx.quadraticCurveTo(15, -7, 14, -2);
  ctx.quadraticCurveTo(13, 2, 7.5, 0);
  ctx.stroke();

  // Stem & Base
  ctx.fillRect(-2, 4, 4, 6);
  ctx.beginPath();
  ctx.roundRect(-8, 9.5, 16, 3.2, 1.5);
  ctx.fill();

  ctx.restore();
}

function drawVerifiedSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  theme: ThemePalette
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Scalloped starburst seal perimeter
  const spikes = 20;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.88;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const sealGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
  sealGrad.addColorStop(0, theme.ticketStart);
  sealGrad.addColorStop(0.5, theme.ticketMid);
  sealGrad.addColorStop(1, theme.ticketEnd);
  ctx.fillStyle = sealGrad;
  ctx.fill();
  ctx.strokeStyle = theme.accentBright;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Inner circle
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Crisp Checkmark inside seal
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = radius * 0.11;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-radius * 0.25, -radius * 0.02);
  ctx.lineTo(-radius * 0.05, radius * 0.18);
  ctx.lineTo(radius * 0.28, -radius * 0.22);
  ctx.stroke();

  // Small caption below seal
  ctx.fillStyle = theme.accentBright;
  ctx.font = `700 ${Math.max(9, Math.round(radius * 0.23))}px "Outfit", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('VERIFICADO', 0, radius + 7);

  ctx.restore();
}

function drawDivider(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  width: number,
  theme: ThemePalette
) {
  ctx.save();
  const grad = ctx.createLinearGradient(cx - width / 2, y, cx + width / 2, y);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.25, theme.borderSoft);
  grad.addColorStop(0.5, theme.accentBright);
  grad.addColorStop(0.75, theme.borderSoft);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - width / 2, y);
  ctx.lineTo(cx + width / 2, y);
  ctx.stroke();

  // Center diamond ornament
  ctx.fillStyle = theme.accentBright;
  ctx.beginPath();
  ctx.moveTo(cx, y - 4);
  ctx.lineTo(cx + 4, y);
  ctx.lineTo(cx, y + 4);
  ctx.lineTo(cx - 4, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawNotchedTicketBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: ThemePalette,
  ticketNumber: number | string,
  prize: string,
  raffleCode: string,
  isCompact = false,
  prizeFontFamily = '"Outfit", sans-serif',
  prizeFontWeight = '800'
) {
  ctx.save();
  const r = 18;
  const notch = isCompact ? 11 : 14;
  const cy = y + h / 2;

  // Ticket silhouette path with semicircular notches on left & right
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, cy - notch);
  ctx.arc(x + w, cy, notch, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, cy + notch);
  ctx.arc(x, cy, notch, Math.PI / 2, -Math.PI / 2, true);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, theme.ticketStart);
  grad.addColorStop(0.5, theme.ticketMid);
  grad.addColorStop(1, theme.ticketEnd);
  ctx.fillStyle = grad;
  ctx.fill();

  // Metallic top highlight sheen
  const sheen = ctx.createLinearGradient(x, y, x, y + h * 0.5);
  sheen.addColorStop(0, 'rgba(255,255,255,0.16)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fill();

  ctx.strokeStyle = theme.accentBright;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Internal dashed tear line separating ticket number & prize info
  const splitX = x + Math.round(w * 0.37);
  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = 'rgba(255,255,255,0.34)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(splitX, y + 12);
  ctx.lineTo(splitX, y + h - 12);
  ctx.stroke();
  ctx.restore();

  // Left Zone: Ticket Number
  const leftCenter = x + (splitX - x) / 2 + 4;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = theme.accentText;
  ctx.font = `700 ${isCompact ? 11 : 12}px "Outfit", sans-serif`;
  ctx.fillText('BILHETE SORTEADO', leftCenter, y + h * 0.28);

  const numLabel = `#${ticketNumber}`;
  const numFontSize = fitFontSize(
    ctx,
    numLabel,
    splitX - x - 34,
    isCompact ? 34 : 42,
    20,
    '700',
    '"JetBrains Mono", monospace'
  );
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${numFontSize}px "JetBrains Mono", monospace`;
  ctx.fillText(numLabel, leftCenter, y + h * 0.65);

  // Right Zone: Prize & Raffle Code
  const rightX = splitX + 22;
  const rightMaxW = x + w - rightX - 24;
  ctx.textAlign = 'left';

  ctx.fillStyle = theme.accentText;
  ctx.font = `700 ${isCompact ? 11 : 12}px "Outfit", sans-serif`;
  ctx.fillText(`PRÊMIO CONQUISTADO · #${raffleCode}`, rightX, y + h * 0.28);

  const prizeFontSize = fitFontSize(
    ctx,
    prize,
    rightMaxW,
    isCompact ? 22 : 27,
    15,
    prizeFontWeight,
    prizeFontFamily
  );
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `${prizeFontWeight} ${prizeFontSize}px ${prizeFontFamily}`;
  const [prizeLine] = wrapTextLines(ctx, prize, rightMaxW, 1);
  ctx.fillText(prizeLine, rightX, y + h * 0.65);

  ctx.restore();
}

function drawDecorativeBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  seed: number
) {
  ctx.save();
  const rand = seededRandom(seed);
  ctx.fillStyle = color;
  let cursor = x;
  while (cursor < x + w - 3) {
    const barW = rand() > 0.62 ? 3.5 : 1.8;
    const gap = rand() > 0.5 ? 3.2 : 2;
    ctx.fillRect(cursor, y, barW, h);
    cursor += barW + gap;
  }
  ctx.restore();
}

interface RenderData {
  w: number;
  h: number;
  ratio: VictoryCardAspectRatio;
  theme: ThemePalette;
  title: string;
  subtitle: string;
  badgeLabel: string;
  winnerName: string;
  ticketNumber: number | string;
  prize: string;
  prizeFontFamily: string;
  prizeFontWeight: string;
  customMessage: string;
  organizerSignature: string;
  raffleCode: string;
  dateStr: string;
  statsStr: string;
  hashStr: string;
  showHash: boolean;
  showDate: boolean;
  showStats: boolean;
  showSeal: boolean;
  prizeImg: HTMLImageElement | null;
}

/* ============================================================================
 * TEMPLATE 1: CERTIFICADO GALA
 * ============================================================================ */
function renderGalaTemplate(ctx: CanvasRenderingContext2D, d: RenderData) {
  const { w, h, ratio, theme } = d;
  const cx = w / 2;
  const margin = ratio === '9:16' ? 44 : ratio === '1:1' ? 38 : 28;

  drawArchitecturalFrame(ctx, w, h, theme, margin);

  const hasPhoto = Boolean(d.prizeImg);

  if (ratio === '16:9') {
    // Top Header
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = theme.accentBright;
    ctx.font = '800 18px "Outfit", sans-serif';
    ctx.fillText(d.title.toUpperCase(), cx, 88);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(d.subtitle, cx, 112);
    drawDivider(ctx, cx, 132, 460, theme);

    if (hasPhoto && d.prizeImg) {
      // Balanced 2-zone middle inside Gala frame: Left info + Right framed prize photo
      const leftCx = w * 0.39;
      const photoSize = 236;
      const photoX = w - margin - 66 - photoSize;
      const photoY = 172;

      drawTrophyEmblem(ctx, leftCx, 184, theme, 0.92);

      ctx.textAlign = 'center';
      ctx.fillStyle = theme.accentBright;
      ctx.font = '700 13px "Outfit", sans-serif';
      ctx.fillText(d.badgeLabel.toUpperCase(), leftCx, 238);

      const nameSize = fitFontSize(ctx, d.winnerName, 620, 54, 28, '900', '"Outfit", sans-serif');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${nameSize}px "Outfit", sans-serif`;
      ctx.fillText(d.winnerName, leftCx, 294);

      drawNotchedTicketBox(ctx, leftCx - 300, 322, 600, 96, theme, d.ticketNumber, d.prize, d.raffleCode, true, d.prizeFontFamily, d.prizeFontWeight);

      // Framed Prize Photo on right
      drawCoverImage(ctx, d.prizeImg, photoX, photoY, photoSize, photoSize, 20, theme.border);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PRÊMIO EM DESTAQUE', photoX + photoSize / 2, photoY + photoSize + 20);
    } else {
      drawTrophyEmblem(ctx, cx, 184, theme, 1);

      ctx.textAlign = 'center';
      ctx.fillStyle = theme.accentBright;
      ctx.font = '700 14px "Outfit", sans-serif';
      ctx.fillText(d.badgeLabel.toUpperCase(), cx, 240);

      const nameSize = fitFontSize(ctx, d.winnerName, w - 200, 62, 30, '900', '"Outfit", sans-serif');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${nameSize}px "Outfit", sans-serif`;
      ctx.fillText(d.winnerName, cx, 304);

      drawNotchedTicketBox(ctx, cx - 340, 332, 680, 102, theme, d.ticketNumber, d.prize, d.raffleCode, false, d.prizeFontFamily, d.prizeFontWeight);
    }

    // Message & Meta row
    const msgY = 472;
    if (d.customMessage) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'italic 500 17px "Plus Jakarta Sans", sans-serif';
      const lines = wrapTextLines(ctx, `“${d.customMessage}”`, w - 280, 2);
      lines.forEach((line, idx) => ctx.fillText(line, cx, msgY + idx * 24));
    }

    // Bottom Signature & Audit Strip
    const sigY = 562;
    ctx.strokeStyle = theme.borderSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 140, sigY - 22);
    ctx.lineTo(cx + 140, sigY - 22);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = theme.accentBright;
    ctx.font = '700 15px "Outfit", sans-serif';
    ctx.fillText(d.organizerSignature, cx, sigY);

    const metaParts: string[] = [];
    if (d.showStats && d.statsStr) metaParts.push(d.statsStr);
    if (d.showDate && d.dateStr) metaParts.push(d.dateStr);
    if (metaParts.length > 0) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(metaParts.join('  ·  '), cx, sigY + 24);
    }

    if (d.showHash) {
      ctx.fillStyle = '#64748B';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillText(d.hashStr, cx, h - margin - 26);
    }

    if (d.showSeal) {
      drawVerifiedSeal(ctx, w - margin - 92, h - margin - 92, 34, theme);
    }
  } else if (ratio === '1:1') {
    // 1080 x 1080 Square Gala
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = theme.accentBright;
    ctx.font = '800 22px "Outfit", sans-serif';
    ctx.fillText(d.title.toUpperCase(), cx, 118);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(d.subtitle, cx, 148);
    drawDivider(ctx, cx, 174, 520, theme);

    let yCursor = 236;
    if (hasPhoto && d.prizeImg) {
      const pSize = 200;
      drawCoverImage(ctx, d.prizeImg, cx - pSize / 2, 198, pSize, pSize, 24, theme.border);
      yCursor = 442;
    } else {
      drawTrophyEmblem(ctx, cx, 246, theme, 1.25);
      yCursor = 326;
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = theme.accentBright;
    ctx.font = '700 15px "Outfit", sans-serif';
    ctx.fillText(d.badgeLabel.toUpperCase(), cx, yCursor);

    const nameSize = fitFontSize(ctx, d.winnerName, w - 180, 66, 32, '900', '"Outfit", sans-serif');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${nameSize}px "Outfit", sans-serif`;
    ctx.fillText(d.winnerName, cx, yCursor + 66);

    const ticketY = yCursor + 104;
    drawNotchedTicketBox(ctx, cx - 370, ticketY, 740, 114, theme, d.ticketNumber, d.prize, d.raffleCode, false, d.prizeFontFamily, d.prizeFontWeight);

    const msgY = ticketY + 162;
    if (d.customMessage) {
      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'italic 500 19px "Plus Jakarta Sans", sans-serif';
      const lines = wrapTextLines(ctx, `“${d.customMessage}”`, w - 220, 2);
      lines.forEach((line, idx) => ctx.fillText(line, cx, msgY + idx * 28));
    }

    const sigY = h - 182;
    ctx.strokeStyle = theme.borderSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 170, sigY - 26);
    ctx.lineTo(cx + 170, sigY - 26);
    ctx.stroke();

    ctx.fillStyle = theme.accentBright;
    ctx.font = '700 17px "Outfit", sans-serif';
    ctx.fillText(d.organizerSignature, cx, sigY);

    const metaParts: string[] = [];
    if (d.showStats && d.statsStr) metaParts.push(d.statsStr);
    if (d.showDate && d.dateStr) metaParts.push(d.dateStr);
    if (metaParts.length > 0) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(metaParts.join('  ·  '), cx, sigY + 28);
    }

    if (d.showHash) {
      ctx.fillStyle = '#64748B';
      ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.fillText(d.hashStr, cx, h - margin - 34);
    }

    if (d.showSeal) {
      drawVerifiedSeal(ctx, w - margin - 104, h - margin - 118, 40, theme);
    }
  } else {
    // 1080 x 1920 Story 9:16 Gala
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = theme.accentBright;
    ctx.font = '800 26px "Outfit", sans-serif';
    ctx.fillText(d.title.toUpperCase(), cx, 188);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(d.subtitle, cx, 226);
    drawDivider(ctx, cx, 264, 580, theme);

    let yCursor = 380;
    if (hasPhoto && d.prizeImg) {
      const pSize = 360;
      drawCoverImage(ctx, d.prizeImg, cx - pSize / 2, 320, pSize, pSize, 32, theme.border);
      drawTrophyEmblem(ctx, cx, 320 + pSize + 2, theme, 1.05);
      yCursor = 768;
    } else {
      drawTrophyEmblem(ctx, cx, 420, theme, 1.65);
      yCursor = 560;
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = theme.accentBright;
    ctx.font = '700 20px "Outfit", sans-serif';
    ctx.fillText(d.badgeLabel.toUpperCase(), cx, yCursor);

    const nameSize = fitFontSize(ctx, d.winnerName, w - 180, 78, 38, '900', '"Outfit", sans-serif');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${nameSize}px "Outfit", sans-serif`;
    ctx.fillText(d.winnerName, cx, yCursor + 86);

    const ticketY = yCursor + 150;
    drawNotchedTicketBox(ctx, cx - 410, ticketY, 820, 146, theme, d.ticketNumber, d.prize, d.raffleCode, false, d.prizeFontFamily, d.prizeFontWeight);

    const msgY = ticketY + 220;
    if (d.customMessage) {
      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'italic 500 24px "Plus Jakarta Sans", sans-serif';
      const lines = wrapTextLines(ctx, `“${d.customMessage}”`, w - 200, 3);
      lines.forEach((line, idx) => ctx.fillText(line, cx, msgY + idx * 36));
    }

    if (d.showSeal) {
      drawVerifiedSeal(ctx, cx, h - 380, 48, theme);
    }

    const sigY = h - 220;
    ctx.strokeStyle = theme.borderSoft;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 210, sigY - 32);
    ctx.lineTo(cx + 210, sigY - 32);
    ctx.stroke();

    ctx.fillStyle = theme.accentBright;
    ctx.font = '700 21px "Outfit", sans-serif';
    ctx.fillText(d.organizerSignature, cx, sigY);

    const metaParts: string[] = [];
    if (d.showStats && d.statsStr) metaParts.push(d.statsStr);
    if (d.showDate && d.dateStr) metaParts.push(d.dateStr);
    if (metaParts.length > 0) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(metaParts.join('  ·  '), cx, sigY + 34);
    }

    if (d.showHash) {
      ctx.fillStyle = '#64748B';
      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.fillText(d.hashStr, cx, h - margin - 46);
    }
  }
}

/* ============================================================================
 * TEMPLATE 2: BILHETE VIP (COLLECTOR'S TICKET STUB)
 * ============================================================================ */
function renderTicketTemplate(ctx: CanvasRenderingContext2D, d: RenderData) {
  const { w, h, ratio, theme } = d;
  const isVertical = ratio === '9:16';

  const padX = isVertical ? 74 : ratio === '1:1' ? 68 : 64;
  const padY = isVertical ? 140 : ratio === '1:1' ? 120 : 72;
  const tw = w - padX * 2;
  const th = h - padY * 2;
  const tx = padX;
  const ty = padY;
  const notchR = isVertical ? 30 : 26;
  const radius = 32;

  ctx.save();
  // Ticket outer drop shadow
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 45;
  ctx.shadowOffsetY = 18;

  if (!isVertical) {
    // Horizontal Collector Ticket (Left main body, Right tear-off stub)
    const stubW = Math.round(tw * 0.31);
    const splitX = tx + tw - stubW;

    ctx.beginPath();
    ctx.moveTo(tx + radius, ty);
    ctx.lineTo(splitX - notchR, ty);
    ctx.arc(splitX, ty, notchR, Math.PI, 0, true);
    ctx.lineTo(tx + tw - radius, ty);
    ctx.quadraticCurveTo(tx + tw, ty, tx + tw, ty + radius);
    ctx.lineTo(tx + tw, ty + th - radius);
    ctx.quadraticCurveTo(tx + tw, ty + th, tx + tw - radius, ty + th);
    ctx.lineTo(splitX + notchR, ty + th);
    ctx.arc(splitX, ty + th, notchR, 0, Math.PI, true);
    ctx.lineTo(tx + radius, ty + th);
    ctx.quadraticCurveTo(tx, ty + th, tx, ty + th - radius);
    ctx.lineTo(tx, ty + radius);
    ctx.quadraticCurveTo(tx, ty, tx + radius, ty);
    ctx.closePath();

    const bodyGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
    bodyGrad.addColorStop(0, theme.surface);
    bodyGrad.addColorStop(0.68, theme.bgMid);
    bodyGrad.addColorStop(1, theme.ticketStart);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Clip to ticket body to color the right stub with accent metallic gradient
    ctx.save();
    ctx.clip();
    const stubGrad = ctx.createLinearGradient(splitX, ty, tx + tw, ty + th);
    stubGrad.addColorStop(0, theme.ticketStart);
    stubGrad.addColorStop(0.5, theme.ticketMid);
    stubGrad.addColorStop(1, theme.ticketEnd);
    ctx.fillStyle = stubGrad;
    ctx.fillRect(splitX, ty, stubW, th);

    // Subtle sheen band across top of ticket
    const sheen = ctx.createLinearGradient(tx, ty, tx, ty + 140);
    sheen.addColorStop(0, 'rgba(255,255,255,0.08)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(tx, ty, tw, 140);
    ctx.restore();

    // Outer metallic stroke
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Perforation dashed line
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(splitX, ty + notchR + 10);
    ctx.lineTo(splitX, ty + th - notchR - 10);
    ctx.stroke();
    ctx.restore();

    // LEFT MAIN BODY CONTENT
    const leftPad = tx + 46;
    const leftMaxW = splitX - leftPad - 36;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Top kicker
    ctx.fillStyle = theme.accentBright;
    ctx.font = '800 14px "Outfit", sans-serif';
    ctx.fillText(d.title.toUpperCase(), leftPad, ty + 58);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(d.badgeLabel.toUpperCase(), leftPad, ty + 84);

    // Optional Photo inside main body
    let textStartX = leftPad;
    let textAreaW = leftMaxW;
    if (d.prizeImg) {
      const pSize = ratio === '1:1' ? 190 : 168;
      const pY = ty + (ratio === '1:1' ? 132 : 118);
      drawCoverImage(ctx, d.prizeImg, leftPad, pY, pSize, pSize, 18, theme.border);
      textStartX = leftPad + pSize + 28;
      textAreaW = splitX - textStartX - 30;
    }

    const nameY = ty + (ratio === '1:1' ? 205 : 178);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('VENCEDOR OFICIAL', textStartX, nameY - 46);

    const nameSize = fitFontSize(ctx, d.winnerName, textAreaW, ratio === '1:1' ? 54 : 52, 26, '900', '"Outfit", sans-serif');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${nameSize}px "Outfit", sans-serif`;
    ctx.fillText(d.winnerName, textStartX, nameY);

    // Prize block
    const prizeY = nameY + (ratio === '1:1' ? 68 : 54);
    ctx.fillStyle = theme.accentBright;
    ctx.font = '700 12px "Outfit", sans-serif';
    ctx.fillText('PRÊMIO CONQUISTADO', textStartX, prizeY);

    const prizeSize = fitFontSize(ctx, d.prize, textAreaW, 30, 17, d.prizeFontWeight, d.prizeFontFamily);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `${d.prizeFontWeight} ${prizeSize}px ${d.prizeFontFamily}`;
    const [prizeLine] = wrapTextLines(ctx, d.prize, textAreaW, 1);
    ctx.fillText(prizeLine, textStartX, prizeY + 36);

    // Message
    if (d.customMessage) {
      const msgY = ty + th - (ratio === '1:1' ? 210 : 148);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = 'italic 500 16px "Plus Jakarta Sans", sans-serif';
      const lines = wrapTextLines(ctx, `“${d.customMessage}”`, leftMaxW, 2);
      lines.forEach((l, i) => ctx.fillText(l, leftPad, msgY + i * 24));
    }

    // Footer metadata strip inside ticket main body
    const footY = ty + th - 64;
    ctx.strokeStyle = theme.borderSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftPad, footY - 24);
    ctx.lineTo(splitX - 36, footY - 24);
    ctx.stroke();

    ctx.fillStyle = theme.accentBright;
    ctx.font = '700 14px "Outfit", sans-serif';
    ctx.fillText(d.organizerSignature, leftPad, footY);

    const metaParts: string[] = [];
    if (d.showDate && d.dateStr) metaParts.push(d.dateStr);
    if (d.showStats && d.statsStr) metaParts.push(d.statsStr);
    if (metaParts.length > 0) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(metaParts.join(' · '), leftPad, footY + 22);
    }

    // RIGHT TEAR-OFF STUB CONTENT
    const stubCx = splitX + stubW / 2;
    ctx.textAlign = 'center';

    drawTrophyEmblem(ctx, stubCx, ty + 96, theme, 0.95);

    ctx.fillStyle = theme.accentText;
    ctx.font = '800 13px "Outfit", sans-serif';
    ctx.fillText('BILHETE PREMIADO', stubCx, ty + 168);

    const ticketLabel = `#${d.ticketNumber}`;
    const numSize = fitFontSize(ctx, ticketLabel, stubW - 44, 62, 28, '700', '"JetBrains Mono", monospace');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${numSize}px "JetBrains Mono", monospace`;
    ctx.fillText(ticketLabel, stubCx, ty + 240);

    // Code & Barcode
    ctx.fillStyle = theme.accentText;
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText(`SÉRIE #${d.raffleCode}`, stubCx, ty + 286);

    const barW = stubW - 76;
    drawDecorativeBarcode(ctx, stubCx - barW / 2, ty + th - 150, barW, 46, 'rgba(255,255,255,0.75)', Number(d.ticketNumber) || 77);

    if (d.showSeal) {
      drawVerifiedSeal(ctx, stubCx, ty + (ratio === '1:1' ? 470 : 374), 32, theme);
    }

    if (d.showHash) {
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillText(d.hashStr.slice(0, 26), stubCx, ty + th - 74);
    }
  } else {
    // Vertical Story Collector Ticket (Top main body, Bottom tear-off stub)
    const stubH = 440;
    const splitY = ty + th - stubH;

    ctx.beginPath();
    ctx.moveTo(tx + radius, ty);
    ctx.lineTo(tx + tw - radius, ty);
    ctx.quadraticCurveTo(tx + tw, ty, tx + tw, ty + radius);
    ctx.lineTo(tx + tw, splitY - notchR);
    ctx.arc(tx + tw, splitY, notchR, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(tx + tw, ty + th - radius);
    ctx.quadraticCurveTo(tx + tw, ty + th, tx + tw - radius, ty + th);
    ctx.lineTo(tx + radius, ty + th);
    ctx.quadraticCurveTo(tx, ty + th, tx, ty + th - radius);
    ctx.lineTo(tx, splitY + notchR);
    ctx.arc(tx, splitY, notchR, Math.PI / 2, -Math.PI / 2, true);
    ctx.lineTo(tx, ty + radius);
    ctx.quadraticCurveTo(tx, ty, tx + radius, ty);
    ctx.closePath();

    const bodyGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
    bodyGrad.addColorStop(0, theme.surface);
    bodyGrad.addColorStop(1, theme.bgMid);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.save();
    ctx.clip();
    const stubGrad = ctx.createLinearGradient(tx, splitY, tx + tw, ty + th);
    stubGrad.addColorStop(0, theme.ticketStart);
    stubGrad.addColorStop(0.5, theme.ticketMid);
    stubGrad.addColorStop(1, theme.ticketEnd);
    ctx.fillStyle = stubGrad;
    ctx.fillRect(tx, splitY, tw, stubH);
    ctx.restore();

    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Dashed horizontal perforation
    ctx.save();
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tx + notchR + 12, splitY);
    ctx.lineTo(tx + tw - notchR - 12, splitY);
    ctx.stroke();
    ctx.restore();

    const cx = w / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = theme.accentBright;
    ctx.font = '800 22px "Outfit", sans-serif';
    ctx.fillText(d.title.toUpperCase(), cx, ty + 88);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(d.badgeLabel.toUpperCase(), cx, ty + 124);

    let yCursor = ty + 230;
    if (d.prizeImg) {
      const pSize = 360;
      drawCoverImage(ctx, d.prizeImg, cx - pSize / 2, ty + 172, pSize, pSize, 28, theme.border);
      yCursor = ty + 622;
    } else {
      drawTrophyEmblem(ctx, cx, ty + 270, theme, 1.7);
      yCursor = ty + 420;
    }

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('VENCEDOR OFICIAL', cx, yCursor);

    const nameSize = fitFontSize(ctx, d.winnerName, tw - 110, 74, 36, '900', '"Outfit", sans-serif');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${nameSize}px "Outfit", sans-serif`;
    ctx.fillText(d.winnerName, cx, yCursor + 82);

    drawDivider(ctx, cx, yCursor + 126, 460, theme);

    ctx.fillStyle = theme.accentBright;
    ctx.font = '700 17px "Outfit", sans-serif';
    ctx.fillText('PRÊMIO CONQUISTADO', cx, yCursor + 178);

    const prizeSize = fitFontSize(ctx, d.prize, tw - 110, 40, 22, d.prizeFontWeight, d.prizeFontFamily);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `${d.prizeFontWeight} ${prizeSize}px ${d.prizeFontFamily}`;
    const [pLine] = wrapTextLines(ctx, d.prize, tw - 110, 1);
    ctx.fillText(pLine, cx, yCursor + 232);

    if (d.customMessage) {
      ctx.fillStyle = '#CBD5E1';
      ctx.font = 'italic 500 22px "Plus Jakarta Sans", sans-serif';
      const lines = wrapTextLines(ctx, `“${d.customMessage}”`, tw - 140, 2);
      lines.forEach((l, i) => ctx.fillText(l, cx, splitY - 120 + i * 34));
    }

    // Bottom Stub Content
    ctx.fillStyle = theme.accentText;
    ctx.font = '800 18px "Outfit", sans-serif';
    ctx.fillText(`BILHETE PREMIADO · SÉRIE #${d.raffleCode}`, cx, splitY + 78);

    const ticketLabel = `#${d.ticketNumber}`;
    const numSize = fitFontSize(ctx, ticketLabel, tw - 140, 96, 44, '700', '"JetBrains Mono", monospace');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${numSize}px "JetBrains Mono", monospace`;
    ctx.fillText(ticketLabel, cx, splitY + 190);

    drawDecorativeBarcode(ctx, cx - 260, splitY + 236, 520, 56, 'rgba(255,255,255,0.78)', Number(d.ticketNumber) || 77);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 17px "Outfit", sans-serif';
    ctx.fillText(d.organizerSignature, cx, splitY + 344);

    if (d.showDate && d.dateStr) {
      ctx.fillStyle = theme.accentText;
      ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(d.dateStr, cx, splitY + 374);
    }

    if (d.showHash) {
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.fillText(d.hashStr, cx, splitY + 408);
    }
  }

  ctx.restore();
}

/* ============================================================================
 * TEMPLATE 3: PÔSTER DE LIVE / EDITORIAL
 * ============================================================================ */
function renderEditorialTemplate(ctx: CanvasRenderingContext2D, d: RenderData) {
  const { w, h, ratio, theme } = d;

  // Clean outer editorial border
  const margin = ratio === '9:16' ? 42 : 30;
  ctx.save();
  ctx.strokeStyle = theme.borderSoft;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(margin, margin, w - margin * 2, h - margin * 2);

  // Top bold accent stripe (thin editorial bar)
  ctx.fillStyle = theme.accent;
  ctx.fillRect(margin, margin, w - margin * 2, 6);
  ctx.restore();

  if (ratio === '16:9') {
    const padX = margin + 48;
    const rightPanelW = 420;
    const leftW = w - padX * 2 - rightPanelW - 36;

    // Header bar
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = theme.accentBright;
    ctx.font = '800 16px "Outfit", sans-serif';
    ctx.fillText(d.organizerSignature.toUpperCase(), padX, margin + 56);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(`SÉRIE #${d.raffleCode}${d.showDate && d.dateStr ? ` · ${d.dateStr}` : ''}`, w - padX, margin + 56);

    // Hairline top separator
    ctx.strokeStyle = theme.borderSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, margin + 76);
    ctx.lineTo(w - padX, margin + 76);
    ctx.stroke();

    // Left Hero Typography
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.accentBright;
    ctx.font = '700 15px "Outfit", sans-serif';
    ctx.fillText(d.badgeLabel.toUpperCase(), padX, margin + 148);

    const nameSize = fitFontSize(ctx, d.winnerName, leftW, 74, 34, '900', '"Outfit", sans-serif');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${nameSize}px "Outfit", sans-serif`;
    ctx.fillText(d.winnerName, padX, margin + 232);

    // Prize highlight
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PRÊMIO CONQUISTADO', padX, margin + 292);

    const prizeSize = fitFontSize(ctx, d.prize, leftW, 34, 18, d.prizeFontWeight, d.prizeFontFamily);
    ctx.fillStyle = theme.accentBright;
    ctx.font = `${d.prizeFontWeight} ${prizeSize}px ${d.prizeFontFamily}`;
    const [pLine] = wrapTextLines(ctx, d.prize, leftW, 1);
    ctx.fillText(pLine, padX, margin + 334);

    if (d.customMessage) {
      ctx.fillStyle = '#CBD5E1';
      ctx.font = 'italic 500 18px "Plus Jakarta Sans", sans-serif';
      const lines = wrapTextLines(ctx, `“${d.customMessage}”`, leftW, 2);
      lines.forEach((l, i) => ctx.fillText(l, padX, margin + 398 + i * 28));
    }

    // Right Showcase Card (Photo + Big Ticket Number)
    const rx = w - padX - rightPanelW;
    const ry = margin + 108;
    const rh = h - margin * 2 - 196;

    ctx.save();
    ctx.fillStyle = theme.surfaceSoft;
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rx, ry, rightPanelW, rh, 22);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (d.prizeImg) {
      drawCoverImage(ctx, d.prizeImg, rx + 20, ry + 20, rightPanelW - 40, rh - 154, 16, theme.borderSoft);
      ctx.textAlign = 'center';
      ctx.fillStyle = theme.accentText;
      ctx.font = '700 12px "Outfit", sans-serif';
      ctx.fillText('BILHETE SORTEADO', rx + rightPanelW / 2, ry + rh - 96);

      const numLabel = `#${d.ticketNumber}`;
      const numSize = fitFontSize(ctx, numLabel, rightPanelW - 48, 52, 26, '700', '"JetBrains Mono", monospace');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${numSize}px "JetBrains Mono", monospace`;
      ctx.fillText(numLabel, rx + rightPanelW / 2, ry + rh - 36);
    } else {
      drawTrophyEmblem(ctx, rx + rightPanelW / 2, ry + 116, theme, 1.45);
      ctx.textAlign = 'center';
      ctx.fillStyle = theme.accentText;
      ctx.font = '700 14px "Outfit", sans-serif';
      ctx.fillText('BILHETE PREMIADO', rx + rightPanelW / 2, ry + 216);

      const numLabel = `#${d.ticketNumber}`;
      const numSize = fitFontSize(ctx, numLabel, rightPanelW - 56, 74, 34, '700', '"JetBrains Mono", monospace');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${numSize}px "JetBrains Mono", monospace`;
      ctx.fillText(numLabel, rx + rightPanelW / 2, ry + 298);

      if (d.showSeal) {
        drawVerifiedSeal(ctx, rx + rightPanelW / 2, ry + rh - 76, 30, theme);
      }
    }

    // Bottom Data Strip
    const footY = h - margin - 30;
    ctx.strokeStyle = theme.borderSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, footY - 34);
    ctx.lineTo(w - padX, footY - 34);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(d.showStats && d.statsStr ? d.statsStr : d.subtitle, padX, footY);

    if (d.showHash) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#64748B';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillText(d.hashStr, w - padX, footY);
    }
  } else {
    // 1:1 & 9:16 Stacked Editorial Poster
    const padX = margin + 52;
    const innerW = w - padX * 2;
    const isStory = ratio === '9:16';

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = theme.accentBright;
    ctx.font = `800 ${isStory ? 20 : 17}px "Outfit", sans-serif`;
    ctx.fillText(d.organizerSignature.toUpperCase(), padX, margin + (isStory ? 74 : 60));

    ctx.textAlign = 'right';
    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 ${isStory ? 16 : 13}px "JetBrains Mono", monospace`;
    ctx.fillText(`SÉRIE #${d.raffleCode}`, w - padX, margin + (isStory ? 74 : 60));

    ctx.strokeStyle = theme.borderSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, margin + (isStory ? 100 : 82));
    ctx.lineTo(w - padX, margin + (isStory ? 100 : 82));
    ctx.stroke();

    // Hero Media / Ticket Banner
    const heroY = margin + (isStory ? 140 : 112);
    const heroH = isStory ? 540 : 320;
    if (d.prizeImg) {
      drawCoverImage(ctx, d.prizeImg, padX, heroY, innerW, heroH, 24, theme.border);
      // Floating ticket corner readout on photo bottom-left with dark scrim
      const boxW = isStory ? 340 : 280;
      const boxH = isStory ? 116 : 94;
      ctx.save();
      ctx.fillStyle = 'rgba(4, 7, 17, 0.88)';
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(padX + 24, heroY + heroH - boxH - 24, boxW, boxH, 16);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = theme.accentBright;
      ctx.font = `700 ${isStory ? 13 : 11}px "Outfit", sans-serif`;
      ctx.fillText('BILHETE SORTEADO', padX + 44, heroY + heroH - boxH + (isStory ? 12 : 8));

      const numLabel = `#${d.ticketNumber}`;
      const numSize = fitFontSize(ctx, numLabel, boxW - 40, isStory ? 48 : 40, 22, '700', '"JetBrains Mono", monospace');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${numSize}px "JetBrains Mono", monospace`;
      ctx.fillText(numLabel, padX + 44, heroY + heroH - 42);
      ctx.restore();
    } else {
      ctx.save();
      const grad = ctx.createLinearGradient(padX, heroY, padX + innerW, heroY + heroH);
      grad.addColorStop(0, theme.ticketStart);
      grad.addColorStop(0.5, theme.ticketMid);
      grad.addColorStop(1, theme.ticketEnd);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(padX, heroY, innerW, heroH, 24);
      ctx.fill();
      ctx.strokeStyle = theme.accentBright;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      drawTrophyEmblem(ctx, w / 2, heroY + (isStory ? 150 : 96), theme, isStory ? 1.55 : 1.15);
      ctx.textAlign = 'center';
      ctx.fillStyle = theme.accentText;
      ctx.font = `700 ${isStory ? 18 : 14}px "Outfit", sans-serif`;
      ctx.fillText('BILHETE PREMIADO', w / 2, heroY + (isStory ? 276 : 178));

      const numLabel = `#${d.ticketNumber}`;
      const numSize = fitFontSize(ctx, numLabel, innerW - 80, isStory ? 112 : 76, 38, '700', '"JetBrains Mono", monospace');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${numSize}px "JetBrains Mono", monospace`;
      ctx.fillText(numLabel, w / 2, heroY + (isStory ? 410 : 264));
    }

    // Winner & Prize Typography below hero
    const contentY = heroY + heroH + (isStory ? 96 : 64);
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.accentBright;
    ctx.font = `800 ${isStory ? 20 : 15}px "Outfit", sans-serif`;
    ctx.fillText(d.badgeLabel.toUpperCase(), padX, contentY);

    const nameSize = fitFontSize(ctx, d.winnerName, innerW, isStory ? 82 : 62, 32, '900', '"Outfit", sans-serif');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${nameSize}px "Outfit", sans-serif`;
    ctx.fillText(d.winnerName, padX, contentY + (isStory ? 92 : 68));

    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 ${isStory ? 17 : 13}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('PRÊMIO CONQUISTADO', padX, contentY + (isStory ? 164 : 120));

    const prizeSize = fitFontSize(ctx, d.prize, innerW, isStory ? 44 : 32, 20, d.prizeFontWeight, d.prizeFontFamily);
    ctx.fillStyle = theme.accentBright;
    ctx.font = `${d.prizeFontWeight} ${prizeSize}px ${d.prizeFontFamily}`;
    const [pLine] = wrapTextLines(ctx, d.prize, innerW, 1);
    ctx.fillText(pLine, padX, contentY + (isStory ? 218 : 158));

    if (d.customMessage) {
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `italic 500 ${isStory ? 24 : 18}px "Plus Jakarta Sans", sans-serif`;
      const lines = wrapTextLines(ctx, `“${d.customMessage}”`, innerW, 3);
      lines.forEach((l, i) => ctx.fillText(l, padX, contentY + (isStory ? 296 : 212) + i * (isStory ? 36 : 26)));
    }

    if (d.showSeal) {
      drawVerifiedSeal(ctx, w - padX - (isStory ? 54 : 42), h - margin - (isStory ? 166 : 112), isStory ? 44 : 34, theme);
    }

    // Bottom Data Strip
    const footY = h - margin - (isStory ? 66 : 36);
    ctx.strokeStyle = theme.borderSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, footY - (isStory ? 52 : 36));
    ctx.lineTo(w - padX, footY - (isStory ? 52 : 36));
    ctx.stroke();

    const metaParts: string[] = [];
    if (d.showStats && d.statsStr) metaParts.push(d.statsStr);
    if (d.showDate && d.dateStr) metaParts.push(d.dateStr);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 ${isStory ? 16 : 12}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(metaParts.join(' · ') || d.subtitle, padX, footY - (isStory ? 16 : 8));

    if (d.showHash) {
      ctx.fillStyle = '#64748B';
      ctx.font = `500 ${isStory ? 13 : 11}px "JetBrains Mono", monospace`;
      ctx.fillText(d.hashStr, padX, footY + (isStory ? 18 : 14));
    }
  }
}

/**
 * Renders a high-resolution professional celebratory victory card canvas
 * supporting 3 layouts (gala, ticket, editorial), 6 themes + custom accent,
 * prize/custom photo embedding, and 16:9 / 1:1 / 9:16 social formats.
 */
export async function renderVictoryCardCanvas(
  winner: Winner,
  participant: Participant | undefined,
  settings: RaffleSettings,
  rosterHash?: string,
  customization?: VictoryCardCustomization
): Promise<HTMLCanvasElement> {
  const prizeFontOption =
    PRIZE_FONT_OPTIONS.find((f) => f.id === customization?.prizeFont) || PRIZE_FONT_OPTIONS[0];

  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.load(`${prizeFontOption.weight} 32px ${prizeFontOption.fontFamily}`);
      await document.fonts.ready;
    } catch {
      // Ignore font readiness issues in non-supporting environments
    }
  }

  const ratio: VictoryCardAspectRatio = customization?.aspectRatio || '16:9';
  const dim = CARD_DIMENSIONS[ratio] || CARD_DIMENSIONS['16:9'];
  const canvas = document.createElement('canvas');
  canvas.width = dim.width;
  canvas.height = dim.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  const template: VictoryCardTemplateId = customization?.template || 'gala';
  const theme = resolveTheme(
    customization?.theme,
    customization?.customAccent,
    customization?.customBgStart,
    customization?.customBgMid,
    customization?.customBgEnd
  );
  const confettiStyle: VictoryCardConfettiStyle = customization?.confettiStyle || 'festive';

  const showHash = customization?.showHash ?? true;
  const showDate = customization?.showDate ?? true;
  const showStats = customization?.showStats ?? true;
  const showSeal = customization?.showSeal ?? true;
  const showPrizeImage = customization?.showPrizeImage ?? true;

  const imageSource = showPrizeImage ? (customization?.customImage ?? settings.prizeImage ?? null) : null;
  const prizeImg = await loadImageSafe(imageSource);

  const dateStr = new Date(winner.drawnAt)
    .toLocaleString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    .replace('.', '')
    .toUpperCase();

  const raffleCode = (settings.raffleCode || 'GIO-7492').replace(/^#/, '').toUpperCase();
  const statsParts: string[] = [];
  if (participant) {
    statsParts.push(`${participant.coins.toLocaleString('pt-BR')} moedas`);
  }
  statsParts.push(`Taxa ${settings.rate}:1`);
  statsParts.push(`Série #${raffleCode}`);

  const hashStr = rosterHash
    ? `AUDITORIA SHA-256: ${rosterHash.slice(0, 32).toUpperCase()}`
    : 'RESULTADO AUDITADO · GIO DA SORTE';

  const data: RenderData = {
    w: dim.width,
    h: dim.height,
    ratio,
    theme,
    title: customization?.title?.trim() || 'GIO DA SORTE · CERTIFICADO OFICIAL',
    subtitle:
      customization?.subtitle?.trim() ||
      settings.raffleTitle?.trim() ||
      'SORTEIO PROPORCIONAL POR MOEDAS · RESULTADO AUDITADO',
    badgeLabel: customization?.badgeLabel?.trim() || 'CAMPEÃO DA RODADA',
    winnerName: customization?.winnerName?.trim() || winner.name,
    ticketNumber: customization?.ticketNumber ?? winner.number,
    prize: customization?.prize?.trim() || winner.prize || settings.currentPrize || 'Grande Prêmio',
    prizeFontFamily: prizeFontOption.fontFamily,
    prizeFontWeight: prizeFontOption.weight,
    customMessage: customization?.customMessage?.trim() || '',
    organizerSignature:
      customization?.organizerSignature?.trim() || settings.organizerName?.trim() || 'GIO DA SORTE OFICIAL',
    raffleCode,
    dateStr,
    statsStr: statsParts.join(' · '),
    hashStr,
    showHash,
    showDate,
    showStats,
    showSeal,
    prizeImg,
  };

  // 1. Rich background + subtle spotlight/rays
  drawBackdrop(ctx, dim.width, dim.height, theme, template);

  // 2. Confetti & celebratory foil particles
  drawConfettiAtmosphere(ctx, dim.width, dim.height, theme, confettiStyle);

  // 3. Render selected layout template
  if (template === 'ticket') {
    renderTicketTemplate(ctx, data);
  } else if (template === 'editorial') {
    renderEditorialTemplate(ctx, data);
  } else {
    renderGalaTemplate(ctx, data);
  }

  return canvas;
}

/**
 * Downloads the victory card as PNG with custom options
 */
export async function downloadVictoryCardPng(
  winner: Winner,
  participant: Participant | undefined,
  settings: RaffleSettings,
  rosterHash?: string,
  customization?: VictoryCardCustomization
) {
  const canvas = await renderVictoryCardCanvas(winner, participant, settings, rosterHash, customization);
  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  const safeName = (customization?.winnerName || winner.name)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const ratioSuffix = (customization?.aspectRatio || '16:9').replace(':', 'x');
  a.download = `gio-da-sorte-${safeName || 'vencedor'}-bilhete-${winner.number}-${ratioSuffix}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Copies the victory card image to clipboard with custom options
 */
export async function copyVictoryCardToClipboard(
  winner: Winner,
  participant: Participant | undefined,
  settings: RaffleSettings,
  rosterHash?: string,
  customization?: VictoryCardCustomization
): Promise<boolean> {
  const canvas = await renderVictoryCardCanvas(winner, participant, settings, rosterHash, customization);
  return new Promise((resolve) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        resolve(false);
        return;
      }
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            'image/png': blob,
          }),
        ]);
        resolve(true);
      } catch {
        resolve(false);
      }
    }, 'image/png');
  });
}
