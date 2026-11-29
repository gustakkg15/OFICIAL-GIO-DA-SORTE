import { jsPDF } from 'jspdf';
import { RaffleSettings, Winner } from '../types';
import { AppLocale, DEFAULT_LOCALE, TRANSLATIONS } from '../i18n/translations';
import {
  drawPdfBrandLogoBadge,
  getCachedBrandLogoDataUrl,
  loadBrandLogoDataUrl,
} from './pdfBrandLogo';

export type WinnerCertificateTheme = 'dark' | 'royal-gold' | 'light';

export interface WinnerCertificateOptions {
  winner: Winner;
  settings: RaffleSettings;
  raffleName?: string;
  organizerName?: string;
  organizerSignatureImage?: string;
  organizationLogoImage?: string;
  showOrganizationLogoPlaceholder?: boolean;
  brandLogoDataUrl?: string | null;
  customNote?: string;
  rosterHash?: string;
  totalEligibleTickets?: number;
  totalParticipants?: number;
  winnerTicketCount?: number;
  winProbability?: number;
  oddsRatio?: number;
  theme?: WinnerCertificateTheme;
  locale?: AppLocale;
}

/**
 * Formats a winning probability percentage with crisp decimal precision
 * (2 decimal places for standard odds, up to 4 decimals for sub-0.1% odds so small chances never collapse to 0.00%).
 */
export function formatDecimalProbability(
  probability: number,
  locale: AppLocale = DEFAULT_LOCALE
): string {
  if (!Number.isFinite(probability) || probability <= 0) {
    return (0).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
  }
  const decimals = probability < 0.01 ? 4 : probability < 0.1 ? 3 : 2;
  return (
    probability.toLocaleString(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }) + '%'
  );
}

/**
 * Formats an odds ratio (e.g., 24.0 -> "1 em 24,0" in pt-BR, "1 in 24.0" in en-US).
 */
export function formatOddsRatio(
  oddsRatio: number,
  locale: AppLocale = DEFAULT_LOCALE
): string {
  const safeOdds = Number.isFinite(oddsRatio) && oddsRatio >= 1 ? oddsRatio : 1;
  const preposition = locale === 'en-US' ? 'in' : locale === 'es-ES' ? 'en' : 'em';
  const formatted = safeOdds.toLocaleString(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: safeOdds < 10 ? 2 : 1,
  });
  return `1 ${preposition} ${formatted}`;
}

/**
 * Strips characters outside Latin-1 / WinAnsi (such as emojis) so jsPDF built-in
 * Helvetica/Courier fonts render crisp Portuguese, English, and Spanish typography.
 */
function sanitizePdfText(value: string, fallback = ''): string {
  const cleaned = value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '·')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned || fallback;
}

/**
 * Deterministic certificate serial identifier derived from winner metadata.
 */
export function buildCertificateCode(winner: Winner, raffleCode?: string): string {
  const cleanRoom = (raffleCode || 'GIO').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 8) || 'GIO';
  const raw = `${winner.id}-${winner.number}-${winner.drawnAt}`;
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
  return `CERT-${cleanRoom}-${suffix}`;
}

/**
 * Builds a deterministic, symmetric 5x5 notary fingerprint matrix derived from the certificate code.
 * Shared between the live React preview and the vector PDF so both match identically.
 */
export function buildVerificationMatrix(certificateCode: string): boolean[][] {
  let seed = 2166136261;
  for (let i = 0; i < certificateCode.length; i++) {
    seed ^= certificateCode.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  const grid: boolean[][] = [];
  for (let row = 0; row < 5; row++) {
    const line: boolean[] = [false, false, false, false, false];
    for (let col = 0; col < 3; col++) {
      seed = Math.imul(seed ^ (row * 31 + col * 17 + 7), 16777619);
      const on = ((seed >>> 4) & 1) === 1 || (row === 0 && col === 0) || (row === 4 && col === 0);
      line[col] = on;
      line[4 - col] = on;
    }
    grid.push(line);
  }
  // Anchor center cell for crisp visual balance
  grid[2][2] = true;
  return grid;
}

export function resolveCertificateRaffleName(
  settings: RaffleSettings,
  fallbackRoomName?: string,
  locale: AppLocale = DEFAULT_LOCALE
): string {
  const explicit = settings.raffleTitle?.trim();
  if (explicit) return explicit;
  const room = fallbackRoomName?.trim();
  if (room) return room;
  return TRANSLATIONS[locale].certificate.docDefaultRaffleName;
}

export function formatCertificateTimestamp(
  timestamp: number,
  locale: AppLocale = DEFAULT_LOCALE
): {
  localLabel: string;
  isoUtc: string;
} {
  const safeTs = Number.isFinite(timestamp) ? timestamp : Date.now();
  let localLabel: string;
  try {
    localLabel = new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(safeTs));
  } catch {
    localLabel = new Date(safeTs).toLocaleString();
  }

  return {
    localLabel,
    isoUtc: new Date(safeTs).toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
  };
}

interface PdfPalette {
  pageBg: [number, number, number];
  panelBg: [number, number, number];
  panelBorder: [number, number, number];
  innerBorder: [number, number, number];
  watermarkStroke: [number, number, number];
  cardBg: [number, number, number];
  cardBorder: [number, number, number];
  ticketCardBg: [number, number, number];
  ticketCardBorder: [number, number, number];
  ticketCardLabel: [number, number, number];
  ticketCardSub: [number, number, number];
  ribbonPrimary: [number, number, number];
  ribbonMid: [number, number, number];
  ribbonEnd: [number, number, number];
  cornerColor: [number, number, number];
  eyebrow: [number, number, number];
  title: [number, number, number];
  subtitle: [number, number, number];
  body: [number, number, number];
  accent: [number, number, number];
  prizeAccent: [number, number, number];
  divider: [number, number, number];
  sealOuterBg: [number, number, number];
  sealOuterStroke: [number, number, number];
  sealMidStroke: [number, number, number];
  sealInnerBg: [number, number, number];
  sealCaption: [number, number, number];
}

