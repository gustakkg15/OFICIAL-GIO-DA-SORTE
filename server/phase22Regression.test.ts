import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { verifyFirebaseIdToken } from './commentRaffle/firebaseTokenVerifier';
import { buildCommentAuditCertificatePdf } from '../src/utils/commentRaffle/certificatePdf';
import { computeRaffle, DEFAULT_SETTINGS } from '../src/utils/raffleCore';
import { TicketSearch } from '../src/components/TicketSearch';
import {
  getSavedRafflesHistory,
  publishPublicRaffle,
  removeRaffleFromHistory,
  saveRaffleToHistory,
} from '../src/utils/publicRaffle';
import {
  deleteAuthenticatedAccountAndData,
  saveConsent,
} from '../src/utils/privacyConsent';

const firestoreMocks = vi.hoisted(() => ({
  setDoc: vi.fn(async () => undefined),
  getDocs: vi.fn(async () => ({
    docs: [] as Array<{ ref: { path: string } }>,
    empty: true,
    size: 0,
    forEach: () => undefined,
  })),
  deleteDoc: vi.fn(async () => undefined),
  doc: vi.fn((_db: unknown, ...segments: string[]) => ({ path: segments.join('/') })),
  collection: vi.fn((_db: unknown, ...segments: string[]) => ({ path: segments.join('/') })),
  query: vi.fn((colRef: unknown) => colRef),
  where: vi.fn((field: string, op: string, value: unknown) => ({ field, op, value })),
}));

const firebaseAuthMocks = vi.hoisted(() => ({
  deleteUser: vi.fn(async () => undefined),
  reauthenticateWithCredential: vi.fn(async () => undefined),
  reauthenticateWithPopup: vi.fn(async () => undefined),
}));

vi.mock('firebase/firestore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/firestore')>();
  return {
    ...actual,
    doc: firestoreMocks.doc,
    collection: firestoreMocks.collection,
    query: firestoreMocks.query,
    where: firestoreMocks.where,
    setDoc: firestoreMocks.setDoc,
    getDocs: firestoreMocks.getDocs,
    deleteDoc: firestoreMocks.deleteDoc,
  };
});

vi.mock('firebase/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/auth')>();
  return {
    ...actual,
    deleteUser: firebaseAuthMocks.deleteUser,
    reauthenticateWithCredential: firebaseAuthMocks.reauthenticateWithCredential,
    reauthenticateWithPopup: firebaseAuthMocks.reauthenticateWithPopup,
  };
});

function createSelfSignedCertAndKey(): { privateKeyPem: string; certificatePem: string; kid: string } {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const privateKeyPem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  const spkiPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  return { privateKeyPem, certificatePem: spkiPem, kid: 'test-kid-rs256-1' };
}

function base64UrlEncode(input: string | Buffer): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function signRs256Jwt(
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
  privateKeyPem: string
): string {
  const h = base64UrlEncode(JSON.stringify(header));
  const p = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${h}.${p}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const sig = signer.sign(privateKeyPem);
  return `${signingInput}.${base64UrlEncode(sig)}`;
}

function setupLocalStorage(): Map<string, string> {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      get length() {
        return store.size;
      },
      clear: () => store.clear(),
      getItem: (k: string) => store.get(k) ?? null,
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      removeItem: (k: string) => store.delete(k),
      setItem: (k: string, v: string) => store.set(k, String(v)),
    },
    configurable: true,
  });
  Object.defineProperty(globalThis, 'sessionStorage', {
    value: {
      removeItem: vi.fn(),
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
    },
    configurable: true,
  });
  return store;
}

