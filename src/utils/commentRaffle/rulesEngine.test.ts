import { describe, it, expect } from 'vitest';
import { detectSocialLinkClient } from './linkDetector';
import {
  parseManualCommentsCsv,
  parseManualCommentsText,
  validateManualImportFile,
} from './manualImportParser';
import {
  DEFAULT_COMMENT_RAFFLE_RULES,
  countDistinctMentions,
  evaluateCommentRaffle,
} from './rulesEngine';
import { buildCommentAuditCertificatePdf } from './certificatePdf';
import type { DrawExecutionRecord } from './types';

describe('detectSocialLinkClient — TikTok & Instagram exclusive detection', () => {
  it('identifies TikTok and Instagram links accurately', () => {
    const tt = detectSocialLinkClient('https://www.tiktok.com/@gio/video/7300000000000000001');
    expect(tt.status).toBe('valid');
    expect(tt.platform).toBe('tiktok');
    expect(tt.postId).toBe('7300000000000000001');

    const ig = detectSocialLinkClient('https://www.instagram.com/reel/Cx12345AbCd/');
    expect(ig.status).toBe('valid');
    expect(ig.platform).toBe('instagram');
    expect(ig.postId).toBe('Cx12345AbCd');

    const igShare = detectSocialLinkClient('https://www.instagram.com/share/reel/BAJ987654/');
    expect(igShare.status).toBe('valid');
    expect(igShare.platform).toBe('instagram');
    expect(igShare.postId).toBe('BAJ987654');

    const ttShareText = detectSocialLinkClient('Olha esse vídeo! https://vm.tiktok.com/ZM9AbCdEf/');
    expect(ttShareText.status).toBe('valid');
    expect(ttShareText.platform).toBe('tiktok');
  });

  it('explicitly rejects YouTube, Facebook, and X', () => {
    expect(detectSocialLinkClient('https://www.youtube.com/watch?v=abc123').status).toBe('unsupported');
    expect(detectSocialLinkClient('https://www.facebook.com/post/123').status).toBe('unsupported');
    expect(detectSocialLinkClient('https://x.com/gio/status/999999').status).toBe('unsupported');
  });

  it('handles empty and malformed links gracefully', () => {
    expect(detectSocialLinkClient('   ').status).toBe('empty');
    expect(detectSocialLinkClient('not-a-valid-link').status).toBe('invalid');
    expect(detectSocialLinkClient('https://www.instagram.com/').status).toBe('invalid');
    expect(detectSocialLinkClient('https://www.instagram.com/reel/Df2LyIfpv59/?lqvp=OW5kZ2ZoZjA4enYz')).toMatchObject({
      status: 'valid',
      platform: 'instagram',
      postId: 'Df2LyIfpv59',
    });
  });
});