function getPalette(theme: WinnerCertificateTheme): PdfPalette {
  if (theme === 'royal-gold') {
    return {
      pageBg: [6, 10, 22],
      panelBg: [11, 18, 36],
      panelBorder: [184, 134, 42],
      innerBorder: [116, 86, 34],
      watermarkStroke: [26, 32, 54],
      cardBg: [17, 26, 50],
      cardBorder: [148, 110, 44],
      ticketCardBg: [168, 118, 28],
      ticketCardBorder: [252, 211, 77],
      ticketCardLabel: [254, 243, 199],
      ticketCardSub: [253, 230, 138],
      ribbonPrimary: [212, 160, 44],
      ribbonMid: [252, 211, 77],
      ribbonEnd: [1, 141, 62],
      cornerColor: [245, 185, 66],
      eyebrow: [252, 211, 77],
      title: [255, 255, 255],
      subtitle: [176, 188, 212],
      body: [226, 232, 244],
      accent: [252, 211, 77],
      prizeAccent: [252, 211, 77],
      divider: [148, 110, 44],
      sealOuterBg: [34, 26, 12],
      sealOuterStroke: [245, 185, 66],
      sealMidStroke: [252, 211, 77],
      sealInnerBg: [180, 125, 26],
      sealCaption: [252, 211, 77],
    };
  }

  if (theme === 'light') {
    return {
      pageBg: [244, 247, 252],
      panelBg: [255, 255, 255],
      panelBorder: [195, 209, 232],
      innerBorder: [216, 227, 247],
      watermarkStroke: [236, 241, 250],
      cardBg: [248, 250, 254],
      cardBorder: [203, 213, 225],
      ticketCardBg: [1, 49, 205],
      ticketCardBorder: [79, 131, 255],
      ticketCardLabel: [219, 234, 254],
      ticketCardSub: [191, 219, 254],
      ribbonPrimary: [1, 49, 205],
      ribbonMid: [245, 185, 66],
      ribbonEnd: [1, 141, 62],
      cornerColor: [1, 49, 205],
      eyebrow: [1, 49, 205],
      title: [5, 13, 32],
      subtitle: [71, 85, 105],
      body: [51, 65, 85],
      accent: [1, 49, 205],
      prizeAccent: [1, 141, 62],
      divider: [148, 163, 184],
      sealOuterBg: [236, 253, 245],
      sealOuterStroke: [1, 141, 62],
      sealMidStroke: [245, 185, 66],
      sealInnerBg: [1, 49, 205],
      sealCaption: [1, 141, 62],
    };
  }

  // Official Dark (GIO DA SORTE Deep Navy + Cobalt + Emerald + Gold accent)
  return {
    pageBg: [5, 13, 32],
    panelBg: [11, 23, 48],
    panelBorder: [34, 62, 122],
    innerBorder: [44, 74, 140],
    watermarkStroke: [19, 36, 70],
    cardBg: [18, 33, 61],
    cardBorder: [46, 76, 138],
    ticketCardBg: [1, 49, 205],
    ticketCardBorder: [92, 164, 255],
    ticketCardLabel: [219, 234, 254],
    ticketCardSub: [191, 219, 254],
    ribbonPrimary: [1, 49, 205],
    ribbonMid: [1, 141, 62],
    ribbonEnd: [245, 185, 66],
    cornerColor: [32, 201, 151],
    eyebrow: [124, 160, 255],
    title: [255, 255, 255],
    subtitle: [148, 163, 184],
    body: [212, 224, 242],
    accent: [124, 160, 255],
    prizeAccent: [53, 208, 127],
    divider: [72, 98, 148],
    sealOuterBg: [12, 36, 45],
    sealOuterStroke: [1, 141, 62],
    sealMidStroke: [245, 185, 66],
    sealInnerBg: [1, 49, 205],
    sealCaption: [53, 208, 127],
  };
}

/**
 * Draws a subtle background security guilloche medallion watermark behind the focal content.
 */
function drawSecurityWatermark(doc: jsPDF, cx: number, cy: number, palette: PdfPalette): void {
  doc.setDrawColor(palette.watermarkStroke[0], palette.watermarkStroke[1], palette.watermarkStroke[2]);
  doc.setLineWidth(0.3);
  doc.circle(cx, cy, 46, 'S');
  doc.setLineWidth(0.2);
  doc.circle(cx, cy, 38, 'S');
  doc.circle(cx, cy, 29, 'S');

  // Subtle 12-ray orbital rosette lines
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI * 2) / 12;
    const x1 = cx + Math.cos(angle) * 29;
    const y1 = cy + Math.sin(angle) * 29;
    const x2 = cx + Math.cos(angle) * 46;
    const y2 = cy + Math.sin(angle) * 46;
    doc.line(x1, y1, x2, y2);
  }
}

/**
 * Draws the official GIO DA SORTE brand logo emblem above the header flanked by golden laurel beads.
 */
function drawBrandCrest(
  doc: jsPDF,
  cx: number,
  cy: number,
  palette: PdfPalette,
  brandLogoDataUrl?: string | null
): void {
  const logoSize = 11.4;
  drawPdfBrandLogoBadge(
    doc,
    cx - logoSize / 2,
    cy - logoSize / 2,
    logoSize,
    brandLogoDataUrl,
    palette.cornerColor
  );

  // Flanking ornamental lines with golden laurel accent beads
  doc.setDrawColor(palette.cornerColor[0], palette.cornerColor[1], palette.cornerColor[2]);
  doc.setLineWidth(0.35);
  doc.line(cx - 32, cy, cx - 8.6, cy);
  doc.line(cx + 8.6, cy, cx + 32, cy);

  doc.setFillColor(245, 185, 66);
  for (const offset of [13, 19, 25]) {
    doc.circle(cx - offset, cy - 1.35, 0.55, 'F');
    doc.circle(cx + offset, cy - 1.35, 0.55, 'F');
  }
}

/**
 * Draws a compact vector trophy badge inside the Prize Card when no prize image is configured.
 */
