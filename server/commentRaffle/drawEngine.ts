import crypto from 'node:crypto';
import type {
  CollectionStatus,
  CoordinatorAuthContext,
  DataOrigin,
  DrawAuditRecord,
  DrawCoordinator,
  DrawExecutionRecord,
  DrawRulesSnapshot,
  DrawWinnerRecord,
  FrozenCommentEntry,
  FrozenDrawSnapshotRecord,
  SealKeyMode,
  SupportedPlatform,
} from './types';

export const DRAW_ALGORITHM_LABEL = 'Node.js CSPRNG crypto.randomInt + SHA-256 Commit-Reveal';
export const MAX_SNAPSHOT_ENTRIES = 2500;
export const MAX_WINNERS_PER_DRAW = 50;

const DEV_EPHEMERAL_SEAL_KEY = crypto.randomBytes(32);

export class DrawEngineError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = 'DrawEngineError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function resolveSealKey(): { key: Buffer; mode: SealKeyMode } {
  const configuredSecret =
    process.env.COMMENT_RAFFLE_SEAL_KEY?.trim() || process.env.SOCIAL_TOKEN_ENCRYPTION_KEY?.trim();

  if (configuredSecret && configuredSecret.length >= 16) {
    const derived = crypto
      .createHash('sha256')
      .update(`gio-comment-raffle-seal-v1:${configuredSecret}`, 'utf8')
      .digest();
    return { key: derived, mode: 'env_shared_secret' };
  }

  // Fail closed in production so multi-instance Cloud Run never relies on an ephemeral per-process key
  if (process.env.NODE_ENV === 'production') {
    throw new DrawEngineError(
      503,
      'MULTI_INSTANCE_SEAL_KEY_MISSING',
      'Segredo compartilhado de selagem Commit-Reveal ausente no ambiente de produção. Configure SOCIAL_TOKEN_ENCRYPTION_KEY ou COMMENT_RAFFLE_SEAL_KEY antes de executar sorteios multi-instância.'
    );
  }

  return { key: DEV_EPHEMERAL_SEAL_KEY, mode: 'dev_ephemeral_only' };
}

export function isSharedSealKeyConfigured(): boolean {
  const configuredSecret =
    process.env.COMMENT_RAFFLE_SEAL_KEY?.trim() || process.env.SOCIAL_TOKEN_ENCRYPTION_KEY?.trim();
  return Boolean(configuredSecret && configuredSecret.length >= 16);
}

export function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