describe('manualImportParser — Paste, TXT, and CSV import with exact deduplication', () => {
  it('parses raw multi-line comments copied directly from Instagram Web and TikTok Web', () => {
    const rawInstagram = [
      'Foto do perfil de joao.silva',
      'joao.silva',
      '2 h',
      'Quero muito ganhar esse prêmio! @maria @pedro',
      '14 curtidas',
      'Responder',
      'Ver tradução',
      'Foto do perfil de ana_costa',
      'ana_costa',
      'Há 3 d',
      'Participando forte!! @lucas',
      'Responder',
      'Ver todas as 2 respostas',
    ].join('\n');

    const parsedIg = parseManualCommentsText(rawInstagram, {
      platform: 'instagram',
      postId: 'Cx12345AbCd',
      origin: 'manual_paste',
      removeExactDuplicates: true,
    });

    expect(parsedIg.comments).toHaveLength(2);
    expect(parsedIg.comments[0].handle).toBe('@joao.silva');
    expect(parsedIg.comments[0].text).toBe('Quero muito ganhar esse prêmio! @maria @pedro');
    expect(parsedIg.comments[0].likesCount).toBe(14);
    expect(parsedIg.comments[1].handle).toBe('@ana_costa');
    expect(parsedIg.comments[1].text).toBe('Participando forte!! @lucas');

    const rawTikTok = [
      'Maria Silva',
      'Eu quero participar! @joao',
      '2d ago',
      'Reply',
      '45',
      'View more replies (3)',
      'carlos.gamer',
      'Boa sorte a todos',
      '2026-10-12',
      'Responder',
      '12',
    ].join('\n');

    const parsedTt = parseManualCommentsText(rawTikTok, {
      platform: 'tiktok',
      postId: '7300000000000000001',
      origin: 'manual_paste',
      removeExactDuplicates: true,
    });

    expect(parsedTt.comments).toHaveLength(2);
    expect(parsedTt.comments[0].displayName).toBe('Maria Silva');
    expect(parsedTt.comments[0].text).toBe('Eu quero participar! @joao');
    expect(parsedTt.comments[0].likesCount).toBe(45);
    expect(parsedTt.comments[1].handle).toBe('@carlos.gamer');
    expect(parsedTt.comments[1].likesCount).toBe(12);
  });

  it('parses pasted text formats, optional likes, and removes exact duplicates', () => {
    const raw = [
      '@ana.silva: Quero muito participar! @joao @maria [18 curtidas]',
      '@ana.silva: Quero muito participar! @joao @maria',
      'Bruno Costa (@bruno.c): Eu quero ganhar @pedro',
      '@carla.live | Participando! @ana | 42 curtidas',
      '4. @diego.dev - Vamos nessa!',
    ].join('\n');

    const parsed = parseManualCommentsText(raw, {
      platform: 'instagram',
      postId: 'Cx12345AbCd',
      origin: 'manual_paste',
      removeExactDuplicates: true,
    });

    expect(parsed.comments).toHaveLength(4);
    expect(parsed.duplicateRemovedCount).toBe(1);
    expect(parsed.comments[0].handle).toBe('@ana.silva');
    expect(parsed.comments[0].likesCount).toBe(18);
    expect(parsed.comments[0].dataOrigin).toBe('manual_paste');
    expect(parsed.comments[1].displayName).toBe('Bruno Costa');
    expect(parsed.comments[1].handle).toBe('@bruno.c');
    expect(parsed.comments[2].likesCount).toBe(42);
    expect(parsed.comments[3].handle).toBe('@diego.dev');
  });

  it('parses semicolon-delimited CSV with headers, likes, and duplicate filtering', () => {
    const csv = [
      'usuario;nome;comentario;curtidas',
      '@maria_s;Maria Souza;Eu quero ganhar! @joao @pedro;25',
      '@maria_s;Maria Souza;Eu quero ganhar! @joao @pedro;25',
      '@lucas.ok;Lucas Lima;Participando @ana;0',
      ';;Sem usuario deve pular;5',
    ].join('\n');

    const parsed = parseManualCommentsCsv(csv, {
      platform: 'tiktok',
      postId: '7300000000000000001',
      removeExactDuplicates: true,
    });

    expect(parsed.csvMeta?.delimiter).toBe(';');
    expect(parsed.csvMeta?.hasHeader).toBe(true);
    expect(parsed.comments).toHaveLength(2);
    expect(parsed.duplicateRemovedCount).toBe(1);
    expect(parsed.skippedLines).toHaveLength(1);
    expect(parsed.comments[0].likesCount).toBe(25);
    expect(parsed.comments[0].dataOrigin).toBe('manual_csv');
    expect(parsed.comments[1].likesCount).toBe(0);
  });

  it('validates file extension and size bounds safely', () => {
    expect(validateManualImportFile({ name: 'comentarios.csv', size: 1024 }, 'csv').ok).toBe(true);
    expect(validateManualImportFile({ name: 'comentarios.exe', size: 1024 }, 'csv').ok).toBe(false);
    expect(validateManualImportFile({ name: 'vazio.txt', size: 0 }, 'txt').ok).toBe(false);
    expect(validateManualImportFile({ name: 'gigante.csv', size: 3 * 1024 * 1024 }, 'csv').ok).toBe(false);
  });
});

