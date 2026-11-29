export type SupportedPlatform = 'tiktok' | 'instagram';

export type DataOrigin =
  | 'manual_paste'
  | 'manual_csv'
  | 'manual_txt'
  | 'official_auto';

export type CollectionStatus = 'unavailable' | 'partial' | 'complete';

export type ParticipationMode = 'one_per_person' | 'one_per_comment';

export interface ValidatedSocialLink {
  platform: SupportedPlatform;
  originalUrl: string;
  normalizedUrl: string;
  postId: string;
  authorHandleHint?: string;
  isShortLink?: boolean;
}

export interface SocialPostMetadata {
  platform: SupportedPlatform;
  normalizedUrl: string;
  postId: string;
  title?: string;
  authorName?: string;
  authorUrl?: string;
  thumbnailUrl?: string;
  embedAvailable: boolean;
  metadataSource: 'tiktok_oembed_official' | 'instagram_oembed_tokenless' | 'url_validation_only';
  checkedAt: string;
}

export interface InspectLinkResponse {
  link: ValidatedSocialLink;
  metadata: SocialPostMetadata;
  collectionStatus: CollectionStatus;
  reasonCode: string;
  reasonTitle: string;
  reasonMessage: string;
  manualFallbackRecommended: boolean;
}

export interface CommentItem {
  id: string;
  participantKey: string;
  handle: string;
  displayName: string;
  text: string;
  likesCount?: number;
  avatarUrl?: string;
  commentedAt?: string;
  sourcePostId: string;
  sourcePlatform: SupportedPlatform;
  dataOrigin: DataOrigin;
}

export interface CommentRaffleRules {
  participationMode: ParticipationMode;
  requiredKeyword: string;
  minMentions: number;
  winnerCount: number;
  allowRepeatWinners: boolean;
  excludedCommentIds: string[];
  excludedParticipantKeys: string[];
}

export interface EvaluatedComment extends CommentItem {
  eligible: boolean;
  exclusionReason?: string;
  mentionsFound: number;
}

export interface ParticipantSummary {
  participantKey: string;
  handle: string;
  displayName: string;
  avatarUrl?: string;
  totalComments: number;
  eligibleComments: number;
  entriesCount: number;
  totalLikes?: number;
  excludedManually: boolean;
}

export interface CommentRaffleStats {
  totalComments: number;
  validComments: number;
  invalidComments: number;
  duplicateRemovedCount: number;
  uniqueParticipants: number;
  eligibleParticipants: number;
  eligibleEntriesCount: number;
  topCommenter: ParticipantSummary | null;
  mostLikedComment: CommentItem | null;
  hasLikesData: boolean;
  ranking: ParticipantSummary[];
  distribution: {
    oneComment: number;
    twoToThreeComments: number;
    fourPlusComments: number;
  };
}

export interface RuleEvaluationResult {
  evaluatedComments: EvaluatedComment[];
  eligibleEntries: EvaluatedComment[];
  participants: ParticipantSummary[];
  stats: CommentRaffleStats;
}

export interface CommitSnapshotResponse {
  snapshotId: string;
  raffleId: string;
  snapshotHash: string;
  commitmentHash: string;
  eligibleEntriesCount: number;
  uniqueParticipantsCount: number;
  frozenAt: string;
  sealKeyMode: 'env_shared_secret' | 'dev_ephemeral_only';
  coordinationMode: 'firestore_atomic_precondition';
}

export interface DrawWinnerRecord {
  rank: number;
  entryId: string;
  participantKey: string;
  handle: string;
  displayName: string;
  commentText: string;
  likesCount?: number;
  avatarUrl?: string;
  drawnIndex: number;
  poolSizeAtDraw: number;
}

export interface DrawExecutionRecord {
  id: string;
  snapshotId: string;
  raffleId: string;
  ownerUid: string;
  title: string;
  platform: SupportedPlatform;
  sourceUrl: string;
  postId: string;
  dataOrigin: DataOrigin;
  dataOriginLabel: string;
  dataAuthenticityDisclaimer: string;
  algorithm: string;
  coordinationMode: 'firestore_atomic_precondition' | 'local_webcrypto_browser';
  sealKeyMode: 'env_shared_secret' | 'dev_ephemeral_only' | 'local_browser_ephemeral';
  snapshotHash: string;
  commitmentHash: string;
  serverSeedRevealed: string;
  resultHash: string;
  idempotencyKey: string;
  eligibleEntriesCount: number;
  uniqueParticipantsCount: number;
  rules: {
    participationMode: ParticipationMode;
    requiredKeyword: string;
    minMentions: number;
    winnerCount: number;
    allowRepeatWinners: boolean;
    excludedCommentCount: number;
    excludedParticipantCount: number;
  };
  winners: DrawWinnerRecord[];
  frozenAt: string;
  executedAt: string;
}

export interface VerifyCertificateResponse {
  valid: boolean;
  commitmentMatches: boolean;
  resultHashMatches: boolean;
  recomputedCommitmentHash: string;
  recomputedResultHash: string;
}
