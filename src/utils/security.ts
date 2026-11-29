import { DrawMode, Participant, RaffleSettings, TicketOrder, Winner, WinnerSoundEffect } from '../types';
import { DEFAULT_SETTINGS, generateUid, secureRandomInt } from './raffle';

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMPORT_FILE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_IMPORT_PARTICIPANTS = 10_000;
export const MAX_WINNERS_RESTORE = 5_000;
export const MAX_IMAGE_URL_LENGTH = 1024;
export const MAX_DATA_IMAGE_LENGTH = 1_500_000; // ~1.5 MB base64 raster cap

export const ALLOWED_RASTER_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const VALID_ORDERS: ReadonlySet<TicketOrder> = new Set(['asc', 'desc', 'random']);
const VALID_DRAW_MODES: ReadonlySet<DrawMode> = new Set(['drum', 'wheel', 'battleroyale']);
const VALID_WINNER_SOUNDS: ReadonlySet<WinnerSoundEffect> = new Set([
  'fanfare',
  'applause',
  'bell',
  'jackpot',
  'victory_synth',
  'classic',
  'futuristic',
  'animated',
]);

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Parses JSON while stripping prototype-pollution keys at every depth.
 */
export function safeJsonParse(rawText: string): unknown {
  return JSON.parse(rawText, (key, value) => {
    if (DANGEROUS_KEYS.has(key)) return undefined;
    return value;
  });
}

/**
 * Validates that an image source string is safe for <img src> and persistence.
 * Allows only https:// URLs, safe relative /assets/ paths, or raster data:image/* base64 strings.
 * Explicitly blocks javascript:, data:image/svg+xml, data:text/html, file:, etc.
 */
export function isSafeImageUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true; // Empty string means "no image"

  // Allow local bundled assets (e.g. /assets/...)
  if (trimmed.startsWith('/assets/') && !trimmed.includes('..') && trimmed.length <= 256) {
    return true;
  }

  // Allow safe raster data URLs (PNG, JPEG, WebP, GIF) — explicitly block SVG
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= MAX_DATA_IMAGE_LENGTH;
  }

  // Allow strict HTTPS URLs only
  if (trimmed.length > MAX_IMAGE_URL_LENGTH) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (!parsed.hostname || parsed.hostname.length > 253) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates a user-entered external web image URL (HTTPS only).
 */
export function validateExternalImageUrl(
  raw: string
): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Informe um link HTTPS válido da imagem.' };
  }
  if (trimmed.length > MAX_IMAGE_URL_LENGTH) {
    return { ok: false, error: 'O link informado é muito longo (máx. 1024 caracteres).' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { ok: false, error: 'Por segurança, use apenas links de imagem que comecem com https://.' };
    }
    if (parsed.username || parsed.password) {
      return { ok: false, error: 'Links com credenciais embutidas não são permitidos.' };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return { ok: false, error: 'Link inválido. Use um endereço completo, por exemplo: https://exemplo.com/premio.png' };
  }
}

/**
 * Validates an uploaded raster image file (type + size). Blocks SVG to prevent script execution.
 */
export function validateImageUploadFile(file: File): { ok: true } | { ok: false; error: string } {
  if (!ALLOWED_RASTER_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
    return {
      ok: false,
      error: 'Formato não permitido. Envie uma imagem PNG, JPG, WebP ou GIF.',
    };
  }
  if (file.size <= 0) {
    return {
      ok: false,
      error: 'O arquivo de imagem está vazio.',
    };
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return {
      ok: false,
      error: 'A imagem excede o limite de 5 MB. Escolha um arquivo menor.',
    };
  }
  return { ok: true };
}

/**
 * Verifies real binary magic bytes for raster images (PNG, JPEG, GIF, WebP).
 * Blocks SVG, HTML or executables renamed as .png/.jpg.
 */
