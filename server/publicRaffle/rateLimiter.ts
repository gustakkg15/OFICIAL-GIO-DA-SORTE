import type { Request } from 'express';

interface WindowBucket {
  count: number;
  resetAt: number;
}

interface LookupHistoryEntry {
  key: string;
  mode: 'name' | 'number';
  normalizedQuery: string;
  numericValue?: number;
  timestamp: number;
}

interface NumericQueryEntry {
  value: number;
  timestamp: number;
}

interface EnumerationTracker {
  window1m: WindowBucket;
  window15m: WindowBucket;
  recentQueries: LookupHistoryEntry[];
  numericHistory: NumericQueryEntry[];
  consecutiveNumericSteps: number;
  lastNumericValue: number | null;
  blockedUntil: number;
}

interface CodeBudgetTracker {
  window1m: WindowBucket;
  distinctQueries: Map<string, number>;
  shortNameQueries: Map<string, number>;
  numericQueries: Map<number, number>;
  blockedUntil: number;
}

export interface RateCheckResult {
  allowed: boolean;
  retryAfterSec?: number;
  code?: 'RATE_LIMIT_EXCEEDED' | 'ENUMERATION_PROTECTION_TRIGGERED';
  message?: string;
}

export interface AntiEnumerationConfig {
  globalIpMaxPerMin: number;
  searchIpMaxPerMin: number;
  lookupIpCodeMaxPerMin: number;
  lookupIpCodeMaxPer15Min: number;
  maxDistinctQueriesPer10Min: number;
  maxShortNameQueriesPer10Min: number;
  shortNameMaxLength: number;
  maxConsecutiveNumericSteps: number;
  maxNumericStepStride: number;
  maxClusteredNumericCount: number;
  numericClusterWindowSpan: number;
  sweepCooldownMs: number;
  codeMaxLookupsPerMin: number;
  codeMaxDistinctQueriesPer10Min: number;
  codeMaxShortNameQueriesPer10Min: number;
  codeMaxNumericLookupsPer10Min: number;
  maxTrackedEntries: number;
}

export const DEFAULT_ANTI_ENUMERATION_CONFIG: AntiEnumerationConfig = {
  globalIpMaxPerMin: 45,
  searchIpMaxPerMin: 15,
  lookupIpCodeMaxPerMin: 20,
  lookupIpCodeMaxPer15Min: 45,
  maxDistinctQueriesPer10Min: 12,
  maxShortNameQueriesPer10Min: 5,
  shortNameMaxLength: 4,
  maxConsecutiveNumericSteps: 4, // Blocks on the 5th consecutive numeric progression step (|Δ| in 1..15)
  maxNumericStepStride: 15,
  maxClusteredNumericCount: 5, // Blocks if 5+ distinct numbers fall in a narrow window or arithmetic stride
  numericClusterWindowSpan: 30,
  sweepCooldownMs: 5 * 60_000,
  codeMaxLookupsPerMin: 120,
  codeMaxDistinctQueriesPer10Min: 90,
  codeMaxShortNameQueriesPer10Min: 20,
  codeMaxNumericLookupsPer10Min: 30,
  maxTrackedEntries: 2000,
};

