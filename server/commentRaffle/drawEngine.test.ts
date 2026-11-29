import { describe, it, expect, afterEach } from 'vitest';
import { validateSocialUrl } from './urlValidator';
import {
  CommentDrawEngine,
  DrawEngineError,
  verifyDrawCertificate,
  computeCanonicalSnapshotHash,
} from './drawEngine';
import type {
  CoordinatorAuthContext,
  DrawAuditRecord,
  DrawCoordinator,
  DrawExecutionRecord,
  FrozenCommentEntry,
  FrozenDrawSnapshotRecord,
} from './types';

/**
 * Atomic test coordinator simulating Cloud Firestore's `currentDocument: { exists: false }`
 * across multiple concurrent Cloud Run instances sharing a single backing store.
 */
class AtomicSharedTestCoordinator implements DrawCoordinator {
  readonly snapshots = new Map<string, FrozenDrawSnapshotRecord>();
  readonly executions = new Map<string, DrawExecutionRecord>();
  readonly audits: DrawAuditRecord[] = [];
  private readonly writeDelayMs: number;

  constructor(writeDelayMs = 0) {
    this.writeDelayMs = writeDelayMs;
  }

  async createSnapshotAtomic(
    snapshot: FrozenDrawSnapshotRecord,
    audit: DrawAuditRecord,
    _auth: CoordinatorAuthContext
  ): Promise<{ created: true } | { created: false; conflict: true }> {
    if (this.writeDelayMs > 0) {
      await new Promise((r) => setTimeout(r, this.writeDelayMs));
    }
    if (this.snapshots.has(snapshot.id)) {
      return { created: false, conflict: true };
    }
    this.snapshots.set(snapshot.id, structuredClone(snapshot));
    this.audits.push(structuredClone(audit));
    return { created: true };
  }

  async getSnapshot(
    snapshotId: string,
    auth: CoordinatorAuthContext
  ): Promise<FrozenDrawSnapshotRecord | null> {
    const snap = this.snapshots.get(snapshotId);
    if (!snap || snap.ownerUid !== auth.uid) return null;
    return structuredClone(snap);
  }

  async createExecutionAtomic(
    execution: DrawExecutionRecord,
    audit: DrawAuditRecord,
    _auth: CoordinatorAuthContext
  ): Promise<{ created: true } | { created: false; conflict: true }> {
    if (this.writeDelayMs > 0) {
      await new Promise((r) => setTimeout(r, this.writeDelayMs));
    }
    // Atomic precondition `exists: false` on deterministic doc ID `exec_${snapshotId}`
    if (this.executions.has(execution.id)) {
      return { created: false, conflict: true };
    }
    this.executions.set(execution.id, structuredClone(execution));
    this.audits.push(structuredClone(audit));
    return { created: true };
  }

  async getExecutionBySnapshotId(
    snapshotId: string,
    auth: CoordinatorAuthContext
  ): Promise<DrawExecutionRecord | null> {
    const exec = this.executions.get(`exec_${snapshotId}`);
    if (!exec || exec.ownerUid !== auth.uid) return null;
    return structuredClone(exec);
  }
}

const SAMPLE_AUTH: CoordinatorAuthContext = {
  uid: 'uid_creator_123',
  email: 'creator@giodasorte.test',
  idToken: 'test-token',
};

const OTHER_USER_AUTH: CoordinatorAuthContext = {
  uid: 'uid_attacker_999',
  email: 'other@giodasorte.test',
  idToken: 'other-token',
};

const SAMPLE_ENTRIES: FrozenCommentEntry[] = [
  {
    id: 'cmt_1',
    participantKey: 'ana.silva',
    handle: '@ana.silva',
    displayName: 'Ana Silva',
    text: 'Quero ganhar! @joao @maria',
    likesCount: 14,
  },
  {
    id: 'cmt_2',
    participantKey: 'ana.silva',
    handle: '@ana.silva',
    displayName: 'Ana Silva',
    text: 'Segundo comentário da Ana @pedro @lucas',
    likesCount: 3,
  },
  {
    id: 'cmt_3',
    participantKey: 'bruno.tech',
    handle: '@bruno.tech',
    displayName: 'Bruno Tech',
    text: 'Participando forte! @carla @diego',
    likesCount: 28,
  },
  {
    id: 'cmt_4',
    participantKey: 'carla.live',
    handle: '@carla.live',
    displayName: 'Carla Live',
    text: 'Boa sorte a todos @ana @bruno',
  },
];