describe('rulesEngine — Eligibility rules & strictly real statistics', () => {
  it('counts distinct @mentions accurately without double-counting repeated handles', () => {
    expect(countDistinctMentions('Oi @maria, vem ver @joao e @maria de novo!')).toBe(2);
    expect(countDistinctMentions('Sem menções aqui')).toBe(0);
  });

  it('enforces one_per_person vs one_per_comment, keyword, minMentions, and manual exclusions', () => {
    const parsed = parseManualCommentsText(
      [
        '@ana: Eu quero ganhar! @amigo1 @amigo2',
        '@ana: Outro comentário com eu quero @amigo3 @amigo4',
        '@bruno: Só dando oi sem palavra-chave @amigo1 @amigo2',
        '@carla: Eu quero mas só 1 menção @amigo1',
        '@diego: EU QUERO com acento/caixa alta @amigo1 @amigo2',
      ].join('\n'),
      {
        platform: 'instagram',
        postId: 'POST1',
        origin: 'manual_paste',
      }
    );

    const evalOnePerPerson = evaluateCommentRaffle(parsed.comments, {
      ...DEFAULT_COMMENT_RAFFLE_RULES,
      participationMode: 'one_per_person',
      requiredKeyword: 'eu quero',
      minMentions: 2,
    });

    expect(evalOnePerPerson.stats.totalComments).toBe(5);
    expect(evalOnePerPerson.stats.uniqueParticipants).toBe(4);
    expect(evalOnePerPerson.eligibleEntries).toHaveLength(2); // @ana (1st) and @diego
    expect(evalOnePerPerson.stats.hasLikesData).toBe(false);
    expect(evalOnePerPerson.stats.mostLikedComment).toBeNull();
    expect(evalOnePerPerson.stats.topCommenter?.handle).toBe('@ana');
    expect(evalOnePerPerson.stats.topCommenter?.totalComments).toBe(2);

    const evalOnePerComment = evaluateCommentRaffle(parsed.comments, {
      ...DEFAULT_COMMENT_RAFFLE_RULES,
      participationMode: 'one_per_comment',
      requiredKeyword: 'eu quero',
      minMentions: 2,
      excludedParticipantKeys: ['diego'],
    });

    expect(evalOnePerComment.eligibleEntries).toHaveLength(2); // both comments from @ana, @diego excluded manually
    expect(evalOnePerComment.eligibleEntries.every((e) => e.participantKey === 'ana')).toBe(true);
  });

  it('reports mostLikedComment strictly when real likes exist in the imported dataset', () => {
    const parsed = parseManualCommentsText(
      [
        '@ana | Comentário legal | 12 curtidas',
        '@bruno | Comentário top | 95 curtidas',
        '@carla | Sem curtidas informadas',
      ].join('\n'),
      {
        platform: 'tiktok',
        postId: '7300000000000000001',
        origin: 'manual_txt',
      }
    );

    const result = evaluateCommentRaffle(parsed.comments, DEFAULT_COMMENT_RAFFLE_RULES);
    expect(result.stats.hasLikesData).toBe(true);
    expect(result.stats.mostLikedComment?.handle).toBe('@bruno');
    expect(result.stats.mostLikedComment?.likesCount).toBe(95);
  });

  it('parses inline Instagram timestamps, Verificado badges, composite footers, and TikTok composite footers', () => {
    const rawInstagramInline = [
      'joao.silva 2 h',
      'Quero muito participar! @maria',
      '2 h · 14 curtidas · Responder',
      'criador_ok Verificado',
      'Boa sorte a todos!',
      '3 d · 9 curtidas · Responder · Ver tradução',
      'ana_costa · 5 min',
      'Eu quero ganhar! @pedro',
      'Responder',
    ].join('\n');

    const parsedIg = parseManualCommentsText(rawInstagramInline, {
      platform: 'instagram',
      postId: 'Df2LyIfpv59',
      origin: 'manual_paste',
      removeExactDuplicates: true,
    });

    expect(parsedIg.comments).toHaveLength(3);
    expect(parsedIg.comments[0].handle).toBe('@joao.silva');
    expect(parsedIg.comments[0].text).toBe('Quero muito participar! @maria');
    expect(parsedIg.comments[0].likesCount).toBe(14);
    expect(parsedIg.comments[1].handle).toBe('@criador_ok');
    expect(parsedIg.comments[1].text).toBe('Boa sorte a todos!');
    expect(parsedIg.comments[1].likesCount).toBe(9);
    expect(parsedIg.comments[2].handle).toBe('@ana_costa');
    expect(parsedIg.comments[2].text).toBe('Eu quero ganhar! @pedro');

    const rawTikTokComposite = [
      'lucas.gamer',
      'Participando do sorteio! @ana',
      '3d atrás Responder 45',
      'julia.dev',
      'Eu quero muito!',
      '2026-10-12 Responder 18',
    ].join('\n');

    const parsedTt = parseManualCommentsText(rawTikTokComposite, {
      platform: 'tiktok',
      postId: '7345678901234567890',
      origin: 'manual_txt',
      removeExactDuplicates: true,
    });

    expect(parsedTt.comments).toHaveLength(2);
    expect(parsedTt.comments[0].handle).toBe('@lucas.gamer');
    expect(parsedTt.comments[0].likesCount).toBe(45);
    expect(parsedTt.comments[0].dataOrigin).toBe('manual_txt');
    expect(parsedTt.comments[1].handle).toBe('@julia.dev');
    expect(parsedTt.comments[1].likesCount).toBe(18);
  });

  it('tracks empty-text comments and builds multi-winner audit PDFs safely without overflow', () => {
    const parsed = parseManualCommentsText(['@vazio1', '@vazio2', '@valido: Eu quero!'].join('\n'), {
      platform: 'instagram',
      postId: 'Df2LyIfpv59',
      origin: 'manual_txt',
    });
    expect(parsed.comments).toHaveLength(3);
    expect(parsed.comments.filter((c) => !c.text.trim())).toHaveLength(2);

    const makeExec = (winnerCount: number): DrawExecutionRecord => ({
      id: 'exec_snap_test_01',
      snapshotId: 'snap_test_01',
      raffleId: 'raffle_test_01',
      ownerUid: 'uid_test_1',
      idempotencyKey: 'idem_test_1',
      title: 'Sorteio Teste PDF',
      platform: 'instagram',
      sourceUrl: 'https://www.instagram.com/reel/Df2LyIfpv59/',
      postId: 'Df2LyIfpv59',
      dataOrigin: 'manual_paste',
      dataOriginLabel: 'Importação Manual (Texto Colado)',
      dataAuthenticityDisclaimer: 'Os comentários foram fornecidos via importação manual.',
      algorithm: 'CSPRNG_CRYPTO_RANDOM_INT_COMMIT_REVEAL_SHA256_V1',
      coordinationMode: 'firestore_atomic_precondition',
      sealKeyMode: 'env_shared_secret',
      snapshotHash: 'a'.repeat(64),
      commitmentHash: 'b'.repeat(64),
      serverSeedRevealed: 'c'.repeat(64),
      resultHash: 'd'.repeat(64),
      rules: {
        participationMode: 'one_per_person',
        requiredKeyword: '',
        minMentions: 0,
        winnerCount,
        allowRepeatWinners: false,
        excludedCommentCount: 0,
        excludedParticipantCount: 0,
      },
      eligibleEntriesCount: 10,
      uniqueParticipantsCount: 10,
      winners: Array.from({ length: winnerCount }, (_, idx) => ({
        rank: idx + 1,
        entryId: `cmt_${idx + 1}`,
        participantKey: `user${idx + 1}`,
        handle: `@user${idx + 1}`,
        displayName: `User ${idx + 1}`,
        commentText: `Comentário vencedor ${idx + 1}`,
        drawnIndex: idx,
        poolSizeAtDraw: 10 - idx,
      })),
      frozenAt: '2026-10-12T10:00:00.000Z',
      executedAt: '2026-10-12T10:01:00.000Z',
    });

    const pdfOne = buildCommentAuditCertificatePdf(makeExec(1)).output('arraybuffer');
    expect(pdfOne.byteLength).toBeGreaterThan(1000);

    const pdfSix = buildCommentAuditCertificatePdf(makeExec(6)).output('arraybuffer');
    expect(pdfSix.byteLength).toBeGreaterThan(1000);
  });
});

