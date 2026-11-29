import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { computeCanonicalSnapshotHash, computeCommitmentHash, computeResultHash } from '../../server/commentRaffle/drawEngine';
import { DEFAULT_SETTINGS } from './raffle';

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(RULES_PATH, 'utf8');

function stripLineComments(source: string): string {
  return source
    .split('\n')
    .map((line) => {
      let inQuote = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === "'" && (i === 0 || line[i - 1] !== '\\')) {
          inQuote = !inQuote;
        } else if (!inQuote && ch === '/' && line[i + 1] === '/') {
          return line.slice(0, i);
        }
      }
      return line;
    })
    .join('\n');
}

function extractBlock(source: string, marker: string): string {
  const startIdx = source.indexOf(marker);
  if (startIdx === -1) {
    throw new Error(`Marker not found in firestore.rules: ${marker}`);
  }
  const openBraceMatch = /\{\s*\n/.exec(source.slice(startIdx));
  if (!openBraceMatch) {
    throw new Error(`Opening brace not found for: ${marker}`);
  }
  const openBraceIdx = startIdx + openBraceMatch.index;
  let depth = 0;
  for (let i = openBraceIdx; i < source.length; i++) {
    const ch = source[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(startIdx, i + 1);
      }
    }
  }
  throw new Error(`Unbalanced braces for: ${marker}`);
}

function extractAllowListFields(block: string): string[] {
  const match = block.match(/hasOnly\(\s*\[([^\]]+)\]\s*\)/);
  if (!match) return [];
  return Array.from(match[1].matchAll(/'([^']+)'/g)).map((m) => m[1]);
}

function extractRequiredFields(block: string): string[] {
  const match = block.match(/hasAll\(\s*\[([^\]]+)\]\s*\)/);
  if (!match) return [];
  return Array.from(match[1].matchAll(/'([^']+)'/g)).map((m) => m[1]);
}

