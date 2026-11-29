import { describe, it, expect, afterEach, vi } from 'vitest';
import express from 'express';
import http from 'node:http';
import {
  AdminFirestoreCoordinator,
  type AdminCollectionRefLike,
  type AdminDocRefLike,
  type AdminDocSnapshotLike,
  type AdminFirestoreLike,
  type AdminTransactionLike,
} from './commentRaffle/firestoreCoordinator';
import { CommentDrawEngine, verifyDrawCertificate } from './commentRaffle/drawEngine';
import { createCommentRaffleRouter } from './commentRaffle/router';
import { createPublicRaffleRouter, type RawPublicRaffleDoc } from './publicRaffle/router';
import { PublicRaffleAntiEnumerationGuard } from './publicRaffle/rateLimiter';
import { computeRaffle, DEFAULT_SETTINGS } from '../src/utils/raffleCore';
import { normalizePublicRaffle } from '../src/App';
import {
  getSafeDisplayRate,
  isValidPublicRafflePayload,
} from '../src/components/RaffleFinderModal';
import {
  fetchPublicRaffle,
  lookupPublicRaffle,
  publishPublicRaffle,
  searchPublicRaffles,
} from '../src/utils/publicRaffle';
import { saveConsent } from '../src/utils/privacyConsent';

// ---------------------------------------------------------------------------
// In-memory transactional Admin Firestore stub (mirrors tx.get / tx.create semantics)
// ---------------------------------------------------------------------------
class InMemoryAdminFirestore implements AdminFirestoreLike {
  readonly collections = new Map<string, Map<string, Record<string, unknown>>>();

  private getColMap(name: string): Map<string, Record<string, unknown>> {
    let m = this.collections.get(name);
    if (!m) {
      m = new Map();
      this.collections.set(name, m);
    }
    return m;
  }

  collection(name: string): AdminCollectionRefLike {
    const colMap = this.getColMap(name);
    return {
      doc(id: string): AdminDocRefLike {
        return {
          id,
          path: `${name}/${id}`,
          async get(): Promise<AdminDocSnapshotLike> {
            const found = colMap.get(id);
            return {
              exists: Boolean(found),
              data: () => (found ? structuredClone(found) : undefined),
            };
          },
        };
      },
    };
  }

  async runTransaction<T>(fn: (tx: AdminTransactionLike) => Promise<T>): Promise<T> {
    const stagedWrites: Array<{ col: string; id: string; data: Record<string, unknown> }> = [];

    const tx: AdminTransactionLike = {
      get: async (ref: AdminDocRefLike): Promise<AdminDocSnapshotLike> => {
        const [colName, docId] = (ref.path || '').split('/');
        const data = this.getColMap(colName).get(docId);
        return {
          exists: Boolean(data),
          data: () => (data ? structuredClone(data) : undefined),
        };
      },
      create: (ref: AdminDocRefLike, data: Record<string, unknown>) => {
        const [colName, docId] = (ref.path || '').split('/');
        const col = this.getColMap(colName);
        if (col.has(docId) || stagedWrites.some((w) => w.col === colName && w.id === docId)) {
          const err = new Error('6 ALREADY_EXISTS: Document already exists');
          (err as Error & { code?: number }).code = 6;
          throw err;
        }
        stagedWrites.push({ col: colName, id: docId, data: structuredClone(data) });
      },
    };

    const result = await fn(tx);
    for (const write of stagedWrites) {
      this.getColMap(write.col).set(write.id, write.data);
    }
    return result;
  }
}

async function mountRouterServer(
  mountPath: string,
  router: express.Router
): Promise<{ server: http.Server; baseUrl: string }> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(mountPath, router);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to bind ephemeral server port');
  }
  return { server, baseUrl: `http://127.0.0.1:${address.port}` };
}

