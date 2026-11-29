import { DrawEngineError } from './drawEngine';
import { getAdminFirestore } from '../firebaseAdmin';
import type {
  CoordinatorAuthContext,
  DrawAuditRecord,
  DrawCoordinator,
  DrawExecutionRecord,
  FrozenDrawSnapshotRecord,
} from './types';

export interface AdminDocSnapshotLike {
  exists: boolean;
  data(): Record<string, unknown> | undefined;
}

export interface AdminDocRefLike {
  id: string;
  path?: string;
  get(): Promise<AdminDocSnapshotLike>;
}

export interface AdminCollectionRefLike {
  doc(id: string): AdminDocRefLike;
}

export interface AdminTransactionLike {
  get(ref: AdminDocRefLike): Promise<AdminDocSnapshotLike>;
  create(ref: AdminDocRefLike, data: Record<string, unknown>): unknown;
}

export interface AdminFirestoreLike {
  collection(name: string): AdminCollectionRefLike;
  runTransaction<T>(fn: (tx: AdminTransactionLike) => Promise<T>): Promise<T>;
}

const VALID_DOC_ID_RE = /^[a-zA-Z0-9_-]{1,160}$/;
const VALID_UID_RE = /^[a-zA-Z0-9_.:-]{1,128}$/;

function assertValidDocId(id: string, label: string): void {
  if (typeof id !== 'string' || !VALID_DOC_ID_RE.test(id)) {
    throw new Error(`Invalid ${label} document ID.`);
  }
}

function assertValidAuth(auth: CoordinatorAuthContext): void {
  if (!auth || typeof auth.uid !== 'string' || !VALID_UID_RE.test(auth.uid)) {
    throw new Error('Verified caller UID is required for Admin Firestore operations.');
  }
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function isAlreadyExistsError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const rec = err as { code?: unknown; message?: unknown };
  if (rec.code === 6 || rec.code === 'ALREADY_EXISTS' || rec.code === 'already-exists') {
    return true;
  }
  const msg = typeof rec.message === 'string' ? rec.message : '';
  return msg.includes('ALREADY_EXISTS') || msg.includes('Document already exists');
}

/**
 * Authoritative server-side draw coordinator powered by Firebase Admin SDK.
 * Replaces user-token REST writes with trusted backend transactions (`tx.create`)
 * while enforcing strict caller UID verification and resource ownership before any write.
 */
export class AdminFirestoreCoordinator implements DrawCoordinator {
  private readonly dbFactory: () => AdminFirestoreLike;

  constructor(customDb?: AdminFirestoreLike) {
    this.dbFactory = customDb
      ? () => customDb
      : () => getAdminFirestore() as unknown as AdminFirestoreLike;
  }

