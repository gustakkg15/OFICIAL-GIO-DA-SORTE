import express, { type Request, type Response } from 'express';
import { getAdminFirestore } from '../firebaseAdmin';
import { computeRaffle, normalizeSearch } from '../../src/utils/raffleCore';
import type { ComputedRaffle, Participant, RaffleSettings, Winner } from '../../src/types';
import {
  PublicRaffleAntiEnumerationGuard,
  extractClientIp,
} from './rateLimiter';

const VALID_RAFFLE_CODE_RE = /^[A-Z0-9_-]{2,64}$/;
const MAX_PARTIAL_LOOKUP_RESULTS = 3;
const MAX_SEARCH_RESULTS = 8;
const MAX_SEARCH_CANDIDATES = 100;
const MAX_DATA_IMAGE_LENGTH = 1_500_000;
const MAX_IMAGE_URL_LENGTH = 1024;
const MIN_PARTIAL_NAME_LENGTH = 4;
const DEFAULT_SEARCH_CACHE_TTL_MS = 20_000;
const DEFAULT_RAFFLE_CACHE_TTL_MS = 15_000;
const MAX_RAFFLE_CACHE_ENTRIES = 150;

export interface RawPublicRaffleDoc {
  code?: unknown;
  userId?: unknown;
  title?: unknown;
  organizerName?: unknown;
  settings?: unknown;
  participants?: unknown;
  winners?: unknown;
  updatedAt?: unknown;
  isLive?: unknown;
}

export interface SanitizedPublicWinner {
  id: string;
  name: string;
  number: number;
  prize: string;
  drawnAt: number;
}

export interface SanitizedPublicRaffleSummary {
  code: string;
  title: string;
  organizerName: string;
  prizeName: string;
  prizeImage: string;
  rate: number;
  total: number;
  start: number;
  usedCount: number;
  winners: SanitizedPublicWinner[];
  updatedAt: string;
  isLive: boolean;
}

export interface SanitizedLookupParticipantMatch {
  matchType: 'exact' | 'partial';
  name: string;
  assignedTickets: number;
  hasWon: boolean;
  coins?: number;
  tickets?: number[];
  remainderCoins?: number;
  winProbability?: number;
}

export interface PublicRaffleStore {
  getByCode(code: string): Promise<RawPublicRaffleDoc | null>;
  listRecentPublicRaffles(limitCount: number): Promise<RawPublicRaffleDoc[]>;
}

export function createAdminPublicRaffleStore(): PublicRaffleStore {
  return {
    async getByCode(code: string): Promise<RawPublicRaffleDoc | null> {
      const db = getAdminFirestore();
      const snap = await db.collection('public_raffles').doc(code).get();
      if (!snap.exists) {
        return null;
      }
      return (snap.data() || {}) as RawPublicRaffleDoc;
    },
    async listRecentPublicRaffles(limitCount: number): Promise<RawPublicRaffleDoc[]> {
      const db = getAdminFirestore();
      const safeLimit = Math.min(MAX_SEARCH_CANDIDATES, Math.max(1, Math.floor(limitCount)));
      try {
        const snap = await db
          .collection('public_raffles')
          .orderBy('updatedAt', 'desc')
          .limit(safeLimit)
          .get();
        return snap.docs.map((d) => (d.data() || {}) as RawPublicRaffleDoc);
      } catch {
        // Fallback only if index/legacy doc lacks updatedAt ordering
        const snap = await db.collection('public_raffles').limit(safeLimit).get();
        return snap.docs.map((d) => (d.data() || {}) as RawPublicRaffleDoc);
      }
    },
  };
}