describe('End-to-end comment pipeline — Real Instagram/TikTok, multiline, CSV/TXT, rules & backend snapshot parity', () => {
  it('handles realistic Instagram copy-paste WITH and WITHOUT "Responder", multiline text, ambiguous words, K/mil likes, and emojis', () => {
    // 1A: Full Instagram Web copy-paste with badges, Seguir button, multiline, K/mil likes, emoji-only comment, and word "Original"
    const rawInstagramFull = [
      'Foto do perfil de joao.silva',
      'joao.silva',
      'Seguir',
      '2 h',
      'Quero muito ganhar esse prêmio!',
      'Marcando meus amigos @maria @pedro',
      '#giodasorte 🍀',
      '1,2 mil curtidas',
      'Responder',
      'Ver tradução',
      'Foto do perfil de joao.silva',
      'joao.silva',
      '2 h',
      'Quero muito ganhar esse prêmio!',
      'Marcando meus amigos @maria @pedro',
      '#giodasorte 🍀',
      'Responder',
      'Foto do perfil de ana_costa',
      'ana_costa · Verificado · 5 min',
      'Original',
      'Responder',
      'Foto do perfil de carlos.99',
      'carlos.99',
      '1 d',
      '🍀🔥🙌',
      '2 h · 1.5K likes · Responder',
    ].join('\n');

    const parsedFull = parseManualCommentsText(rawInstagramFull, {
      platform: 'instagram',
      postId: 'Df2LyIfpv59',
      origin: 'manual_paste',
      removeExactDuplicates: true,
    });

    expect(parsedFull.comments).toHaveLength(3);
    expect(parsedFull.duplicateRemovedCount).toBe(1);
    expect(parsedFull.comments[0]).toMatchObject({
      handle: '@joao.silva',
      text: 'Quero muito ganhar esse prêmio! Marcando meus amigos @maria @pedro #giodasorte 🍀',
      likesCount: 1200,
    });
    expect(parsedFull.comments[1]).toMatchObject({
      handle: '@ana_costa',
      text: 'Original',
    });
    expect(parsedFull.comments[2]).toMatchObject({
      handle: '@carlos.99',
      text: '🍀🔥🙌',
      likesCount: 1500,
    });

    // 1B: Instagram copy-paste WITHOUT "Responder" (must split cleanly per author+timestamp, never merging users!)
    const rawInstagramNoReply = [
      'joao.silva 2 h',
      'Primeira linha do comentário',
      'Segunda linha com @amigo1',
      'ana_costa 5 min',
      'Participando muito! @amigo2',
      'criador_ok · Verificado · 3 d',
      'Boa sorte para todos!',
    ].join('\n');

    const parsedNoReply = parseManualCommentsText(rawInstagramNoReply, {
      platform: 'instagram',
      postId: 'Df2LyIfpv59',
      origin: 'manual_paste',
      removeExactDuplicates: true,
    });

    expect(parsedNoReply.comments).toHaveLength(3);
    expect(parsedNoReply.comments[0].handle).toBe('@joao.silva');
    expect(parsedNoReply.comments[0].text).toBe('Primeira linha do comentário Segunda linha com @amigo1');
    expect(parsedNoReply.comments[1].handle).toBe('@ana_costa');
    expect(parsedNoReply.comments[1].text).toBe('Participando muito! @amigo2');
    expect(parsedNoReply.comments[2].handle).toBe('@criador_ok');
    expect(parsedNoReply.comments[2].text).toBe('Boa sorte para todos!');
  });

  it('handles realistic TikTok copy-paste with emoji display names, multiline hashtags, abbreviated likes, and blocks without Reply', () => {
    const rawTikTok = [
      'Maria Silva ✨',
      'Eu quero participar muito!',
      '#giodasorte @joao @ana',
      '3d atrás Responder 1.2K',
      'Lucas 🎮 Gamer',
      'Mais uma chance aqui!',
      '2026-10-12 Responder 45',
      'carlos.live',
      'Só passando para participar 🔥',
      '1d ago',
      '18',
      'bia_oficial',
      'Eu quero ganhar! @pedro',
      '2h ago',
      '7',
    ].join('\n');

    const parsedTt = parseManualCommentsText(rawTikTok, {
      platform: 'tiktok',
      postId: '7345678901234567890',
      origin: 'manual_paste',
      removeExactDuplicates: true,
    });

    expect(parsedTt.comments).toHaveLength(4);
    expect(parsedTt.comments[0].displayName).toBe('Maria Silva ✨');
    expect(parsedTt.comments[0].text).toBe('Eu quero participar muito! #giodasorte @joao @ana');
    expect(parsedTt.comments[0].likesCount).toBe(1200);
    expect(parsedTt.comments[1].displayName).toBe('Lucas 🎮 Gamer');
    expect(parsedTt.comments[1].text).toBe('Mais uma chance aqui!');
    expect(parsedTt.comments[1].likesCount).toBe(45);
    expect(parsedTt.comments[2].handle).toBe('@carlos.live');
    expect(parsedTt.comments[2].likesCount).toBe(18);
    expect(parsedTt.comments[3].handle).toBe('@bia_oficial');
    expect(parsedTt.comments[3].likesCount).toBe(7);
  });

  it('parses CSV with comma, semicolon, and tab delimiters including quoted multiline fields, escaped quotes, and repeated headers', () => {
    // 3A: Comma-delimited CSV with quoted multiline comment + escaped quotes
    const csvComma = [
      'usuario,comentario,curtidas',
      '@ana.s,"Linha 1, com vírgula\nLinha 2 com ""aspas"" e @maria",12',
      '@bruno.c,"Eu quero participar! @joao",1.5K',
      'usuario,comentario,curtidas',
      '@carla.d,"#giodasorte 🍀",0',
    ].join('\n');

    const parsedComma = parseManualCommentsCsv(csvComma, {
      platform: 'instagram',
      postId: 'CSV1',
      removeExactDuplicates: true,
    });
    expect(parsedComma.csvMeta?.delimiter).toBe(',');
    expect(parsedComma.comments).toHaveLength(3);
    expect(parsedComma.comments[0].text).toBe('Linha 1, com vírgula Linha 2 com "aspas" e @maria');
    expect(parsedComma.comments[1].likesCount).toBe(1500);
    expect(parsedComma.comments[2].text).toBe('#giodasorte 🍀');

    // 3B: Semicolon-delimited CSV where multiline quoted cells contain MANY commas (tests quote-aware delimiter sniffing!)
    const csvSemi = [
      'usuario;comentario;curtidas',
      '@diego;"Um, dois, três, quatro\ncinco, seis, sete @amigo1";30',
      '@elena;"A, B, C, D, E\nF, G, H @amigo2";15',
    ].join('\n');

    const parsedSemi = parseManualCommentsCsv(csvSemi, {
      platform: 'instagram',
      postId: 'CSV2',
      removeExactDuplicates: true,
    });
    expect(parsedSemi.csvMeta?.delimiter).toBe(';');
    expect(parsedSemi.comments).toHaveLength(2);
    expect(parsedSemi.comments[0].handle).toBe('@diego');
    expect(parsedSemi.comments[0].likesCount).toBe(30);
    expect(parsedSemi.comments[1].handle).toBe('@elena');
    expect(parsedSemi.comments[1].likesCount).toBe(15);

    // 3C: Tab-delimited TSV without header (auto-detects handle, text, and numeric likes col 2)
    const tsv = [
      '@fabio\tQuero ganhar! @ana\t22',
      '@gabi\tParticipando! @bruno\t9',
      '@fabio\tQuero ganhar! @ana\t22',
    ].join('\n');

    const parsedTsv = parseManualCommentsCsv(tsv, {
      platform: 'tiktok',
      postId: 'CSV3',
      removeExactDuplicates: true,
    });
    expect(parsedTsv.csvMeta?.delimiter).toBe('\t');
    expect(parsedTsv.comments).toHaveLength(2);
    expect(parsedTsv.duplicateRemovedCount).toBe(1);
    expect(parsedTsv.comments[0].likesCount).toBe(22);
    expect(parsedTsv.comments[1].likesCount).toBe(9);
  });

  it('parses multiline structured TXT comments preserving hashtags, mentions, emojis, and post-assembly deduplication', () => {
    const txt = [
      '@ana.silva: Quero muito ganhar!',
      '@amigo1 @amigo2',
      '#giodasorte 🍀',
      '@ana.silva: Quero muito ganhar!',
      '@amigo1 @amigo2',
      '#giodasorte 🍀',
      '@ana.silva: Quero muito ganhar!',
      '@amigo3 @amigo4',
      'Bruno Costa (@bruno.c) - Participando firme!',
      'Segunda linha do Bruno 🎉',
      '@carla.live | Eu quero! @amigo5 | 42 curtidas',
      '@vazio_handle',
    ].join('\n');

    const parsedTxt = parseManualCommentsText(txt, {
      platform: 'instagram',
      postId: 'TXT1',
      origin: 'manual_txt',
      removeExactDuplicates: true,
    });

    // 5 distinct comments: @ana (1st, deduped against 2nd), @ana (3rd with different mentions!), @bruno.c, @carla.live, @vazio_handle
    expect(parsedTxt.comments).toHaveLength(5);
    expect(parsedTxt.duplicateRemovedCount).toBe(1);
    expect(parsedTxt.comments[0].text).toBe('Quero muito ganhar! @amigo1 @amigo2 #giodasorte 🍀');
    expect(parsedTxt.comments[1].text).toBe('Quero muito ganhar! @amigo3 @amigo4');
    expect(parsedTxt.comments[2].displayName).toBe('Bruno Costa');
    expect(parsedTxt.comments[2].text).toBe('Participando firme! Segunda linha do Bruno 🎉');
    expect(parsedTxt.comments[3].likesCount).toBe(42);
    expect(parsedTxt.comments[4].handle).toBe('@vazio_handle');
    expect(parsedTxt.comments[4].text).toBe('');
  });

  it('counts @mentions accurately at start-of-line, with trailing punctuation, emojis, and excludes emails', () => {
    expect(countDistinctMentions('@maria @maria')).toBe(1);
    expect(countDistinctMentions('@maria. @maria! (@maria)')).toBe(1);
    expect(countDistinctMentions('🔥@ana,@bruno (@carla)')).toBe(3);
    expect(countDistinctMentions('contato@gmail.com suporte@empresa.com.br')).toBe(0);
    expect(countDistinctMentions('@joao.silva_99 vem ver @ana_costa.')).toBe(2);
  });

  it('maintains 100% parity from import -> edit -> delete -> rules -> buildAuthoritativeSnapshotPayload -> backend CommentDrawEngine -> verifyDrawCertificate', async () => {
    const { CommentDrawEngine, verifyDrawCertificate } = await import(
      '../../../server/commentRaffle/drawEngine'
    );
    const { buildAuthoritativeSnapshotPayload, pruneOrphanedExclusions } = await import(
      './rulesEngine'
    );
    const { ensureUniqueCommentIds } = await import('./manualImportParser');

    // In-memory DrawCoordinator stub (tests exact real CommentDrawEngine logic with zero external calls)
    const snapshots = new Map<string, unknown>();
    const executions = new Map<string, unknown>();
    const coordinator = {
      createSnapshotAtomic: async (s: { id: string }) => {
        if (snapshots.has(s.id)) return { created: false as const, conflict: true as const };
        snapshots.set(s.id, structuredClone(s));
        return { created: true as const };
      },
      getSnapshot: async (id: string) => {
        const snap = snapshots.get(id);
        return snap ? (structuredClone(snap) as never) : null;
      },
      createExecutionAtomic: async (e: { id: string }) => {
        if (executions.has(e.id)) return { created: false as const, conflict: true as const };
        executions.set(e.id, structuredClone(e));
        return { created: true as const };
      },
      getExecutionBySnapshotId: async (snapshotId: string) => {
        const exec = executions.get(`exec_${snapshotId}`);
        return exec ? (structuredClone(exec) as never) : null;
      },
    };

    const raw = [
      'Foto do perfil de ana.silva',
      'ana.silva',
      '2 h',
      '@amigo1 @amigo2',
      'Eu quero ganhar! #giodasorte',
      '14 curtidas',
      'Responder',
      'Foto do perfil de bruno_ok',
      'bruno_ok',
      '1 h',
      '@amigo1 @amigo1 Eu quero!',
      'Responder',
      'Foto do perfil de carla.live',
      'carla.live',
      '30 min',
      'Eu quero muito! 🔥@joao,@maria',
      'Responder',
      'Foto do perfil de diego.dev',
      'diego.dev',
      '10 min',
      'Eu quero participar! @pedro @lucas',
      'Responder',
      'Foto do perfil de elena.sp',
      'elena.sp',
      '5 min',
      'Comentário que será removido antes do sorteio @a1 @a2 eu quero',
      'Responder',
    ].join('\n');

    // Step 1: Parse & confirm
    const parsed = parseManualCommentsText(raw, {
      platform: 'instagram',
      postId: 'Df2LyIfpv59',
      origin: 'manual_paste',
      removeExactDuplicates: true,
    });
    expect(parsed.comments).toHaveLength(5);

    let confirmed = ensureUniqueCommentIds(parsed.comments);

    // Step 2: Edit @bruno_ok's comment to add a 2nd distinct mention, and remove @elena.sp
    const bruno = confirmed.find((c) => c.participantKey === 'bruno_ok')!;
    const elena = confirmed.find((c) => c.participantKey === 'elena.sp')!;
    confirmed = confirmed
      .filter((c) => c.id !== elena.id)
      .map((c) =>
        c.id === bruno.id
          ? { ...c, text: '@amigo1 @amigo2 Eu quero!' }
          : c
      );

    // Exclude @elena.sp BEFORE deletion to prove pruneOrphanedExclusions cleans stale keys!
    const rawRules = {
      ...DEFAULT_COMMENT_RAFFLE_RULES,
      participationMode: 'one_per_person' as const,
      requiredKeyword: 'eu quero',
      minMentions: 2,
      winnerCount: 2,
      allowRepeatWinners: false,
      excludedCommentIds: [elena.id],
      excludedParticipantKeys: ['elena.sp', 'diego.dev'],
    };

    const cleanRules = pruneOrphanedExclusions(confirmed, rawRules);
    expect(cleanRules.excludedCommentIds).toEqual([]);
    expect(cleanRules.excludedParticipantKeys).toEqual(['diego.dev']);

    // Step 3: Build authoritative snapshot payload
    const built = buildAuthoritativeSnapshotPayload({
      raffleId: 'cr_e2e_test_1',
      title: 'Sorteio E2E Auditado',
      platform: 'instagram',
      sourceUrl: 'https://www.instagram.com/reel/Df2LyIfpv59/',
      postId: 'Df2LyIfpv59',
      dataOrigin: 'manual_paste',
      collectionStatus: 'unavailable',
      comments: confirmed,
      rules: rawRules,
      duplicateRemovedCount: parsed.duplicateRemovedCount,
    });

    expect(built.ok).toBe(true);
    if (!built.ok) return;

    // Exact parity: @ana.silva, @bruno_ok (edited), @carla.live = 3 eligible; @diego.dev manually excluded; @elena.sp deleted
    expect(built.payload.entries).toHaveLength(3);
    expect(built.payload.entries.map((e) => e.handle)).toEqual([
      '@ana.silva',
      '@bruno_ok',
      '@carla.live',
    ]);
    expect(built.payload.rules.excludedCommentCount).toBe(0);
    expect(built.payload.rules.excludedParticipantCount).toBe(1);
    expect(built.integrity.eligibleEntriesCount).toBe(built.evaluation.stats.eligibleEntriesCount);
    expect(built.integrity.eligibleParticipantsCount).toBe(
      built.evaluation.stats.eligibleParticipants
    );

    // Step 4: Execute real backend Commit-Reveal + CSPRNG Draw + Cryptographic Certificate Verification
    const testAuth = {
      uid: 'uid_test_e2e',
      email: 'e2e@giodasorte.test',
      idToken: 'mock_token_unused_by_stub',
    };
    const engine = new CommentDrawEngine(coordinator as never);
    const committed = await engine.commitSnapshot(built.payload, testAuth);

    expect(committed.eligibleEntriesCount).toBe(3);
    expect(committed.uniqueParticipantsCount).toBe(3);

    const drawResult = await engine.executeDraw(
      {
        snapshotId: committed.snapshotId,
        idempotencyKey: 'idem_e2e_test_1',
      },
      testAuth
    );

    expect(drawResult.idempotentReplay).toBe(false);
    expect(drawResult.execution.winners).toHaveLength(2);
    expect(drawResult.execution.eligibleEntriesCount).toBe(3);
    expect(drawResult.execution.uniqueParticipantsCount).toBe(3);
    const allowedHandles = new Set(['@ana.silva', '@bruno_ok', '@carla.live']);
    for (const w of drawResult.execution.winners) {
      expect(allowedHandles.has(w.handle)).toBe(true);
    }
    expect(drawResult.execution.winners[0].participantKey).not.toBe(
      drawResult.execution.winners[1].participantKey
    );

    const verification = verifyDrawCertificate({
      executionId: drawResult.execution.id,
      raffleId: drawResult.execution.raffleId,
      snapshotHash: drawResult.execution.snapshotHash,
      commitmentHash: drawResult.execution.commitmentHash,
      serverSeedRevealed: drawResult.execution.serverSeedRevealed,
      resultHash: drawResult.execution.resultHash,
      winners: drawResult.execution.winners,
    });
    expect(verification.valid).toBe(true);
    expect(verification.commitmentMatches).toBe(true);
    expect(verification.resultHashMatches).toBe(true);
  });
});

