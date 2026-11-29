import type {
  CollectionStatus,
  CommentItem,
  CommentRaffleRules,
  CommentRaffleStats,
  DataOrigin,
  EvaluatedComment,
  ParticipantSummary,
  ParticipationMode,
  RuleEvaluationResult,
  SupportedPlatform,
} from './types';

export const MAX_SNAPSHOT_ENTRIES_CLIENT = 2500;
export const MAX_SNAPSHOT_PAYLOAD_BYTES_CLIENT = 850_000;

export const DEFAULT_COMMENT_RAFFLE_RULES: CommentRaffleRules = {
  participationMode: 'one_per_person',
  requiredKeyword: '',
  minMentions: 0,
  winnerCount: 1,
  allowRepeatWinners: false,
  excludedCommentIds: [],
  excludedParticipantKeys: [],
};

function normalizeForMatch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeSnapshotText(value: string, maxLen: number): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

/**
 * Counts distinct @mentions inside a comment text (e.g. "@maria @joao" => 2, "@maria @maria" => 1).
 * Handles start-of-string mentions, emojis/punctuation before '@', trailing dots ("@maria."),
 * and ignores email addresses ("contato@gmail.com").
 */
export function countDistinctMentions(text: string): number {
  if (!text) return 0;
  const regex = /(?:^|[^A-Za-z0-9._%+-])@([A-Za-z0-9._]{2,64})/g;
  const unique = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const clean = match[1].replace(/\.+$/, '').toLowerCase();
    if (clean.length >= 2) {
      unique.add(clean);
    }
  }
  return unique.size;
}

/**
 * Removes excluded comment IDs or participant keys that no longer exist in the active comments list.
 */
export function pruneOrphanedExclusions(
  comments: readonly CommentItem[],
  rules: CommentRaffleRules
): CommentRaffleRules {
  const validCommentIds = new Set(comments.map((c) => c.id));
  const validParticipantKeys = new Set(comments.map((c) => c.participantKey));

  const nextExcludedCommentIds = rules.excludedCommentIds.filter((id) => validCommentIds.has(id));
  const nextExcludedParticipantKeys = rules.excludedParticipantKeys.filter((key) =>
    validParticipantKeys.has(key)
  );

  if (
    nextExcludedCommentIds.length === rules.excludedCommentIds.length &&
    nextExcludedParticipantKeys.length === rules.excludedParticipantKeys.length
  ) {
    return rules;
  }

  return {
    ...rules,
    excludedCommentIds: nextExcludedCommentIds,
    excludedParticipantKeys: nextExcludedParticipantKeys,
  };
}

/**
 * Deterministically evaluates all rules and computes strictly real statistics (zero invented metrics).
 */