function isSafeImageUrlServer(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('/assets/') && !trimmed.includes('..') && trimmed.length <= 256) {
    return trimmed;
  }

  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= MAX_DATA_IMAGE_LENGTH ? trimmed : '';
  }

  if (trimmed.length > MAX_IMAGE_URL_LENGTH) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    if (parsed.username || parsed.password) return '';
    if (!parsed.hostname || parsed.hostname.length > 253) return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function clampInt(raw: unknown, fallback: number, min: number, max: number): number {
  const n = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function sanitizeControlChars(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function sanitizePublicCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().replace(/^#+/, '').toUpperCase();
  return VALID_RAFFLE_CODE_RE.test(cleaned) ? cleaned : '';
}

interface ParsedInternalRaffleState {
  code: string;
  title: string;
  organizerName: string;
  prizeName: string;
  prizeImage: string;
  settings: RaffleSettings;
  participants: Participant[];
  winners: Winner[];
  sanitizedWinners: SanitizedPublicWinner[];
  updatedAt: string;
  isLive: boolean;
}

function parseInternalRaffleState(
  raw: RawPublicRaffleDoc,
  fallbackCode: string
): ParsedInternalRaffleState {
  const rawSettings =
    raw.settings && typeof raw.settings === 'object' && !Array.isArray(raw.settings)
      ? (raw.settings as Record<string, unknown>)
      : {};

  const code = sanitizePublicCode(raw.code) || fallbackCode;
  const title =
    sanitizeControlChars(raw.title, 160) ||
    sanitizeControlChars(rawSettings.raffleTitle, 160) ||
    'Sorteio GIO DA SORTE';
  const organizerName =
    sanitizeControlChars(raw.organizerName, 128) ||
    sanitizeControlChars(rawSettings.organizerName, 128) ||
    'Sorteador Oficial';
  const prizeName =
    sanitizeControlChars(rawSettings.prizeName, 120) ||
    sanitizeControlChars(rawSettings.currentPrize, 120) ||
    'Prêmio Principal';
  const prizeImage = isSafeImageUrlServer(rawSettings.prizeImage);

  const rate = clampInt(rawSettings.rate, 100, 1, 1_000_000_000);
  const total = clampInt(rawSettings.total, 100, 1, 1_000_000_000);
  const start = clampInt(rawSettings.start, 1, 0, 1_000_000_000);
  const seed = clampInt(rawSettings.seed, 42, -2_147_483_648, 2_147_483_647);
  const order =
    rawSettings.order === 'asc' || rawSettings.order === 'desc' || rawSettings.order === 'random'
      ? rawSettings.order
      : 'asc';
  const exclude = typeof rawSettings.exclude === 'boolean' ? rawSettings.exclude : true;

  const settings: RaffleSettings = {
    rate,
    total,
    start,
    order,
    seed,
    exclude,
    currentPrize: prizeName,
    spinDuration: 3000,
    prizes: [],
    drawMode: 'drum',
    raffleCode: code,
    organizerName,
    raffleTitle: title,
    prizeName,
    prizeImage,
  };

  const participants: Participant[] = Array.isArray(raw.participants)
    ? raw.participants
        .slice(0, 10_000)
        .filter((item): item is Record<string, unknown> =>
          Boolean(item && typeof item === 'object' && !Array.isArray(item))
        )
        .map((p, idx) => {
          const name = sanitizeControlChars(p.name, 140);
          if (!name) return null;
          return {
            id: sanitizeControlChars(p.id, 128) || `p-${idx + 1}`,
            name,
            coins: clampInt(p.coins, 0, 0, 1_000_000_000),
            addedAt: clampInt(p.addedAt, 0, 0, 9_999_999_999_999),
          };
        })
        .filter((p): p is Participant => p !== null)
    : [];

  const winners: Winner[] = [];
  const sanitizedWinners: SanitizedPublicWinner[] = [];

  if (Array.isArray(raw.winners)) {
    for (let i = 0; i < Math.min(raw.winners.length, 1000); i++) {
      const item = raw.winners[i];
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const w = item as Record<string, unknown>;
      const name = sanitizeControlChars(w.name, 140);
      const rawNum = w.number !== undefined ? w.number : w.ticket;
      const num = typeof rawNum === 'number' && Number.isInteger(rawNum) ? rawNum : null;
      if (!name || num === null || num < 0 || num > 1_000_000_000) continue;

      const id = sanitizeControlChars(w.id, 128) || `w-${i + 1}`;
      const participantId = sanitizeControlChars(w.participantId, 128);
      const prize = sanitizeControlChars(w.prize, 120) || 'Prêmio';
      const drawnAt = clampInt(w.drawnAt, 0, 0, 9_999_999_999_999);

      winners.push({
        id,
        participantId,
        name,
        number: num,
        prize,
        drawnAt,
      });

      sanitizedWinners.push({
        id,
        name,
        number: num,
        prize,
        drawnAt,
      });
    }
  }

  const updatedAt =
    sanitizeControlChars(raw.updatedAt, 64) || new Date(0).toISOString();
  const isLive = typeof raw.isLive === 'boolean' ? raw.isLive : true;

  return {
    code,
    title,
    organizerName,
    prizeName,
    prizeImage,
    settings,
    participants,
    winners,
    sanitizedWinners,
    updatedAt,
    isLive,
  };
}

/**
 * Computes `usedCount` in O(N) integer arithmetic without allocating ticket arrays or running PRNG shuffles.
 * Matches `computeRaffle(participants, settings, winners).usedCount` exactly (respecting 10M random cap).
 */
function computeUsedCountFast(participants: Participant[], settings: RaffleSettings): number {
  const safeTotal = Number.isFinite(settings.total) ? Math.max(0, Math.floor(settings.total)) : 0;
  const effectiveCapacity =
    settings.order === 'random' ? Math.min(safeTotal, 10_000_000) : safeTotal;
  const safeRate = Number.isFinite(settings.rate) && settings.rate > 0 ? settings.rate : 0;
  if (safeRate <= 0 || effectiveCapacity <= 0) return 0;

  let used = 0;
  for (const p of participants) {
    const safeCoins = Number.isFinite(p.coins) ? Math.max(0, p.coins) : 0;
    const wanted = Math.floor(safeCoins / safeRate);
    used += Math.min(wanted, Math.max(0, effectiveCapacity - used));
    if (used >= effectiveCapacity) break;
  }
  return used;
}

function buildPublicSummaryFast(
  raw: RawPublicRaffleDoc,
  fallbackCode: string
): SanitizedPublicRaffleSummary {
  const state = parseInternalRaffleState(raw, fallbackCode);
  const usedCount = computeUsedCountFast(state.participants, state.settings);

  return {
    code: state.code,
    title: state.title,
    organizerName: state.organizerName,
    prizeName: state.prizeName,
    prizeImage: state.prizeImage,
    rate: state.settings.rate,
    total: state.settings.total,
    start: state.settings.start,
    usedCount,
    winners: state.sanitizedWinners,
    updatedAt: state.updatedAt,
    isLive: state.isLive,
  };
}

export interface CreatePublicRaffleRouterOptions {
  store?: PublicRaffleStore;
  guard?: PublicRaffleAntiEnumerationGuard;
  searchCacheTtlMs?: number;
  raffleCacheTtlMs?: number;
  nowFn?: () => number;
}

interface CachedSearchEntry {
  summaries: SanitizedPublicRaffleSummary[];
  expiresAt: number;
}

interface CachedRaffleEntry {
  summary: SanitizedPublicRaffleSummary;
  state: ParsedInternalRaffleState;
  computed: ComputedRaffle;
  wonIds: Set<string>;
  expiresAt: number;
}

export function createPublicRaffleRouter(options: CreatePublicRaffleRouterOptions = {}) {
  const router = express.Router();
  const store = options.store ?? createAdminPublicRaffleStore();
  const guard = options.guard ?? new PublicRaffleAntiEnumerationGuard();
  const searchCacheTtlMs = options.searchCacheTtlMs ?? DEFAULT_SEARCH_CACHE_TTL_MS;
  const raffleCacheTtlMs = options.raffleCacheTtlMs ?? DEFAULT_RAFFLE_CACHE_TTL_MS;
  const nowFn = options.nowFn ?? (() => Date.now());

  // Process-local bounded TTL caches (zero Redis/external cost; multi-instance Cloud Run containers
  // each keep independent short-lived 15-20s caches).
  let searchCache: CachedSearchEntry | null = null;
  const raffleCache = new Map<string, CachedRaffleEntry>();

  async function getCachedSearchSummaries(): Promise<SanitizedPublicRaffleSummary[]> {
    const now = nowFn();
    if (searchCacheTtlMs > 0 && searchCache && searchCache.expiresAt > now) {
      return searchCache.summaries;
    }

    const docs = await store.listRecentPublicRaffles(MAX_SEARCH_CANDIDATES);
    const summaries: SanitizedPublicRaffleSummary[] = [];

    for (const rawDoc of docs) {
      const docCode = sanitizePublicCode(rawDoc.code);
      if (!docCode) continue;
      summaries.push(buildPublicSummaryFast(rawDoc, docCode));
    }

    // Deterministic sort by updatedAt descending so most recent active raffles surface first
    summaries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    if (searchCacheTtlMs > 0) {
      searchCache = {
        summaries,
        expiresAt: now + searchCacheTtlMs,
      };
    }

    return summaries;
  }

  async function getCachedRaffleComputed(code: string): Promise<CachedRaffleEntry | null> {
    const now = nowFn();
    if (raffleCacheTtlMs > 0) {
      const cached = raffleCache.get(code);
      if (cached && cached.expiresAt > now) {
        raffleCache.delete(code);
        raffleCache.set(code, cached);
        return cached;
      }
      if (cached) {
        raffleCache.delete(code);
      }
    }

    const rawDoc = await store.getByCode(code);
    if (!rawDoc) return null;

    const state = parseInternalRaffleState(rawDoc, code);
    const computed = computeRaffle(state.participants, state.settings, state.winners);
    const wonIds = new Set(state.winners.map((w) => w.participantId));
    const summary: SanitizedPublicRaffleSummary = {
      code: state.code,
      title: state.title,
      organizerName: state.organizerName,
      prizeName: state.prizeName,
      prizeImage: state.prizeImage,
      rate: state.settings.rate,
      total: state.settings.total,
      start: state.settings.start,
      usedCount: computed.usedCount,
      winners: state.sanitizedWinners,
      updatedAt: state.updatedAt,
      isLive: state.isLive,
    };

    const entry: CachedRaffleEntry = {
      summary,
      state,
      computed,
      wonIds,
      expiresAt: now + raffleCacheTtlMs,
    };

    if (raffleCacheTtlMs > 0) {
      if (raffleCache.size >= MAX_RAFFLE_CACHE_ENTRIES) {
        for (const [k, v] of raffleCache.entries()) {
          if (v.expiresAt <= now) raffleCache.delete(k);
        }
        while (raffleCache.size >= MAX_RAFFLE_CACHE_ENTRIES) {
          const oldest = raffleCache.keys().next().value;
          if (oldest === undefined) break;
          raffleCache.delete(oldest);
        }
      }
      raffleCache.set(code, entry);
    }

    return entry;
  }

  // Global per-IP limiter for all public raffle endpoints
  router.use((req: Request, res: Response, next) => {
    const ip = extractClientIp(req);
    const check = guard.checkGlobalIp(ip);
    if (!check.allowed) {
      if (check.retryAfterSec) {
        res.setHeader('Retry-After', String(check.retryAfterSec));
      }
      res.status(429).json({
        error: check.code || 'RATE_LIMIT_EXCEEDED',
        message: check.message || 'Muitas requisições em sequência.',
      });
      return;
    }
    next();
  });

  // 1. Controlled public search by organizer name, title, or code (returns sanitized summaries only)
  router.get('/search', async (req: Request, res: Response) => {
    const ip = extractClientIp(req);
    const searchLimit = guard.checkSearchIp(ip);
    if (!searchLimit.allowed) {
      if (searchLimit.retryAfterSec) {
        res.setHeader('Retry-After', String(searchLimit.retryAfterSec));
      }
      res.status(429).json({
        error: searchLimit.code || 'RATE_LIMIT_EXCEEDED',
        message: searchLimit.message,
      });
      return;
    }

    const rawQ = req.query.q;
    if (typeof rawQ !== 'string') {
      res.status(400).json({
        error: 'INVALID_SEARCH_QUERY',
        message: 'Informe um termo de pesquisa válido.',
      });
      return;
    }

    const cleanQ = sanitizeControlChars(rawQ, 64);
    const normQ = normalizeSearch(cleanQ);
    if (normQ.length < 2) {
      res.status(400).json({
        error: 'QUERY_TOO_SHORT',
        message: 'Digite pelo menos 2 caracteres para pesquisar sorteios.',
      });
      return;
    }

    try {
      const summaries = await getCachedSearchSummaries();
      const matches: SanitizedPublicRaffleSummary[] = [];

      for (const summary of summaries) {
        const hayOrganizer = normalizeSearch(summary.organizerName);
        const hayTitle = normalizeSearch(summary.title);
        const hayCode = normalizeSearch(summary.code);

        if (hayOrganizer.includes(normQ) || hayTitle.includes(normQ) || hayCode.includes(normQ)) {
          matches.push(summary);
          if (matches.length >= MAX_SEARCH_RESULTS) break;
        }
      }

      res.json({ results: matches });
    } catch {
      res.status(503).json({
        error: 'PUBLIC_RAFFLE_SEARCH_UNAVAILABLE',
        message: 'Não foi possível consultar sorteios públicos no momento.',
      });
    }
  });

  // 2. Sanitized public raffle projection by code (no userId, no participants[], no private settings)
  router.get('/:code', async (req: Request, res: Response) => {
    const cleanCode = sanitizePublicCode(req.params.code);
    if (!cleanCode) {
      res.status(400).json({
        error: 'INVALID_RAFFLE_CODE',
        message: 'Código do sorteio inválido.',
      });
      return;
    }

    try {
      const cached = await getCachedRaffleComputed(cleanCode);
      if (!cached) {
        res.status(404).json({
          error: 'RAFFLE_NOT_FOUND',
          message: 'Sorteio público não encontrado.',
        });
        return;
      }

      res.json(cached.summary);
    } catch {
      res.status(503).json({
        error: 'PUBLIC_RAFFLE_UNAVAILABLE',
        message: 'Não foi possível carregar os dados públicos deste sorteio no momento.',
      });
    }
  });

  // 3. Controlled participant/ticket lookup with anti-enumeration & minimized partial projections
  router.get('/:code/lookup', async (req: Request, res: Response) => {
    const cleanCode = sanitizePublicCode(req.params.code);
    if (!cleanCode) {
      res.status(400).json({
        error: 'INVALID_RAFFLE_CODE',
        message: 'Código do sorteio inválido.',
      });
      return;
    }

    const rawMode = req.query.mode;
    if (rawMode !== 'name' && rawMode !== 'number') {
      res.status(400).json({
        error: 'INVALID_LOOKUP_MODE',
        message: 'Modo de consulta inválido. Utilize "name" ou "number".',
      });
      return;
    }

    const rawQ = req.query.q;
    if (typeof rawQ !== 'string' || !rawQ.trim()) {
      res.status(400).json({
        error: 'EMPTY_QUERY',
        message: 'Informe um nome ou número de bilhete para consultar.',
      });
      return;
    }

    const trimmedQ = sanitizeControlChars(rawQ, 80);
    if (rawQ.trim().length > 80) {
      res.status(400).json({
        error: 'QUERY_TOO_LONG',
        message: 'O termo de consulta excede o tamanho máximo permitido (80 caracteres).',
      });
      return;
    }

    let normalizedKey = '';
    let parsedNumber: number | undefined;

    if (rawMode === 'name') {
      normalizedKey = normalizeSearch(trimmedQ);
      if (normalizedKey.length < 2) {
        res.status(400).json({
          error: 'QUERY_TOO_SHORT',
          message: 'Digite pelo menos 2 caracteres para pesquisar por nome.',
        });
        return;
      }
    } else {
      if (!/^\d{1,10}$/.test(trimmedQ)) {
        res.status(400).json({
          error: 'INVALID_TICKET_NUMBER',
          message: 'Digite um número de bilhete inteiro válido.',
        });
        return;
      }
      const numVal = Number(trimmedQ);
      if (!Number.isSafeInteger(numVal) || numVal < 0 || numVal > 1_000_000_000) {
        res.status(400).json({
          error: 'INVALID_TICKET_NUMBER',
          message: 'Número de bilhete fora da faixa permitida.',
        });
        return;
      }
      parsedNumber = numVal;
      normalizedKey = String(numVal);
    }

    const ip = extractClientIp(req);
    const guardCheck = guard.checkLookup(ip, cleanCode, rawMode, normalizedKey, parsedNumber);
    if (!guardCheck.allowed) {
      if (guardCheck.retryAfterSec) {
        res.setHeader('Retry-After', String(guardCheck.retryAfterSec));
      }
      res.status(429).json({
        error: guardCheck.code || 'RATE_LIMIT_EXCEEDED',
        message: guardCheck.message,
      });
      return;
    }

    try {
      const cached = await getCachedRaffleComputed(cleanCode);
      if (!cached) {
        res.status(404).json({
          error: 'RAFFLE_NOT_FOUND',
          message: 'Sorteio público não encontrado.',
        });
        return;
      }

      const { state, computed, wonIds } = cached;

      const toExactMatch = (
        alloc: (typeof computed.allocations)[number]
      ): SanitizedLookupParticipantMatch => ({
        matchType: 'exact',
        name: alloc.participant.name,
        coins: alloc.participant.coins,
        assignedTickets: alloc.assignedTickets,
        tickets: alloc.tickets,
        remainderCoins: alloc.remainderCoins,
        winProbability: alloc.winProbability,
        hasWon: wonIds.has(alloc.participant.id),
      });

      const toPartialMatch = (
        alloc: (typeof computed.allocations)[number]
      ): SanitizedLookupParticipantMatch => ({
        matchType: 'partial',
        name: alloc.participant.name,
        assignedTickets: alloc.assignedTickets,
        hasWon: wonIds.has(alloc.participant.id),
      });

      if (rawMode === 'name') {
        const allowPartial = normalizedKey.length >= MIN_PARTIAL_NAME_LENGTH;
        const exact: (typeof computed.allocations)[number][] = [];
        const prefix: (typeof computed.allocations)[number][] = [];
        const partial: (typeof computed.allocations)[number][] = [];

        for (const alloc of computed.allocations) {
          const normName = normalizeSearch(alloc.participant.name);
          if (normName === normalizedKey) {
            exact.push(alloc);
          } else if (allowPartial) {
            if (normName.startsWith(normalizedKey)) {
              prefix.push(alloc);
            } else if (normName.includes(normalizedKey)) {
              partial.push(alloc);
            }
          }
        }

        const exactResults = exact.slice(0, MAX_PARTIAL_LOOKUP_RESULTS).map(toExactMatch);
        const remainingSlots = Math.max(0, MAX_PARTIAL_LOOKUP_RESULTS - exactResults.length);
        const partialPool = [...prefix, ...partial];
        const partialResults = partialPool.slice(0, remainingSlots).map(toPartialMatch);
        const results = [...exactResults, ...partialResults];
        const totalMatches = exact.length + partialPool.length;

        res.json({
          code: state.code,
          mode: 'name',
          results,
          truncated: totalMatches > MAX_PARTIAL_LOOKUP_RESULTS,
          partialMinimumNotMet: !allowPartial && exactResults.length === 0,
        });
        return;
      }

      // mode === 'number' (always exact ticket number lookup)
      const matched = computed.allocations.find((alloc) => alloc.tickets.includes(parsedNumber!));
      res.json({
        code: state.code,
        mode: 'number',
        results: matched ? [toExactMatch(matched)] : [],
        truncated: false,
      });
    } catch {
      res.status(503).json({
        error: 'PUBLIC_RAFFLE_LOOKUP_UNAVAILABLE',
        message: 'Não foi possível consultar os bilhetes no momento.',
      });
    }
  });

  return router;
}
