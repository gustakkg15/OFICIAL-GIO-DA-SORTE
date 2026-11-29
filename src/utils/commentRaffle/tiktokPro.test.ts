import { describe, it, expect } from 'vitest';
import { resolveTikTokShortLinkSafely } from '../../../server/commentRaffle/adapters/tiktokAdapter';
import {
  parseManualCommentsCsv,
  parseManualCommentsJson,
  validateManualImportFile,
} from './manualImportParser';
import {
  executeLocalCryptographicCommentDraw,
  verifyLocalExecutionHashes,
} from './localDrawEngine';
import { DEFAULT_COMMENT_RAFFLE_RULES } from './rulesEngine';
import { buildTikTokDemoInspection, TIKTOK_DEMO_COMMENTS_TEXT } from './tiktokHelper';
import { parseManualCommentsText } from './manualImportParser';

describe('TikTok PRO Sem Homologação — Short-link SSRF Protection', () => {
  it('resolves a valid vm.tiktok.com short link to canonical TikTok video URL', async () => {
    const fakeFetch = (async () =>
      new Response(null, {
        status: 302,
        headers: {
          location: 'https://www.tiktok.com/@gioborelli/video/7419283746512345678?is_from_webapp=1',
        },
      })) as unknown as typeof fetch;

    const resolved = await resolveTikTokShortLinkSafely(
      {
        platform: 'tiktok',
        originalUrl: 'https://vm.tiktok.com/ZM6AbCdEf/',
        normalizedUrl: 'https://vm.tiktok.com/ZM6AbCdEf/',
        postId: 'ZM6AbCdEf',
        isShortLink: true,
      },
      fakeFetch
    );

    expect(resolved.normalizedUrl).toBe(
      'https://www.tiktok.com/@gioborelli/video/7419283746512345678'
    );
    expect(resolved.postId).toBe('7419283746512345678');
    expect(resolved.authorHandleHint).toBe('@gioborelli');
  });

  it('blocks SSRF redirects to loopback, metadata IPs, or off-TikTok domains', async () => {
    const maliciousTargets = [
      'http://127.0.0.1:8080/admin',
      'http://169.254.169.254/latest/meta-data/',
      'https://evil.example.com/@user/video/1234567890',
    ];

    for (const target of maliciousTargets) {
      const fakeFetch = (async () =>
        new Response(null, {
          status: 302,
          headers: { location: target },
        })) as unknown as typeof fetch;

      const resolved = await resolveTikTokShortLinkSafely(
        {
          platform: 'tiktok',
          originalUrl: 'https://vm.tiktok.com/ZM6SafeTest/',
          normalizedUrl: 'https://vm.tiktok.com/ZM6SafeTest/',
          postId: 'ZM6SafeTest',
          isShortLink: true,
        },
        fakeFetch
      );

      // Must remain safely on the original validated TikTok short URL without following
      expect(resolved.normalizedUrl).toBe('https://vm.tiktok.com/ZM6SafeTest/');
    }
  });
});

describe('TikTok PRO Sem Homologação — JSON & CSV Comment Import', () => {
  it('validates .json file extension and rejects unknown formats', () => {
    expect(validateManualImportFile({ name: 'tiktok_comments.json', size: 512 }, 'json').ok).toBe(true);
    expect(validateManualImportFile({ name: 'tiktok_comments.exe', size: 512 }, 'json').ok).toBe(false);
  });

  it('parses TikTok JSON comment exports with nested user objects and deduplicates', () => {
    const jsonPayload = JSON.stringify({
      comments: [
        {
          user: { unique_id: 'ana.tiktok', nickname: 'Ana Carolina' },
          text: 'Quero ganhar! @joao #giodasorte',
          digg_count: 42,
        },
        {
          user: { unique_id: 'ana.tiktok', nickname: 'Ana Carolina' },
          text: 'Quero ganhar! @joao #giodasorte',
          digg_count: 42,
        },
        {
          uniqueId: 'lucas_dev',
          nickname: 'Lucas',
          comment: 'Participando @maria #giodasorte',
          likes: '1,2K',
        },
      ],
    });

    const result = parseManualCommentsJson(jsonPayload, {
      platform: 'tiktok',
      postId: '7419283746512345678',
      removeExactDuplicates: true,
    });

    expect(result.comments).toHaveLength(2);
    expect(result.duplicateRemovedCount).toBe(1);
    expect(result.comments[0].handle).toBe('@ana.tiktok');
    expect(result.comments[0].displayName).toBe('Ana Carolina');
    expect(result.comments[0].likesCount).toBe(42);
    expect(result.comments[1].handle).toBe('@lucas_dev');
    expect(result.comments[1].likesCount).toBe(1200);
  });

  it('auto-detects TikTok CSV exporter headers (unique_id, comment_text, digg_count)', () => {
    const csv = [
      'unique_id,nickname,comment_text,digg_count',
      'bia.tiktok,Beatriz,"Amei o video @amigo #giodasorte",19',
      'caio.play,Caio,"Participando!! @amigo2 #giodasorte",5',
    ].join('\n');

    const result = parseManualCommentsCsv(csv, {
      platform: 'tiktok',
      postId: '7419283746512345678',
    });

    expect(result.comments).toHaveLength(2);
    expect(result.comments[0].handle).toBe('@bia.tiktok');
    expect(result.comments[0].likesCount).toBe(19);
    expect(result.comments[1].handle).toBe('@caio.play');
  });
});

describe('TikTok PRO Sem Homologação — Local Web Crypto Draw & SHA-256 Verification', () => {
  it('draws unique winners with SHA-256 proof and passes offline hash verification', async () => {
    const demo = buildTikTokDemoInspection();
    const parsed = parseManualCommentsText(TIKTOK_DEMO_COMMENTS_TEXT, {
      platform: 'tiktok',
      postId: demo.link.postId,
      origin: 'manual_paste',
    });

    const outcome = await executeLocalCryptographicCommentDraw({
      title: 'Sorteio TikTok PRO Teste',
      platform: 'tiktok',
      sourceUrl: demo.link.normalizedUrl,
      postId: demo.link.postId,
      dataOrigin: 'manual_paste',
      comments: parsed.comments,
      rules: {
        ...DEFAULT_COMMENT_RAFFLE_RULES,
        requiredKeyword: '#giodasorte',
        minMentions: 1,
        winnerCount: 3,
        allowRepeatWinners: false,
      },
      duplicateRemovedCount: parsed.duplicateRemovedCount,
    });

    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;

    const { execution } = outcome;
    expect(execution.coordinationMode).toBe('local_webcrypto_browser');
    expect(execution.winners).toHaveLength(3);
    expect(new Set(execution.winners.map((w) => w.participantKey)).size).toBe(3);
    expect(execution.snapshotHash).toMatch(/^[a-f0-9]{64}$/);
    expect(execution.commitmentHash).toMatch(/^[a-f0-9]{64}$/);
    expect(execution.resultHash).toMatch(/^[a-f0-9]{64}$/);

    const verified = await verifyLocalExecutionHashes(execution);
    expect(verified.valid).toBe(true);
    expect(verified.commitmentMatches).toBe(true);
    expect(verified.resultHashMatches).toBe(true);

    // Tampering with a winner must invalidate resultHash verification
    const tampered = {
      ...execution,
      winners: execution.winners.map((w, idx) =>
        idx === 0 ? { ...w, handle: '@fraudador' } : w
      ),
    };
    const tamperedCheck = await verifyLocalExecutionHashes(tampered);
    expect(tamperedCheck.valid).toBe(false);
    expect(tamperedCheck.resultHashMatches).toBe(false);
  });
});