function createSamplePublicRaffleDoc(): RawPublicRaffleDoc {
  return {
    code: 'GIO-9988',
    userId: 'SECRET_OWNER_UID_9988',
    title: 'Mega Sorteio da Live',
    organizerName: 'Streamer Oficial',
    isLive: true,
    updatedAt: '2026-11-21T18:00:00.000Z',
    settings: {
      rate: 100,
      total: 100,
      start: 1,
      order: 'random',
      seed: 777,
      exclude: true,
      prizeName: 'Console Gamer',
      prizeImage: 'https://cdn.example.com/prize.png',
      supportPixKey: 'chave-pix-secreta@banco.br',
      supportPaypalEmail: 'paypal-privado@example.com',
    },
    participants: [
      { id: 'p-1', name: 'João Silva', coins: 350, addedAt: 1700000001 },
      { id: 'p-2', name: 'Ana Beatriz', coins: 200, addedAt: 1700000002 },
      { id: 'p-3', name: 'Ana Clara', coins: 100, addedAt: 1700000003 },
      { id: 'p-4', name: 'Ana Paula', coins: 100, addedAt: 1700000004 },
      { id: 'p-5', name: 'Ana Luiza', coins: 100, addedAt: 1700000005 },
      { id: 'p-6', name: 'Ana Maria', coins: 100, addedAt: 1700000006 },
      { id: 'p-7', name: 'Ana Carolina', coins: 100, addedAt: 1700000007 },
      { id: 'p-8', name: 'Carlos Zero', coins: 40, addedAt: 1700000008 },
    ],
    winners: [
      {
        id: 'w-1',
        participantId: 'p-2',
        name: 'Ana Beatriz',
        number: 17,
        prize: '1º Prêmio',
        drawnAt: 1700000999,
      },
    ],
  };
}

const serversToClose: http.Server[] = [];

afterEach(async () => {
  while (serversToClose.length > 0) {
    const srv = serversToClose.pop()!;
    await new Promise<void>((resolve) => srv.close(() => resolve()));
  }
  vi.restoreAllMocks();
});

// ===========================================================================
// 1. AdminFirestoreCoordinator — Atomicidad, Isolamento e Pré-condições
// ===========================================================================
describe('Phase 2 — AdminFirestoreCoordinator & Comment Draw Engine Integrity', () => {
  it('commits snapshot, executes CSPRNG draw atomically with exec_{snapshotId}, supports idempotent replay, and blocks cross-user access', async () => {
    const db = new InMemoryAdminFirestore();
    const coordinator = new AdminFirestoreCoordinator(db);
    const engine = new CommentDrawEngine(coordinator);

    const ownerAuth = { uid: 'uid_owner_alice', idToken: '' };
    const attackerAuth = { uid: 'uid_attacker_bob', idToken: '' };

    const committed = await engine.commitSnapshot(
      {
        raffleId: 'raffle_live_01',
        title: 'Sorteio Comentários TikTok',
        platform: 'tiktok',
        sourceUrl: 'https://www.tiktok.com/@streamer/video/7123456789012345678',
        postId: '7123456789012345678',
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
        entries: [
          { id: 'c1', participantKey: 'tiktok:@ana', handle: '@ana', displayName: 'Ana', text: 'Quero!' },
          { id: 'c2', participantKey: 'tiktok:@bruno', handle: '@bruno', displayName: 'Bruno', text: 'Eu!' },
        ],
      },
      ownerAuth
    );

    expect(committed.snapshotId).toMatch(/^snap_/);
    expect(committed.commitmentHash).toMatch(/^[a-f0-9]{64}$/);

    // Attacker cannot read owner's snapshot via Admin coordinator
    const crossRead = await coordinator.getSnapshot(committed.snapshotId, attackerAuth);
    expect(crossRead).toBeNull();

    // Attacker cannot execute draw on owner's snapshot (403 / SNAPSHOT_NOT_FOUND isolation)
    await expect(
      engine.executeDraw({ snapshotId: committed.snapshotId, idempotencyKey: 'idem_attacker_1' }, attackerAuth)
    ).rejects.toThrow();

    // Legitimate owner executes draw
    const drawOutcome = await engine.executeDraw(
      { snapshotId: committed.snapshotId, idempotencyKey: 'idem_owner_1' },
      ownerAuth
    );
    expect(drawOutcome.idempotentReplay).toBe(false);
    expect(drawOutcome.execution.id).toBe(`exec_${committed.snapshotId}`);
    expect(drawOutcome.execution.winners).toHaveLength(1);
    expect(
      verifyDrawCertificate({
        ...drawOutcome.execution,
        executionId: drawOutcome.execution.id,
      }).valid
    ).toBe(true);

    // Same idempotencyKey returns deterministic replay without double draw
    const replay = await engine.executeDraw(
      { snapshotId: committed.snapshotId, idempotencyKey: 'idem_owner_1' },
      ownerAuth
    );
    expect(replay.idempotentReplay).toBe(true);
    expect(replay.execution.resultHash).toBe(drawOutcome.execution.resultHash);
    expect(replay.execution.winners).toEqual(drawOutcome.execution.winners);

    // Different idempotencyKey for same snapshot triggers 409 conflict
    await expect(
      engine.executeDraw({ snapshotId: committed.snapshotId, idempotencyKey: 'idem_owner_2' }, ownerAuth)
    ).rejects.toMatchObject({ statusCode: 409, code: 'ALREADY_DRAWN' });
  });

  it('rejects direct AdminFirestoreCoordinator writes when snapshot.ownerUid or actorUid does not match verified auth.uid', async () => {
    const db = new InMemoryAdminFirestore();
    const coordinator = new AdminFirestoreCoordinator(db);

    await expect(
      coordinator.createSnapshotAtomic(
        {
          id: 'snap_forged',
          raffleId: 'r1',
          ownerUid: 'victim_uid',
          title: 'Forged',
          platform: 'tiktok',
          sourceUrl: 'https://www.tiktok.com/@a/video/1',
          postId: '1',
          dataOrigin: 'manual_paste',
          dataOriginLabel: 'Manual',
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
          eligibleEntriesCount: 1,
          uniqueParticipantsCount: 1,
          snapshotHash: 'a'.repeat(64),
          commitmentHash: 'b'.repeat(64),
          sealedServerSeed: 'v1.aa.bb.cc',
          sealKeyMode: 'dev_ephemeral_only',
          frozenAt: new Date().toISOString(),
          entries: [],
        },
        {
          id: 'audit_forged',
          raffleId: 'r1',
          ownerUid: 'victim_uid',
          actorUid: 'victim_uid',
          action: 'SNAPSHOT_COMMITTED',
          snapshotId: 'snap_forged',
          snapshotHash: 'a'.repeat(64),
          commitmentHash: 'b'.repeat(64),
          dataOrigin: 'manual_paste',
          createdAt: new Date().toISOString(),
        },
        { uid: 'attacker_uid', idToken: '' }
      )
    ).rejects.toThrow(/Ownership mismatch/);
  });
});