export function evaluateCommentRaffle(
  comments: readonly CommentItem[],
  rules: CommentRaffleRules,
  duplicateRemovedCount = 0
): RuleEvaluationResult {
  const excludedCommentSet = new Set(rules.excludedCommentIds);
  const excludedParticipantSet = new Set(rules.excludedParticipantKeys);
  const normalizedKeyword = normalizeForMatch(rules.requiredKeyword);
  const minMentions = Math.max(0, Math.floor(rules.minMentions || 0));

  const seenEligiblePerson = new Set<string>();
  const evaluatedComments: EvaluatedComment[] = [];
  const eligibleEntries: EvaluatedComment[] = [];

  const participantMap = new Map<
    string,
    {
      participantKey: string;
      handle: string;
      displayName: string;
      avatarUrl?: string;
      totalComments: number;
      eligibleComments: number;
      entriesCount: number;
      totalLikes: number;
      hasAnyLikes: boolean;
      excludedManually: boolean;
    }
  >();

  let mostLikedComment: CommentItem | null = null;
  let hasLikesData = false;

  for (const item of comments) {
    if (typeof item.likesCount === 'number' && Number.isFinite(item.likesCount)) {
      hasLikesData = true;
      if (!mostLikedComment || item.likesCount > (mostLikedComment.likesCount ?? -1)) {
        mostLikedComment = item;
      }
    }

    const mentionsFound = countDistinctMentions(item.text);
    let eligible = true;
    let exclusionReason: string | undefined;

    if (excludedCommentSet.has(item.id)) {
      eligible = false;
      exclusionReason = 'Comentário excluído manualmente';
    } else if (excludedParticipantSet.has(item.participantKey)) {
      eligible = false;
      exclusionReason = 'Participante excluído manualmente';
    } else if (normalizedKeyword && !normalizeForMatch(item.text).includes(normalizedKeyword)) {
      eligible = false;
      exclusionReason = `Não contém "${rules.requiredKeyword.trim()}"`;
    } else if (minMentions > 0 && mentionsFound < minMentions) {
      eligible = false;
      exclusionReason = `Menos de ${minMentions} ${minMentions === 1 ? 'menção' : 'menções'} (@)`;
    } else if (rules.participationMode === 'one_per_person') {
      if (seenEligiblePerson.has(item.participantKey)) {
        eligible = false;
        exclusionReason = 'Limite de 1 participação por pessoa';
      } else {
        seenEligiblePerson.add(item.participantKey);
      }
    }

    const evaluated: EvaluatedComment = {
      ...item,
      eligible,
      exclusionReason,
      mentionsFound,
    };

    evaluatedComments.push(evaluated);
    if (eligible) {
      eligibleEntries.push(evaluated);
    }

    const existing = participantMap.get(item.participantKey);
    if (!existing) {
      participantMap.set(item.participantKey, {
        participantKey: item.participantKey,
        handle: item.handle,
        displayName: item.displayName,
        avatarUrl: item.avatarUrl,
        totalComments: 1,
        eligibleComments: eligible ? 1 : 0,
        entriesCount: eligible ? 1 : 0,
        totalLikes: typeof item.likesCount === 'number' ? item.likesCount : 0,
        hasAnyLikes: typeof item.likesCount === 'number',
        excludedManually: excludedParticipantSet.has(item.participantKey),
      });
    } else {
      existing.totalComments += 1;
      if (eligible) {
        existing.eligibleComments += 1;
        existing.entriesCount += 1;
      }
      if (typeof item.likesCount === 'number') {
        existing.totalLikes += item.likesCount;
        existing.hasAnyLikes = true;
      }
      if (!existing.avatarUrl && item.avatarUrl) {
        existing.avatarUrl = item.avatarUrl;
      }
    }
  }

  const participants: ParticipantSummary[] = Array.from(participantMap.values())
    .map((p) => ({
      participantKey: p.participantKey,
      handle: p.handle,
      displayName: p.displayName,
      avatarUrl: p.avatarUrl,
      totalComments: p.totalComments,
      eligibleComments: p.eligibleComments,
      entriesCount: p.entriesCount,
      totalLikes: p.hasAnyLikes ? p.totalLikes : undefined,
      excludedManually: p.excludedManually,
    }))
    .sort((a, b) => {
      if (b.totalComments !== a.totalComments) return b.totalComments - a.totalComments;
      if (b.entriesCount !== a.entriesCount) return b.entriesCount - a.entriesCount;
      return a.handle.localeCompare(b.handle);
    });

  let oneComment = 0;
  let twoToThreeComments = 0;
  let fourPlusComments = 0;

  for (const p of participants) {
    if (p.totalComments === 1) oneComment += 1;
    else if (p.totalComments <= 3) twoToThreeComments += 1;
    else fourPlusComments += 1;
  }

  const eligibleParticipants = participants.filter((p) => p.entriesCount > 0).length;

  const stats: CommentRaffleStats = {
    totalComments: comments.length,
    validComments: eligibleEntries.length,
    invalidComments: comments.length - eligibleEntries.length,
    duplicateRemovedCount,
    uniqueParticipants: participants.length,
    eligibleParticipants,
    eligibleEntriesCount: eligibleEntries.length,
    topCommenter: participants.length > 0 ? participants[0] : null,
    mostLikedComment: hasLikesData ? mostLikedComment : null,
    hasLikesData,
    ranking: participants,
    distribution: {
      oneComment,
      twoToThreeComments,
      fourPlusComments,
    },
  };

  return {
    evaluatedComments,
    eligibleEntries,
    participants,
    stats,
  };
}

