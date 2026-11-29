import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import {
  PublicRaffle,
  RaffleSettings,
  Participant,
  Winner,
  PublicRaffleLookupMatch,
} from '../types';
import { isSafeImageUrl, sanitizeRaffleCode } from './security';
import { hasOptionalHistoryConsent } from './privacyConsent';
import { DEFAULT_SETTINGS } from './raffleCore';

const HISTORY_STORAGE_KEY = 'giodasorte_raffle_history_v1';
const MY_NAME_STORAGE_KEY = 'giodasorte_my_name_v1';

export type LookupPublicRaffleOutcome =
  | {
      ok: true;
      results: PublicRaffleLookupMatch[];
      truncated: boolean;
      partialMinimumNotMet?: boolean;
    }
  | { ok: false; status: number; code: string; message: string };

interface ApiSanitizedSummary {
  code: string;
  title: string;
  organizerName: string;
  prizeName?: string;
  prizeImage?: string;
  rate?: number;
  total?: number;
  start?: number;
  usedCount?: number;
  winners?: Array<{
    id?: string;
    name: string;
    number: number;
    prize?: string;
    drawnAt?: number;
  }>;
  updatedAt?: string;
  isLive?: boolean;
}

function mapApiSummaryToPublicRaffle(summary: ApiSanitizedSummary): PublicRaffle | null {
  const cleanCode = sanitizeRaffleCode(summary.code);
  if (!cleanCode) return null;

  const rate =
    typeof summary.rate === 'number' && Number.isFinite(summary.rate) && summary.rate >= 1
      ? Math.floor(summary.rate)
      : DEFAULT_SETTINGS.rate;
  const total =
    typeof summary.total === 'number' && Number.isFinite(summary.total) && summary.total >= 1
      ? Math.floor(summary.total)
      : DEFAULT_SETTINGS.total;
  const start =
    typeof summary.start === 'number' && Number.isFinite(summary.start) && summary.start >= 0
      ? Math.floor(summary.start)
      : DEFAULT_SETTINGS.start;
  const organizerName = (summary.organizerName || 'Sorteador Oficial').trim().slice(0, 100);
  const title = (summary.title || 'Sorteio GIO DA SORTE').trim().slice(0, 140);
  const prizeName = (summary.prizeName || DEFAULT_SETTINGS.currentPrize || 'Prêmio Principal').trim().slice(0, 120);
  const prizeImage = isSafeImageUrl(summary.prizeImage) ? summary.prizeImage || '' : '';

  const winners: Winner[] = Array.isArray(summary.winners)
    ? summary.winners
        .filter((w) => w && typeof w.name === 'string' && typeof w.number === 'number')
        .map((w, idx) => ({
          id: typeof w.id === 'string' && w.id.trim() ? w.id.trim() : `pub-w-${idx + 1}`,
          participantId: '',
          name: w.name.trim(),
          number: Math.floor(w.number),
          prize: typeof w.prize === 'string' && w.prize.trim() ? w.prize.trim() : 'Prêmio',
          drawnAt: typeof w.drawnAt === 'number' && Number.isFinite(w.drawnAt) ? w.drawnAt : 0,
        }))
    : [];

  return {
    code: cleanCode,
    title,
    organizerName,
    settings: {
      ...DEFAULT_SETTINGS,
      rate,
      total,
      start,
      raffleCode: cleanCode,
      organizerName,
      raffleTitle: title,
      currentPrize: prizeName,
      prizeName,
      prizeImage,
    },
    participants: [],
    winners,
    usedCount:
      typeof summary.usedCount === 'number' && Number.isFinite(summary.usedCount)
        ? Math.max(0, Math.floor(summary.usedCount))
        : 0,
    isSanitizedPublicView: true,
    updatedAt: typeof summary.updatedAt === 'string' ? summary.updatedAt : new Date(0).toISOString(),
    isLive: typeof summary.isLive === 'boolean' ? summary.isLive : true,
  };
}