describe('Phase 2.2 Regression Suite — JWT Verification, Publish/Delete, History, PDF, & TicketSearch UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    firestoreMocks.setDoc.mockClear();
    firestoreMocks.getDocs.mockClear();
    firestoreMocks.deleteDoc.mockClear();
    firebaseAuthMocks.deleteUser.mockClear();
  });

  it('verifyFirebaseIdToken cryptographically verifies valid, expired, tampered, wrong-iss, and wrong-aud RS256 JWTs', async () => {
    const config = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8')
    ) as { projectId: string };
    const { privateKeyPem, certificatePem, kid } = createSelfSignedCertAndKey();

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ [kid]: certificatePem }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'cache-control': 'public, max-age=3600',
        },
      })
    );

    const nowSec = Math.floor(Date.now() / 1000);
    const validClaims = {
      aud: config.projectId,
      iss: `https://securetoken.google.com/${config.projectId}`,
      sub: 'user_regression_123',
      email: 'criador@giodasorte.app',
      email_verified: true,
      iat: nowSec - 60,
      exp: nowSec + 3600,
    };

    const validToken = signRs256Jwt({ alg: 'RS256', typ: 'JWT', kid }, validClaims, privateKeyPem);
    const validRes = await verifyFirebaseIdToken(`Bearer ${validToken}`);
    expect(validRes).toEqual({
      ok: true,
      user: {
        uid: 'user_regression_123',
        email: 'criador@giodasorte.app',
        emailVerified: true,
        idToken: validToken,
      },
    });

    // Missing header
    const missingRes = await verifyFirebaseIdToken(undefined);
    expect(missingRes.ok).toBe(false);
    if (!missingRes.ok) expect(missingRes.code).toBe('AUTH_REQUIRED');

    // Expired token (> 30s clock skew)
    const expiredToken = signRs256Jwt(
      { alg: 'RS256', typ: 'JWT', kid },
      { ...validClaims, iat: nowSec - 7200, exp: nowSec - 120 },
      privateKeyPem
    );
    const expiredRes = await verifyFirebaseIdToken(`Bearer ${expiredToken}`);
    expect(expiredRes.ok).toBe(false);
    if (!expiredRes.ok) expect(expiredRes.code).toBe('TOKEN_EXPIRED');

    // Wrong audience
    const wrongAudToken = signRs256Jwt(
      { alg: 'RS256', typ: 'JWT', kid },
      { ...validClaims, aud: 'other-firebase-project' },
      privateKeyPem
    );
    const wrongAudRes = await verifyFirebaseIdToken(`Bearer ${wrongAudToken}`);
    expect(wrongAudRes.ok).toBe(false);
    if (!wrongAudRes.ok) expect(wrongAudRes.code).toBe('INVALID_TOKEN_AUD');

    // Wrong issuer
    const wrongIssToken = signRs256Jwt(
      { alg: 'RS256', typ: 'JWT', kid },
      { ...validClaims, iss: 'https://evil.example.com/project' },
      privateKeyPem
    );
    const wrongIssRes = await verifyFirebaseIdToken(`Bearer ${wrongIssToken}`);
    expect(wrongIssRes.ok).toBe(false);
    if (!wrongIssRes.ok) expect(wrongIssRes.code).toBe('INVALID_TOKEN_ISS');

    // Tampered payload with original signature
    const [h, , sig] = validToken.split('.');
    const tamperedPayload = base64UrlEncode(JSON.stringify({ ...validClaims, sub: 'admin_spoofed' }));
    const tamperedRes = await verifyFirebaseIdToken(`Bearer ${h}.${tamperedPayload}.${sig}`);
    expect(tamperedRes.ok).toBe(false);
    if (!tamperedRes.ok) expect(tamperedRes.code).toBe('INVALID_TOKEN_SIGNATURE');
  });

  it('publishes sanitized public_raffles stripping supportPixKey/supportPaypalEmail/unsafe image and persists/removes draw history', async () => {
    setupLocalStorage();
    saveConsent({ preferences: true, historyCache: true });

    const res = await publishPublicRaffle(
      'GIO-REG1',
      'Criador Verificado',
      'Sorteio de Regressão',
      {
        ...DEFAULT_SETTINGS,
        supportPixKey: 'pix-secreto@banco.com',
        supportPaypalEmail: 'paypal-secreto@banco.com',
        prizeImage: 'javascript:alert(1)',
      },
      [{ id: 'p1', name: 'Ana Beatriz', coins: 200, addedAt: 1 }],
      [{ id: 'w1', participantId: 'p1', name: 'Ana Beatriz', number: 1, prize: '1º Lugar', drawnAt: 2 }],
      'uid_creator_1'
    );

    expect(res).toEqual({ success: true, code: 'GIO-REG1' });
    expect(firestoreMocks.setDoc).toHaveBeenCalledTimes(1);
    const [, publishedPayload] = firestoreMocks.setDoc.mock.calls[0] as unknown as [
      unknown,
      Record<string, unknown> & { settings: Record<string, unknown> }
    ];
    expect(publishedPayload.userId).toBe('uid_creator_1');
    expect('supportPixKey' in publishedPayload.settings).toBe(false);
    expect('supportPaypalEmail' in publishedPayload.settings).toBe(false);
    expect(publishedPayload.settings.prizeImage).toBe('');

    // Verify draw history recorded sanitized summary & can be removed cleanly
    const history = getSavedRafflesHistory();
    expect(history).toHaveLength(1);
    expect(history[0].code).toBe('GIO-REG1');
    expect(history[0].participants).toEqual([]);
    expect('supportPixKey' in history[0].settings).toBe(false);

    // Additional save updates top of history without duplicates
    saveRaffleToHistory({
      code: 'GIO-REG2',
      title: 'Segundo Sorteio',
      organizerName: 'Criador Verificado',
      settings: DEFAULT_SETTINGS,
      participants: [{ id: 'p2', name: 'Carlos', coins: 100, addedAt: 1 }],
      winners: [],
      updatedAt: '2026-11-21T12:00:00.000Z',
    });
    expect(getSavedRafflesHistory().map((r) => r.code)).toEqual(['GIO-REG2', 'GIO-REG1']);

    removeRaffleFromHistory('GIO-REG1');
    expect(getSavedRafflesHistory().map((r) => r.code)).toEqual(['GIO-REG2']);
  });

  it('executes deleteAuthenticatedAccountAndData across user raffles, public_raffles, profile, and Auth with audit disclosure', async () => {
    setupLocalStorage();
    firestoreMocks.getDocs
      .mockResolvedValueOnce({
        docs: [{ ref: { path: 'users/u1/raffles/r1' } }, { ref: { path: 'users/u1/raffles/r2' } }],
        empty: false,
        size: 2,
        forEach: () => undefined,
      })
      .mockResolvedValueOnce({
        docs: [{ ref: { path: 'public_raffles/GIO-1' } }],
        empty: false,
        size: 1,
        forEach: () => undefined,
      })
      .mockResolvedValueOnce({
        docs: [],
        empty: false,
        size: 1,
        forEach: () => undefined,
      });

    const fakeUser = {
      uid: 'u1',
      email: 'u1@example.com',
      providerData: [{ providerId: 'password' }],
    } as unknown as Parameters<typeof deleteAuthenticatedAccountAndData>[0];

    const outcome = await deleteAuthenticatedAccountAndData(fakeUser);
    expect(outcome.ok).toBe(true);
    // 2 private raffles + 1 public raffle + 1 profile doc = 4 deleted cloud docs
    expect(outcome.deletedCloudDocs).toBe(4);
    expect(firestoreMocks.deleteDoc).toHaveBeenCalledTimes(4);
    expect(firebaseAuthMocks.deleteUser).toHaveBeenCalledWith(fakeUser);
    expect(outcome.retainedAuditNotes).toHaveLength(1);
    expect(outcome.retainedAuditNotes[0]).toContain('auditoria');
  });

  it('exports a valid non-empty %PDF- audit certificate via buildCommentAuditCertificatePdf', () => {
    const shaA = 'a'.repeat(64);
    const shaB = 'b'.repeat(64);
    const shaC = 'c'.repeat(64);
    const pdf = buildCommentAuditCertificatePdf({
      id: 'exec_snap_pdf_1',
      snapshotId: 'snap_pdf_1',
      raffleId: 'raf_pdf_1',
      ownerUid: 'uid_pdf_1',
      title: 'Sorteio Oficial Live PDF',
      platform: 'tiktok',
      sourceUrl: 'https://www.tiktok.com/@creator/video/7400000000000000001',
      postId: '7400000000000000001',
      dataOrigin: 'manual_paste',
      dataOriginLabel: 'Colagem manual',
      dataAuthenticityDisclaimer: 'Origem declarada: importacao manual pelo organizador.',
      algorithm: 'CSPRNG Node.js crypto.randomInt + Fisher-Yates',
      coordinationMode: 'firestore_atomic_precondition',
      sealKeyMode: 'env_shared_secret',
      snapshotHash: shaA,
      commitmentHash: shaB,
      serverSeedRevealed: shaC,
      resultHash: shaA,
      idempotencyKey: 'idem_pdf_key_1234',
      eligibleEntriesCount: 25,
      uniqueParticipantsCount: 20,
      rules: {
        participationMode: 'one_per_person',
        requiredKeyword: '#EUQUERO',
        minMentions: 0,
        winnerCount: 1,
        allowRepeatWinners: false,
        excludedCommentCount: 0,
        excludedParticipantCount: 0,
      },
      winners: [
        {
          rank: 1,
          entryId: 'c_pdf_1',
          participantKey: 'sortudo',
          handle: '@sortudo',
          displayName: 'Sortudo Oficial',
          commentText: '#EUQUERO muito ganhar!',
          drawnIndex: 4,
          poolSizeAtDraw: 25,
        },
      ],
      frozenAt: '2026-11-21T10:00:00.000Z',
      executedAt: '2026-11-21T10:02:00.000Z',
    });

    const bytes = pdf.output('arraybuffer');
    expect(bytes.byteLength).toBeGreaterThan(500);
    const header = Buffer.from(bytes.slice(0, 5)).toString('ascii');
    expect(header).toBe('%PDF-');
  });

  it('renders TicketSearch in sanitized public external mode without the Todos tab', () => {
    setupLocalStorage();
    const emptyComputed = computeRaffle([], DEFAULT_SETTINGS, []);
    const html = renderToStaticMarkup(
      React.createElement(TicketSearch, {
        computed: emptyComputed,
        settings: {
          ...DEFAULT_SETTINGS,
          raffleCode: 'GIO-PUB1',
          organizerName: 'Streamer Oficial',
          raffleTitle: 'Sorteio Aberto',
        },
        winners: [],
        participants: [],
        isViewingExternalRaffle: true,
      })
    );

    expect(html).toContain('Visualizando Sorteio Público Externo');
    expect(html).toContain('#GIO-PUB1');
    expect(html).toContain('Por Nome');
    expect(html).toContain('Por Número');
    expect(html).toContain('Ganhadores (0)');
    expect(html).not.toContain('Todos (');
    expect(html).toContain('pelo menos 4 caracteres para busca parcial');
  });
});