export function sealServerSeed(serverSeedHex: string, key: Buffer): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(serverSeedHex, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1.${iv.toString('base64url')}.${authTag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function unsealServerSeed(sealed: string, key: Buffer): string {
  const parts = sealed.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new DrawEngineError(500, 'INVALID_SEALED_SEED', 'Formato da semente selada inválido.');
  }
  try {
    const iv = Buffer.from(parts[1], 'base64url');
    const authTag = Buffer.from(parts[2], 'base64url');
    const ciphertext = Buffer.from(parts[3], 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    throw new DrawEngineError(
      409,
      'SEAL_KEY_MISMATCH',
      'Não foi possível abrir o selo criptográfico do snapshot (chave de selagem divergente ou sessão reiniciada em desenvolvimento). Congele um novo snapshot para sortear.'
    );
  }
}

export function getDataOriginLabel(origin: DataOrigin): string {
  switch (origin) {
    case 'manual_csv':
      return 'Importação Manual (Arquivo CSV)';
    case 'manual_txt':
      return 'Importação Manual (Arquivo TXT)';
    case 'official_auto':
      return 'Coleta Automática Oficial';
    case 'manual_paste':
    default:
      return 'Importação Manual (Texto Colado)';
  }
}

export function getDataAuthenticityDisclaimer(origin: DataOrigin, platform: SupportedPlatform): string {
  const platformName = platform === 'tiktok' ? 'TikTok' : 'Instagram';
  if (origin === 'official_auto') {
    return `Comentários coletados via integração oficial autorizada do ${platformName} e congelados em snapshot SHA-256 antes do sorteio.`;
  }
  return `Os participantes e comentários deste sorteio foram fornecidos por importação manual do organizador e vinculados à publicação do ${platformName}. Este certificado comprova a integridade matemática e imparcialidade da seleção sobre a lista congelada, não comprovando autenticidade direta nos servidores do ${platformName}.`;
}

export function computeCanonicalSnapshotHash(payload: {
  raffleId: string;
  platform: SupportedPlatform;
  sourceUrl: string;
  dataOrigin: DataOrigin;
  rules: DrawRulesSnapshot;
  entries: FrozenCommentEntry[];
}): string {
  const canonical = {
    version: 1,
    raffleId: payload.raffleId,
    platform: payload.platform,
    sourceUrl: payload.sourceUrl,
    dataOrigin: payload.dataOrigin,
    rules: {
      participationMode: payload.rules.participationMode,
      requiredKeyword: payload.rules.requiredKeyword,
      minMentions: payload.rules.minMentions,
      winnerCount: payload.rules.winnerCount,
      allowRepeatWinners: payload.rules.allowRepeatWinners,
      excludedCommentCount: payload.rules.excludedCommentCount,
      excludedParticipantCount: payload.rules.excludedParticipantCount,
    },
    entries: payload.entries.map((entry, idx) => ({
      i: idx,
      id: entry.id,
      participantKey: entry.participantKey,
      handle: entry.handle,
      displayName: entry.displayName,
      text: entry.text,
      likesCount: typeof entry.likesCount === 'number' ? entry.likesCount : null,
    })),
  };
  return sha256Hex(JSON.stringify(canonical));
}

export function computeCommitmentHash(
  serverSeedHex: string,
  snapshotHash: string,
  raffleId: string
): string {
  return sha256Hex(`${serverSeedHex}:${snapshotHash}:${raffleId}`);
}

export function computeResultHash(payload: {
  executionId: string;
  snapshotHash: string;
  commitmentHash: string;
  serverSeedRevealed: string;
  winners: DrawWinnerRecord[];
}): string {
  return sha256Hex(
    JSON.stringify({
      executionId: payload.executionId,
      snapshotHash: payload.snapshotHash,
      commitmentHash: payload.commitmentHash,
      serverSeedRevealed: payload.serverSeedRevealed,
      winners: payload.winners.map((w) => ({
        rank: w.rank,
        entryId: w.entryId,
        participantKey: w.participantKey,
        handle: w.handle,
        drawnIndex: w.drawnIndex,
        poolSizeAtDraw: w.poolSizeAtDraw,
      })),
    })
  );
}

export interface CommitSnapshotInput {
  raffleId: string;
  title: string;
  platform: SupportedPlatform;
  sourceUrl: string;
  postId: string;
  dataOrigin: DataOrigin;
  collectionStatus: CollectionStatus;
  rules: DrawRulesSnapshot;
  entries: FrozenCommentEntry[];
}

export interface CommitSnapshotOutput {
  snapshotId: string;
  raffleId: string;
  snapshotHash: string;
  commitmentHash: string;
  eligibleEntriesCount: number;
  uniqueParticipantsCount: number;
  frozenAt: string;
  sealKeyMode: SealKeyMode;
  coordinationMode: 'firestore_atomic_precondition';
}

export interface ExecuteDrawInput {
  snapshotId: string;
  idempotencyKey: string;
}

export interface ExecuteDrawOutput {
  execution: DrawExecutionRecord;
  idempotentReplay: boolean;
}

export class CommentDrawEngine {
  private readonly coordinator: DrawCoordinator;

  constructor(coordinator: DrawCoordinator) {
    this.coordinator = coordinator;
  }

  async commitSnapshot(
    input: CommitSnapshotInput,
    auth: CoordinatorAuthContext
  ): Promise<CommitSnapshotOutput> {
    if (!input.entries.length) {
      throw new DrawEngineError(
        400,
        'NO_ELIGIBLE_ENTRIES',
        'Não há participações elegíveis após aplicar as regras do sorteio.'
      );
    }

    if (input.entries.length > MAX_SNAPSHOT_ENTRIES) {
      throw new DrawEngineError(
        400,
        'SNAPSHOT_TOO_LARGE',
        `O snapshot suporta até ${MAX_SNAPSHOT_ENTRIES.toLocaleString('pt-BR')} participações elegíveis por sorteio.`
      );
    }

    const serializedEntriesBytes = Buffer.byteLength(JSON.stringify(input.entries), 'utf8');
    if (serializedEntriesBytes > 850_000) {
      throw new DrawEngineError(
        400,
        'SNAPSHOT_TOO_LARGE',
        'A lista de comentários excede o limite de armazenamento seguro por sorteio (850 KB). Reduza filtros ou divida em lotes.'
      );
    }

    const uniqueParticipants = new Set(input.entries.map((e) => e.participantKey));
    const maxWinnersPossible = input.rules.allowRepeatWinners
      ? input.entries.length
      : uniqueParticipants.size;

    if (input.rules.winnerCount < 1 || input.rules.winnerCount > MAX_WINNERS_PER_DRAW) {
      throw new DrawEngineError(
        400,
        'INVALID_WINNER_COUNT',
        `A quantidade de vencedores deve estar entre 1 e ${MAX_WINNERS_PER_DRAW}.`
      );
    }

    if (input.rules.winnerCount > maxWinnersPossible) {
      throw new DrawEngineError(
        400,
        'INSUFFICIENT_PARTICIPANTS',
        `Quantidade de vencedores (${input.rules.winnerCount}) excede os elegíveis disponíveis (${maxWinnersPossible}).`
      );
    }

    const { key: sealKey, mode: sealKeyMode } = resolveSealKey();
    const snapshotId = `snap_${Date.now().toString(36)}_${crypto.randomBytes(8).toString('hex')}`;
    const frozenAt = new Date().toISOString();

    const snapshotHash = computeCanonicalSnapshotHash({
      raffleId: input.raffleId,
      platform: input.platform,
      sourceUrl: input.sourceUrl,
      dataOrigin: input.dataOrigin,
      rules: input.rules,
      entries: input.entries,
    });

    const serverSeed = crypto.randomBytes(32).toString('hex');
    const commitmentHash = computeCommitmentHash(serverSeed, snapshotHash, input.raffleId);
    const sealedServerSeed = sealServerSeed(serverSeed, sealKey);

    const snapshotRecord: FrozenDrawSnapshotRecord = {
      id: snapshotId,
      raffleId: input.raffleId,
      ownerUid: auth.uid,
      title: input.title,
      platform: input.platform,
      sourceUrl: input.sourceUrl,
      postId: input.postId,
      dataOrigin: input.dataOrigin,
      dataOriginLabel: getDataOriginLabel(input.dataOrigin),
      collectionStatus: input.collectionStatus,
      rules: input.rules,
      eligibleEntriesCount: input.entries.length,
      uniqueParticipantsCount: uniqueParticipants.size,
      snapshotHash,
      commitmentHash,
      sealedServerSeed,
      sealKeyMode,
      frozenAt,
      entries: input.entries,
    };

    const auditRecord: DrawAuditRecord = {
      id: `audit_commit_${snapshotId}`,
      raffleId: input.raffleId,
      ownerUid: auth.uid,
      actorUid: auth.uid,
      action: 'SNAPSHOT_COMMITTED',
      snapshotId,
      snapshotHash,
      commitmentHash,
      dataOrigin: input.dataOrigin,
      createdAt: frozenAt,
    };

    const persisted = await this.coordinator.createSnapshotAtomic(snapshotRecord, auditRecord, auth);
    if (!persisted.created) {
      throw new DrawEngineError(409, 'SNAPSHOT_CONFLICT', 'Conflito ao registrar snapshot. Tente novamente.');
    }

    return {
      snapshotId,
      raffleId: input.raffleId,
      snapshotHash,
      commitmentHash,
      eligibleEntriesCount: snapshotRecord.eligibleEntriesCount,
      uniqueParticipantsCount: snapshotRecord.uniqueParticipantsCount,
      frozenAt,
      sealKeyMode,
      coordinationMode: 'firestore_atomic_precondition',
    };
  }

  async executeDraw(
    input: ExecuteDrawInput,
    auth: CoordinatorAuthContext
  ): Promise<ExecuteDrawOutput> {
    const cleanSnapshotId = input.snapshotId.trim();
    const cleanIdempotencyKey = input.idempotencyKey.trim();

    if (!/^[a-zA-Z0-9_-]{8,128}$/.test(cleanSnapshotId)) {
      throw new DrawEngineError(400, 'INVALID_SNAPSHOT_ID', 'Identificador de snapshot inválido.');
    }
    if (!/^[a-zA-Z0-9_:-]{8,128}$/.test(cleanIdempotencyKey)) {
      throw new DrawEngineError(400, 'INVALID_IDEMPOTENCY_KEY', 'Chave de idempotência inválida.');
    }

    // 1. Load immutable snapshot directly from Firestore (never trust client-resent entries)
    //    Checking snapshot first avoids an unnecessary pre-read on non-existent execution docs.
    const snapshot = await this.coordinator.getSnapshot(cleanSnapshotId, auth);
    if (!snapshot) {
      throw new DrawEngineError(404, 'SNAPSHOT_NOT_FOUND', 'Snapshot do sorteio não encontrado.');
    }
    if (snapshot.ownerUid !== auth.uid) {
      throw new DrawEngineError(403, 'FORBIDDEN', 'Você não tem permissão para sortear este snapshot.');
    }

    // 2. Check if this snapshot already has a persisted execution (returns null if not yet drawn)
    const existingExecution = await this.coordinator.getExecutionBySnapshotId(cleanSnapshotId, auth);
    if (existingExecution) {
      if (existingExecution.ownerUid !== auth.uid) {
        throw new DrawEngineError(403, 'FORBIDDEN', 'Você não tem permissão para acessar este sorteio.');
      }
      if (existingExecution.idempotencyKey === cleanIdempotencyKey) {
        return { execution: existingExecution, idempotentReplay: true };
      }
      throw new DrawEngineError(
        409,
        'ALREADY_DRAWN',
        'Este snapshot já foi sorteado anteriormente. Congele um novo snapshot para realizar outro sorteio.'
      );
    }

    // 3. Re-verify snapshot integrity and unseal serverSeed
    const recomputedSnapshotHash = computeCanonicalSnapshotHash({
      raffleId: snapshot.raffleId,
      platform: snapshot.platform,
      sourceUrl: snapshot.sourceUrl,
      dataOrigin: snapshot.dataOrigin,
      rules: snapshot.rules,
      entries: snapshot.entries,
    });

    if (recomputedSnapshotHash !== snapshot.snapshotHash) {
      throw new DrawEngineError(
        409,
        'SNAPSHOT_INTEGRITY_FAILED',
        'Integridade do snapshot comprometida (hash divergente).'
      );
    }

    const { key: sealKey } = resolveSealKey();
    const serverSeedRevealed = unsealServerSeed(snapshot.sealedServerSeed, sealKey);
    const expectedCommitment = computeCommitmentHash(
      serverSeedRevealed,
      snapshot.snapshotHash,
      snapshot.raffleId
    );
    if (expectedCommitment !== snapshot.commitmentHash) {
      throw new DrawEngineError(
        409,
        'COMMITMENT_VERIFICATION_FAILED',
        'Falha ao verificar o compromisso criptográfico Commit-Reveal.'
      );
    }

    // 4. Authoritative CSPRNG selection using Node.js crypto.randomInt (zero modulo bias)
    let pool = [...snapshot.entries];
    const winners: DrawWinnerRecord[] = [];
    const targetWinners = Math.min(snapshot.rules.winnerCount, MAX_WINNERS_PER_DRAW);

    for (let rank = 1; rank <= targetWinners; rank++) {
      if (pool.length === 0) break;
      const poolSizeAtDraw = pool.length;
      const drawnIndex = crypto.randomInt(0, poolSizeAtDraw);
      const selected = pool[drawnIndex];

      winners.push({
        rank,
        entryId: selected.id,
        participantKey: selected.participantKey,
        handle: selected.handle,
        displayName: selected.displayName,
        commentText: selected.text,
        likesCount: selected.likesCount,
        avatarUrl: selected.avatarUrl,
        drawnIndex,
        poolSizeAtDraw,
      });

      if (!snapshot.rules.allowRepeatWinners) {
        pool = pool.filter((entry) => entry.participantKey !== selected.participantKey);
      } else {
        // Even if repeat winners are allowed, avoid drawing the exact same single comment twice when other comments exist
        if (pool.length > 1) {
          pool = pool.filter((entry) => entry.id !== selected.id);
        }
      }
    }

    if (winners.length === 0) {
      throw new DrawEngineError(400, 'NO_WINNER_SELECTED', 'Nenhum vencedor pôde ser selecionado.');
    }

    const executionId = `exec_${snapshot.id}`;
    const executedAt = new Date().toISOString();
    const resultHash = computeResultHash({
      executionId,
      snapshotHash: snapshot.snapshotHash,
      commitmentHash: snapshot.commitmentHash,
      serverSeedRevealed,
      winners,
    });

    const executionRecord: DrawExecutionRecord = {
      id: executionId,
      snapshotId: snapshot.id,
      raffleId: snapshot.raffleId,
      ownerUid: auth.uid,
      title: snapshot.title,
      platform: snapshot.platform,
      sourceUrl: snapshot.sourceUrl,
      postId: snapshot.postId,
      dataOrigin: snapshot.dataOrigin,
      dataOriginLabel: snapshot.dataOriginLabel || getDataOriginLabel(snapshot.dataOrigin),
      dataAuthenticityDisclaimer: getDataAuthenticityDisclaimer(snapshot.dataOrigin, snapshot.platform),
      algorithm: DRAW_ALGORITHM_LABEL,
      coordinationMode: 'firestore_atomic_precondition',
      sealKeyMode: snapshot.sealKeyMode,
      snapshotHash: snapshot.snapshotHash,
      commitmentHash: snapshot.commitmentHash,
      serverSeedRevealed,
      resultHash,
      idempotencyKey: cleanIdempotencyKey,
      eligibleEntriesCount: snapshot.eligibleEntriesCount,
      uniqueParticipantsCount: snapshot.uniqueParticipantsCount,
      rules: snapshot.rules,
      winners,
      frozenAt: snapshot.frozenAt,
      executedAt,
    };

    const auditRecord: DrawAuditRecord = {
      id: `audit_draw_${snapshot.id}`,
      raffleId: snapshot.raffleId,
      ownerUid: auth.uid,
      actorUid: auth.uid,
      action: 'DRAW_EXECUTED',
      snapshotId: snapshot.id,
      executionId,
      snapshotHash: snapshot.snapshotHash,
      commitmentHash: snapshot.commitmentHash,
      dataOrigin: snapshot.dataOrigin,
      createdAt: executedAt,
    };

    // 5. Atomic cross-instance commit with `exists: false` precondition in Cloud Firestore
    const writeResult = await this.coordinator.createExecutionAtomic(executionRecord, auditRecord, auth);

    if (!writeResult.created) {
      // Another Cloud Run instance won the atomic race — fetch the canonical winning execution
      const winningExecution = await this.coordinator.getExecutionBySnapshotId(cleanSnapshotId, auth);
      if (winningExecution && winningExecution.idempotencyKey === cleanIdempotencyKey) {
        return { execution: winningExecution, idempotentReplay: true };
      }
      throw new DrawEngineError(
        409,
        'ALREADY_DRAWN',
        'Este snapshot acabou de ser sorteado em outra requisição concorrente. O resultado oficial foi preservado sem duplicação.'
      );
    }

    return { execution: executionRecord, idempotentReplay: false };
  }
}

export interface VerifyCertificateInput {
  executionId: string;
  raffleId: string;
  snapshotHash: string;
  commitmentHash: string;
  serverSeedRevealed: string;
  resultHash: string;
  winners: DrawWinnerRecord[];
}

export interface VerifyCertificateResult {
  valid: boolean;
  commitmentMatches: boolean;
  resultHashMatches: boolean;
  recomputedCommitmentHash: string;
  recomputedResultHash: string;
}

export function verifyDrawCertificate(input: VerifyCertificateInput): VerifyCertificateResult {
  const recomputedCommitmentHash = computeCommitmentHash(
    input.serverSeedRevealed,
    input.snapshotHash,
    input.raffleId
  );
  const recomputedResultHash = computeResultHash({
    executionId: input.executionId,
    snapshotHash: input.snapshotHash,
    commitmentHash: input.commitmentHash,
    serverSeedRevealed: input.serverSeedRevealed,
    winners: input.winners,
  });

  const commitmentMatches = recomputedCommitmentHash === input.commitmentHash;
  const resultHashMatches = recomputedResultHash === input.resultHash;

  return {
    valid: commitmentMatches && resultHashMatches,
    commitmentMatches,
    resultHashMatches,
    recomputedCommitmentHash,
    recomputedResultHash,
  };
}