function stripSensitiveFieldsForHistory(raffle: PublicRaffle): PublicRaffle {
  const { supportPixKey: _pix, supportPaypalEmail: _pp, ...safeSettings } = raffle.settings || DEFAULT_SETTINGS;
  return {
    code: raffle.code,
    title: raffle.title,
    organizerName: raffle.organizerName,
    settings: {
      ...safeSettings,
      prizeImage: isSafeImageUrl(safeSettings.prizeImage) ? safeSettings.prizeImage || '' : '',
    },
    participants: [],
    winners: Array.isArray(raffle.winners)
      ? raffle.winners.map((w) => ({
          id: w.id,
          participantId: '',
          name: w.name,
          number: w.number,
          prize: w.prize,
          drawnAt: w.drawnAt,
        }))
      : [],
    usedCount:
      typeof raffle.usedCount === 'number'
        ? raffle.usedCount
        : Array.isArray(raffle.participants)
          ? raffle.participants.length
          : 0,
    isSanitizedPublicView: true,
    updatedAt: raffle.updatedAt,
    isLive: raffle.isLive,
  };
}

/**
 * Gets the saved participant name from local storage
 */
export function getSavedParticipantName(): string {
  try {
    return localStorage.getItem(MY_NAME_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

/**
 * Saves participant name to local storage
 */
export function saveParticipantName(name: string): void {
  if (!hasOptionalHistoryConsent()) return;
  try {
    localStorage.setItem(MY_NAME_STORAGE_KEY, name.trim().slice(0, 120));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Gets list of previously consulted raffles from local storage
 */
export function getSavedRafflesHistory(): PublicRaffle[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Adds or updates a sanitized raffle summary in local history
 */
export function saveRaffleToHistory(raffle: PublicRaffle): void {
  if (!hasOptionalHistoryConsent()) return;
  try {
    const sanitized = stripSensitiveFieldsForHistory(raffle);
    const history = getSavedRafflesHistory().filter((r) => r.code !== sanitized.code);
    history.unshift(sanitized);
    // Keep max 15 recent raffles
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 15)));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Removes a raffle from local history
 */
export function removeRaffleFromHistory(code: string): void {
  try {
    const history = getSavedRafflesHistory().filter((r) => r.code !== code);
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Publishes or updates a public raffle to Firestore (authenticated organizer only; strips private support/payment keys and validates image URLs)
 */
export async function publishPublicRaffle(
  code: string,
  organizerName: string,
  title: string,
  settings: RaffleSettings,
  participants: Participant[],
  winners: Winner[],
  userId: string = ''
): Promise<{ success: boolean; code: string; error?: string }> {
  const cleanCode = sanitizeRaffleCode(code);
  if (!cleanCode) {
    return { success: false, code: '', error: 'Código do sorteio inválido.' };
  }

  if (!userId || userId === 'organizer') {
    return {
      success: false,
      code: cleanCode,
      error: 'Faça login na sua conta de organizador para sincronizar o sorteio na nuvem.',
    };
  }

  // Strip private payment/contact keys so public_raffles never exposes sensitive host details
  const { supportPixKey: _pix, supportPaypalEmail: _pp, ...publicSettingsBase } = settings;
  const safeImage = isSafeImageUrl(publicSettingsBase.prizeImage) ? publicSettingsBase.prizeImage || '' : '';

  try {
    const docRef = doc(db, 'public_raffles', cleanCode);
    const payload: PublicRaffle = {
      code: cleanCode,
      userId,
      title: (title || 'Sorteio GIO DA SORTE').trim().slice(0, 140),
      organizerName: (organizerName || 'Sorteador Oficial').trim().slice(0, 100),
      settings: {
        ...publicSettingsBase,
        prizeImage: safeImage,
        raffleCode: cleanCode,
        organizerName: (organizerName || 'Sorteador Oficial').trim().slice(0, 100),
        raffleTitle: (title || 'Sorteio GIO DA SORTE').trim().slice(0, 140),
      },
      participants,
      winners,
      updatedAt: new Date().toISOString(),
      isLive: true,
    };
    await setDoc(docRef, payload);
    saveRaffleToHistory(payload);
    return { success: true, code: cleanCode };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('Failed to publish public raffle:', msg);
    return { success: false, code: cleanCode, error: msg };
  }
}

/**
 * Fetches a sanitized public raffle summary by its code via backend API
 */
export async function fetchPublicRaffle(code: string): Promise<PublicRaffle | null> {
  const cleanCode = sanitizeRaffleCode(code);
  if (!cleanCode) return null;

  try {
    const res = await fetch(`/api/public-raffles/${encodeURIComponent(cleanCode)}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (res.ok) {
      const data = (await res.json()) as ApiSanitizedSummary;
      const mapped = mapApiSummaryToPublicRaffle(data);
      if (mapped) {
        saveRaffleToHistory(mapped);
        return mapped;
      }
      return null;
    }

    if (res.status === 404 || res.status === 400) {
      return null;
    }

    if (res.status === 429) {
      const errBody = await res.json().catch(() => ({} as { message?: string }));
      throw new Error(errBody.message || 'Muitas consultas em sequência. Aguarde alguns segundos.');
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('aguard')) {
      throw error;
    }
    if (error instanceof Error && error.message.includes('Muitas consultas')) {
      throw error;
    }
    console.warn('Could not fetch from public raffle API, checking local history:', error);
  }

  // Fallback: check local history if offline/unavailable
  const history = getSavedRafflesHistory();
  const match = history.find((r) => r.code.toUpperCase() === cleanCode);
  return match ? stripSensitiveFieldsForHistory(match) : null;
}

/**
 * Searches public raffles via controlled backend API (sanitized summaries only)
 */
export async function searchPublicRaffles(term: string): Promise<PublicRaffle[]> {
  const cleanTerm = term.trim();
  const normalized = cleanTerm.toLowerCase();
  const historyMatches = getSavedRafflesHistory()
    .filter(
      (r) =>
        !normalized ||
        r.organizerName.toLowerCase().includes(normalized) ||
        r.title.toLowerCase().includes(normalized) ||
        r.code.toLowerCase().includes(normalized)
    )
    .map(stripSensitiveFieldsForHistory);

  if (normalized.length < 2) {
    return historyMatches;
  }

  try {
    const res = await fetch(`/api/public-raffles/search?q=${encodeURIComponent(cleanTerm)}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (res.status === 429) {
      const errBody = await res.json().catch(() => ({} as { message?: string }));
      throw new Error(errBody.message || 'Limite de pesquisas atingido. Aguarde alguns instantes.');
    }

    if (!res.ok) {
      return historyMatches;
    }

    const body = (await res.json()) as { results?: ApiSanitizedSummary[] };
    const apiResults = Array.isArray(body.results)
      ? body.results
          .map(mapApiSummaryToPublicRaffle)
          .filter((item): item is PublicRaffle => item !== null)
      : [];

    // Merge and deduplicate by code (preferring fresh API data)
    const map = new Map<string, PublicRaffle>();
    for (const r of historyMatches) {
      map.set(r.code, r);
    }
    for (const r of apiResults) {
      map.set(r.code, r);
    }
    return Array.from(map.values());
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Limite') || error.message.includes('Aguarde'))) {
      throw error;
    }
    console.warn('Public raffle search error:', error);
    return historyMatches;
  }
}

/**
 * Performs a controlled individual ticket/participant lookup via backend API
 */
export async function lookupPublicRaffle(
  code: string,
  mode: 'name' | 'number',
  queryText: string,
  signal?: AbortSignal
): Promise<LookupPublicRaffleOutcome> {
  const cleanCode = sanitizeRaffleCode(code);
  if (!cleanCode) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_RAFFLE_CODE',
      message: 'Código do sorteio inválido.',
    };
  }

  try {
    const res = await fetch(
      `/api/public-raffles/${encodeURIComponent(cleanCode)}/lookup?mode=${encodeURIComponent(mode)}&q=${encodeURIComponent(queryText.trim())}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal,
      }
    );

    const data = await res.json().catch(() => ({} as Record<string, unknown>));

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        code: typeof data.error === 'string' ? data.error : 'LOOKUP_FAILED',
        message:
          typeof data.message === 'string'
            ? data.message
            : 'Não foi possível consultar este bilhete agora.',
      };
    }

    return {
      ok: true,
      results: Array.isArray(data.results) ? (data.results as PublicRaffleLookupMatch[]) : [],
      truncated: Boolean(data.truncated),
      partialMinimumNotMet: Boolean(data.partialMinimumNotMet),
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, status: 0, code: 'ABORTED', message: '' };
    }
    return {
      ok: false,
      status: 503,
      code: 'NETWORK_ERROR',
      message: 'Não foi possível conectar ao servidor para consultar os bilhetes.',
    };
  }
}
