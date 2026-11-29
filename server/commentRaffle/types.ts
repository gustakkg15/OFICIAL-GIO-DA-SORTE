export type SupportedPlatform = 'tiktok' | 'instagram';

export type DataOrigin =
  | 'manual_paste'
  | 'manual_csv'
  | 'manual_txt'
  | 'official_auto';

export type CollectionStatus = 'unavailable' | 'partial' | 'complete';

export type SealKeyMode = 'env_shared_secret' | 'dev_ephemeral_only';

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

export interface InspectLinkResult {
  link: ValidatedSocialLink;
  metadata: SocialPostMetadata;
  collectionStatus: CollectionStatus;
  reasonCode: string;
  reasonTitle: string;
  reasonMessage: string;
  manualFallbackRecommended: boolean;
}

export interface FrozenCommentEntry {
  id: string;
  participantKey: string;
  handle: string;
  displayName: string;
  text: string;
  likesCount?: number;
  avatarUrl?: string;
  commentedAt?: string;
}

export interface DrawRulesSnapshot {
  participationMode: 'one_per_person' | 'one_per_comment';
  requiredKeyword: string;
  minMentions: number;
  winnerCount: number;
  allowRepeatWinners: boolean;
  excludedCommentCount: number;
  excludedParticipantCount: number;
}

export interface FrozenDrawSnapshotRecord {
  id: string;
  raffleId: string;
  ownerUid: string;
  title: string;
  platform: SupportedPlatform;
  sourceUrl: string;
  postId: string;
  dataOrigin: DataOrigin;
  dataOriginLabel: string;
  collectionStatus: CollectionStatus;
  rules: DrawRulesSnapshot;
  eligibleEntriesCount: number;
  uniqueParticipantsCount: number;
  snapshotHash: string;
  commitmentHash: string;
  sealedServerSeed: string;
  sealKeyMode: SealKeyMode;
  frozenAt: string;
  entries: FrozenCommentEntry[];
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
  coordinationMode: 'firestore_atomic_precondition';
  sealKeyMode: SealKeyMode;
  snapshotHash: string;
  commitmentHash: string;
  serverSeedRevealed: string;
  resultHash: string;
  idempotencyKey: string;
  eligibleEntriesCount: number;
  uniqueParticipantsCount: number;
  rules: DrawRulesSnapshot;
  winners: DrawWinnerRecord[];
  frozenAt: string;
  executedAt: string;
}

export interface DrawAuditRecord {
  id: string;
  raffleId: string;
  ownerUid: string;
  actorUid: string;
  action: 'SNAPSHOT_COMMITTED' | 'DRAW_EXECUTED';
  snapshotId: string;
  executionId?: string;
  snapshotHash: string;
  commitmentHash: string;
  dataOrigin: DataOrigin;
  createdAt: string;
}

export interface CoordinatorAuthContext {
  uid: string;
  email?: string;
  idToken: string;
}

export interface DrawCoordinator {
  createSnapshotAtomic(
    snapshot: FrozenDrawSnapshotRecord,
    audit: DrawAuditRecord,
    auth: CoordinatorAuthContext
  ): Promise<{ created: true } | { created: false; conflict: true }>;

  getSnapshot(
    snapshotId: string,
    auth: CoordinatorAuthContext
  ): Promise<FrozenDrawSnapshotRecord | null>;

  createExecutionAtomic(
    execution: DrawExecutionRecord,
    audit: DrawAuditRecord,
    auth: CoordinatorAuthContext
  ): Promise<{ created: true } | { created: false; conflict: true }>;

  getExecutionBySnapshotId(
    snapshotId: string,
    auth: CoordinatorAuthContext
  ): Promise<DrawExecutionRecord | null>;
}

export interface SocialCommentAdapter {
  readonly platform: SupportedPlatform;
  inspectLink(link: ValidatedSocialLink): Promise<InspectLinkResult>;
}
