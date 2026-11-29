import express, { type Request, type Response, type NextFunction } from 'express';
import { tiktokAdapter } from './adapters/tiktokAdapter';
import { instagramAdapter } from './adapters/instagramAdapter';
import { validateSocialUrl, isSupportedPlatform } from './urlValidator';
import { verifyFirebaseIdToken } from './firebaseTokenVerifier';
import { AdminFirestoreCoordinator } from './firestoreCoordinator';
import {
  CommentDrawEngine,
  DrawEngineError,
  MAX_SNAPSHOT_ENTRIES,
  MAX_WINNERS_PER_DRAW,
  isSharedSealKeyConfigured,
  verifyDrawCertificate,
} from './drawEngine';
import type {
  CollectionStatus,
  DataOrigin,
  DrawRulesSnapshot,
  DrawWinnerRecord,
  FrozenCommentEntry,
} from './types';

interface RateBucket {
  count: number;
  resetAt: number;
}

function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, RateBucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    const now = Date.now();
    const bucket = buckets.get(ip);

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      if (buckets.size > 2000) {
        for (const [k, v] of buckets.entries()) {
          if (v.resetAt <= now) buckets.delete(k);
        }
      }
      next();
      return;
    }

    if (bucket.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Muitas solicitações em sequência. Aguarde alguns segundos e tente novamente.',
      });
      return;
    }

    bucket.count += 1;
    next();
  };
}

function sanitizeShortText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function isValidDataOrigin(value: unknown): value is DataOrigin {
  return (
    value === 'manual_paste' ||
    value === 'manual_csv' ||
    value === 'manual_txt' ||
    value === 'official_auto'
  );
}

function isValidCollectionStatus(value: unknown): value is CollectionStatus {
  return value === 'unavailable' || value === 'partial' || value === 'complete';
}

function isSafeAvatarUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim() || value.length > 1024) return undefined;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

function parseEntries(raw: unknown): FrozenCommentEntry[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_SNAPSHOT_ENTRIES) {
    return null;
  }
  const entries: FrozenCommentEntry[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    const rec = item as Record<string, unknown>;
    const id = sanitizeShortText(rec.id, 100) || `entry_${i + 1}`;
    const participantKey = sanitizeShortText(rec.participantKey, 120);
    const handle = sanitizeShortText(rec.handle, 80);
    const displayName = sanitizeShortText(rec.displayName, 140) || handle;
    const text = sanitizeShortText(rec.text, 600);
    if (!participantKey || !handle) return null;

    const rawLikes = rec.likesCount;
    const likesCount =
      typeof rawLikes === 'number' && Number.isFinite(rawLikes) && rawLikes >= 0
        ? Math.min(1_000_000_000, Math.floor(rawLikes))
        : undefined;

    entries.push({
      id,
      participantKey,
      handle,
      displayName,
      text,
      likesCount,
      avatarUrl: isSafeAvatarUrl(rec.avatarUrl),
      commentedAt: sanitizeShortText(rec.commentedAt, 64) || undefined,
    });
  }
  return entries;
}

function parseRules(raw: unknown): DrawRulesSnapshot | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const participationMode =
    rec.participationMode === 'one_per_comment' ? 'one_per_comment' : 'one_per_person';
  const winnerCount =
    typeof rec.winnerCount === 'number' && Number.isInteger(rec.winnerCount)
      ? rec.winnerCount
      : 1;
  const minMentions =
    typeof rec.minMentions === 'number' && Number.isInteger(rec.minMentions)
      ? Math.max(0, Math.min(20, rec.minMentions))
      : 0;

  if (winnerCount < 1 || winnerCount > MAX_WINNERS_PER_DRAW) return null;

  return {
    participationMode,
    requiredKeyword: sanitizeShortText(rec.requiredKeyword, 120),
    minMentions,
    winnerCount,
    allowRepeatWinners: Boolean(rec.allowRepeatWinners),
    excludedCommentCount:
      typeof rec.excludedCommentCount === 'number' && Number.isFinite(rec.excludedCommentCount)
        ? Math.max(0, Math.floor(rec.excludedCommentCount))
        : 0,
    excludedParticipantCount:
      typeof rec.excludedParticipantCount === 'number' && Number.isFinite(rec.excludedParticipantCount)
        ? Math.max(0, Math.floor(rec.excludedParticipantCount))
        : 0,
  };
}

export type TokenVerifierFn = typeof verifyFirebaseIdToken;