// ===========================================================================
// 2. Comment Raffle HTTP Auth, Spoofing Rejection & Full End-to-End Draw
// ===========================================================================
describe('Phase 2 — Comment Raffle Router Auth & Anti-Spoofing HTTP Contracts', () => {
  it('blocks unauthenticated requests (401), forged tokens (401), ownerUid/actorUid/userId spoofing (403), and completes valid verified commit + draw', async () => {
    const db = new InMemoryAdminFirestore();
    const engine = new CommentDrawEngine(new AdminFirestoreCoordinator(db));

    const router = createCommentRaffleRouter({
      engine,
      tokenVerifier: async (authHeader?: string) => {
        if (authHeader === 'Bearer VALID_ALICE') {
          return { ok: true, user: { uid: 'uid_alice', idToken: 'VALID_ALICE' } };
        }
        if (authHeader === 'Bearer VALID_BOB') {
          return { ok: true, user: { uid: 'uid_bob', idToken: 'VALID_BOB' } };
        }
        return {
          ok: false,
          code: 'UNAUTHORIZED',
          message: 'Faça login válido para continuar.',
        };
      },
    });

    const { server, baseUrl } = await mountRouterServer('/api/comment-raffle', router);
    serversToClose.push(server);

    const baseCommitPayload = {
      raffleId: 'raffle_http_1',
      title: 'Sorteio Verificado',
      platform: 'tiktok',
      sourceUrl: 'https://www.tiktok.com/@gio/video/7123456789012345678',
      postId: '7123456789012345678',
      dataOrigin: 'manual_paste',
      collectionStatus: 'unavailable',
      rules: {
        participationMode: 'one_per_person',
        requiredKeyword: '',
        minMentions: 0,
        winnerCount: 1,
        allowRepeatWinners: false,
      },
      entries: [
        { id: 'e1', participantKey: 'tiktok:@ana', handle: '@ana', displayName: 'Ana', text: 'Participei!' },
        { id: 'e2', participantKey: 'tiktok:@bia', handle: '@bia', displayName: 'Bia', text: 'Quero ganhar!' },
      ],
    };

    // Unauthenticated
    const unauthRes = await fetch(`${baseUrl}/api/comment-raffle/commit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(baseCommitPayload),
    });
    expect(unauthRes.status).toBe(401);

    // Forged/invalid token
    const badTokenRes = await fetch(`${baseUrl}/api/comment-raffle/commit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer FORGED_TOKEN',
      },
      body: JSON.stringify(baseCommitPayload),
    });
    expect(badTokenRes.status).toBe(401);

    // Identity spoofing attempts -> 403 OWNER_UID_SPOOF_REJECTED
    for (const spoofField of [
      { ownerUid: 'uid_victim' },
      { actorUid: 'uid_victim' },
      { userId: 'uid_victim' },
    ]) {
      const spoofRes = await fetch(`${baseUrl}/api/comment-raffle/commit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer VALID_ALICE',
        },
        body: JSON.stringify({ ...baseCommitPayload, ...spoofField }),
      });
      expect(spoofRes.status).toBe(403);
      const spoofBody = await spoofRes.json();
      expect(spoofBody.error).toBe('OWNER_UID_SPOOF_REJECTED');
    }

    // Valid commit by Alice
    const commitRes = await fetch(`${baseUrl}/api/comment-raffle/commit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer VALID_ALICE',
      },
      body: JSON.stringify(baseCommitPayload),
    });
    expect(commitRes.status).toBe(201);
    const committed = await commitRes.json();

    // Bob cannot draw Alice's snapshot
    const crossDrawRes = await fetch(`${baseUrl}/api/comment-raffle/draw`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer VALID_BOB',
      },
      body: JSON.stringify({ snapshotId: committed.snapshotId, idempotencyKey: 'idem_bob_1' }),
    });
    expect(crossDrawRes.status).toBe(404);

    // Spoofing ownerUid on /draw -> 403
    const spoofDrawRes = await fetch(`${baseUrl}/api/comment-raffle/draw`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer VALID_ALICE',
      },
      body: JSON.stringify({
        snapshotId: committed.snapshotId,
        idempotencyKey: 'idem_alice_1',
        ownerUid: 'uid_bob',
      }),
    });
    expect(spoofDrawRes.status).toBe(403);

    // Legitimate draw by Alice + certificate verification
    const drawRes = await fetch(`${baseUrl}/api/comment-raffle/draw`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer VALID_ALICE',
      },
      body: JSON.stringify({
        snapshotId: committed.snapshotId,
        idempotencyKey: 'idem_alice_1',
      }),
    });
    expect(drawRes.status).toBe(200);
    const drawBody = await drawRes.json();

    const verifyRes = await fetch(`${baseUrl}/api/comment-raffle/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...drawBody.execution,
        executionId: drawBody.execution.id,
      }),
    });
    expect(verifyRes.status).toBe(200);
    const verifyBody = await verifyRes.json();
    expect(verifyBody.valid).toBe(true);
  });
});

// ===========================================================================
// 3. Public Raffle Privacy, Sanitization, Deterministic Lookup & Anti-Enumeration
// ===========================================================================
describe('Phase 2 — Public Raffle Sanitized Endpoints & Anti-Enumeration Protection', () => {
  it('returns strictly sanitized summary on GET /:code and GET /search without exposing UID, participants[], or private settings', async () => {
    const sample = createSamplePublicRaffleDoc();
    // Unsafe image URL should also be sanitized to empty string
    const unsafeDoc: RawPublicRaffleDoc = {
      ...sample,
      settings: {
        ...(sample.settings as Record<string, unknown>),
        prizeImage: 'javascript:alert(1)',
      },
    };

    const router = createPublicRaffleRouter({
      store: {
        async getByCode(code) {
          return code === 'GIO-9988' ? unsafeDoc : null;
        },
        async listRecentPublicRaffles() {
          return [unsafeDoc];
        },
      },
    });
    const { server, baseUrl } = await mountRouterServer('/api/public-raffles', router);
    serversToClose.push(server);

    const summaryRes = await fetch(`${baseUrl}/api/public-raffles/gio-9988`);
    expect(summaryRes.status).toBe(200);
    const summaryText = await summaryRes.text();
    const summary = JSON.parse(summaryText);

    expect(summary.code).toBe('GIO-9988');
    expect(summary.title).toBe('Mega Sorteio da Live');
    expect(summary.organizerName).toBe('Streamer Oficial');
    expect(summary.rate).toBe(100);
    expect(summary.total).toBe(100);
    expect(summary.start).toBe(1);
    expect(summary.usedCount).toBe(10); // 3+2+1+1+1+1+1 = 10 tickets
    expect(summary.prizeImage).toBe(''); // Sanitized
    expect(summary.winners).toHaveLength(1);
    expect('participantId' in summary.winners[0]).toBe(false);

    // Must NEVER leak sensitive internal/private fields
    expect('userId' in summary).toBe(false);
    expect('participants' in summary).toBe(false);
    expect('settings' in summary).toBe(false);
    expect(summaryText).not.toContain('SECRET_OWNER_UID_9988');
    expect(summaryText).not.toContain('chave-pix-secreta');
    expect(summaryText).not.toContain('paypal-privado');
    expect(summaryText).not.toContain('João Silva');
    expect(summaryText).not.toContain('seed');

    // Search endpoint rejects <2 chars and returns sanitized summaries only
    const shortSearch = await fetch(`${baseUrl}/api/public-raffles/search?q=a`);
    expect(shortSearch.status).toBe(400);

    const searchRes = await fetch(`${baseUrl}/api/public-raffles/search?q=Streamer`);
    expect(searchRes.status).toBe(200);
    const searchText = await searchRes.text();
    const searchJson = JSON.parse(searchText);
    expect(searchJson.results).toHaveLength(1);
    expect('participants' in searchJson.results[0]).toBe(false);
    expect('userId' in searchJson.results[0]).toBe(false);
    expect(searchText).not.toContain('SECRET_OWNER_UID_9988');
  });

  it('enforces >=4-char partial minimum, exact match for full names, max 3 minimized partial results, and omits sensitive fields on partial hits', async () => {
    const baseSample = createSamplePublicRaffleDoc();
    const sample: RawPublicRaffleDoc = {
      ...baseSample,
      participants: [
        ...(baseSample.participants as Record<string, unknown>[]),
        { id: 'p-9', name: 'Carlos Silva', coins: 100, addedAt: 1700000009 },
        { id: 'p-10', name: 'Lucas Silva', coins: 100, addedAt: 1700000010 },
        { id: 'p-11', name: 'Pedro Silva', coins: 100, addedAt: 1700000011 },
        { id: 'p-12', name: 'Maria Silva', coins: 100, addedAt: 1700000012 },
      ],
    };
    const router = createPublicRaffleRouter({
      store: {
        async getByCode(code) {
          return code === 'GIO-9988' ? sample : null;
        },
        async listRecentPublicRaffles() {
          return [sample];
        },
      },
    });
    const { server, baseUrl } = await mountRouterServer('/api/public-raffles', router);
    serversToClose.push(server);

    // Compute ground truth with computeRaffle
    const expected = computeRaffle(
      sample.participants as Parameters<typeof computeRaffle>[0],
      { ...DEFAULT_SETTINGS, ...(sample.settings as Record<string, unknown>) },
      sample.winners as Parameters<typeof computeRaffle>[2]
    );
    const joaoExpected = expected.allocations.find((a) => a.participant.name === 'João Silva')!;
    const anaBExpected = expected.allocations.find((a) => a.participant.name === 'Ana Beatriz')!;

    // 1. Full exact name lookup ("João Silva") returns full exact projection
    const joaoExactRes = await fetch(
      `${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=name&q=${encodeURIComponent('Joao Silva')}`
    );
    expect(joaoExactRes.status).toBe(200);
    const joaoExactBody = await joaoExactRes.json();
    expect(joaoExactBody.results).toHaveLength(1);
    expect(joaoExactBody.results[0]).toEqual({
      matchType: 'exact',
      name: 'João Silva',
      coins: 350,
      assignedTickets: joaoExpected.assignedTickets,
      tickets: joaoExpected.tickets,
      remainderCoins: 50,
      winProbability: joaoExpected.winProbability,
      hasWon: false,
    });
    expect('id' in joaoExactBody.results[0]).toBe(false);
    expect('addedAt' in joaoExactBody.results[0]).toBe(false);

    // 2. >=4-char partial lookup ("Joao") returns minimized projection WITHOUT coins/tickets/remainderCoins/winProbability
    const joaoPartialRes = await fetch(`${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=name&q=Joao`);
    expect(joaoPartialRes.status).toBe(200);
    const joaoPartialBody = await joaoPartialRes.json();
    expect(joaoPartialBody.results).toEqual([
      {
        matchType: 'partial',
        name: 'João Silva',
        assignedTickets: joaoExpected.assignedTickets,
        hasWon: false,
      },
    ]);
    expect('coins' in joaoPartialBody.results[0]).toBe(false);
    expect('tickets' in joaoPartialBody.results[0]).toBe(false);
    expect('remainderCoins' in joaoPartialBody.results[0]).toBe(false);
    expect('winProbability' in joaoPartialBody.results[0]).toBe(false);

    // 3. 3-char prefix ("Ana") does NOT enumerate partial matches — returns empty with partialMinimumNotMet: true
    const shortAnaRes = await fetch(`${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=name&q=Ana`);
    expect(shortAnaRes.status).toBe(200);
    const shortAnaBody = await shortAnaRes.json();
    expect(shortAnaBody.results).toHaveLength(0);
    expect(shortAnaBody.partialMinimumNotMet).toBe(true);

    // 4. >=4-char partial lookup ("Silv") caps at MAX 3 minimized results (out of 5 Silvas) and sets truncated: true
    const partialSilvaRes = await fetch(`${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=name&q=Silv`);
    expect(partialSilvaRes.status).toBe(200);
    const partialSilvaBody = await partialSilvaRes.json();
    expect(partialSilvaBody.results).toHaveLength(3);
    expect(partialSilvaBody.truncated).toBe(true);
    for (const item of partialSilvaBody.results) {
      expect(item.matchType).toBe('partial');
      expect('coins' in item).toBe(false);
      expect('tickets' in item).toBe(false);
    }

    // 5. Lookup by ticket number belonging to winner Ana Beatriz returns exact projection
    const targetTicket = anaBExpected.tickets[0];
    const numRes = await fetch(
      `${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=number&q=${targetTicket}`
    );
    expect(numRes.status).toBe(200);
    const numBody = await numRes.json();
    expect(numBody.results).toHaveLength(1);
    expect(numBody.results[0].matchType).toBe('exact');
    expect(numBody.results[0].name).toBe('Ana Beatriz');
    expect(numBody.results[0].hasWon).toBe(true);
    expect(numBody.results[0].tickets).toEqual(anaBExpected.tickets);

    // 6. Invalid inputs rejected with 400
    expect((await fetch(`${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=name&q=`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=name&q=A`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=number&q=abc`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=all&q=Ana`)).status).toBe(400);
  });

  it('triggers 429 on +-1/non-+-1/alternating/arithmetic numeric sweeps, interleaved mode=name resets, IP rotation per raffleCode, and respects bounded LRU + TTL cache', async () => {
    const sample = createSamplePublicRaffleDoc();
    let getByCodeCalls = 0;
    let listRecentCalls = 0;
    let fakeNow = 1_700_000_000_000;

    const guard = new PublicRaffleAntiEnumerationGuard(
      { maxTrackedEntries: 32 },
      () => fakeNow
    );
    const router = createPublicRaffleRouter({
      guard,
      nowFn: () => fakeNow,
      searchCacheTtlMs: 15_000,
      raffleCacheTtlMs: 20_000,
      store: {
        async getByCode() {
          getByCodeCalls += 1;
          return sample;
        },
        async listRecentPublicRaffles() {
          listRecentCalls += 1;
          return [sample];
        },
      },
    });
    const { server, baseUrl } = await mountRouterServer('/api/public-raffles', router);
    serversToClose.push(server);

    // 1. Verify 20s raffle cache avoids repeated Firestore reads across lookups
    await fetch(`${baseUrl}/api/public-raffles/GIO-9988`);
    await fetch(`${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=number&q=10`);
    expect(getByCodeCalls).toBe(1);
    fakeNow += 21_000; // advance past 20s TTL
    await fetch(`${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=number&q=13`);
    expect(getByCodeCalls).toBe(2);

    // 2. Interleaved mode=name must NOT clear numericHistory; non-+-1 step +3 sweep (10 -> 13 -> 16 -> 19 -> 22) blocks on 5th step
    await fetch(`${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=name&q=Maria`);
    expect(
      (await fetch(`${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=number&q=16`)).status
    ).toBe(200);
    expect(
      (await fetch(`${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=number&q=19`)).status
    ).toBe(200);
    const stepBlock = await fetch(`${baseUrl}/api/public-raffles/GIO-9988/lookup?mode=number&q=22`);
    expect(stepBlock.status).toBe(429);
    expect(stepBlock.headers.get('retry-after')).toBeTruthy();

    // 3. Arithmetic progression / wide stride (10, 30, 50, 70, 90) caught on another code
    for (const n of [10, 30, 50, 70]) {
      expect(
        (await fetch(`${baseUrl}/api/public-raffles/GIO-ARITH/lookup?mode=number&q=${n}`)).status
      ).toBe(200);
    }
    expect(
      (await fetch(`${baseUrl}/api/public-raffles/GIO-ARITH/lookup?mode=number&q=90`)).status
    ).toBe(429);

    // 4. Short-name cap (<4 chars exact queries: 5 allowed, 6th blocked)
    for (const q of ['aa', 'ab', 'ac', 'ad', 'ae']) {
      expect(
        (await fetch(`${baseUrl}/api/public-raffles/GIO-SHORT/lookup?mode=name&q=${q}`)).status
      ).toBe(200);
    }
    expect((await fetch(`${baseUrl}/api/public-raffles/GIO-SHORT/lookup?mode=name&q=af`)).status).toBe(429);

    // 5. Combined distinct-query cap (12 allowed across name+number, 13th blocked)
    for (let i = 1; i <= 12; i++) {
      expect(
        (
          await fetch(
            `${baseUrl}/api/public-raffles/GIO-DIST/lookup?mode=name&q=${encodeURIComponent(`nome_unico_${i}`)}`
          )
        ).status
      ).toBe(200);
    }
    expect(
      (
        await fetch(
          `${baseUrl}/api/public-raffles/GIO-DIST/lookup?mode=name&q=${encodeURIComponent('nome_unico_13')}`
        )
      ).status
    ).toBe(429);

    // 6. Direct unit test on guard: IP rotation against same raffleCode + bounded LRU eviction
    const isolatedGuard = new PublicRaffleAntiEnumerationGuard(
      {
        maxTrackedEntries: 3,
        codeMaxDistinctQueriesPer10Min: 45,
      },
      () => fakeNow
    );
    for (let i = 1; i <= 5; i++) {
      // Simulate 46+ rotating IPs querying the same raffleCode -> per-code budget blocks after 45 distinct queries
      for (let j = 1; j <= 10; j++) {
        const idx = (i - 1) * 10 + j;
        const res = isolatedGuard.checkLookup(`10.0.${i}.${j}`, 'GIO-ROTATE', 'name', `user_${idx}`);
        if (idx <= 45) {
          expect(res.allowed).toBe(true);
        } else {
          expect(res.allowed).toBe(false);
          expect(res.code).toBe('ENUMERATION_PROTECTION_TRIGGERED');
        }
      }
    }

    // 7. Verify /search 15s TTL cache avoids duplicate listRecentPublicRaffles calls
    await fetch(`${baseUrl}/api/public-raffles/search?q=Streamer`);
    await fetch(`${baseUrl}/api/public-raffles/search?q=Mega`);
    expect(listRecentCalls).toBe(1);
    fakeNow += 16_000;
    await fetch(`${baseUrl}/api/public-raffles/search?q=Mega`);
    expect(listRecentCalls).toBe(2);
  });
});