export function validateImageMagicBytes(
  bytes: Uint8Array,
  declaredMime?: string
): { ok: true; detectedType: 'png' | 'jpeg' | 'gif' | 'webp' } | { ok: false; error: string } {
  if (bytes.length < 12) {
    return { ok: false, error: 'Arquivo de imagem inválido ou incompleto.' };
  }

  const isPng =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;

  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

  const isGif =
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61;

  const isWebp =
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  let detectedType: 'png' | 'jpeg' | 'gif' | 'webp' | null = null;
  if (isPng) detectedType = 'png';
  else if (isJpeg) detectedType = 'jpeg';
  else if (isGif) detectedType = 'gif';
  else if (isWebp) detectedType = 'webp';

  if (!detectedType) {
    return {
      ok: false,
      error: 'O conteúdo real do arquivo não corresponde a uma imagem PNG, JPG, GIF ou WebP válida.',
    };
  }

  const mime = (declaredMime || '').toLowerCase();
  if (mime) {
    const matchesMime =
      (detectedType === 'png' && mime === 'image/png') ||
      (detectedType === 'jpeg' && (mime === 'image/jpeg' || mime === 'image/jpg')) ||
      (detectedType === 'gif' && mime === 'image/gif') ||
      (detectedType === 'webp' && mime === 'image/webp');
    if (!matchesMime) {
      return {
        ok: false,
        error: 'A extensão/tipo declarado da imagem não confere com seu conteúdo binário.',
      };
    }
  }

  return { ok: true, detectedType };
}

/**
 * Verifies magic bytes for Excel spreadsheets (.xlsx ZIP container or .xls OLE2 compound file).
 */
export function validateSpreadsheetMagicBytes(
  bytes: Uint8Array,
  ext: 'xlsx' | 'xls'
): { ok: true } | { ok: false; error: string } {
  if (bytes.length < 8) {
    return { ok: false, error: 'Planilha vazia ou corrompida.' };
  }
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  const isOle2 =
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 &&
    bytes[5] === 0xb1 &&
    bytes[6] === 0x1a &&
    bytes[7] === 0xe1;

  if (ext === 'xlsx' && !isZip) {
    return { ok: false, error: 'O arquivo .xlsx não possui assinatura válida de planilha.' };
  }
  if (ext === 'xls' && !isOle2) {
    return { ok: false, error: 'O arquivo .xls não possui assinatura válida de planilha.' };
  }
  return { ok: true };
}

/**
 * Ensures text-based uploads (.csv, .txt, .tsv, .json) are genuine text and not disguised binaries.
 * Allows UTF-8/BOM text while rejecting NUL bytes and binary headers (PE/ELF/ZIP/PDF/PNG/JPEG).
 */
export function validateTextUploadContent(bytes: Uint8Array): { ok: true } | { ok: false; error: string } {
  if (bytes.length === 0) {
    return { ok: false, error: 'O arquivo enviado está vazio.' };
  }
  const hasZipHeader = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  const hasPdfHeader = bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  const hasPeHeader = bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a; // MZ
  const hasElfHeader = bytes.length >= 4 && bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46;
  const hasPngHeader = bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const hasJpegHeader = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

  if (hasZipHeader || hasPdfHeader || hasPeHeader || hasElfHeader || hasPngHeader || hasJpegHeader) {
    return {
      ok: false,
      error: 'Arquivo binário não permitido. Envie apenas arquivo de texto válido (.csv, .txt, .tsv ou .json).',
    };
  }

  const scanLimit = Math.min(bytes.length, 65536);
  for (let i = 0; i < scanLimit; i++) {
    if (bytes[i] === 0x00) {
      return {
        ok: false,
        error: 'Conteúdo binário detectado (bytes nulos). Envie um arquivo de texto UTF-8 válido.',
      };
    }
  }
  return { ok: true };
}

/**
 * Sanitizes a public raffle code to strict uppercase alphanumeric + hyphen (max 32 chars).
 */
export function sanitizeRaffleCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 32);
}

/**
 * Neutralizes CSV/Excel formula injection (leading =, +, -, @, tab, CR) and escapes double quotes.
 */