function drawPrizeTrophyIcon(doc: jsPDF, x: number, y: number, palette: PdfPalette): void {
  // Badge circle backdrop
  doc.setFillColor(palette.sealOuterBg[0], palette.sealOuterBg[1], palette.sealOuterBg[2]);
  doc.setDrawColor(245, 185, 66);
  doc.setLineWidth(0.4);
  doc.roundedRect(x, y, 16, 16, 2.5, 2.5, 'FD');

  const cx = x + 8;
  const cy = y + 8;

  // Trophy cup
  doc.setFillColor(245, 185, 66);
  doc.roundedRect(cx - 3.6, cy - 4.2, 7.2, 5.2, 1.4, 1.4, 'F');
  // Stem & base
  doc.rect(cx - 0.8, cy + 0.8, 1.6, 2.4, 'F');
  doc.roundedRect(cx - 2.8, cy + 3.0, 5.6, 1.3, 0.5, 0.5, 'F');
  // Handles
  doc.setDrawColor(252, 211, 77);
  doc.setLineWidth(0.55);
  doc.circle(cx - 4.1, cy - 1.9, 1.2, 'S');
  doc.circle(cx + 4.1, cy - 1.9, 1.2, 'S');
}

/**
 * Draws a scalloped notary authenticity medallion with concentric rings, starburst notches, and checkmark.
 */
function drawAuthenticitySeal(
  doc: jsPDF,
  cx: number,
  cy: number,
  palette: PdfPalette,
  caption: string
): void {
  const outerR = 14.2;
  const midR = 11.6;
  const innerR = 8.8;

  // Starburst notched outer teeth (16 radial dots/beads around perimeter)
  doc.setFillColor(palette.sealOuterStroke[0], palette.sealOuterStroke[1], palette.sealOuterStroke[2]);
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI * 2) / 16;
    const px = cx + Math.cos(angle) * (outerR + 0.45);
    const py = cy + Math.sin(angle) * (outerR + 0.45);
    doc.circle(px, py, 1.15, 'F');
  }

  // Main medallion body
  doc.setFillColor(palette.sealOuterBg[0], palette.sealOuterBg[1], palette.sealOuterBg[2]);
  doc.setDrawColor(palette.sealOuterStroke[0], palette.sealOuterStroke[1], palette.sealOuterStroke[2]);
  doc.setLineWidth(0.75);
  doc.circle(cx, cy, outerR, 'FD');

  // Secondary golden hairline ring
  doc.setDrawColor(palette.sealMidStroke[0], palette.sealMidStroke[1], palette.sealMidStroke[2]);
  doc.setLineWidth(0.45);
  doc.circle(cx, cy, midR, 'S');

  // Inner core medallion
  doc.setFillColor(palette.sealInnerBg[0], palette.sealInnerBg[1], palette.sealInnerBg[2]);
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.3);
  doc.circle(cx, cy, innerR, 'FD');

  // Crisp vector checkmark
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(1.1);
  doc.line(cx - 3.5, cy + 0.2, cx - 1.0, cy + 2.6);
  doc.line(cx - 1.0, cy + 2.6, cx + 4.0, cy - 2.6);

  // Caption underneath seal
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.1);
  doc.setTextColor(palette.sealCaption[0], palette.sealCaption[1], palette.sealCaption[2]);
  doc.text(caption, cx, cy + outerR + 4.4, { align: 'center' });
}

/**
 * Draws the 5x5 deterministic geometric verification stamp beside the verification code.
 */
function drawVerificationStamp(
  doc: jsPDF,
  x: number,
  y: number,
  size: number,
  certificateCode: string,
  palette: PdfPalette
): void {
  const matrix = buildVerificationMatrix(certificateCode);
  const pad = 1.2;
  const cell = (size - pad * 2) / 5;

  doc.setFillColor(palette.cardBg[0], palette.cardBg[1], palette.cardBg[2]);
  doc.setDrawColor(palette.cardBorder[0], palette.cardBorder[1], palette.cardBorder[2]);
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, size, size, 1.4, 1.4, 'FD');

  doc.setFillColor(palette.accent[0], palette.accent[1], palette.accent[2]);
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (matrix[r][c]) {
        doc.rect(x + pad + c * cell + 0.25, y + pad + r * cell + 0.25, cell - 0.5, cell - 0.5, 'F');
      }
    }
  }
}

/**
 * Draws ornamental double-corner filigree brackets with small corner diamonds.
 */
function drawCornerOrnament(
  doc: jsPDF,
  left: number,
  top: number,
  right: number,
  bottom: number,
  len: number,
  color: [number, number, number]
): void {
  doc.setDrawColor(color[0], color[1], color[2]);
  doc.setLineWidth(1.05);

  // Outer brackets
  doc.line(left, top + len, left, top);
  doc.line(left, top, left + len, top);

  doc.line(right - len, top, right, top);
  doc.line(right, top, right, top + len);

  doc.line(left, bottom - len, left, bottom);
  doc.line(left, bottom, left + len, bottom);

  doc.line(right - len, bottom, right, bottom);
  doc.line(right, bottom - len, right, bottom);

  // Subtle corner accent dots
  doc.setFillColor(color[0], color[1], color[2]);
  const inset = 2.6;
  doc.circle(left + inset, top + inset, 0.7, 'F');
  doc.circle(right - inset, top + inset, 0.7, 'F');
  doc.circle(left + inset, bottom - inset, 0.7, 'F');
  doc.circle(right - inset, bottom - inset, 0.7, 'F');
}

/**
 * Detects supported jsPDF image format from a base64 data URL.
 */
function detectDataUrlImageFormat(dataUrl?: string): 'JPEG' | 'PNG' | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'JPEG';
  if (dataUrl.startsWith('data:image/png')) return 'PNG';
  return null;
}

/**
 * Draws the Organization Logo slot in the top-right header of the certificate.
 * Renders the custom uploaded logo when provided, or a clean architectural placeholder
 * frame when `showPlaceholder` is enabled.
 */