describe('validateSocialUrl — TikTok & Instagram allowlist + SSRF protection', () => {
  it('accepts valid TikTok video, photo, mobile, and short links', () => {
    const r1 = validateSocialUrl('https://www.tiktok.com/@giodasorte/video/7345678901234567890?is_from_webapp=1');
    expect(r1.ok).toBe(true);
    if (r1.ok) {
      expect(r1.link.platform).toBe('tiktok');
      expect(r1.link.postId).toBe('7345678901234567890');
      expect(r1.link.normalizedUrl).toBe('https://www.tiktok.com/@giodasorte/video/7345678901234567890');
    }

    const r2 = validateSocialUrl('https://vm.tiktok.com/ZM6AbCdEf/');
    expect(r2.ok).toBe(true);
    if (r2.ok) {
      expect(r2.link.platform).toBe('tiktok');
      expect(r2.link.isShortLink).toBe(true);
    }

    const r3 = validateSocialUrl('tiktok.com/@criador/photo/7345678901234567891');
    expect(r3.ok).toBe(true);
    if (r3.ok) {
      expect(r3.link.platform).toBe('tiktok');
    }
  });

  it('accepts valid Instagram post, reel, reels, and username-prefixed links', () => {
    const r1 = validateSocialUrl('https://www.instagram.com/p/C8xYzAb1234/?igsh=abc');
    expect(r1.ok).toBe(true);
    if (r1.ok) {
      expect(r1.link.platform).toBe('instagram');
      expect(r1.link.postId).toBe('C8xYzAb1234');
      expect(r1.link.normalizedUrl).toBe('https://www.instagram.com/p/C8xYzAb1234/');
    }

    const r2 = validateSocialUrl('https://instagram.com/reels/D9aBcDe5678/');
    expect(r2.ok).toBe(true);
    if (r2.ok) {
      expect(r2.link.platform).toBe('instagram');
      expect(r2.link.normalizedUrl).toBe('https://www.instagram.com/reel/D9aBcDe5678/');
    }

    const r3 = validateSocialUrl('www.instagram.com/giodasorte/reel/E1fGhIj9012/');
    expect(r3.ok).toBe(true);
    if (r3.ok) {
      expect(r3.link.platform).toBe('instagram');
      expect(r3.link.authorHandleHint).toBe('@giodasorte');
    }

    const r4 = validateSocialUrl('https://www.instagram.com/share/reel/BAJ1234567/');
    expect(r4.ok).toBe(true);
    if (r4.ok) {
      expect(r4.link.platform).toBe('instagram');
      expect(r4.link.postId).toBe('BAJ1234567');
    }

    const r5 = validateSocialUrl('Confira este vídeo incrível! https://vm.tiktok.com/ZM6AbCdEf/');
    expect(r5.ok).toBe(true);
    if (r5.ok) {
      expect(r5.link.platform).toBe('tiktok');
      expect(r5.link.postId).toBe('ZM6AbCdEf');
    }
  });

  it('rejects unsupported platforms (YouTube, Facebook, X/Twitter)', () => {
    for (const url of [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtu.be/dQw4w9WgXcQ',
      'https://www.facebook.com/page/posts/123456',
      'https://x.com/user/status/1234567890',
      'https://twitter.com/user/status/1234567890',
    ]) {
      const res = validateSocialUrl(url);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe('PLATFORM_NOT_SUPPORTED');
      }
    }
  });

  it('blocks SSRF targets, private/loopback IPs, embedded credentials, custom ports, and non-HTTP schemes', () => {
    const blockedCases: Array<[string, string]> = [
      ['http://127.0.0.1/admin', 'PRIVATE_HOST_BLOCKED'],
      ['http://169.254.169.254/latest/meta-data/', 'PRIVATE_HOST_BLOCKED'],
      ['http://localhost:3000/api/health', 'CUSTOM_PORT_BLOCKED'],
      ['http://localhost/internal', 'PRIVATE_HOST_BLOCKED'],
      ['https://user:pass@www.tiktok.com/@a/video/123456789', 'CREDENTIALS_IN_URL'],
      ['https://www.instagram.com:8443/p/C8xYzAb1234/', 'CUSTOM_PORT_BLOCKED'],
      ['javascript:alert(1)', 'INVALID_SCHEME'],
      ['file:///etc/passwd', 'UNSUPPORTED_PROTOCOL'],
      ['https://tiktok.com.evil.example/@a/video/123456789', 'PLATFORM_NOT_SUPPORTED'],
    ];

    for (const [url, expectedCode] of blockedCases) {
      const res = validateSocialUrl(url);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe(expectedCode);
      }
    }
  });
});