  async createSnapshotAtomic(
    snapshot: FrozenDrawSnapshotRecord,
    audit: DrawAuditRecord,
    auth: CoordinatorAuthContext
  ): Promise<{ created: true } | { created: false; conflict: true }> {
    assertValidAuth(auth);
    assertValidDocId(snapshot.id, 'snapshot');
    assertValidDocId(audit.id, 'audit');

    if (
      snapshot.ownerUid !== auth.uid ||
      audit.ownerUid !== auth.uid ||
      audit.actorUid !== auth.uid
    ) {
      throw new Error('Ownership mismatch: snapshot and audit ownerUid must match verified token UID.');
    }

    const db = this.dbFactory();
    const snapshotRef = db.collection('comment_draw_snapshots').doc(snapshot.id);
    const auditRef = db.collection('comment_draw_audits').doc(audit.id);

    const snapshotPayload = stripUndefinedDeep<Record<string, unknown>>({
      id: snapshot.id,
      raffleId: snapshot.raffleId,
      ownerUid: auth.uid,
      title: snapshot.title,
      platform: snapshot.platform,
      sourceUrl: snapshot.sourceUrl,
      postId: snapshot.postId,
      dataOrigin: snapshot.dataOrigin,
      dataOriginLabel: snapshot.dataOriginLabel,
      collectionStatus: snapshot.collectionStatus,
      rules: snapshot.rules,
      eligibleEntriesCount: snapshot.eligibleEntriesCount,
      uniqueParticipantsCount: snapshot.uniqueParticipantsCount,
      snapshotHash: snapshot.snapshotHash,
      commitmentHash: snapshot.commitmentHash,
      sealedServerSeed: snapshot.sealedServerSeed,
      sealKeyMode: snapshot.sealKeyMode,
      frozenAt: snapshot.frozenAt,
      entriesJson: JSON.stringify(snapshot.entries),
    });

    const auditPayload = stripUndefinedDeep<Record<string, unknown>>({
      ...audit,
      ownerUid: auth.uid,
      actorUid: auth.uid,
    });

    try {
      await db.runTransaction(async (tx) => {
        tx.create(snapshotRef, snapshotPayload);
        tx.create(auditRef, auditPayload);
      });
      return { created: true };
    } catch (err) {
      if (isAlreadyExistsError(err)) {
        return { created: false, conflict: true };
      }
      throw new Error(
        `Admin Firestore snapshot transaction failed: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  async getSnapshot(
    snapshotId: string,
    auth: CoordinatorAuthContext
  ): Promise<FrozenDrawSnapshotRecord | null> {
    assertValidAuth(auth);
    assertValidDocId(snapshotId, 'snapshot');

    const db = this.dbFactory();
    const snap = await db.collection('comment_draw_snapshots').doc(snapshotId).get();
    if (!snap.exists) {
      return null;
    }

    const data = snap.data() || {};
    if (String(data.ownerUid || '') !== auth.uid) {
      // Enforce strict owner isolation inside Admin SDK boundary
      return null;
    }

    const entriesRaw = typeof data.entriesJson === 'string' ? JSON.parse(data.entriesJson) : [];

    return {
      id: String(data.id || snapshotId),
      raffleId: String(data.raffleId || ''),
      ownerUid: String(data.ownerUid || ''),
      title: String(data.title || ''),
      platform: data.platform === 'instagram' ? 'instagram' : 'tiktok',
      sourceUrl: String(data.sourceUrl || ''),
      postId: String(data.postId || ''),
      dataOrigin: (data.dataOrigin as FrozenDrawSnapshotRecord['dataOrigin']) || 'manual_paste',
      dataOriginLabel: String(data.dataOriginLabel || ''),
      collectionStatus:
        (data.collectionStatus as FrozenDrawSnapshotRecord['collectionStatus']) || 'unavailable',
      rules: data.rules as FrozenDrawSnapshotRecord['rules'],
      eligibleEntriesCount: Number(data.eligibleEntriesCount || 0),
      uniqueParticipantsCount: Number(data.uniqueParticipantsCount || 0),
      snapshotHash: String(data.snapshotHash || ''),
      commitmentHash: String(data.commitmentHash || ''),
      sealedServerSeed: String(data.sealedServerSeed || ''),
      sealKeyMode:
        data.sealKeyMode === 'env_shared_secret' ? 'env_shared_secret' : 'dev_ephemeral_only',
      frozenAt: String(data.frozenAt || ''),
      entries: Array.isArray(entriesRaw) ? entriesRaw : [],
    };
  }

  async createExecutionAtomic(
    execution: DrawExecutionRecord,
    audit: DrawAuditRecord,
    auth: CoordinatorAuthContext
  ): Promise<{ created: true } | { created: false; conflict: true }> {
    assertValidAuth(auth);
    assertValidDocId(execution.id, 'execution');
    assertValidDocId(execution.snapshotId, 'snapshot');
    assertValidDocId(audit.id, 'audit');

    if (execution.id !== `exec_${execution.snapshotId}`) {
      throw new Error('Execution document ID must match exec_{snapshotId} invariant.');
    }

    if (
      execution.ownerUid !== auth.uid ||
      audit.ownerUid !== auth.uid ||
      audit.actorUid !== auth.uid
    ) {
      throw new Error('Ownership mismatch: execution and audit ownerUid must match verified token UID.');
    }

    const db = this.dbFactory();
    const snapshotRef = db.collection('comment_draw_snapshots').doc(execution.snapshotId);
    const executionRef = db.collection('comment_draw_executions').doc(execution.id);
    const auditRef = db.collection('comment_draw_audits').doc(audit.id);

    const executionPayload = stripUndefinedDeep<Record<string, unknown>>({
      ...execution,
      ownerUid: auth.uid,
    });
    const auditPayload = stripUndefinedDeep<Record<string, unknown>>({
      ...audit,
      ownerUid: auth.uid,
      actorUid: auth.uid,
    });

    try {
      const outcome = await db.runTransaction(async (tx) => {
        const snapshotSnap = await tx.get(snapshotRef);
        if (!snapshotSnap.exists) {
          throw new DrawEngineError(
            404,
            'SNAPSHOT_NOT_FOUND',
            'Snapshot de sorteio não encontrado para este usuário.'
          );
        }
        const snapshotData = snapshotSnap.data() || {};
        if (String(snapshotData.ownerUid || '') !== auth.uid) {
          throw new DrawEngineError(
            403,
            'FORBIDDEN',
            'Você não tem permissão para executar um sorteio de outro usuário.'
          );
        }

        const existingExecSnap = await tx.get(executionRef);
        if (existingExecSnap.exists) {
          return { created: false as const, conflict: true as const };
        }

        tx.create(executionRef, executionPayload);
        tx.create(auditRef, auditPayload);
        return { created: true as const };
      });
      return outcome;
    } catch (err) {
      if (err instanceof DrawEngineError) {
        throw err;
      }
      if (isAlreadyExistsError(err)) {
        return { created: false, conflict: true };
      }
      throw new Error(
        `Admin Firestore execution transaction failed: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  async getExecutionBySnapshotId(
    snapshotId: string,
    auth: CoordinatorAuthContext
  ): Promise<DrawExecutionRecord | null> {
    assertValidAuth(auth);
    assertValidDocId(snapshotId, 'snapshot');

    const db = this.dbFactory();
    const executionId = `exec_${snapshotId}`;
    const snap = await db.collection('comment_draw_executions').doc(executionId).get();
    if (!snap.exists) {
      return null;
    }

    const data = snap.data() || {};
    if (String(data.ownerUid || '') !== auth.uid) {
      return null;
    }

    return data as unknown as DrawExecutionRecord;
  }
}