function drawOrganizationLogoSlot(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: PdfPalette,
  theme: WinnerCertificateTheme,
  locale: AppLocale,
  organizationLogoImage?: string,
  showPlaceholder = true
): void {
  const logoFormat = detectDataUrlImageFormat(organizationLogoImage);
  const radius = theme === 'light' ? 0 : 2.2;

  if (logoFormat && organizationLogoImage) {
    // Clean framed plate for uploaded organization logo
    if (theme === 'light') {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(palette.cardBorder[0], palette.cardBorder[1], palette.cardBorder[2]);
      doc.setLineWidth(0.35);
      doc.rect(x, y, w, h, 'FD');
    } else {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(palette.cardBorder[0], palette.cardBorder[1], palette.cardBorder[2]);
      doc.setLineWidth(0.35);
      doc.roundedRect(x, y, w, h, radius, radius, 'FD');
    }
    try {
      const padX = 2.2;
      const padY = 1.6;
      doc.addImage(
        organizationLogoImage,
        logoFormat,
        x + padX,
        y + padY,
        w - padX * 2,
        h - padY * 2
      );
      return;
    } catch {
      // Fall through to placeholder if image data fails to decode
    }
  }

  if (!showPlaceholder) return;

  // Architectural dashed placeholder frame for Organization Logo
  doc.setFillColor(palette.cardBg[0], palette.cardBg[1], palette.cardBg[2]);
  doc.setDrawColor(palette.divider[0], palette.divider[1], palette.divider[2]);
  doc.setLineWidth(0.32);
  const docWithDash = doc as jsPDF & { setLineDashPattern?: (dashArray: number[], dashPhase: number) => void };
  if (typeof docWithDash.setLineDashPattern === 'function') {
    docWithDash.setLineDashPattern([1.4, 1.2], 0);
  }
  if (theme === 'light') {
    doc.rect(x, y, w, h, 'FD');
  } else {
    doc.roundedRect(x, y, w, h, radius, radius, 'FD');
  }
  if (typeof docWithDash.setLineDashPattern === 'function') {
    docWithDash.setLineDashPattern([], 0);
  }

  // Minimal geometric emblem mark on left of placeholder
  const iconCx = x + 6.4;
  const iconCy = y + h / 2;
  doc.setDrawColor(palette.accent[0], palette.accent[1], palette.accent[2]);
  doc.setLineWidth(0.35);
  doc.rect(iconCx - 2.6, iconCy - 2.6, 5.2, 5.2, 'S');
  doc.setFillColor(palette.accent[0], palette.accent[1], palette.accent[2]);
  doc.circle(iconCx - 0.9, iconCy - 0.9, 0.55, 'F');
  doc.line(iconCx - 2.1, iconCy + 1.8, iconCx - 0.2, iconCy - 0.1);
  doc.line(iconCx - 0.2, iconCy - 0.1, iconCx + 1.0, iconCy + 1.1);
  doc.line(iconCx + 1.0, iconCy + 1.1, iconCx + 2.1, iconCy + 0.1);

  const line1 = locale === 'en-US' ? 'ORG LOGO' : locale === 'es-ES' ? 'LOGO DE LA' : 'LOGO DA';
  const line2 = locale === 'en-US' ? 'PLACEHOLDER' : locale === 'es-ES' ? 'ORGANIZACION' : 'ORGANIZACAO';

  const textX = x + 11.4 + (w - 13.0) / 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.6);
  doc.setTextColor(palette.subtitle[0], palette.subtitle[1], palette.subtitle[2]);
  doc.text(line1, textX, y + h / 2 - 1.0, { align: 'center' });
  doc.setFontSize(5.9);
  doc.setTextColor(palette.accent[0], palette.accent[1], palette.accent[2]);
  doc.text(line2, textX, y + h / 2 + 2.4, { align: 'center' });
}

/**
 * Builds a stylized, publication-grade landscape A4 PDF certificate for a winner.
 */