export function sanitizeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const trimmedLeading = str.replace(/^[\s]+/, '');
  const needsNeutralization = /^[=+\-@\t\r]/.test(str) || /^[=+\-@]/.test(trimmedLeading);
  const safe = needsNeutralization ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  const num = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(num)));
}

function cleanString(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen) || fallback;
}

/**
 * Strictly validates and sanitizes a JSON backup before hydrating app state.
 */
export function sanitizeBackupPayload(
  rawText: string,
  currentSettings: RaffleSettings
):
  | { ok: true; data: { settings: RaffleSettings; participants: Participant[]; winners: Winner[] } }
  | { ok: false; error: string } {
  if (!rawText || typeof rawText !== 'string') {
    return { ok: false, error: 'O conteúdo do backup está vazio.' };
  }
  if (rawText.length > MAX_IMPORT_FILE_BYTES) {
    return { ok: false, error: 'Arquivo de backup excede o limite máximo de 2 MB.' };
  }

  let parsed: unknown;
  try {
    parsed = safeJsonParse(rawText);
  } catch {
    return { ok: false, error: 'Erro ao analisar o JSON do backup. Verifique a formatação.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Formato de backup inválido.' };
  }

  const record = parsed as Record<string, unknown>;
  if (!Array.isArray(record.participants)) {
    return { ok: false, error: 'Formato de arquivo inválido. Não encontramos a lista de participantes.' };
  }

  if (record.participants.length > MAX_IMPORT_PARTICIPANTS) {
    return {
      ok: false,
      error: `O backup ultrapassa o limite seguro de ${MAX_IMPORT_PARTICIPANTS.toLocaleString('pt-BR')} participantes.`,
    };
  }

  // Sanitize participants
  const cleanParticipants: Participant[] = [];
  for (const item of record.participants) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const p = item as Record<string, unknown>;
    const name = typeof p.name === 'string' ? p.name.trim().slice(0, 120) : '';
    if (!name) continue;
    const id =
      typeof p.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(p.id.trim())
        ? p.id.trim()
        : generateUid();
    const coins = clampInt(p.coins, 0, 0, 1_000_000_000);
    const addedAt = clampInt(p.addedAt, Date.now(), 0, Date.now() + 86_400_000);
    cleanParticipants.push({ id, name, coins, addedAt });
  }

  // Sanitize winners
  const cleanWinners: Winner[] = [];
  if (Array.isArray(record.winners)) {
    for (const item of record.winners.slice(0, MAX_WINNERS_RESTORE)) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const w = item as Record<string, unknown>;
      const name = typeof w.name === 'string' ? w.name.trim().slice(0, 120) : '';
      const numberVal = typeof w.number === 'number' && Number.isInteger(w.number) ? w.number : null;
      if (!name || numberVal === null || numberVal < 0 || numberVal > 1_000_000_000) continue;
      const id =
        typeof w.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(w.id.trim())
          ? w.id.trim()
          : generateUid();
      const participantId =
        typeof w.participantId === 'string' && w.participantId.trim().length > 0
          ? w.participantId.trim().slice(0, 64)
          : id;
      const prize = cleanString(w.prize, 'Prêmio Oficial', 120);
      const drawnAt = clampInt(w.drawnAt, Date.now(), 0, Date.now() + 86_400_000);
      cleanWinners.push({ id, participantId, name, number: numberVal, prize, drawnAt });
    }
  }

  // Sanitize allowlisted settings fields
  const rawSettings =
    record.settings && typeof record.settings === 'object' && !Array.isArray(record.settings)
      ? (record.settings as Record<string, unknown>)
      : {};

  const orderCandidate = rawSettings.order as TicketOrder;
  const drawModeCandidate = rawSettings.drawMode as DrawMode;
  const soundCandidate = rawSettings.winnerSound as WinnerSoundEffect;
  const rawPrizeImage = typeof rawSettings.prizeImage === 'string' ? rawSettings.prizeImage.trim() : '';
  const safePrizeImage = isSafeImageUrl(rawPrizeImage) ? rawPrizeImage : '';

  const sanitizedPrizes = Array.isArray(rawSettings.prizes)
    ? rawSettings.prizes
        .slice(0, 50)
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && !Array.isArray(item)))
        .map((pz, idx) => ({
          id:
            typeof pz.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(pz.id.trim())
              ? pz.id.trim()
              : `pz-${idx + 1}`,
          name: cleanString(pz.name, `${idx + 1}º Prêmio`, 120),
          rank: clampInt(pz.rank, idx + 1, 1, 100),
          winnerId: typeof pz.winnerId === 'string' ? pz.winnerId.trim().slice(0, 64) : undefined,
          winnerName: typeof pz.winnerName === 'string' ? pz.winnerName.trim().slice(0, 120) : undefined,
          ticketNumber:
            typeof pz.ticketNumber === 'number' && Number.isInteger(pz.ticketNumber) && pz.ticketNumber >= 0
              ? pz.ticketNumber
              : undefined,
        }))
    : currentSettings.prizes || DEFAULT_SETTINGS.prizes;

  const cleanSettings: RaffleSettings = {
    ...currentSettings,
    rate: clampInt(rawSettings.rate, currentSettings.rate, 1, 1_000_000_000),
    total: clampInt(rawSettings.total, currentSettings.total, 1, 1_000_000_000),
    start: clampInt(rawSettings.start, currentSettings.start, 0, 1_000_000_000),
    order: VALID_ORDERS.has(orderCandidate) ? orderCandidate : currentSettings.order,
    seed: clampInt(rawSettings.seed, secureRandomInt(4_000_000_000) + 1, 1, 4_294_967_295),
    exclude: typeof rawSettings.exclude === 'boolean' ? rawSettings.exclude : currentSettings.exclude,
    currentPrize: cleanString(rawSettings.currentPrize, currentSettings.currentPrize || '1º Prêmio', 120),
    spinDuration: clampInt(rawSettings.spinDuration, currentSettings.spinDuration || 3000, 500, 15000),
    drawMode: VALID_DRAW_MODES.has(drawModeCandidate) ? drawModeCandidate : currentSettings.drawMode,
    winnerSound: VALID_WINNER_SOUNDS.has(soundCandidate) ? soundCandidate : currentSettings.winnerSound,
    soundEnabled: typeof rawSettings.soundEnabled === 'boolean' ? rawSettings.soundEnabled : (currentSettings.soundEnabled ?? true),
    clearParticipantsOnFinish:
      typeof rawSettings.clearParticipantsOnFinish === 'boolean'
        ? rawSettings.clearParticipantsOnFinish
        : (currentSettings.clearParticipantsOnFinish ?? false),
    raffleCode: sanitizeRaffleCode(rawSettings.raffleCode) || currentSettings.raffleCode,
    organizerName: cleanString(rawSettings.organizerName, currentSettings.organizerName || 'Sorteador Oficial', 100),
    raffleTitle: cleanString(rawSettings.raffleTitle, currentSettings.raffleTitle || 'Sorteio GIO DA SORTE', 140),
    prizeName: cleanString(rawSettings.prizeName, currentSettings.prizeName || 'Prêmio Principal', 120),
    prizeImage: safePrizeImage,
    autoSequentialPrizes:
      typeof rawSettings.autoSequentialPrizes === 'boolean'
        ? rawSettings.autoSequentialPrizes
        : (currentSettings.autoSequentialPrizes ?? false),
    sequentialPrizeDelayMs: clampInt(rawSettings.sequentialPrizeDelayMs, currentSettings.sequentialPrizeDelayMs || 2500, 500, 10000),
    prizes: sanitizedPrizes,
  };

  return {
    ok: true,
    data: {
      settings: cleanSettings,
      participants: cleanParticipants,
      winners: cleanWinners,
    },
  };
}
