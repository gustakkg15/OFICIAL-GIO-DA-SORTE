import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteApp, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore as getAdminFirestoreSdk } from 'firebase-admin/firestore';
import {
  AdminFirestoreCoordinator,
  type AdminFirestoreLike,
} from '../../server/commentRaffle/firestoreCoordinator';

const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '';
const IS_LOCAL_EMULATOR =
  EMULATOR_HOST.startsWith('127.0.0.1:') || EMULATOR_HOST.startsWith('localhost:');

function parseEmulatorHostPort(raw: string): { host: string; port: number } {
  const [host, portStr] = raw.split(':');
  return {
    host: host || '127.0.0.1',
    port: Number(portStr) || 8085,
  };
}

describe.runIf(IS_LOCAL_EMULATOR)(
  'Firestore Security Rules & Admin SDK Coordinator (Local Emulator Only)',
  () => {
    const PROJECT_ID = 'demo-giodasorte-emulator';
    let testEnv: RulesTestEnvironment;

    beforeAll(async () => {
      if (!IS_LOCAL_EMULATOR) {
        throw new Error('FIRESTORE_EMULATOR_HOST must point to 127.0.0.1 or localhost.');
      }
      const { host, port } = parseEmulatorHostPort(EMULATOR_HOST);
      const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

      testEnv = await initializeTestEnvironment({
        projectId: PROJECT_ID,
        firestore: {
          host,
          port,
          rules,
        },
      });
    });

    beforeEach(async () => {
      await testEnv.clearFirestore();
    });

    afterAll(async () => {
      if (testEnv) {
        await testEnv.cleanup();
      }
      await Promise.all(
        getApps()
          .filter((a) => a.name.startsWith('emulator-admin-'))
          .map((a) => deleteApp(a))
      );
    });

    it('blocks anonymous unauthenticated access across all collections', async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore();
        await db.collection('users').doc('owner1').set({
          uid: 'owner1',
          email: 'owner1@example.com',
          createdAt: '2026-11-21T00:00:00.000Z',
        });
        await db.collection('public_raffles').doc('GIO-1001').set({
          code: 'GIO-1001',
          userId: 'owner1',
          settings: { rate: 100, total: 100, start: 1 },
          participants: [],
        });
        await db.collection('social_tokens').doc('tok1').set({ secret: 'encrypted' });
      });

      const anon = testEnv.unauthenticatedContext().firestore();
      await assertFails(anon.collection('users').doc('owner1').get());
      await assertFails(anon.collection('public_raffles').doc('GIO-1001').get());
      await assertFails(anon.collection('public_raffles').get());
      await assertFails(anon.collection('comment_draw_snapshots').doc('snap1').get());
      await assertFails(anon.collection('comment_draw_executions').doc('exec_snap1').get());
      await assertFails(anon.collection('comment_draw_audits').doc('aud1').get());
      await assertFails(anon.collection('social_tokens').doc('tok1').get());
      await assertFails(
        anon.collection('users').doc('owner1').set({
          uid: 'owner1',
          email: 'evil@example.com',
        })
      );
    });

    it('enforces owner isolation, diff().affectedKeys() allowlist, and blocks privilege escalation on users/{uid}', async () => {
      const alice = testEnv.authenticatedContext('alice_uid').firestore();
      const bob = testEnv.authenticatedContext('bob_uid').firestore();

      // Alice creates her valid profile
      await assertSucceeds(
        alice.collection('users').doc('alice_uid').set({
          uid: 'alice_uid',
          email: 'alice@example.com',
          displayName: 'Alice',
          createdAt: '2026-11-21T00:00:00.000Z',
          updatedAt: '2026-11-21T00:00:00.000Z',
        })
      );

      // Alice can update allowed fields while preserving createdAt
      await assertSucceeds(
        alice.collection('users').doc('alice_uid').update({
          displayName: 'Alice Updated',
          updatedAt: '2026-11-21T01:00:00.000Z',
        })
      );

      // Privilege escalation fields (role/plan/isAdmin) MUST be rejected
      await assertFails(
        alice.collection('users').doc('alice_uid').update({
          plan: 'PRO',
          isAdmin: true,
        })
      );

      // Mutating createdAt MUST be rejected
      await assertFails(
        alice.collection('users').doc('alice_uid').update({
          createdAt: '2020-01-01T00:00:00.000Z',
        })
      );

      // Cross-user read/write/delete MUST be denied
      await assertFails(bob.collection('users').doc('alice_uid').get());
      await assertFails(
        bob.collection('users').doc('alice_uid').update({ displayName: 'Hacked' })
      );
      await assertFails(bob.collection('users').doc('alice_uid').delete());

      // Private user raffles CRUD owner-only
      await assertSucceeds(
        alice.collection('users').doc('alice_uid').collection('raffles').doc('room-1').set({
          userId: 'alice_uid',
          title: 'Sala Principal',
          settings: { rate: 100, total: 100, start: 1 },
          participants: [],
        })
      );
      await assertSucceeds(
        alice.collection('users').doc('alice_uid').collection('raffles').doc('room-1').get()
      );
      await assertFails(
        bob.collection('users').doc('alice_uid').collection('raffles').doc('room-1').get()
      );
      await assertFails(
        bob.collection('users').doc('alice_uid').collection('raffles').doc('room-1').delete()
      );
    });

    it('enforces strict owner-only get & where-filtered list on public_raffles and blocks pix/paypal keys', async () => {
      const alice = testEnv.authenticatedContext('alice_uid').firestore();
      const bob = testEnv.authenticatedContext('bob_uid').firestore();

      // Reject document containing supportPixKey
      await assertFails(
        alice.collection('public_raffles').doc('GIO-LEAK').set({
          code: 'GIO-LEAK',
          userId: 'alice_uid',
          title: 'Sorteio Vazado',
          settings: { rate: 100, total: 100, start: 1, supportPixKey: '12345678900' },
          participants: [],
        })
      );

      // Valid sanitized public_raffles doc succeeds for owner
      await assertSucceeds(
        alice.collection('public_raffles').doc('GIO-2026').set({
          code: 'GIO-2026',
          userId: 'alice_uid',
          title: 'Sorteio Limpo',
          organizerName: 'Alice',
          settings: { rate: 100, total: 100, start: 1 },
          participants: [{ id: 'p1', name: 'Carlos', coins: 200, addedAt: 1 }],
          winners: [],
          updatedAt: '2026-11-21T00:00:00.000Z',
          isLive: true,
        })
      );

      // Owner get & owner-scoped where list succeed
      await assertSucceeds(alice.collection('public_raffles').doc('GIO-2026').get());
      await assertSucceeds(
        alice.collection('public_raffles').where('userId', '==', 'alice_uid').get()
      );

      // Unfiltered list without where MUST fail (rules cannot prove every doc belongs to caller)
      await assertFails(alice.collection('public_raffles').get());

      // Cross-user get & filtered list for another user MUST fail
      await assertFails(bob.collection('public_raffles').doc('GIO-2026').get());
      await assertFails(
        bob.collection('public_raffles').where('userId', '==', 'alice_uid').get()
      );
    });

    it('denies all direct client writes to comment_draw_snapshots, executions, audits, and social_tokens while allowing Admin SDK transactional execution and owner read-back', async () => {
      const alice = testEnv.authenticatedContext('alice_uid').firestore();
      const bob = testEnv.authenticatedContext('bob_uid').firestore();

      const validSha = crypto.createHash('sha256').update('test').digest('hex');

      // Direct client creates MUST fail even for owner
      await assertFails(
        alice.collection('comment_draw_snapshots').doc('snap_direct').set({
          id: 'snap_direct',
          raffleId: 'raf_1',
          ownerUid: 'alice_uid',
          snapshotHash: validSha,
        })
      );
      await assertFails(
        alice.collection('comment_draw_executions').doc('exec_snap_direct').set({
          id: 'exec_snap_direct',
          snapshotId: 'snap_direct',
          ownerUid: 'alice_uid',
        })
      );
      await assertFails(
        alice.collection('comment_draw_audits').doc('audit_direct').set({
          id: 'audit_direct',
          ownerUid: 'alice_uid',
        })
      );
      await assertFails(
        alice.collection('social_tokens').doc('tok_1').set({ accessToken: 'abc' })
      );

      // Real Admin SDK coordinator runs against local Emulator
      const adminApp = initializeApp(
        { projectId: PROJECT_ID },
        `emulator-admin-${Date.now()}`
      );
      const adminDb = getAdminFirestoreSdk(adminApp);
      const coordinator = new AdminFirestoreCoordinator(adminDb as unknown as AdminFirestoreLike);

      const snapshotId = 'snap_emul_1';
      await coordinator.createSnapshotAtomic(
        {
          id: snapshotId,
          raffleId: 'raf_emul_1',
          ownerUid: 'alice_uid',
          title: 'Sorteio Emulator',
          platform: 'instagram',
          sourceUrl: 'https://www.instagram.com/p/ABC123/',
          postId: 'ABC123',
          dataOrigin: 'manual_paste',
          dataOriginLabel: 'Colagem manual',
          collectionStatus: 'complete',
          rules: {
            participationMode: 'one_per_person',
            requiredKeyword: '',
            minMentions: 0,
            winnerCount: 1,
            allowRepeatWinners: false,
            excludedCommentCount: 0,
            excludedParticipantCount: 0,
          },
          eligibleEntriesCount: 2,
          uniqueParticipantsCount: 2,
          snapshotHash: validSha,
          commitmentHash: validSha,
          sealedServerSeed: 'v1:sealed_seed_value',
          sealKeyMode: 'dev_ephemeral_only',
          frozenAt: '2026-11-21T00:00:00.000Z',
          entries: [
            {
              id: 'c1',
              participantKey: 'ana',
              handle: '@ana',
              displayName: 'Ana',
              text: 'Participando 1',
            },
            {
              id: 'c2',
              participantKey: 'bruno',
              handle: '@bruno',
              displayName: 'Bruno',
              text: 'Participando 2',
            },
          ],
        },
        {
          id: `audit_snap_${snapshotId}`,
          raffleId: 'raf_emul_1',
          ownerUid: 'alice_uid',
          actorUid: 'alice_uid',
          action: 'SNAPSHOT_COMMITTED',
          snapshotId,
          snapshotHash: validSha,
          commitmentHash: validSha,
          dataOrigin: 'manual_paste',
          createdAt: '2026-11-21T00:00:00.000Z',
        },
        { uid: 'alice_uid', idToken: 'emulator-unused' }
      );

      // Cross-user execution attempt rejected atomically
      await expect(
        coordinator.createExecutionAtomic(
          {
            id: `exec_${snapshotId}`,
            snapshotId,
            raffleId: 'raf_emul_1',
            ownerUid: 'bob_uid',
            title: 'Sorteio Emulator',
            platform: 'instagram',
            sourceUrl: 'https://www.instagram.com/p/ABC123/',
            postId: 'ABC123',
            dataOrigin: 'manual_paste',
            dataOriginLabel: 'Colagem manual',
            dataAuthenticityDisclaimer: 'Declaracao de teste',
            algorithm: 'CSPRNG',
            coordinationMode: 'firestore_atomic_precondition',
            sealKeyMode: 'dev_ephemeral_only',
            snapshotHash: validSha,
            commitmentHash: validSha,
            serverSeedRevealed: validSha,
            resultHash: validSha,
            idempotencyKey: 'idem_key_123456',
            eligibleEntriesCount: 2,
            uniqueParticipantsCount: 2,
            rules: {
              participationMode: 'one_per_person',
              requiredKeyword: '',
              minMentions: 0,
              winnerCount: 1,
              allowRepeatWinners: false,
              excludedCommentCount: 0,
              excludedParticipantCount: 0,
            },
            winners: [
              {
                rank: 1,
                entryId: 'c1',
                participantKey: 'ana',
                handle: '@ana',
                displayName: 'Ana',
                commentText: 'Participando 1',
                drawnIndex: 0,
                poolSizeAtDraw: 2,
              },
            ],
            frozenAt: '2026-11-21T00:00:00.000Z',
            executedAt: '2026-11-21T00:01:00.000Z',
          },
          {
            id: `audit_exec_${snapshotId}`,
            raffleId: 'raf_emul_1',
            ownerUid: 'bob_uid',
            actorUid: 'bob_uid',
            action: 'DRAW_EXECUTED',
            snapshotId,
            executionId: `exec_${snapshotId}`,
            snapshotHash: validSha,
            commitmentHash: validSha,
            dataOrigin: 'manual_paste',
            createdAt: '2026-11-21T00:01:00.000Z',
          },
          { uid: 'bob_uid', idToken: 'emulator-unused' }
        )
      ).rejects.toThrow();

      // Owner executes atomically once, second attempt returns conflict: true
      const execArgs = {
        id: `exec_${snapshotId}`,
        snapshotId,
        raffleId: 'raf_emul_1',
        ownerUid: 'alice_uid',
        title: 'Sorteio Emulator',
        platform: 'instagram' as const,
        sourceUrl: 'https://www.instagram.com/p/ABC123/',
        postId: 'ABC123',
        dataOrigin: 'manual_paste' as const,
        dataOriginLabel: 'Colagem manual',
        dataAuthenticityDisclaimer: 'Declaracao de teste',
        algorithm: 'CSPRNG',
        coordinationMode: 'firestore_atomic_precondition' as const,
        sealKeyMode: 'dev_ephemeral_only' as const,
        snapshotHash: validSha,
        commitmentHash: validSha,
        serverSeedRevealed: validSha,
        resultHash: validSha,
        idempotencyKey: 'idem_key_123456',
        eligibleEntriesCount: 2,
        uniqueParticipantsCount: 2,
        rules: {
          participationMode: 'one_per_person' as const,
          requiredKeyword: '',
          minMentions: 0,
          winnerCount: 1,
          allowRepeatWinners: false,
          excludedCommentCount: 0,
          excludedParticipantCount: 0,
        },
        winners: [
          {
            rank: 1,
            entryId: 'c1',
            participantKey: 'ana',
            handle: '@ana',
            displayName: 'Ana',
            commentText: 'Participando 1',
            drawnIndex: 0,
            poolSizeAtDraw: 2,
          },
        ],
        frozenAt: '2026-11-21T00:00:00.000Z',
        executedAt: '2026-11-21T00:01:00.000Z',
      };
      const execAudit = {
        id: `audit_exec_${snapshotId}`,
        raffleId: 'raf_emul_1',
        ownerUid: 'alice_uid',
        actorUid: 'alice_uid',
        action: 'DRAW_EXECUTED' as const,
        snapshotId,
        executionId: `exec_${snapshotId}`,
        snapshotHash: validSha,
        commitmentHash: validSha,
        dataOrigin: 'manual_paste' as const,
        createdAt: '2026-11-21T00:01:00.000Z',
      };

      const firstExec = await coordinator.createExecutionAtomic(execArgs, execAudit, {
        uid: 'alice_uid',
        idToken: 'emulator-unused',
      });
      expect(firstExec).toEqual({ created: true });

      const secondExec = await coordinator.createExecutionAtomic(execArgs, execAudit, {
        uid: 'alice_uid',
        idToken: 'emulator-unused',
      });
      expect(secondExec).toEqual({ created: false, conflict: true });

      // Owner can read back execution via Client SDK with security rules enforced; non-owner cannot
      await assertSucceeds(
        alice
          .collection('comment_draw_executions')
          .where('ownerUid', '==', 'alice_uid')
          .get()
      );
      await assertFails(
        bob.collection('comment_draw_executions').doc(`exec_${snapshotId}`).get()
      );
      await assertFails(
        alice.collection('comment_draw_executions').doc(`exec_${snapshotId}`).delete()
      );
    });
  }
);