export function buildWinnerCertificatePdf(options: WinnerCertificateOptions): jsPDF {
  const {
    winner,
    settings,
    raffleName: explicitRaffleName,
    organizerName: explicitOrganizerName,
    organizerSignatureImage,
    organizationLogoImage,
    showOrganizationLogoPlaceholder = true,
    brandLogoDataUrl,
    customNote: explicitCustomNote,
    rosterHash,
    totalEligibleTickets,
    totalParticipants,
    winnerTicketCount,
    winProbability,
    oddsRatio,
    theme = 'dark',
    locale = DEFAULT_LOCALE,
  } = options;

  const resolvedBrandLogo = brandLogoDataUrl ?? getCachedBrandLogoDataUrl();
  const displayFont: 'helvetica' | 'times' = theme === 'dark' ? 'helvetica' : 'times';
  const bodyFont: 'helvetica' | 'times' = theme === 'light' ? 'times' : 'helvetica';

  const dict = TRANSLATIONS[locale]?.certificate || TRANSLATIONS[DEFAULT_LOCALE].certificate;
  const palette = getPalette(theme);

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const W = doc.internal.pageSize.getWidth(); // 297mm
  const H = doc.internal.pageSize.getHeight(); // 210mm
  const cx = W / 2;

  const raffleName = sanitizePdfText(
    explicitRaffleName || resolveCertificateRaffleName(settings, undefined, locale),
    dict.docDefaultRaffleName
  );
  const winnerName = sanitizePdfText(winner.name, dict.docDefaultWinner);
  const ticketFormatted = `#${Number(winner.number).toLocaleString(locale)}`;
  const prizeName = sanitizePdfText(
    winner.prize || settings.prizeName || settings.currentPrize || dict.docDefaultPrize,
    dict.docDefaultPrize
  );
  const organizerName = sanitizePdfText(
    explicitOrganizerName || settings.organizerName || 'GIO DA SORTE OFICIAL',
    'GIO DA SORTE OFICIAL'
  );
  const raffleCode = sanitizePdfText((settings.raffleCode || 'GIO-7492').toUpperCase(), 'GIO-7492');
  const noteText = sanitizePdfText(explicitCustomNote || dict.docDefaultNote, dict.docDefaultNote);
  const { localLabel, isoUtc } = formatCertificateTimestamp(winner.drawnAt, locale);
  const { localLabel: issuedLabel } = formatCertificateTimestamp(Date.now(), locale);
  const certificateCode = buildCertificateCode(winner, raffleCode);

  doc.setProperties({
    title: `${sanitizePdfText(dict.docTitle)} - ${winnerName}`,
    subject: `${raffleName} (${ticketFormatted})`,
    author: organizerName,
    creator: 'GIO DA SORTE',
  });

  // ============================================================================
  // 1. CANVAS BACKGROUND, WATERMARK & MULTI-LAYER ARCHITECTURAL FRAME
  // ============================================================================
  doc.setFillColor(palette.pageBg[0], palette.pageBg[1], palette.pageBg[2]);
  doc.rect(0, 0, W, H, 'F');

  // Main Certificate Panel (theme-specific architectural geometry)
  doc.setFillColor(palette.panelBg[0], palette.panelBg[1], palette.panelBg[2]);
  doc.setDrawColor(palette.panelBorder[0], palette.panelBorder[1], palette.panelBorder[2]);
  doc.setLineWidth(theme === 'royal-gold' ? 0.9 : 0.65);
  if (theme === 'light') {
    // Clássico: formal mitered rectangular diploma panel
    doc.rect(9, 9, W - 18, H - 18, 'FD');
  } else {
    doc.roundedRect(9, 9, W - 18, H - 18, 4.5, 4.5, 'FD');
  }

  // Subtle centered orbital watermark behind winner focal zone
  drawSecurityWatermark(doc, cx, 94, palette);

  // Inner Double Architectural Hairline Frame (distinct per theme)
  doc.setDrawColor(palette.innerBorder[0], palette.innerBorder[1], palette.innerBorder[2]);
  if (theme === 'light') {
    // Clássico: formal double-ruled diploma border
    doc.setLineWidth(0.55);
    doc.rect(13.0, 13.0, W - 26.0, H - 26.0, 'S');
    doc.setLineWidth(0.22);
    doc.rect(15.2, 15.2, W - 30.4, H - 30.4, 'S');
  } else if (theme === 'royal-gold') {
    // Luxo: gilded gallery double border with corner diamonds
    doc.setLineWidth(0.55);
    doc.roundedRect(13.0, 13.0, W - 26.0, H - 26.0, 3.2, 3.2, 'S');
    doc.setDrawColor(245, 185, 66);
    doc.setLineWidth(0.24);
    doc.roundedRect(15.2, 15.2, W - 30.4, H - 30.4, 2.2, 2.2, 'S');
  } else {
    // Moderno: sleek tech hairline border
    doc.setLineWidth(0.32);
    doc.roundedRect(13.2, 13.2, W - 26.4, H - 26.4, 3, 3, 'S');
    doc.setLineWidth(0.18);
    doc.roundedRect(15.0, 15.0, W - 30.0, H - 30.0, 2.2, 2.2, 'S');
  }

  // Top & Bottom Brand Accent Ribbons
  const ribbonW = W - 18;
  doc.setFillColor(palette.ribbonPrimary[0], palette.ribbonPrimary[1], palette.ribbonPrimary[2]);
  doc.rect(9, 9, ribbonW * 0.62, 2.6, 'F');
  doc.setFillColor(palette.ribbonMid[0], palette.ribbonMid[1], palette.ribbonMid[2]);
  doc.rect(9 + ribbonW * 0.62, 9, ribbonW * 0.24, 2.6, 'F');
  doc.setFillColor(palette.ribbonEnd[0], palette.ribbonEnd[1], palette.ribbonEnd[2]);
  doc.rect(9 + ribbonW * 0.86, 9, ribbonW * 0.14, 2.6, 'F');

  // Subtle matching bottom edge accent bar
  doc.setFillColor(palette.ribbonPrimary[0], palette.ribbonPrimary[1], palette.ribbonPrimary[2]);
  doc.rect(9, H - 10.6, ribbonW * 0.62, 1.6, 'F');
  doc.setFillColor(palette.ribbonMid[0], palette.ribbonMid[1], palette.ribbonMid[2]);
  doc.rect(9 + ribbonW * 0.62, H - 10.6, ribbonW * 0.24, 1.6, 'F');
  doc.setFillColor(palette.ribbonEnd[0], palette.ribbonEnd[1], palette.ribbonEnd[2]);
  doc.rect(9 + ribbonW * 0.86, H - 10.6, ribbonW * 0.14, 1.6, 'F');

  // Ornamental Corner Filigree
  drawCornerOrnament(
    doc,
    17,
    17,
    W - 17,
    H - 17,
    theme === 'royal-gold' ? 9.6 : 8.2,
    palette.cornerColor
  );

  // ============================================================================
  // 2. BRAND CREST (OFFICIAL LOGO), ORG LOGO SLOT & CERTIFICATE TITLE
  // ============================================================================
  drawBrandCrest(doc, cx, 22.8, palette, resolvedBrandLogo);

  // Top-Right Dedicated Organization Logo (Uploaded Logo or Architectural Placeholder)
  drawOrganizationLogoSlot(
    doc,
    W - 21 - 36,
    19.2,
    36,
    14.6,
    palette,
    theme,
    locale,
    organizationLogoImage,
    showOrganizationLogoPlaceholder
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(palette.eyebrow[0], palette.eyebrow[1], palette.eyebrow[2]);
  doc.text(sanitizePdfText(dict.docEyebrow), cx, 32.0, { align: 'center' });

  doc.setFont(displayFont, 'bold');
  doc.setFontSize(displayFont === 'times' ? 24 : 22.5);
  doc.setTextColor(palette.title[0], palette.title[1], palette.title[2]);
  doc.text(sanitizePdfText(dict.docTitle), cx, 41.6, { align: 'center' });

  // Tri-segment Divider
  doc.setDrawColor(palette.ribbonPrimary[0], palette.ribbonPrimary[1], palette.ribbonPrimary[2]);
  doc.setLineWidth(0.8);
  doc.line(cx - 48, 45.0, cx + 6, 45.0);
  doc.setDrawColor(palette.ribbonEnd[0], palette.ribbonEnd[1], palette.ribbonEnd[2]);
  doc.line(cx + 6, 45.0, cx + 48, 45.0);

  // Featured Raffle Name Banner
  const raffleBannerW = 202;
  const raffleBannerH = 12.2;
  const raffleBannerX = cx - raffleBannerW / 2;
  const raffleBannerY = 48.8;

  doc.setFillColor(palette.cardBg[0], palette.cardBg[1], palette.cardBg[2]);
  doc.setDrawColor(palette.cardBorder[0], palette.cardBorder[1], palette.cardBorder[2]);
  doc.setLineWidth(0.35);
  if (theme === 'light') {
    doc.rect(raffleBannerX, raffleBannerY, raffleBannerW, raffleBannerH, 'FD');
  } else {
    doc.roundedRect(raffleBannerX, raffleBannerY, raffleBannerW, raffleBannerH, 2.6, 2.6, 'FD');
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(palette.subtitle[0], palette.subtitle[1], palette.subtitle[2]);
  doc.text(sanitizePdfText(dict.docRaffleHeld), cx, raffleBannerY + 4.1, { align: 'center' });

  doc.setFont(displayFont, 'bold');
  doc.setFontSize(displayFont === 'times' ? 11.8 : 11);
  doc.setTextColor(palette.title[0], palette.title[1], palette.title[2]);
  const clippedRaffle = doc.splitTextToSize(raffleName, raffleBannerW - 14)[0] || raffleName;
  doc.text(clippedRaffle, cx, raffleBannerY + 9.8, { align: 'center' });

  // ============================================================================
  // 3. WINNER SPOTLIGHT (CENTERPIECE FOCAL ANCHOR)
  // ============================================================================
  doc.setFont(bodyFont, theme === 'light' ? 'italic' : 'normal');
  doc.setFontSize(9.6);
  doc.setTextColor(palette.subtitle[0], palette.subtitle[1], palette.subtitle[2]);
  doc.text(sanitizePdfText(dict.docCertifiesIntro), cx, 69.2, { align: 'center' });

  // Dynamic font size so long winner names fit cleanly
  let winnerFontSize = displayFont === 'times' ? 37 : 35;
  if (winnerName.length > 20) winnerFontSize = 29;
  if (winnerName.length > 30) winnerFontSize = 24;
  if (winnerName.length > 42) winnerFontSize = 19.5;

  doc.setFont(displayFont, 'bold');
  doc.setFontSize(winnerFontSize);
  doc.setTextColor(palette.title[0], palette.title[1], palette.title[2]);
  const winnerLines = doc.splitTextToSize(winnerName, 228);
  const winnerDisplay = winnerLines[0] || winnerName;
  doc.text(winnerDisplay, cx, 84.8, { align: 'center' });

  // Decorative winner underline with flanking golden diamond pips
  const nameLineW = Math.min(184, Math.max(82, doc.getTextWidth(winnerDisplay) + 20));
  doc.setDrawColor(palette.prizeAccent[0], palette.prizeAccent[1], palette.prizeAccent[2]);
  doc.setLineWidth(0.65);
  doc.line(cx - nameLineW / 2, 89.0, cx + nameLineW / 2, 89.0);
  doc.setFillColor(245, 185, 66);
  doc.circle(cx - nameLineW / 2 - 2.4, 89.0, 0.95, 'F');
  doc.circle(cx + nameLineW / 2 + 2.4, 89.0, 0.95, 'F');

  // Congratulatory / Audit Note (2 lines max)
  doc.setFont(bodyFont, 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(palette.body[0], palette.body[1], palette.body[2]);
  const noteLines = doc.splitTextToSize(noteText, 216).slice(0, 2);
  doc.text(noteLines, cx, 96.2, { align: 'center', lineHeightFactor: 1.38 });

  // ============================================================================
  // 4. REFINED 4-COLUMN WINNER DETAILS: TICKET · PRIZE · DECIMAL PROBABILITY · TIMESTAMP
  // ============================================================================
  const cardsY = 109.0;
  const cardsH = 33.0;
  const gap = 4.0;
  const totalCardsW = 252.0;
  const startX = cx - totalCardsW / 2;

  const ticketCardW = 54.0;
  const prizeCardW = 78.0;
  const probCardW = 60.0;
  const timeCardW = totalCardsW - ticketCardW - prizeCardW - probCardW - gap * 3; // 48mm
  const cardRadius = theme === 'light' ? 0 : 3.0;

  const drawDataCardBox = (x: number, w: number, isHero = false) => {
    if (isHero) {
      doc.setFillColor(palette.ticketCardBg[0], palette.ticketCardBg[1], palette.ticketCardBg[2]);
      doc.setDrawColor(palette.ticketCardBorder[0], palette.ticketCardBorder[1], palette.ticketCardBorder[2]);
      doc.setLineWidth(0.5);
    } else {
      doc.setFillColor(palette.cardBg[0], palette.cardBg[1], palette.cardBg[2]);
      doc.setDrawColor(palette.cardBorder[0], palette.cardBorder[1], palette.cardBorder[2]);
      doc.setLineWidth(0.4);
    }
    if (cardRadius === 0) {
      doc.rect(x, cardsY, w, cardsH, 'FD');
    } else {
      doc.roundedRect(x, cardsY, w, cardsH, cardRadius, cardRadius, 'FD');
    }
  };

  // Card 1: Winning Ticket Number
  drawDataCardBox(startX, ticketCardW, true);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.7);
  doc.setTextColor(palette.ticketCardLabel[0], palette.ticketCardLabel[1], palette.ticketCardLabel[2]);
  doc.text(sanitizePdfText(dict.docWinningTicket), startX + ticketCardW / 2, cardsY + 8.0, { align: 'center' });

  doc.setFont('courier', 'bold');
  const ticketFontSize = ticketFormatted.length > 9 ? 14.5 : ticketFormatted.length > 6 ? 17.5 : 21.5;
  doc.setFontSize(ticketFontSize);
  doc.setTextColor(255, 255, 255);
  doc.text(ticketFormatted, startX + ticketCardW / 2, cardsY + 21.6, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.3);
  doc.setTextColor(palette.ticketCardSub[0], palette.ticketCardSub[1], palette.ticketCardSub[2]);
  doc.text(`${sanitizePdfText(dict.docRoomPrefix)} #${raffleCode}`, startX + ticketCardW / 2, cardsY + 28.8, {
    align: 'center',
  });

  // Card 2: Prize Conquered (with embedded photo OR crisp vector trophy emblem)
  const prizeX = startX + ticketCardW + gap;
  drawDataCardBox(prizeX, prizeCardW, false);

  doc.setFillColor(palette.prizeAccent[0], palette.prizeAccent[1], palette.prizeAccent[2]);
  doc.rect(prizeX + 2.0, cardsY, prizeCardW - 4.0, 1.3, 'F');

  const prizeImgFormat = detectDataUrlImageFormat(settings.prizeImage);
  let hasLeftVisual = false;
  if (prizeImgFormat && settings.prizeImage) {
    try {
      const thumbSize = 16.5;
      const thumbX = prizeX + 4.5;
      const thumbY = cardsY + (cardsH - thumbSize) / 2 + 0.8;
      doc.addImage(settings.prizeImage, prizeImgFormat, thumbX, thumbY, thumbSize, thumbSize);
      doc.setDrawColor(palette.prizeAccent[0], palette.prizeAccent[1], palette.prizeAccent[2]);
      doc.setLineWidth(0.35);
      doc.roundedRect(thumbX, thumbY, thumbSize, thumbSize, 1.4, 1.4, 'S');
      hasLeftVisual = true;
    } catch {
      hasLeftVisual = false;
    }
  }

  if (!hasLeftVisual) {
    drawPrizeTrophyIcon(doc, prizeX + 4.5, cardsY + 8.6, palette);
    hasLeftVisual = true;
  }

  const prizeTextCenterX = prizeX + 23.0 + (prizeCardW - 26.5) / 2;
  const prizeTextMaxW = prizeCardW - 28.0;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.7);
  doc.setTextColor(palette.prizeAccent[0], palette.prizeAccent[1], palette.prizeAccent[2]);
  doc.text(sanitizePdfText(dict.docPrizeWon), prizeTextCenterX, cardsY + 8.4, { align: 'center' });

  doc.setFont(displayFont, 'bold');
  doc.setFontSize(10.6);
  doc.setTextColor(palette.title[0], palette.title[1], palette.title[2]);
  const prizeLines = doc.splitTextToSize(prizeName, prizeTextMaxW).slice(0, 2);
  const prizeStartY = prizeLines.length > 1 ? cardsY + 16.4 : cardsY + 20.5;
  doc.text(prizeLines, prizeTextCenterX, prizeStartY, { align: 'center', lineHeightFactor: 1.26 });

  // Card 3: Formatted Decimal Probability & Odds
  const probX = prizeX + prizeCardW + gap;
  drawDataCardBox(probX, probCardW, false);

  doc.setFillColor(palette.accent[0], palette.accent[1], palette.accent[2]);
  doc.rect(probX + 2.0, cardsY, probCardW - 4.0, 1.3, 'F');

  const probTitle =
    locale === 'en-US' ? 'WIN PROBABILITY' : locale === 'es-ES' ? 'PROBABILIDAD' : 'PROBABILIDADE';

  // Compute fallback single-ticket probability when explicit winProbability is absent but pool size is known
  const effectiveProbability =
    typeof winProbability === 'number' && Number.isFinite(winProbability) && winProbability > 0
      ? winProbability
      : typeof totalEligibleTickets === 'number' && totalEligibleTickets > 0
      ? (1 / totalEligibleTickets) * 100
      : null;

  const effectiveOdds =
    typeof oddsRatio === 'number' && Number.isFinite(oddsRatio) && oddsRatio >= 1
      ? oddsRatio
      : effectiveProbability && effectiveProbability > 0
      ? 100 / effectiveProbability
      : null;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.7);
  doc.setTextColor(palette.accent[0], palette.accent[1], palette.accent[2]);
  doc.text(probTitle, probX + probCardW / 2, cardsY + 8.0, { align: 'center' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(effectiveProbability !== null ? 15.2 : 12.0);
  doc.setTextColor(palette.title[0], palette.title[1], palette.title[2]);
  doc.text(
    effectiveProbability !== null ? formatDecimalProbability(effectiveProbability, locale) : '100,00%',
    probX + probCardW / 2,
    cardsY + 18.6,
    { align: 'center' }
  );

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(palette.prizeAccent[0], palette.prizeAccent[1], palette.prizeAccent[2]);
  doc.text(
    effectiveOdds !== null ? formatOddsRatio(effectiveOdds, locale) : '1 em 1,0',
    probX + probCardW / 2,
    cardsY + 24.4,
    { align: 'center' }
  );

  const ticketShareLabel =
    typeof winnerTicketCount === 'number' &&
    winnerTicketCount > 0 &&
    typeof totalEligibleTickets === 'number' &&
    totalEligibleTickets > 0
      ? `${winnerTicketCount.toLocaleString(locale)} / ${Math.max(
          totalEligibleTickets,
          winnerTicketCount
        ).toLocaleString(locale)} ${locale === 'en-US' ? 'tickets' : locale === 'es-ES' ? 'boletos' : 'bilhetes'}`
      : typeof totalEligibleTickets === 'number' && totalEligibleTickets > 0
      ? `1 / ${totalEligibleTickets.toLocaleString(locale)} ${
          locale === 'en-US' ? 'tickets' : locale === 'es-ES' ? 'boletos' : 'bilhetes'
        }`
      : sanitizePdfText(dict.docAuditSeal);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.0);
  doc.setTextColor(palette.subtitle[0], palette.subtitle[1], palette.subtitle[2]);
  doc.text(ticketShareLabel, probX + probCardW / 2, cardsY + 29.4, { align: 'center' });

  // Card 4: Draw Timestamp
  const timeX = probX + probCardW + gap;
  drawDataCardBox(timeX, timeCardW, false);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.7);
  doc.setTextColor(palette.subtitle[0], palette.subtitle[1], palette.subtitle[2]);
  doc.text(sanitizePdfText(dict.docDateTime), timeX + timeCardW / 2, cardsY + 8.0, { align: 'center' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(palette.title[0], palette.title[1], palette.title[2]);
  const [datePart, timePart] = localLabel.split(',').map((s) => s.trim());
  if (datePart && timePart) {
    doc.text(datePart, timeX + timeCardW / 2, cardsY + 16.4, { align: 'center' });
    doc.setFontSize(10.8);
    doc.setTextColor(palette.accent[0], palette.accent[1], palette.accent[2]);
    doc.text(timePart, timeX + timeCardW / 2, cardsY + 23.4, { align: 'center' });
  } else {
    doc.text(localLabel, timeX + timeCardW / 2, cardsY + 19.2, { align: 'center' });
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.6);
  doc.setTextColor(palette.subtitle[0], palette.subtitle[1], palette.subtitle[2]);
  doc.text(isoUtc, timeX + timeCardW / 2, cardsY + 29.2, { align: 'center' });

  // ============================================================================
  // 5. BOTTOM SIGNATURE, AUTHENTICITY SEAL & VERIFICATION MATRIX STAMP
  // ============================================================================
  const footerBlockY = 164.0;

  // Left: Organizer Signature (image rendered neatly above organizer name + line)
  const sigLeftX = 58;
  const sigImgFormat = detectDataUrlImageFormat(organizerSignatureImage);
  let hasSignatureImage = false;
  if (sigImgFormat && organizerSignatureImage) {
    try {
      const sigW = 30;
      const sigH = 10.5;
      doc.addImage(organizerSignatureImage, sigImgFormat, sigLeftX - sigW / 2, footerBlockY - 12.2, sigW, sigH);
      hasSignatureImage = true;
    } catch {
      hasSignatureImage = false;
    }
  }

  doc.setFont(displayFont, 'bold');
  doc.setFontSize(hasSignatureImage ? 9.5 : 11);
  doc.setTextColor(palette.title[0], palette.title[1], palette.title[2]);
  const orgClipped = doc.splitTextToSize(organizerName, 68)[0] || organizerName;
  doc.text(orgClipped, sigLeftX, footerBlockY + 2.2, { align: 'center' });

  doc.setDrawColor(palette.divider[0], palette.divider[1], palette.divider[2]);
  doc.setLineWidth(0.35);
  doc.line(sigLeftX - 33, footerBlockY + 5.2, sigLeftX + 33, footerBlockY + 5.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.1);
  doc.setTextColor(palette.subtitle[0], palette.subtitle[1], palette.subtitle[2]);
  doc.text(sanitizePdfText(dict.docOrganizerSign), sigLeftX, footerBlockY + 9.5, { align: 'center' });

  // Center: Official Vector Authenticity Seal
  drawAuthenticitySeal(doc, cx, footerBlockY + 0.5, palette, sanitizePdfText(dict.docAuditSeal));

  // Right: Verification Code + Deterministic 5x5 Notary Stamp
  const sigRightX = W - 66;
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.6);
  doc.setTextColor(palette.accent[0], palette.accent[1], palette.accent[2]);
  doc.text(certificateCode, sigRightX, footerBlockY + 2, { align: 'center' });

  doc.setDrawColor(palette.divider[0], palette.divider[1], palette.divider[2]);
  doc.setLineWidth(0.35);
  doc.line(sigRightX - 31, footerBlockY + 5.2, sigRightX + 31, footerBlockY + 5.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.1);
  doc.setTextColor(palette.subtitle[0], palette.subtitle[1], palette.subtitle[2]);
  doc.text(sanitizePdfText(dict.docVerificationCode), sigRightX, footerBlockY + 9.5, { align: 'center' });

  // Crisp 13mm geometric fingerprint matrix beside the code
  drawVerificationStamp(doc, W - 32.5, footerBlockY - 4.2, 13.5, certificateCode, palette);

  // Bottom-most audit metadata line (real stats + hash)
  const cleanHash = rosterHash ? sanitizePdfText(rosterHash).slice(0, 22) : '';
  const rateFormatted = Number(settings.rate || 100).toLocaleString(locale);
  const auditParts: string[] = [
    'GIO DA SORTE',
    `${sanitizePdfText(dict.docRulePrefix)}: ${rateFormatted} ${sanitizePdfText(dict.docCoinsPerTicket)}`,
  ];
  if (effectiveProbability !== null) {
    const probText = formatDecimalProbability(effectiveProbability, locale);
    const oddsSuffix = effectiveOdds !== null ? ` (${formatOddsRatio(effectiveOdds, locale)})` : '';
    auditParts.push(`Prob: ${probText}${oddsSuffix}`);
  }
  if (typeof totalEligibleTickets === 'number' && totalEligibleTickets > 0) {
    auditParts.push(`${totalEligibleTickets.toLocaleString(locale)} bilhetes`);
  }
  if (typeof totalParticipants === 'number' && totalParticipants > 0) {
    auditParts.push(`${totalParticipants.toLocaleString(locale)} participantes`);
  }
  if (cleanHash) {
    auditParts.push(`SHA-256: ${cleanHash}...`);
  } else {
    auditParts.push(`${sanitizePdfText(dict.docIssuedAt)} ${issuedLabel}`);
  }

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.3);
  doc.setTextColor(palette.subtitle[0], palette.subtitle[1], palette.subtitle[2]);
  doc.text(auditParts.join('  ·  '), cx, H - 17.5, { align: 'center' });

  return doc;
}