export function extractClientIp(req: Request): string {
  return (req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

function hasArithmeticProgressionOrCluster(
  sortedDistinct: number[],
  minCount: number,
  maxWindowSpan: number
): boolean {
  if (sortedDistinct.length < minCount) return false;

  // 1. Sliding window density check (catches alternating probes like 1, 100, 2, 101, 3, 102 or 1, 5, 2, 7, 4)
  for (let i = 0; i <= sortedDistinct.length - minCount; i++) {
    if (sortedDistinct[i + minCount - 1] - sortedDistinct[i] <= maxWindowSpan) {
      return true;
    }
  }

  // 2. Constant stride progression check (catches wide arithmetic sweeps like 10, 30, 50, 70, 90)
  const strideCounts = new Map<number, number>();
  for (let i = 1; i < sortedDistinct.length; i++) {
    const diff = sortedDistinct[i] - sortedDistinct[i - 1];
    if (diff > 0) {
      const count = (strideCounts.get(diff) || 0) + 1;
      if (count >= minCount - 1) return true;
      strideCounts.set(diff, count);
    }
  }

  return false;
}

/**
 * Zero-dependency in-memory rate limiter + anti-enumeration guard compatible with Express/Cloud Run.
 *
 * Hardening highlights (Phase 2.2):
 * - Hard-bounded Maps (`maxTrackedEntries`) with expired-first purge + strict LRU eviction.
 * - Numeric sweep detection covers non-±1 strides (`1..15`), narrow clusters, and arithmetic sweeps,
 *   and preserves numeric history across interleaved `mode=name` queries.
 * - Combined distinct-query & short-query budgets (`<= 4` chars) prevent partial/mixed enumeration.
 * - Per-`raffleCode` IP-independent budget caps distributed scraping across rotating IPs.
 *
 * Multi-instance Cloud Run limitation:
 * - State resides in process memory per container instance (no Redis or paid external store).
 * - Under horizontal autoscaling to K instances, per-instance counters multiply by ~K.
 */
export class PublicRaffleAntiEnumerationGuard {
  private readonly cfg: AntiEnumerationConfig;
  private readonly globalBuckets = new Map<string, WindowBucket>();
  private readonly searchBuckets = new Map<string, WindowBucket>();
  private readonly lookupTrackers = new Map<string, EnumerationTracker>();
  private readonly codeTrackers = new Map<string, CodeBudgetTracker>();
  private readonly nowFn: () => number;

  constructor(
    config: Partial<AntiEnumerationConfig> = {},
    nowFn: () => number = () => Date.now()
  ) {
    this.cfg = { ...DEFAULT_ANTI_ENUMERATION_CONFIG, ...config };
    this.nowFn = nowFn;
  }

  private getLru<T>(map: Map<string, T>, key: string): T | undefined {
    const val = map.get(key);
    if (val !== undefined) {
      map.delete(key);
      map.set(key, val);
    }
    return val;
  }

  private setBoundedLru<T>(
    map: Map<string, T>,
    key: string,
    val: T,
    isExpired: (entry: T) => boolean
  ): void {
    if (map.has(key)) {
      map.delete(key);
      map.set(key, val);
      return;
    }

    if (map.size >= this.cfg.maxTrackedEntries) {
      for (const [k, existing] of map.entries()) {
        if (isExpired(existing)) {
          map.delete(k);
        }
      }
      while (map.size >= this.cfg.maxTrackedEntries) {
        const oldestKey = map.keys().next().value;
        if (oldestKey === undefined) break;
        map.delete(oldestKey);
      }
    }

    map.set(key, val);
  }

  getTrackedCounts(): { global: number; search: number; lookup: number; code: number } {
    return {
      global: this.globalBuckets.size,
      search: this.searchBuckets.size,
      lookup: this.lookupTrackers.size,
      code: this.codeTrackers.size,
    };
  }

  checkGlobalIp(ip: string): RateCheckResult {
    const now = this.nowFn();
    const existing = this.getLru(this.globalBuckets, ip);
    if (!existing || existing.resetAt <= now) {
      this.setBoundedLru(
        this.globalBuckets,
        ip,
        { count: 1, resetAt: now + 60_000 },
        (b) => b.resetAt <= now
      );
      return { allowed: true };
    }

    if (existing.count >= this.cfg.globalIpMaxPerMin) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Muitas consultas em sequência. Aguarde alguns segundos antes de tentar novamente.',
      };
    }

    existing.count += 1;
    return { allowed: true };
  }

  checkSearchIp(ip: string): RateCheckResult {
    const now = this.nowFn();
    const existing = this.getLru(this.searchBuckets, ip);
    if (!existing || existing.resetAt <= now) {
      this.setBoundedLru(
        this.searchBuckets,
        ip,
        { count: 1, resetAt: now + 60_000 },
        (b) => b.resetAt <= now
      );
      return { allowed: true };
    }

    if (existing.count >= this.cfg.searchIpMaxPerMin) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Limite de pesquisas de sorteios atingido. Aguarde alguns instantes.',
      };
    }

    existing.count += 1;
    return { allowed: true };
  }

  private getOrCreateCodeTracker(raffleCode: string, now: number): CodeBudgetTracker {
    let codeTracker = this.getLru(this.codeTrackers, raffleCode);
    if (!codeTracker) {
      codeTracker = {
        window1m: { count: 0, resetAt: now + 60_000 },
        distinctQueries: new Map(),
        shortNameQueries: new Map(),
        numericQueries: new Map(),
        blockedUntil: 0,
      };
      this.setBoundedLru(
        this.codeTrackers,
        raffleCode,
        codeTracker,
        (c) => c.window1m.resetAt <= now && c.blockedUntil <= now && c.distinctQueries.size === 0
      );
    }

    const cutoff10m = now - 10 * 60_000;
    for (const [k, ts] of codeTracker.distinctQueries.entries()) {
      if (ts <= cutoff10m) codeTracker.distinctQueries.delete(k);
    }
    for (const [k, ts] of codeTracker.shortNameQueries.entries()) {
      if (ts <= cutoff10m) codeTracker.shortNameQueries.delete(k);
    }
    for (const [k, ts] of codeTracker.numericQueries.entries()) {
      if (ts <= cutoff10m) codeTracker.numericQueries.delete(k);
    }
    if (codeTracker.window1m.resetAt <= now) {
      codeTracker.window1m = { count: 0, resetAt: now + 60_000 };
    }

    return codeTracker;
  }

  checkLookup(
    ip: string,
    raffleCode: string,
    mode: 'name' | 'number',
    normalizedQuery: string,
    numericValue?: number
  ): RateCheckResult {
    const now = this.nowFn();
    const trackerKey = `${ip}::${raffleCode}`;
    let tracker = this.getLru(this.lookupTrackers, trackerKey);

    if (!tracker) {
      tracker = {
        window1m: { count: 0, resetAt: now + 60_000 },
        window15m: { count: 0, resetAt: now + 15 * 60_000 },
        recentQueries: [],
        numericHistory: [],
        consecutiveNumericSteps: 0,
        lastNumericValue: null,
        blockedUntil: 0,
      };
      this.setBoundedLru(
        this.lookupTrackers,
        trackerKey,
        tracker,
        (t) => t.window15m.resetAt <= now && t.blockedUntil <= now
      );
    }

    if (tracker.blockedUntil > now) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((tracker.blockedUntil - now) / 1000)),
        code: 'ENUMERATION_PROTECTION_TRIGGERED',
        message:
          'Consultas em sequência bloqueadas temporariamente para proteção de privacidade dos participantes.',
      };
    }

    if (tracker.window1m.resetAt <= now) {
      tracker.window1m = { count: 0, resetAt: now + 60_000 };
    }
    if (tracker.window15m.resetAt <= now) {
      tracker.window15m = { count: 0, resetAt: now + 15 * 60_000 };
    }

    if (tracker.window1m.count >= this.cfg.lookupIpCodeMaxPerMin) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((tracker.window1m.resetAt - now) / 1000)),
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Muitas consultas para este sorteio. Aguarde um minuto e tente novamente.',
      };
    }

    if (tracker.window15m.count >= this.cfg.lookupIpCodeMaxPer15Min) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((tracker.window15m.resetAt - now) / 1000)),
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Limite temporário de consultas atingido para este sorteio. Tente novamente mais tarde.',
      };
    }

    // Per-raffleCode IP-independent budget check (mitigates IP rotation & distributed scraping)
    const codeTracker = this.getOrCreateCodeTracker(raffleCode, now);
    if (codeTracker.blockedUntil > now) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((codeTracker.blockedUntil - now) / 1000)),
        code: 'ENUMERATION_PROTECTION_TRIGGERED',
        message:
          'Este sorteio atingiu temporariamente o limite de consultas de proteção anti-varredura. Aguarde alguns minutos.',
      };
    }

    if (codeTracker.window1m.count >= this.cfg.codeMaxLookupsPerMin) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((codeTracker.window1m.resetAt - now) / 1000)),
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Muitas consultas simultâneas neste sorteio. Aguarde alguns segundos.',
      };
    }

    const queryKey = `${mode}:${normalizedQuery}`;

    if (!codeTracker.distinctQueries.has(queryKey)) {
      if (codeTracker.distinctQueries.size >= this.cfg.codeMaxDistinctQueriesPer10Min) {
        codeTracker.blockedUntil = now + Math.min(this.cfg.sweepCooldownMs, 120_000);
        return {
          allowed: false,
          retryAfterSec: Math.ceil(Math.min(this.cfg.sweepCooldownMs, 120_000) / 1000),
          code: 'ENUMERATION_PROTECTION_TRIGGERED',
          message:
            'Limite global de consultas distintas atingido para este sorteio. Aguarde alguns instantes.',
        };
      }
    }

    if (mode === 'name' && normalizedQuery.length <= this.cfg.shortNameMaxLength) {
      if (!codeTracker.shortNameQueries.has(queryKey)) {
        if (codeTracker.shortNameQueries.size >= this.cfg.codeMaxShortNameQueriesPer10Min) {
          return {
            allowed: false,
            retryAfterSec: 60,
            code: 'ENUMERATION_PROTECTION_TRIGGERED',
            message:
              'Muitas consultas por nomes curtos neste sorteio. Informe o nome completo ou aguarde um minuto.',
          };
        }
      }
    }

    if (mode === 'number' && typeof numericValue === 'number' && Number.isInteger(numericValue)) {
      if (!codeTracker.numericQueries.has(numericValue)) {
        if (codeTracker.numericQueries.size >= this.cfg.codeMaxNumericLookupsPer10Min) {
          return {
            allowed: false,
            retryAfterSec: 60,
            code: 'ENUMERATION_PROTECTION_TRIGGERED',
            message:
              'Muitas consultas por números diferentes neste sorteio. Aguarde um minuto antes de consultar outros bilhetes.',
          };
        }
      }
    }

    // Prune per-IP query history older than 10 minutes
    const tenMinCutoff = now - 10 * 60_000;
    tracker.recentQueries = tracker.recentQueries.filter((q) => q.timestamp > tenMinCutoff);
    tracker.numericHistory = tracker.numericHistory.filter((n) => n.timestamp > tenMinCutoff);

    const alreadyQueried = tracker.recentQueries.some((q) => q.key === queryKey);

    // Numeric sweep detection: NEVER reset numericHistory when interleaved with mode='name'!
    if (mode === 'number' && typeof numericValue === 'number' && Number.isInteger(numericValue)) {
      if (tracker.lastNumericValue !== null && tracker.lastNumericValue !== numericValue) {
        const delta = Math.abs(numericValue - tracker.lastNumericValue);
        if (delta >= 1 && delta <= this.cfg.maxNumericStepStride) {
          tracker.consecutiveNumericSteps += 1;
        } else {
          tracker.consecutiveNumericSteps = 0;
        }
      }
      tracker.lastNumericValue = numericValue;
      tracker.numericHistory.push({ value: numericValue, timestamp: now });

      const distinctSortedNums = Array.from(new Set(tracker.numericHistory.map((n) => n.value))).sort(
        (a, b) => a - b
      );
      const clusterOrStrideDetected = hasArithmeticProgressionOrCluster(
        distinctSortedNums,
        this.cfg.maxClusteredNumericCount,
        this.cfg.numericClusterWindowSpan
      );

      if (
        tracker.consecutiveNumericSteps >= this.cfg.maxConsecutiveNumericSteps ||
        clusterOrStrideDetected
      ) {
        tracker.blockedUntil = now + this.cfg.sweepCooldownMs;
        tracker.consecutiveNumericSteps = 0;
        return {
          allowed: false,
          retryAfterSec: Math.ceil(this.cfg.sweepCooldownMs / 1000),
          code: 'ENUMERATION_PROTECTION_TRIGGERED',
          message:
            'Padrão de varredura numérica detectado. Consultas temporariamente bloqueadas para proteger a privacidade.',
        };
      }
    }

    if (!alreadyQueried) {
      const distinctCount = new Set(tracker.recentQueries.map((q) => q.key)).size;
      if (distinctCount >= this.cfg.maxDistinctQueriesPer10Min) {
        tracker.blockedUntil = now + this.cfg.sweepCooldownMs;
        return {
          allowed: false,
          retryAfterSec: Math.ceil(this.cfg.sweepCooldownMs / 1000),
          code: 'ENUMERATION_PROTECTION_TRIGGERED',
          message:
            'Muitas buscas distintas em sequência. Aguarde alguns minutos antes de realizar novas consultas.',
        };
      }

      if (mode === 'name' && normalizedQuery.length <= this.cfg.shortNameMaxLength) {
        const shortDistinctCount = new Set(
          tracker.recentQueries
            .filter(
              (q) => q.mode === 'name' && q.normalizedQuery.length <= this.cfg.shortNameMaxLength
            )
            .map((q) => q.key)
        ).size;
        if (shortDistinctCount >= this.cfg.maxShortNameQueriesPer10Min) {
          tracker.blockedUntil = now + this.cfg.sweepCooldownMs;
          return {
            allowed: false,
            retryAfterSec: Math.ceil(this.cfg.sweepCooldownMs / 1000),
            code: 'ENUMERATION_PROTECTION_TRIGGERED',
            message:
              'Muitas buscas por prefixos curtos em sequência. Informe o nome completo ou aguarde alguns minutos.',
          };
        }
      }

      tracker.recentQueries.push({
        key: queryKey,
        mode,
        normalizedQuery,
        numericValue,
        timestamp: now,
      });
    }

    // Commit counters across IP+code tracker and raffleCode global budget
    tracker.window1m.count += 1;
    tracker.window15m.count += 1;

    codeTracker.window1m.count += 1;
    codeTracker.distinctQueries.set(queryKey, now);
    if (mode === 'name' && normalizedQuery.length <= this.cfg.shortNameMaxLength) {
      codeTracker.shortNameQueries.set(queryKey, now);
    }
    if (mode === 'number' && typeof numericValue === 'number' && Number.isInteger(numericValue)) {
      codeTracker.numericQueries.set(numericValue, now);
    }

    return { allowed: true };
  }
}