// ===========================================================================
// 4. Frontend Client & Normalization Compatibility Tests
// ===========================================================================
describe('Phase 2 — Frontend Client & Normalization Contracts', () => {
  it('validates and normalizes sanitized API summaries without exposing organizer UID or losing usedCount', () => {
    const sanitizedSummary = {
      code: 'GIO-9988',
      title: 'Mega Sorteio da Live',
      organizerName: 'Streamer Oficial',
      prizeName: 'Console Gamer',
      prizeImage: 'https://cdn.example.com/prize.png',
      rate: 100,
      total: 100,
      start: 1,
      usedCount: 10,
      winners: [{ id: 'w-1', name: 'Ana Beatriz', number: 17, prize: '1º Prêmio', drawnAt: 1700000999 }],
      updatedAt: '2026-11-21T18:00:00.000Z',
      isLive: true,
    };

    expect(isValidPublicRafflePayload(sanitizedSummary)).toBe(true);
    expect(getSafeDisplayRate(undefined, sanitizedSummary.rate)).toBe(100);

    const normalized = normalizePublicRaffle(sanitizedSummary);
    expect(normalized).not.toBeNull();
    expect(normalized!.code).toBe('GIO-9988');
    expect(normalized!.userId).toBeUndefined();
    expect(normalized!.usedCount).toBe(10);
    expect(normalized!.isSanitizedPublicView).toBe(true);
    expect(normalized!.settings.rate).toBe(100);
    expect(normalized!.settings.prizeImage).toBe('https://cdn.example.com/prize.png');
    expect(normalized!.winners).toHaveLength(1);
    expect(normalized!.winners[0].participantId).toBe('');
  });

  it('routes fetchPublicRaffle, searchPublicRaffles, and lookupPublicRaffle via /api/public-raffles/* and guards publishPublicRaffle without UID', async () => {
    const lsStore = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        get length() {
          return lsStore.size;
        },
        clear: () => lsStore.clear(),
        getItem: (k: string) => lsStore.get(k) ?? null,
        key: (i: number) => Array.from(lsStore.keys())[i] ?? null,
        removeItem: (k: string) => lsStore.delete(k),
        setItem: (k: string, v: string) => lsStore.set(k, String(v)),
      },
      configurable: true,
    });
    saveConsent({ preferences: false, historyCache: true });

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.startsWith('/api/public-raffles/search')) {
        return new Response(
          JSON.stringify({
            results: [
              {
                code: 'GIO-9988',
                title: 'Mega Sorteio da Live',
                organizerName: 'Streamer Oficial',
                rate: 100,
                total: 100,
                start: 1,
                usedCount: 10,
                winners: [],
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.endsWith('/lookup?mode=name&q=Joao')) {
        return new Response(
          JSON.stringify({
            code: 'GIO-9988',
            mode: 'name',
            results: [
              {
                name: 'João Silva',
                coins: 350,
                assignedTickets: 3,
                tickets: [1, 2, 3],
                remainderCoins: 50,
                winProbability: 30,
                hasWon: false,
              },
            ],
            truncated: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          code: 'GIO-9988',
          title: 'Mega Sorteio da Live',
          organizerName: 'Streamer Oficial',
          rate: 100,
          total: 100,
          start: 1,
          usedCount: 10,
          winners: [],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    const fetched = await fetchPublicRaffle('GIO-9988');
    expect(fetched?.usedCount).toBe(10);
    expect(fetched?.participants).toEqual([]);
    expect(fetchSpy).toHaveBeenCalledWith('/api/public-raffles/GIO-9988', expect.any(Object));

    const searched = await searchPublicRaffles('Streamer');
    expect(searched).toHaveLength(1);
    expect(searched[0].code).toBe('GIO-9988');

    const lookedUp = await lookupPublicRaffle('GIO-9988', 'name', 'Joao');
    expect(lookedUp.ok).toBe(true);
    if (lookedUp.ok) {
      expect(lookedUp.results[0].name).toBe('João Silva');
    }

    // publishPublicRaffle rejects missing/fallback 'organizer' UID cleanly without hitting Firestore
    const unauthPub = await publishPublicRaffle(
      'GIO-9988',
      'Org',
      'Sorteio',
      DEFAULT_SETTINGS,
      [],
      [],
      'organizer'
    );
    expect(unauthPub.success).toBe(false);
    expect(unauthPub.error).toContain('login');
  });
});