/**
 * Generates and triggers immediate browser download of the stylized winner PDF certificate,
 * automatically embedding the official GIO DA SORTE logo PNG.
 */
export async function downloadWinnerCertificatePdf(options: WinnerCertificateOptions): Promise<void> {
  const locale = options.locale || DEFAULT_LOCALE;
  const dict = TRANSLATIONS[locale]?.certificate || TRANSLATIONS[DEFAULT_LOCALE].certificate;
  const brandLogoDataUrl = options.brandLogoDataUrl ?? (await loadBrandLogoDataUrl());
  const doc = buildWinnerCertificatePdf({ ...options, brandLogoDataUrl });
  const safeWinner = options.winner.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);

  const fileName = `${dict.docFilePrefix}-${safeWinner || 'winner'}-${options.winner.number}.pdf`;
  doc.save(fileName);
}

/**
 * Prints the vector PDF certificate directly via a hidden iframe (iframe-safe, never uses window.open),
 * automatically embedding the official GIO DA SORTE logo PNG.
 */
export async function printWinnerCertificatePdf(options: WinnerCertificateOptions): Promise<void> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const brandLogoDataUrl = options.brandLogoDataUrl ?? (await loadBrandLogoDataUrl());
  const doc = buildWinnerCertificatePdf({ ...options, brandLogoDataUrl });
  const blob = doc.output('blob');
  const blobUrl = URL.createObjectURL(blob);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.src = blobUrl;

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
      URL.revokeObjectURL(blobUrl);
    }, 1500);
  };

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      void downloadWinnerCertificatePdf(options);
    } finally {
      cleanup();
    }
  };

  document.body.appendChild(iframe);
}