describe('Firestore Security Rules — Static Contract & Hardening Verification (14 Scenarios)', () => {
  it('enforces rules_version 2, balanced syntax, global default-deny, and zero open allow rules', () => {
    expect(rulesText).toMatch(/^rules_version\s*=\s*'2';/m);
    expect(rulesText).toContain('service cloud.firestore');

    // Verify balanced braces and parentheses outside comments and string literals
    const stripped = stripLineComments(rulesText);
    let braceDepth = 0;
    let parenDepth = 0;
    let inSingleQuote = false;
    for (let i = 0; i < stripped.length; i++) {
      const ch = stripped[i];
      const prev = i > 0 ? stripped[i - 1] : '';
      if (ch === "'" && prev !== '\\') {
        inSingleQuote = !inSingleQuote;
        continue;
      }
      if (inSingleQuote) continue;
      if (ch === '{') braceDepth += 1;
      else if (ch === '}') braceDepth -= 1;
      else if (ch === '(') parenDepth += 1;
      else if (ch === ')') parenDepth -= 1;
      expect(braceDepth).toBeGreaterThanOrEqual(0);
      expect(parenDepth).toBeGreaterThanOrEqual(0);
    }
    expect(braceDepth).toBe(0);
    expect(parenDepth).toBe(0);

    // Global default-deny safety net
    expect(rulesText).toMatch(/match\s+\/\{document=\*\*\}\s*\{\s*allow read, write:\s*if false;\s*\}/);

    // No open read/list/write/create/update/delete anywhere
    expect(rulesText).not.toMatch(/allow\s+(read|list|write|create|update|delete)[^;]*:\s*if\s+true\s*;/);
  });

  it('Scenarios 1 & 2: public_raffles restricts direct get/list/write/delete to document owner and blocks anonymous reads', () => {
    const publicRafflesMatch = extractBlock(rulesText, 'match /public_raffles/{raffleCode}');
    expect(publicRafflesMatch).toMatch(
      /allow get:\s*if isSignedIn\(\)\s*&&\s*isValidPublicRaffleCode\(raffleCode\)\s*&&\s*resource\.data\.userId == request\.auth\.uid;/
    );
    expect(publicRafflesMatch).toMatch(/allow list:\s*if isSignedIn\(\)\s*&&\s*resource\.data\.userId == request\.auth\.uid;/);
    expect(publicRafflesMatch).toMatch(/allow create:\s*if isSignedIn\(\)\s*&&\s*isValidPublicRaffleCode\(raffleCode\)\s*&&\s*isValidPublicRaffle\(incoming\(\),\s*raffleCode\);/);
    expect(publicRafflesMatch).toMatch(/allow update:[\s\S]*existing\(\)\.userId == request\.auth\.uid[\s\S]*isValidPublicRaffle\(incoming\(\),\s*raffleCode\)[\s\S]*incoming\(\)\.userId == existing\(\)\.userId[\s\S]*incoming\(\)\.code == existing\(\)\.code;/);
    expect(publicRafflesMatch).toMatch(/allow delete:\s*if isSignedIn\(\)\s*&&\s*isValidPublicRaffleCode\(raffleCode\)\s*&&\s*existing\(\)\.userId == request\.auth\.uid;/);
  });

  it('Scenario 3, 4 & 5: users and users/{userId}/raffles enforce strict UID isolation and block user listing', () => {
    const usersBlock = extractBlock(rulesText, 'match /users/{userId}');
    expect(usersBlock).toMatch(/allow get:\s*if isOwner\(userId\)\s*&&\s*isValidId\(userId\);/);
    expect(usersBlock).toMatch(/allow list:\s*if false;/);
    expect(usersBlock).toMatch(/allow delete:\s*if isOwner\(userId\)\s*&&\s*isValidId\(userId\);/);

    const rafflesSubBlock = extractBlock(usersBlock, 'match /raffles/{raffleId}');
    expect(rafflesSubBlock).toMatch(/allow get:\s*if isOwner\(userId\)\s*&&\s*isValidId\(userId\)\s*&&\s*isValidId\(raffleId\);/);
    expect(rafflesSubBlock).toMatch(/allow list:\s*if isOwner\(userId\)\s*&&\s*isValidId\(userId\);/);
    expect(rafflesSubBlock).toMatch(/allow create:\s*if isOwner\(userId\)/);
    expect(rafflesSubBlock).toMatch(/allow update:\s*if isOwner\(userId\)/);
    expect(rafflesSubBlock).toMatch(/allow delete:\s*if isOwner\(userId\)/);
  });

  it('Scenario 6: users/{userId} strict allowlist blocks role, plan, subscriptionStatus, and admin privilege escalation', () => {
    const userValidator = extractBlock(rulesText, 'function isValidUserProfile(data, userId)');
    const allowedKeys = extractAllowListFields(userValidator);
    const requiredKeys = extractRequiredFields(userValidator);

    expect(requiredKeys).toEqual(['uid', 'email']);
    expect(allowedKeys).toEqual(['uid', 'email', 'displayName', 'photoURL', 'createdAt', 'updatedAt']);

    const forbiddenPrivilegeKeys = [
      'role',
      'roles',
      'isAdmin',
      'admin',
      'plan',
      'tier',
      'subscriptionStatus',
      'subscriptionId',
      'entitlements',
      'permissions',
      'claims',
      'proExpiresAt',
      'mercadoPagoId',
      'paypalSubscriptionId',
    ];
    for (const key of forbiddenPrivilegeKeys) {
      expect(allowedKeys).not.toContain(key);
    }

    const usersBlock = extractBlock(rulesText, 'match /users/{userId}');
    expect(usersBlock).toContain("affectedKeys().hasOnly(['email', 'displayName', 'photoURL', 'updatedAt', 'createdAt'])");
  });

  it('Scenarios 7, 8 & 9: comment_draw snapshots, executions, and audits block all client create/update/delete (Admin SDK only) while preserving owner read', () => {
    for (const collectionName of ['comment_draw_snapshots', 'comment_draw_executions', 'comment_draw_audits']) {
      const colBlock = extractBlock(rulesText, `match /${collectionName}/`);
      expect(colBlock).toMatch(/allow read:\s*if isExistingOwnedByCaller\(\);/);
      expect(colBlock).toMatch(/allow create:\s*if false;/);
      expect(colBlock).toMatch(/allow update:\s*if false;/);
      expect(colBlock).toMatch(/allow delete:\s*if false;/);
    }

    // Verify exact field parity with FirestoreRestCoordinator + CommentDrawEngine
    const snapHelper = extractBlock(rulesText, 'function isValidCommentDrawSnapshot(data, snapshotId)');
    const snapAllowed = extractAllowListFields(snapHelper);
    const snapRequired = extractRequiredFields(snapHelper);

    const execHelper = extractBlock(rulesText, 'function isValidCommentDrawExecution(data, executionId)');
    const execAllowed = extractAllowListFields(execHelper);
    const execRequired = extractRequiredFields(execHelper);

    const auditHelper = extractBlock(rulesText, 'function isValidCommentDrawAudit(data, auditId)');
    const auditAllowed = extractAllowListFields(auditHelper);
    const auditRequired = extractRequiredFields(auditHelper);

    // Construct real payload shapes mirroring FirestoreRestCoordinator.createSnapshotAtomic & createExecutionAtomic
    const rules = {
      participationMode: 'one_per_person' as const,
      requiredKeyword: '',
      minMentions: 0,
      winnerCount: 1,
      allowRepeatWinners: false,
      excludedCommentCount: 0,
      excludedParticipantCount: 0,
    };
    const entries = [
      { id: 'c1', participantKey: 'tiktok:@ana', handle: '@ana', displayName: 'Ana', text: 'Quero ganhar!' },
    ];
    const snapshotHash = computeCanonicalSnapshotHash({
      raffleId: 'raffle_123',
      platform: 'tiktok',
      sourceUrl: 'https://www.tiktok.com/@creator/video/7123456789012345678',
      dataOrigin: 'manual_paste',
      rules,
      entries,
    });
    const seed = 'a'.repeat(64);
    const commitmentHash = computeCommitmentHash(seed, snapshotHash, 'raffle_123');
    const winners = [
      {
        rank: 1,
        entryId: 'c1',
        participantKey: 'tiktok:@ana',
        handle: '@ana',
        displayName: 'Ana',
        commentText: 'Quero ganhar!',
        drawnIndex: 0,
        poolSizeAtDraw: 1,
      },
    ];
    const resultHash = computeResultHash({
      executionId: 'exec_snap_123',
      snapshotHash,
      commitmentHash,
      serverSeedRevealed: seed,
      winners,
    });

    const snapshotPayloadKeys = Object.keys({
      id: 'snap_123',
      raffleId: 'raffle_123',
      ownerUid: 'uid_1',
      title: 'Sorteio Teste',
      platform: 'tiktok',
      sourceUrl: 'https://www.tiktok.com/@creator/video/7123456789012345678',
      postId: '7123456789012345678',
      dataOrigin: 'manual_paste',
      dataOriginLabel: 'Importação Manual (Texto Colado)',
      collectionStatus: 'unavailable',
      rules,
      eligibleEntriesCount: 1,
      uniqueParticipantsCount: 1,
      snapshotHash,
      commitmentHash,
      sealedServerSeed: 'v1.iv.tag.cipher',
      sealKeyMode: 'env_shared_secret',
      frozenAt: new Date().toISOString(),
      entriesJson: JSON.stringify(entries),
    });
    for (const k of snapshotPayloadKeys) expect(snapAllowed).toContain(k);
    for (const k of snapRequired) expect(snapshotPayloadKeys).toContain(k);

    const executionPayloadKeys = Object.keys({
      id: 'exec_snap_123',
      snapshotId: 'snap_123',
      raffleId: 'raffle_123',
      ownerUid: 'uid_1',
      title: 'Sorteio Teste',
      platform: 'tiktok',
      sourceUrl: 'https://www.tiktok.com/@creator/video/7123456789012345678',
      postId: '7123456789012345678',
      dataOrigin: 'manual_paste',
      dataOriginLabel: 'Importação Manual (Texto Colado)',
      dataAuthenticityDisclaimer: 'Disclaimer',
      algorithm: 'Node.js CSPRNG crypto.randomInt + SHA-256 Commit-Reveal',
      coordinationMode: 'firestore_atomic_precondition',
      sealKeyMode: 'env_shared_secret',
      snapshotHash,
      commitmentHash,
      serverSeedRevealed: seed,
      resultHash,
      idempotencyKey: 'idem_12345678',
      eligibleEntriesCount: 1,
      uniqueParticipantsCount: 1,
      rules,
      winners,
      frozenAt: new Date().toISOString(),
      executedAt: new Date().toISOString(),
    });
    for (const k of executionPayloadKeys) expect(execAllowed).toContain(k);
    for (const k of execRequired) expect(executionPayloadKeys).toContain(k);

    const commitAuditKeys = Object.keys({
      id: 'audit_commit_snap_123',
      raffleId: 'raffle_123',
      ownerUid: 'uid_1',
      actorUid: 'uid_1',
      action: 'SNAPSHOT_COMMITTED',
      snapshotId: 'snap_123',
      snapshotHash,
      commitmentHash,
      dataOrigin: 'manual_paste',
      createdAt: new Date().toISOString(),
    });
    for (const k of commitAuditKeys) expect(auditAllowed).toContain(k);
    for (const k of auditRequired) expect(commitAuditKeys).toContain(k);

    const drawAuditKeys = [...commitAuditKeys, 'executionId'];
    for (const k of drawAuditKeys) expect(auditAllowed).toContain(k);
    for (const k of auditRequired) expect(drawAuditKeys).toContain(k);
  });

  it('Scenarios 10 & 11: all writable collections enforce hasOnly allowlists and explicit size/type bounds', () => {
    const validatorNames = [
      'function isValidUserProfile(data, userId)',
      'function isValidRaffle(data, userId)',
      'function isValidPublicRaffle(data, raffleCode)',
      'function isValidCommentRaffle(data, raffleId)',
      'function isValidCommentSource(data, sourceId)',
      'function isValidCommentCollectionJob(data, jobId)',
      'function isValidCommentEvent(data, eventId)',
      'function isValidCommentParticipant(data, participantId)',
      'function isValidCommentDrawSnapshot(data, snapshotId)',
      'function isValidCommentDrawExecution(data, executionId)',
      'function isValidCommentDrawAudit(data, auditId)',
      'function isValidSocialConnection(data, connectionId)',
    ];

    for (const fnMarker of validatorNames) {
      const fnBlock = extractBlock(rulesText, fnMarker);
      expect(fnBlock).toContain('keys().hasAll(');
      expect(fnBlock).toContain('keys().hasOnly(');
    }

    // Specific size bounds
    expect(rulesText).toContain('data.participants.size() <= 10000');
    expect(rulesText).toContain('data.winners.size() <= 1000');
    expect(rulesText).toContain('data.winners.size() <= 50');
    expect(rulesText).toContain('data.entriesJson.size() <= 900000');
    expect(rulesText).toContain('data.settings.keys().size() <= 40');
    expect(rulesText).toContain('data.text.size() <= 2500');
  });

  it('Scenario 12: legitimate frontend payloads (App.tsx & publicRaffle.ts) match rule allowlists and strip private host payment keys', () => {
    // 1. App.tsx users/{uid} sync payload
    const userValidator = extractBlock(rulesText, 'function isValidUserProfile(data, userId)');
    const userAllowed = extractAllowListFields(userValidator);
    const appUserPayloadKeys = ['uid', 'email', 'displayName', 'photoURL', 'updatedAt'];
    for (const k of appUserPayloadKeys) expect(userAllowed).toContain(k);

    // 2. App.tsx users/{uid}/raffles/{raffleId} sync payload
    const raffleValidator = extractBlock(rulesText, 'function isValidRaffle(data, userId)');
    const raffleAllowed = extractAllowListFields(raffleValidator);
    const appRafflePayloadKeys = ['userId', 'title', 'accentColor', 'settings', 'participants', 'winners', 'createdAt', 'updatedAt'];
    for (const k of appRafflePayloadKeys) expect(raffleAllowed).toContain(k);

    // 3. publicRaffle.ts publishPublicRaffle payload
    const pubValidator = extractBlock(rulesText, 'function isValidPublicRaffle(data, raffleCode)');
    const pubAllowed = extractAllowListFields(pubValidator);
    const { supportPixKey: _pix, supportPaypalEmail: _pp, ...publicSettings } = {
      ...DEFAULT_SETTINGS,
      supportPixKey: 'pix@secret',
      supportPaypalEmail: 'paypal@secret',
    };
    expect('supportPixKey' in publicSettings).toBe(false);
    expect('supportPaypalEmail' in publicSettings).toBe(false);
    expect(pubValidator).toContain("!('supportPixKey' in data.settings)");
    expect(pubValidator).toContain("!('supportPaypalEmail' in data.settings)");

    const pubPayloadKeys = ['code', 'userId', 'title', 'organizerName', 'settings', 'participants', 'winners', 'updatedAt', 'isLive'];
    for (const k of pubPayloadKeys) expect(pubAllowed).toContain(k);
  });

  it('Scenarios 13 & 14: closes update-bypass vulnerabilities across legacy collections and locks social_tokens', () => {
    const collectionsWithUpdateValidation = [
      { match: 'match /comment_raffles/{raffleId}', fn: 'isValidCommentRaffle(' },
      { match: 'match /comment_sources/{sourceId}', fn: 'isValidCommentSource(' },
      { match: 'match /comment_collection_jobs/{jobId}', fn: 'isValidCommentCollectionJob(' },
      { match: 'match /comment_events/{eventId}', fn: 'isValidCommentEvent(' },
      { match: 'match /comment_participants/{participantId}', fn: 'isValidCommentParticipant(' },
      { match: 'match /social_connections/{connectionId}', fn: 'isValidSocialConnection(' },
    ];

    for (const item of collectionsWithUpdateValidation) {
      const colBlock = extractBlock(rulesText, item.match);
      const updateSection = colBlock.slice(colBlock.indexOf('allow update:'));
      expect(updateSection).toContain(item.fn);
    }

    const socialTokensBlock = extractBlock(rulesText, 'match /social_tokens/{tokenId}');
    expect(socialTokensBlock).toMatch(/allow read, write:\s*if false;/);
  });
});