export interface AuthoritativeSnapshotEntry {
  id: string;
  participantKey: string;
  handle: string;
  displayName: string;
  text: string;
  likesCount?: number;
  avatarUrl?: string;
  commentedAt?: string;
}

export interface AuthoritativeCommitPayload {
  raffleId: string;
  title: string;
  platform: SupportedPlatform;
  sourceUrl: string;
  postId: string;
  dataOrigin: DataOrigin;
  collectionStatus: CollectionStatus;
  rules: {
    participationMode: ParticipationMode;
    requiredKeyword: string;
    minMentions: number;
    winnerCount: number;
    allowRepeatWinners: boolean;
    excludedCommentCount: number;
    excludedParticipantCount: number;
  };
  entries: AuthoritativeSnapshotEntry[];
}

export interface SnapshotIntegritySummary {
  totalImportedComments: number;
  eligibleEntriesCount: number;
  eligibleParticipantsCount: number;
  activeExcludedCommentsCount: number;
  activeExcludedParticipantsCount: number;
  payloadBytes: number;
}

export type SnapshotBuildResult =
  | {
      ok: true;
      payload: AuthoritativeCommitPayload;
      evaluation: RuleEvaluationResult;
      integrity: SnapshotIntegritySummary;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Single authoritative builder for the `/api/comment-raffle/commit` snapshot payload.
 * Guarantees 1-to-1 parity between displayed eligible comments, active rules/exclusions,
 * unique IDs, backend schema constraints, and payload byte limits.
 */
export function buildAuthoritativeSnapshotPayload(params: {
  raffleId: string;
  title: string;
  platform: SupportedPlatform;
  sourceUrl: string;
  postId: string;
  dataOrigin: DataOrigin;
  collectionStatus: CollectionStatus;
  comments: readonly CommentItem[];
  rules: CommentRaffleRules;
  duplicateRemovedCount?: number;
}): SnapshotBuildResult {
  const cleanRules = pruneOrphanedExclusions(params.comments, params.rules);
  const evaluation = evaluateCommentRaffle(
    params.comments,
    cleanRules,
    params.duplicateRemovedCount ?? 0
  );

  if (evaluation.eligibleEntries.length === 0) {
    return {
      ok: false,
      error: 'Não há participações válidas com as regras atuais.',
    };
  }

  if (evaluation.eligibleEntries.length > MAX_SNAPSHOT_ENTRIES_CLIENT) {
    return {
      ok: false,
      error: `O snapshot suporta no máximo ${MAX_SNAPSHOT_ENTRIES_CLIENT} participações por sorteio (atual: ${evaluation.eligibleEntries.length}).`,
    };
  }

  const maxPossible = cleanRules.allowRepeatWinners
    ? evaluation.eligibleEntries.length
    : evaluation.stats.eligibleParticipants;

  if (cleanRules.winnerCount < 1 || cleanRules.winnerCount > 50) {
    return {
      ok: false,
      error: 'A quantidade de vencedores deve estar entre 1 e 50.',
    };
  }

  if (cleanRules.winnerCount > maxPossible) {
    return {
      ok: false,
      error: `A quantidade de vencedores (${cleanRules.winnerCount}) excede o total de elegíveis (${maxPossible}).`,
    };
  }

  const usedIds = new Set<string>();
  const entries: AuthoritativeSnapshotEntry[] = [];

  for (let i = 0; i < evaluation.eligibleEntries.length; i++) {
    const entry = evaluation.eligibleEntries[i];
    const baseId = sanitizeSnapshotText(entry.id, 90) || `entry_${i + 1}`;
    let id = baseId;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `${baseId.slice(0, 88)}_${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);

    const participantKey = sanitizeSnapshotText(entry.participantKey, 120);
    const handle = sanitizeSnapshotText(entry.handle, 80);
    const displayName = sanitizeSnapshotText(entry.displayName || handle, 140) || handle;
    const text = sanitizeSnapshotText(entry.text, 600);

    if (!participantKey || !handle) {
      return {
        ok: false,
        error: `Participação inválida detectada no item #${i + 1} (identificador de usuário ausente).`,
      };
    }

    const likesCount =
      typeof entry.likesCount === 'number' &&
      Number.isFinite(entry.likesCount) &&
      entry.likesCount >= 0
        ? Math.min(1_000_000_000, Math.floor(entry.likesCount))
        : undefined;

    entries.push({
      id,
      participantKey,
      handle,
      displayName,
      text,
      ...(likesCount !== undefined ? { likesCount } : {}),
      ...(entry.avatarUrl ? { avatarUrl: entry.avatarUrl } : {}),
      ...(entry.commentedAt ? { commentedAt: sanitizeSnapshotText(entry.commentedAt, 64) } : {}),
    });
  }

  // Strict 1-to-1 parity assertion
  const uniqueSnapshotParticipants = new Set(entries.map((e) => e.participantKey)).size;
  if (
    entries.length !== evaluation.stats.eligibleEntriesCount ||
    uniqueSnapshotParticipants !== evaluation.stats.eligibleParticipants
  ) {
    return {
      ok: false,
      error: 'Inconsistência detectada ao montar o snapshot de participantes. Revise a lista e tente novamente.',
    };
  }

  const payload: AuthoritativeCommitPayload = {
    raffleId: sanitizeSnapshotText(params.raffleId, 80),
    title:
      sanitizeSnapshotText(params.title, 140) ||
      `Sorteio ${params.platform === 'tiktok' ? 'TikTok' : 'Instagram'}`,
    platform: params.platform,
    sourceUrl: sanitizeSnapshotText(params.sourceUrl, 500),
    postId: sanitizeSnapshotText(params.postId, 80),
    dataOrigin: params.dataOrigin,
    collectionStatus: params.collectionStatus,
    rules: {
      participationMode: cleanRules.participationMode,
      requiredKeyword: sanitizeSnapshotText(cleanRules.requiredKeyword, 120),
      minMentions: Math.max(0, Math.min(20, Math.floor(cleanRules.minMentions || 0))),
      winnerCount: cleanRules.winnerCount,
      allowRepeatWinners: Boolean(cleanRules.allowRepeatWinners),
      excludedCommentCount: cleanRules.excludedCommentIds.length,
      excludedParticipantCount: cleanRules.excludedParticipantKeys.length,
    },
    entries,
  };

  const payloadBytes = new TextEncoder().encode(JSON.stringify(payload)).length;
  if (payloadBytes > MAX_SNAPSHOT_PAYLOAD_BYTES_CLIENT) {
    return {
      ok: false,
      error: 'O snapshot de comentários excede o limite de tamanho seguro (850 KB). Aplique filtros ou reduza o lote.',
    };
  }

  return {
    ok: true,
    payload,
    evaluation,
    integrity: {
      totalImportedComments: params.comments.length,
      eligibleEntriesCount: entries.length,
      eligibleParticipantsCount: uniqueSnapshotParticipants,
      activeExcludedCommentsCount: cleanRules.excludedCommentIds.length,
      activeExcludedParticipantsCount: cleanRules.excludedParticipantKeys.length,
      payloadBytes,
    },
  };
}