describe('CommentDrawEngine — Commit-Reveal, CSPRNG, Idempotency & Multi-Instance Safety', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalSealKey = process.env.COMMENT_RAFFLE_SEAL_KEY;
  const originalSocialKey = process.env.SOCIAL_TOKEN_ENCRYPTION_KEY;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    if (originalSealKey === undefined) delete process.env.COMMENT_RAFFLE_SEAL_KEY;
    else process.env.COMMENT_RAFFLE_SEAL_KEY = originalSealKey;
    if (originalSocialKey === undefined) delete process.env.SOCIAL_TOKEN_ENCRYPTION_KEY;
    else process.env.SOCIAL_TOKEN_ENCRYPTION_KEY = originalSocialKey;
  });

  it('commits snapshot, executes authoritative CSPRNG draw, and produces verifiable SHA-256 certificate', async () => {
    const coordinator = new AtomicSharedTestCoordinator();
    const engine = new CommentDrawEngine(coordinator);

    const commit = await engine.commitSnapshot(
      {
        raffleId: 'raffle_test_001',
        title: 'Sorteio TikTok Oficial',
        platform: 'tiktok',
        sourceUrl: 'https://www.tiktok.com/@giodasorte/video/7345678901234567890',
        postId: '7345678901234567890',
        dataOrigin: 'manual_csv',
        collectionStatus: 'unavailable',
        rules: {
          participationMode: 'one_per_comment',
          requiredKeyword: '',
          minMentions: 0,
          winnerCount: 2,
          allowRepeatWinners: false,
          excludedCommentCount: 0,
          excludedParticipantCount: 0,
        },
        entries: SAMPLE_ENTRIES,
      },
      SAMPLE_AUTH
    );

    expect(commit.snapshotHash).toMatch(/^[a-f0-9]{64}$/);
    expect(commit.commitmentHash).toMatch(/^[a-f0-9]{64}$/);
    expect(commit.eligibleEntriesCount).toBe(4);
    expect(commit.uniqueParticipantsCount).toBe(3);

    const drawResult = await engine.executeDraw(
      { snapshotId: commit.snapshotId, idempotencyKey: 'idem_test_key_001' },
      SAMPLE_AUTH
    );

    expect(drawResult.idempotentReplay).toBe(false);
    expect(drawResult.execution.winners).toHaveLength(2);
    // allowRepeatWinners = false => winners must be distinct participants
    const winnerKeys = new Set(drawResult.execution.winners.map((w) => w.participantKey));
    expect(winnerKeys.size).toBe(2);
    expect(drawResult.execution.dataOrigin).toBe('manual_csv');
    expect(drawResult.execution.dataAuthenticityDisclaimer).toContain('importação manual');

    // Verify Commit-Reveal cryptographic proof
    const check = verifyDrawCertificate({
      executionId: drawResult.execution.id,
      raffleId: drawResult.execution.raffleId,
      snapshotHash: drawResult.execution.snapshotHash,
      commitmentHash: drawResult.execution.commitmentHash,
      serverSeedRevealed: drawResult.execution.serverSeedRevealed,
      resultHash: drawResult.execution.resultHash,
      winners: drawResult.execution.winners,
    });
    expect(check.valid).toBe(true);
    expect(check.commitmentMatches).toBe(true);
    expect(check.resultHashMatches).toBe(true);

    // Tampering with winner handle invalidates verification
    const tampered = verifyDrawCertificate({
      executionId: drawResult.execution.id,
      raffleId: drawResult.execution.raffleId,
      snapshotHash: drawResult.execution.snapshotHash,
      commitmentHash: drawResult.execution.commitmentHash,
      serverSeedRevealed: drawResult.execution.serverSeedRevealed,
      resultHash: drawResult.execution.resultHash,
      winners: [
        { ...drawResult.execution.winners[0], handle: '@fraudador' },
        ...drawResult.execution.winners.slice(1),
      ],
    });
    expect(tampered.valid).toBe(false);
    expect(tampered.resultHashMatches).toBe(false);
  });

  it('replays identical result for same idempotencyKey and rejects second draw with 409 ALREADY_DRAWN', async () => {
    const coordinator = new AtomicSharedTestCoordinator();
    const engine = new CommentDrawEngine(coordinator);

    const commit = await engine.commitSnapshot(
      {
        raffleId: 'raffle_idem_001',
        title: 'Sorteio Idempotência',
        platform: 'instagram',
        sourceUrl: 'https://www.instagram.com/p/C8xYzAb1234/',
        postId: 'C8xYzAb1234',
        dataOrigin: 'manual_paste',
        collectionStatus: 'unavailable',
        rules: {
          participationMode: 'one_per_person',
          requiredKeyword: '',
          minMentions: 0,
          winnerCount: 1,
          allowRepeatWinners: false,
          excludedCommentCount: 0,
          excludedParticipantCount: 0,
        },
        entries: [SAMPLE_ENTRIES[0], SAMPLE_ENTRIES[2], SAMPLE_ENTRIES[3]],
      },
      SAMPLE_AUTH
    );

    const first = await engine.executeDraw(
      { snapshotId: commit.snapshotId, idempotencyKey: 'idem_key_alpha_1' },
      SAMPLE_AUTH
    );
    const replay = await engine.executeDraw(
      { snapshotId: commit.snapshotId, idempotencyKey: 'idem_key_alpha_1' },
      SAMPLE_AUTH
    );

    expect(replay.idempotentReplay).toBe(true);
    expect(replay.execution.resultHash).toBe(first.execution.resultHash);
    expect(replay.execution.winners).toEqual(first.execution.winners);

    // Different idempotencyKey must be rejected with 409 ALREADY_DRAWN
    await expect(
      engine.executeDraw(
        { snapshotId: commit.snapshotId, idempotencyKey: 'idem_key_beta_2' },
        SAMPLE_AUTH
      )
    ).rejects.toMatchObject({ statusCode: 409, code: 'ALREADY_DRAWN' });
  });

  it('prevents duplicate winners under concurrent multi-instance race conditions', async () => {
    // Two independent engine instances (simulating two Cloud Run containers) sharing one atomic Firestore store
    process.env.COMMENT_RAFFLE_SEAL_KEY = 'shared-multi-instance-test-secret-key-2026';
    const sharedCoordinator = new AtomicSharedTestCoordinator(15);
    const instanceA = new CommentDrawEngine(sharedCoordinator);
    const instanceB = new CommentDrawEngine(sharedCoordinator);

    const commit = await instanceA.commitSnapshot(
      {
        raffleId: 'raffle_race_001',
        title: 'Sorteio Concorrente Multi-Instância',
        platform: 'tiktok',
        sourceUrl: 'https://www.tiktok.com/@giodasorte/video/7345678901234567890',
        postId: '7345678901234567890',
        dataOrigin: 'manual_txt',
        collectionStatus: 'unavailable',
        rules: {
          participationMode: 'one_per_person',
          requiredKeyword: '',
          minMentions: 0,
          winnerCount: 1,
          allowRepeatWinners: false,
          excludedCommentCount: 0,
          excludedParticipantCount: 0,
        },
        entries: [SAMPLE_ENTRIES[0], SAMPLE_ENTRIES[2], SAMPLE_ENTRIES[3]],
      },
      SAMPLE_AUTH
    );

    expect(commit.sealKeyMode).toBe('env_shared_secret');

    // Race Instance A and Instance B simultaneously with different idempotency keys
    const [resA, resB] = await Promise.allSettled([
      instanceA.executeDraw({ snapshotId: commit.snapshotId, idempotencyKey: 'race_key_A_001' }, SAMPLE_AUTH),
      instanceB.executeDraw({ snapshotId: commit.snapshotId, idempotencyKey: 'race_key_B_002' }, SAMPLE_AUTH),
    ]);

    const fulfilled = [resA, resB].filter((r) => r.status === 'fulfilled');
    const rejected = [resA, resB].filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    if (rejected[0].status === 'rejected') {
      expect(rejected[0].reason).toBeInstanceOf(DrawEngineError);
      expect((rejected[0].reason as DrawEngineError).statusCode).toBe(409);
      expect((rejected[0].reason as DrawEngineError).code).toBe('ALREADY_DRAWN');
    }
    expect(sharedCoordinator.executions.size).toBe(1);
  });

  it('fails closed in production when no shared seal key is configured', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.COMMENT_RAFFLE_SEAL_KEY;
    delete process.env.SOCIAL_TOKEN_ENCRYPTION_KEY;

    const coordinator = new AtomicSharedTestCoordinator();
    const engine = new CommentDrawEngine(coordinator);

    await expect(
      engine.commitSnapshot(
        {
          raffleId: 'raffle_prod_fail_closed',
          title: 'Teste Produção Sem Chave',
          platform: 'instagram',
          sourceUrl: 'https://www.instagram.com/p/C8xYzAb1234/',
          postId: 'C8xYzAb1234',
          dataOrigin: 'manual_paste',
          collectionStatus: 'unavailable',
          rules: {
            participationMode: 'one_per_person',
            requiredKeyword: '',
            minMentions: 0,
            winnerCount: 1,
            allowRepeatWinners: false,
            excludedCommentCount: 0,
            excludedParticipantCount: 0,
          },
          entries: [SAMPLE_ENTRIES[0]],
        },
        SAMPLE_AUTH
      )
    ).rejects.toMatchObject({
      statusCode: 503,
      code: 'MULTI_INSTANCE_SEAL_KEY_MISSING',
    });
  });

  it('enforces UID isolation and rejects cross-user draw attempts', async () => {
    const coordinator = new AtomicSharedTestCoordinator();
    const engine = new CommentDrawEngine(coordinator);

    const commit = await engine.commitSnapshot(
      {
        raffleId: 'raffle_iso_001',
        title: 'Isolamento UID',
        platform: 'tiktok',
        sourceUrl: 'https://www.tiktok.com/@giodasorte/video/7345678901234567890',
        postId: '7345678901234567890',
        dataOrigin: 'manual_paste',
        collectionStatus: 'unavailable',
        rules: {
          participationMode: 'one_per_person',
          requiredKeyword: '',
          minMentions: 0,
          winnerCount: 1,
          allowRepeatWinners: false,
          excludedCommentCount: 0,
          excludedParticipantCount: 0,
        },
        entries: [SAMPLE_ENTRIES[0]],
      },
      SAMPLE_AUTH
    );

    await expect(
      engine.executeDraw({ snapshotId: commit.snapshotId, idempotencyKey: 'attacker_key_001' }, OTHER_USER_AUTH)
    ).rejects.toMatchObject({ statusCode: 404, code: 'SNAPSHOT_NOT_FOUND' });
  });

  it('computes deterministic canonical snapshot hashes', () => {
    const h1 = computeCanonicalSnapshotHash({
      raffleId: 'r1',
      platform: 'tiktok',
      sourceUrl: 'https://www.tiktok.com/@a/video/123456789',
      dataOrigin: 'manual_paste',
      rules: {
        participationMode: 'one_per_person',
        requiredKeyword: 'eu quero',
        minMentions: 1,
        winnerCount: 1,
        allowRepeatWinners: false,
        excludedCommentCount: 0,
        excludedParticipantCount: 0,
      },
      entries: [SAMPLE_ENTRIES[0]],
    });
    const h2 = computeCanonicalSnapshotHash({
      raffleId: 'r1',
      platform: 'tiktok',
      sourceUrl: 'https://www.tiktok.com/@a/video/123456789',
      dataOrigin: 'manual_paste',
      rules: {
        participationMode: 'one_per_person',
        requiredKeyword: 'eu quero',
        minMentions: 1,
        winnerCount: 1,
        allowRepeatWinners: false,
        excludedCommentCount: 0,
        excludedParticipantCount: 0,
      },
      entries: [SAMPLE_ENTRIES[0]],
    });
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });
});