export interface CommentRaffleRouterOptions {
  engine?: CommentDrawEngine;
  tokenVerifier?: TokenVerifierFn;
}

function hasSpoofedIdentityField(body: Record<string, unknown>, verifiedUid: string): boolean {
  for (const field of ['ownerUid', 'actorUid', 'userId']) {
    if (body[field] !== undefined && body[field] !== null) {
      if (typeof body[field] !== 'string' || body[field] !== verifiedUid) {
        return true;
      }
    }
  }
  return false;
}

export function createCommentRaffleRouter(
  customEngineOrOptions?: CommentDrawEngine | CommentRaffleRouterOptions
) {
  const router = express.Router();
  const options: CommentRaffleRouterOptions =
    customEngineOrOptions instanceof CommentDrawEngine
      ? { engine: customEngineOrOptions }
      : customEngineOrOptions ?? {};
  const coordinator = new AdminFirestoreCoordinator();
  const engine = options.engine ?? new CommentDrawEngine(coordinator);
  const verifyToken = options.tokenVerifier ?? verifyFirebaseIdToken;

  // Scoped payload cap strictly for Comment Raffle endpoints (fits up to 2,500 comments safely)
  router.use(express.json({ limit: '1mb' }));

  // 1. Public module capabilities & readiness status (never exposes secrets)
  router.get('/status', createRateLimiter(60, 60_000), (_req, res) => {
    res.json({
      supportedPlatforms: ['tiktok', 'instagram'],
      coordinationMode: 'firestore_atomic_precondition',
      sharedSealKeyConfigured: isSharedSealKeyConfigured(),
      maxSnapshotEntries: MAX_SNAPSHOT_ENTRIES,
      maxWinnersPerDraw: MAX_WINNERS_PER_DRAW,
    });
  });

  // 2. Inspect TikTok or Instagram link via official permitted oEmbed only (no scraping / no OAuth)
  router.post('/inspect', createRateLimiter(30, 60_000), async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const validation = validateSocialUrl(body.url);

    if (!validation.ok) {
      res.status(400).json({
        error: validation.code,
        message: validation.message,
      });
      return;
    }

    try {
      const adapter = validation.link.platform === 'tiktok' ? tiktokAdapter : instagramAdapter;
      const result = await adapter.inspectLink(validation.link);
      res.json(result);
    } catch {
      res.status(502).json({
        error: 'INSPECT_FAILED',
        message: 'Não foi possível consultar os metadados públicos desta publicação no momento.',
      });
    }
  });

  // 3. Commit (freeze eligible snapshot in Cloud Firestore with SHA-256 + sealed CSPRNG seed)
  router.post('/commit', createRateLimiter(20, 60_000), async (req, res) => {
    const authResult = await verifyToken(req.headers.authorization);
    if (!authResult.ok) {
      res.status(401).json({ error: authResult.code, message: authResult.message });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (hasSpoofedIdentityField(body, authResult.user.uid)) {
      res.status(403).json({
        error: 'OWNER_UID_SPOOF_REJECTED',
        message: 'Identidade do proprietário deve corresponder exclusivamente ao usuário autenticado.',
      });
      return;
    }
    const raffleId = sanitizeShortText(body.raffleId, 120);
    const title = sanitizeShortText(body.title, 160) || 'Sorteio por Comentário';
    const platform = body.platform;
    const sourceUrl = sanitizeShortText(body.sourceUrl, 2048);
    const postId = sanitizeShortText(body.postId, 120);
    const dataOrigin = body.dataOrigin;
    const collectionStatus = body.collectionStatus;

    if (!/^[a-zA-Z0-9_-]{4,120}$/.test(raffleId)) {
      res.status(400).json({ error: 'INVALID_RAFFLE_ID', message: 'Identificador de sorteio inválido.' });
      return;
    }
    if (!isSupportedPlatform(platform)) {
      res.status(400).json({
        error: 'PLATFORM_NOT_SUPPORTED',
        message: 'Plataforma inválida. Utilize TikTok ou Instagram.',
      });
      return;
    }
    const urlCheck = validateSocialUrl(sourceUrl);
    if (!urlCheck.ok || urlCheck.link.platform !== platform) {
      res.status(400).json({
        error: 'INVALID_SOURCE_URL',
        message: 'Link da publicação inválido para a plataforma selecionada.',
      });
      return;
    }
    if (!isValidDataOrigin(dataOrigin)) {
      res.status(400).json({ error: 'INVALID_DATA_ORIGIN', message: 'Origem dos comentários inválida.' });
      return;
    }
    if (!isValidCollectionStatus(collectionStatus)) {
      res.status(400).json({ error: 'INVALID_COLLECTION_STATUS', message: 'Estado da coleta inválido.' });
      return;
    }

    const rules = parseRules(body.rules);
    if (!rules) {
      res.status(400).json({ error: 'INVALID_RULES', message: 'Regras de sorteio inválidas.' });
      return;
    }

    const entries = parseEntries(body.entries);
    if (!entries) {
      res.status(400).json({
        error: 'INVALID_ENTRIES',
        message: `Lista de participações inválida ou excede o limite de ${MAX_SNAPSHOT_ENTRIES.toLocaleString('pt-BR')} entradas.`,
      });
      return;
    }

    try {
      const committed = await engine.commitSnapshot(
        {
          raffleId,
          title,
          platform,
          sourceUrl: urlCheck.link.normalizedUrl,
          postId: postId || urlCheck.link.postId,
          dataOrigin,
          collectionStatus,
          rules,
          entries,
        },
        authResult.user
      );
      res.status(201).json(committed);
    } catch (err) {
      if (err instanceof DrawEngineError) {
        res.status(err.statusCode).json({ error: err.code, message: err.message });
        return;
      }
      console.error('[CommentRaffle] Commit error:', err instanceof Error ? err.message : String(err));
      res.status(500).json({
        error: 'COMMIT_FAILED',
        message: 'Não foi possível congelar o snapshot do sorteio na nuvem. Verifique sua conexão e tente novamente.',
      });
    }
  });

  // 4. Execute authoritative backend CSPRNG draw with atomic Firestore precondition & idempotency
  router.post('/draw', createRateLimiter(20, 60_000), async (req, res) => {
    const authResult = await verifyToken(req.headers.authorization);
    if (!authResult.ok) {
      res.status(401).json({ error: authResult.code, message: authResult.message });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (hasSpoofedIdentityField(body, authResult.user.uid)) {
      res.status(403).json({
        error: 'OWNER_UID_SPOOF_REJECTED',
        message: 'Identidade do proprietário deve corresponder exclusivamente ao usuário autenticado.',
      });
      return;
    }
    const snapshotId = sanitizeShortText(body.snapshotId, 128);
    const idempotencyKey = sanitizeShortText(body.idempotencyKey, 128);

    if (!snapshotId || !idempotencyKey) {
      res.status(400).json({
        error: 'MISSING_DRAW_PARAMS',
        message: 'Parâmetros snapshotId e idempotencyKey são obrigatórios.',
      });
      return;
    }

    try {
      const result = await engine.executeDraw({ snapshotId, idempotencyKey }, authResult.user);
      res.status(200).json(result);
    } catch (err) {
      if (err instanceof DrawEngineError) {
        res.status(err.statusCode).json({ error: err.code, message: err.message });
        return;
      }
      console.error('[CommentRaffle] Draw error:', err instanceof Error ? err.message : String(err));
      res.status(500).json({
        error: 'DRAW_FAILED',
        message: 'Não foi possível concluir o sorteio autoritativo no servidor.',
      });
    }
  });

  // 5. Public independent cryptographic verification of any draw certificate
  router.post('/verify', createRateLimiter(60, 60_000), (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const executionId = sanitizeShortText(body.executionId, 160);
    const raffleId = sanitizeShortText(body.raffleId, 128);
    const snapshotHash = sanitizeShortText(body.snapshotHash, 128);
    const commitmentHash = sanitizeShortText(body.commitmentHash, 128);
    const serverSeedRevealed = sanitizeShortText(body.serverSeedRevealed, 128);
    const resultHash = sanitizeShortText(body.resultHash, 128);
    const winners = Array.isArray(body.winners) ? (body.winners as DrawWinnerRecord[]) : null;

    if (
      !executionId ||
      !raffleId ||
      snapshotHash.length !== 64 ||
      commitmentHash.length !== 64 ||
      serverSeedRevealed.length !== 64 ||
      resultHash.length !== 64 ||
      !winners
    ) {
      res.status(400).json({
        error: 'INVALID_CERTIFICATE_PAYLOAD',
        message: 'Dados do certificado incompletos para verificação criptográfica.',
      });
      return;
    }

    const verification = verifyDrawCertificate({
      executionId,
      raffleId,
      snapshotHash,
      commitmentHash,
      serverSeedRevealed,
      resultHash,
      winners,
    });

    res.json(verification);
  });

  return router;
}
