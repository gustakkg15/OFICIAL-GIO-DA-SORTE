import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';
import {
  Sparkles,
  History,
  ShieldCheck,
  Lock,
  Trophy,
  Download,
  AlertTriangle,
  Eye,
  LogIn,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { Button, Card } from '../ui';
import { LinkAndCollectionStep } from './LinkAndCollectionStep';
import { ManualImportPanel } from './ManualImportPanel';
import { StatsOverviewPanel } from './StatsOverviewPanel';
import { RulesAndParticipantsPanel } from './RulesAndParticipantsPanel';
import { DrawResultCertificateModal } from './DrawResultCertificateModal';
import {
  DEFAULT_COMMENT_RAFFLE_RULES,
  buildAuthoritativeSnapshotPayload,
  evaluateCommentRaffle,
  pruneOrphanedExclusions,
} from '../../utils/commentRaffle/rulesEngine';
import { ensureUniqueCommentIds } from '../../utils/commentRaffle/manualImportParser';
import { downloadCommentAuditCertificatePdf } from '../../utils/commentRaffle/certificatePdf';
import { playTick, playWinnerFanfare } from '../../utils/audio';
import { fireWinnerConfetti } from '../../utils/confetti';
import { secureRandomInt } from '../../utils/raffle';
import { triggerHaptic } from '../../utils/haptics';
import type {
  CommentItem,
  CommentRaffleRules,
  CommitSnapshotResponse,
  DataOrigin,
  DrawExecutionRecord,
  InspectLinkResponse,
} from '../../utils/commentRaffle/types';

export interface CommentRaffleProModuleProps {
  currentUser: FirebaseUser | null;
  onOpenAccount: () => void;
}

function getOriginLabel(origin: DataOrigin): string {
  switch (origin) {
    case 'manual_csv':
      return 'Importação Manual (Arquivo CSV)';
    case 'manual_txt':
      return 'Importação Manual (Arquivo TXT)';
    case 'official_auto':
      return 'Coleta Automática Oficial';
    case 'manual_paste':
    default:
      return 'Importação Manual (Texto Colado)';
  }
}

function generateClientId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${secureRandomInt(1_000_000_000).toString(36)}`;
}

export const CommentRaffleProModule: React.FC<CommentRaffleProModuleProps> = ({
  currentUser,
  onOpenAccount,
}) => {
  // Step 1: Link & Inspection
  const [urlInput, setUrlInput] = useState('');
  const [inspecting, setInspecting] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [inspection, setInspection] = useState<InspectLinkResponse | null>(null);

  // Step 2: Imported Comments
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [dataOrigin, setDataOrigin] = useState<DataOrigin>('manual_paste');
  const [duplicateRemovedCount, setDuplicateRemovedCount] = useState(0);
  const [skippedInvalidCount, setSkippedInvalidCount] = useState(0);
  const [collectedAt, setCollectedAt] = useState<string | null>(null);

  // Step 3: Rules & Campaign Title
  const [raffleTitle, setRaffleTitle] = useState('');
  const [rules, setRules] = useState<CommentRaffleRules>(DEFAULT_COMMENT_RAFFLE_RULES);

  // Step 4: Authoritative Draw & Audit History
  const [drawingPhase, setDrawingPhase] = useState<'idle' | 'committing' | 'drawing'>('idle');
  const [drawError, setDrawError] = useState<string | null>(null);
  const [activeCertificate, setActiveCertificate] = useState<DrawExecutionRecord | null>(null);
  const [historyExecutions, setHistoryExecutions] = useState<DrawExecutionRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const importSectionRef = useRef<HTMLDivElement>(null);

  // Load persisted draw history from Cloud Firestore for the authenticated user
  const fetchHistory = useCallback(async () => {
    if (!currentUser) {
      setHistoryExecutions([]);
      return;
    }
    setLoadingHistory(true);
    try {
      const q = query(
        collection(db, 'comment_draw_executions'),
        where('ownerUid', '==', currentUser.uid)
      );
      const snap = await getDocs(q);
      const loaded: DrawExecutionRecord[] = snap.docs
        .map((docSnap) => docSnap.data() as DrawExecutionRecord)
        .filter((rec) => rec && typeof rec.id === 'string' && Array.isArray(rec.winners))
        .sort((a, b) => (b.executedAt || '').localeCompare(a.executedAt || ''));
      setHistoryExecutions(loaded);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'comment_draw_executions');
      } catch {
        // Silently degrade history fetch without crashing the UI
      }
    } finally {
      setLoadingHistory(false);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const evaluation = useMemo(
    () => evaluateCommentRaffle(comments, rules, duplicateRemovedCount),
    [comments, rules, duplicateRemovedCount]
  );

  const handleInspectLink = async () => {
    setInspecting(true);
    setInspectError(null);
    setProgressText('Validando endereço e consultando metadados públicos oficiais...');

    try {
      const response = await fetch('/api/comment-raffle/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlInput.trim() }),
      });

      const data = await response.json();
      if (!response.ok) {
        setInspectError(data.message || 'Não foi possível validar este link.');
        setInspection(null);
        return;
      }

      const result = data as InspectLinkResponse;
      const isDifferentPost =
        Boolean(inspection) &&
        (inspection!.link.postId !== result.link.postId ||
          inspection!.link.platform !== result.link.platform);

      setInspection(result);
      setUrlInput(result.link.normalizedUrl);

      if (isDifferentPost) {
        setComments([]);
        setDuplicateRemovedCount(0);
        setSkippedInvalidCount(0);
        setCollectedAt(null);
        setRules(DEFAULT_COMMENT_RAFFLE_RULES);
        setDrawError(null);
      }

      if (!raffleTitle.trim() || isDifferentPost) {
        const defaultName = result.metadata.title
          ? result.metadata.title.slice(0, 70)
          : `Sorteio ${result.link.platform === 'tiktok' ? 'TikTok' : 'Instagram'} (${result.link.postId})`;
        setRaffleTitle(defaultName);
      }
      // Smoothly bring the ready-to-use comment import step into view
      window.setTimeout(() => {
        importSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch {
      setInspectError('Falha de conexão com o servidor ao validar a publicação.');
    } finally {
      setInspecting(false);
      setProgressText('');
    }
  };

  const handleResetLink = () => {
    setInspection(null);
    setUrlInput('');
    setInspectError(null);
    setComments([]);
    setDuplicateRemovedCount(0);
    setSkippedInvalidCount(0);
    setCollectedAt(null);
    setRules(DEFAULT_COMMENT_RAFFLE_RULES);
    setDrawError(null);
  };

  const handleConfirmManualImport = (payload: {
    comments: CommentItem[];
    dataOrigin: Extract<DataOrigin, 'manual_paste' | 'manual_csv' | 'manual_txt'>;
    duplicateRemovedCount: number;
    skippedInvalidCount: number;
  }) => {
    setComments(ensureUniqueCommentIds(payload.comments));
    setDataOrigin(payload.dataOrigin);
    setDuplicateRemovedCount(payload.duplicateRemovedCount);
    setSkippedInvalidCount(payload.skippedInvalidCount);
    setCollectedAt(new Date().toISOString());
    setRules((prev) => ({
      ...prev,
      excludedCommentIds: [],
      excludedParticipantKeys: [],
    }));
    setDrawError(null);
  };

  const handleUpdateRules = (patch: Partial<CommentRaffleRules>) => {
    setRules((prev) => ({ ...prev, ...patch }));
    setDrawError(null);
  };

  const handleToggleExcludeComment = (commentId: string) => {
    setRules((prev) => {
      const exists = prev.excludedCommentIds.includes(commentId);
      return {
        ...prev,
        excludedCommentIds: exists
          ? prev.excludedCommentIds.filter((id) => id !== commentId)
          : [...prev.excludedCommentIds, commentId],
      };
    });
  };

  const handleToggleExcludeParticipant = (participantKey: string) => {
    setRules((prev) => {
      const exists = prev.excludedParticipantKeys.includes(participantKey);
      return {
        ...prev,
        excludedParticipantKeys: exists
          ? prev.excludedParticipantKeys.filter((k) => k !== participantKey)
          : [...prev.excludedParticipantKeys, participantKey],
      };
    });
  };

  const handleEditComment = (
    commentId: string,
    patch: {
      handle: string;
      participantKey: string;
      displayName: string;
      text: string;
      likesCount?: number;
    }
  ) => {
    const nextComments = comments.map((item) =>
      item.id === commentId
        ? {
            ...item,
            handle: patch.handle,
            participantKey: patch.participantKey,
            displayName: patch.displayName,
            text: patch.text,
            likesCount: patch.likesCount,
          }
        : item
    );
    setComments(nextComments);
    setRules((prev) => pruneOrphanedExclusions(nextComments, prev));
    setDrawError(null);
  };

  const handleDeleteComment = (commentId: string) => {
    const nextComments = comments.filter((item) => item.id !== commentId);
    setComments(nextComments);
    setRules((prev) => pruneOrphanedExclusions(nextComments, prev));
    setDrawError(null);
  };

  const handleExecuteOfficialDraw = async () => {
    setDrawError(null);

    if (!inspection) {
      setDrawError('Informe e valide o link da publicação antes de sortear.');
      return;
    }

    if (!currentUser) {
      onOpenAccount();
      return;
    }

    const raffleId = generateClientId('cr');
    const idempotencyKey = generateClientId('idem');

    const snapshotBuild = buildAuthoritativeSnapshotPayload({
      raffleId,
      title:
        raffleTitle.trim() ||
        `Sorteio ${inspection.link.platform === 'tiktok' ? 'TikTok' : 'Instagram'}`,
      platform: inspection.link.platform,
      sourceUrl: inspection.link.normalizedUrl,
      postId: inspection.link.postId,
      dataOrigin,
      collectionStatus: inspection.collectionStatus,
      comments,
      rules,
      duplicateRemovedCount,
    });

    if (!snapshotBuild.ok) {
      setDrawError(snapshotBuild.error);
      return;
    }

    setDrawingPhase('committing');
    try {
      let idToken = await currentUser.getIdToken();

      const postAuthed = async (endpoint: string, payload: Record<string, unknown>) => {
        let res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify(payload),
        });
        let data = await res.json().catch(() => ({}));

        // Automatically force-refresh the Firebase ID token once if expired
        if (res.status === 401 && (data.error === 'TOKEN_EXPIRED' || data.error === 'UNKNOWN_TOKEN_KID')) {
          idToken = await currentUser.getIdToken(true);
          res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify(payload),
          });
          data = await res.json().catch(() => ({}));
        }

        return { res, data };
      };

      // Phase 1: Authoritative Backend Commit (freezes validated snapshot in Cloud Firestore + SHA-256 Commitment)
      const { res: commitRes, data: commitData } = await postAuthed(
        '/api/comment-raffle/commit',
        snapshotBuild.payload as unknown as Record<string, unknown>
      );

      if (!commitRes.ok) {
        setDrawError(commitData.message || 'Não foi possível congelar o snapshot do sorteio.');
        setDrawingPhase('idle');
        return;
      }

      const committed = commitData as CommitSnapshotResponse;
      setDrawingPhase('drawing');
      playTick(1.1);

      // Phase 2: Authoritative Backend Reveal & CSPRNG Draw (atomic Firestore precondition lock)
      const { res: drawRes, data: drawData } = await postAuthed('/api/comment-raffle/draw', {
        snapshotId: committed.snapshotId,
        idempotencyKey,
      });

      if (!drawRes.ok) {
        setDrawError(drawData.message || 'Falha ao executar o sorteio no servidor.');
        setDrawingPhase('idle');
        return;
      }

      const execution = drawData.execution as DrawExecutionRecord;
      playWinnerFanfare();
      fireWinnerConfetti();

      setActiveCertificate(execution);
      setHistoryExecutions((prev) => [
        execution,
        ...prev.filter((item) => item.id !== execution.id),
      ]);
    } catch {
      setDrawError('Erro de comunicação com o motor criptográfico do servidor. Tente novamente.');
    } finally {
      setDrawingPhase('idle');
    }
  };

  const currentStep = !inspection ? 1 : comments.length === 0 ? 2 : activeCertificate ? 5 : 4;
  const emptyCommentsCount = useMemo(
    () => comments.filter((c) => !c.text.trim()).length,
    [comments]
  );
  const dataOriginLabel = getOriginLabel(dataOrigin);

  return (
    <div className="space-y-5 sm:space-y-6 pb-20 md:pb-8 min-w-0">
      {/* Compact Header & 5-Stage Progress */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h1 className="font-display font-black text-2xl sm:text-3xl text-white tracking-tight">
            Sorteio por Comentário PRO
          </h1>
          <p className="text-xs sm:text-sm text-gio-text-secondary">
            Instagram e TikTok · Fluxo gratuito em 5 etapas com sorteio criptográfico no servidor e certificado SHA-256.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="text-xs text-gio-text-secondary flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
            <span className={currentStep >= 1 ? 'text-[#00D2FF] font-bold' : ''}>1. Publicação</span>
            <span aria-hidden="true">/</span>
            <span className={currentStep >= 2 ? 'text-[#00D2FF] font-bold' : ''}>2. Importação</span>
            <span aria-hidden="true">/</span>
            <span className={currentStep >= 3 ? 'text-[#00D2FF] font-bold' : ''}>3. Participantes</span>
            <span aria-hidden="true">/</span>
            <span className={currentStep >= 4 ? 'text-[#00D2FF] font-bold' : ''}>4. Regras</span>
            <span aria-hidden="true">/</span>
            <span className={currentStep >= 4 ? 'text-[#35D07F] font-bold' : ''}>5. Sorteio</span>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowHistory((v) => !v)}
            leftIcon={<History className="w-4 h-4" />}
          >
            Histórico ({historyExecutions.length})
          </Button>
        </div>
      </div>

      {/* Collapsible Audit Draw History */}
      {showHistory && (
        <Card padding="md" className="space-y-3.5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-base sm:text-lg text-white">
              Histórico de sorteios auditados
            </h2>
            {!currentUser && (
              <Button variant="primary" size="sm" onClick={onOpenAccount} leftIcon={<LogIn className="w-3.5 h-3.5" />}>
                Entrar na conta
              </Button>
            )}
          </div>

          {!currentUser ? (
            <p className="text-xs sm:text-sm text-gio-text-secondary">
              Entre na sua conta GIO DA SORTE para consultar o histórico persistido na nuvem.
            </p>
          ) : loadingHistory ? (
            <p className="text-xs text-gio-text-muted">Carregando histórico auditado...</p>
          ) : historyExecutions.length === 0 ? (
            <p className="text-xs sm:text-sm text-gio-text-muted">
              Nenhum sorteio por comentário foi realizado ainda nesta conta.
            </p>
          ) : (
            <div className="divide-y divide-white/10">
              {historyExecutions.slice(0, 15).map((exec) => (
                <div
                  key={exec.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-bold text-white truncate">{exec.title}</div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gio-text-secondary tabular-nums">
                      <span>{exec.platform === 'tiktok' ? 'TikTok' : 'Instagram'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{exec.dataOriginLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#35D07F] font-semibold">
                        {exec.winners.map((w) => w.handle).join(', ')}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setActiveCertificate(exec)}
                      leftIcon={<Eye className="w-3.5 h-3.5" />}
                    >
                      Certificado
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => downloadCommentAuditCertificatePdf(exec)}
                      leftIcon={<Download className="w-3.5 h-3.5" />}
                    >
                      PDF
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Step 1: Link Input & Official Metadata Check */}
      <LinkAndCollectionStep
        urlInput={urlInput}
        onUrlChange={setUrlInput}
        onInspect={handleInspectLink}
        onReset={handleResetLink}
        inspecting={inspecting}
        progressText={progressText}
        inspectError={inspectError}
        inspection={inspection}
        confirmedSummary={
          comments.length > 0 && collectedAt
            ? {
                totalComments: evaluation.stats.totalComments,
                uniqueParticipants: evaluation.stats.uniqueParticipants,
                validComments: evaluation.stats.validComments,
                duplicateRemovedCount,
                collectedAt,
                dataOriginLabel: getOriginLabel(dataOrigin),
              }
            : null
        }
      />

      {/* Step 2: Integrated Manual Import (same screen once link is validated) */}
      {inspection && (
        <div ref={importSectionRef} className="scroll-mt-20">
          <ManualImportPanel
            platform={inspection.link.platform}
            postId={inspection.link.postId}
            sourceUrl={inspection.link.normalizedUrl}
            onConfirmImport={handleConfirmManualImport}
            hasConfirmedComments={comments.length > 0}
          />
        </div>
      )}

      {/* Step 3, 4 & 5: Participants, Rules & Official Backend Draw Bar */}
      {inspection && comments.length > 0 && (
        <>
          <StatsOverviewPanel
            stats={evaluation.stats}
            dataOriginLabel={dataOriginLabel}
            skippedInvalidCount={skippedInvalidCount}
            emptyCommentsCount={emptyCommentsCount}
          />

          <RulesAndParticipantsPanel
            rules={rules}
            onUpdateRules={handleUpdateRules}
            evaluatedComments={evaluation.evaluatedComments}
            participants={evaluation.participants}
            eligibleEntriesCount={evaluation.stats.eligibleEntriesCount}
            eligibleParticipantsCount={evaluation.stats.eligibleParticipants}
            dataOriginLabel={dataOriginLabel}
            onToggleExcludeComment={handleToggleExcludeComment}
            onToggleExcludeParticipant={handleToggleExcludeParticipant}
            onEditComment={handleEditComment}
            onDeleteComment={handleDeleteComment}
          />

          {/* Official Authoritative Draw Execution Bar */}
          <Card accent="success" padding="md" className="space-y-4 min-w-0">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="flex-1 space-y-2 min-w-0">
                <div className="flex items-center gap-2 text-sm font-bold text-[#35D07F]">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>5. Sorteio seguro e certificado verificável</span>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs text-gio-text-secondary">
                    Título do sorteio no certificado
                  </span>
                  <input
                    type="text"
                    value={raffleTitle}
                    onChange={(e) => setRaffleTitle(e.target.value)}
                    maxLength={140}
                    placeholder="Ex.: Sorteio Oficial de Comentários"
                    className="w-full max-w-xl min-h-[44px] px-3.5 rounded-xl bg-[#050D20]/90 border border-[#20C997]/40 focus:border-[#35D07F] focus:outline-none text-sm text-white"
                  />
                </label>
                <p className="text-xs text-gio-text-secondary">
                  Snapshot pronto com{' '}
                  <strong className="text-white tabular-nums">
                    {evaluation.stats.eligibleEntriesCount.toLocaleString('pt-BR')}
                  </strong>{' '}
                  {evaluation.stats.eligibleEntriesCount === 1
                    ? 'participação válida'
                    : 'participações válidas'}{' '}
                  de{' '}
                  <strong className="text-white tabular-nums">
                    {evaluation.stats.eligibleParticipants.toLocaleString('pt-BR')}
                  </strong>{' '}
                  {evaluation.stats.eligibleParticipants === 1 ? 'participante' : 'participantes'} · SHA-256 + Commit-Reveal no servidor · CSPRNG{' '}
                  <span className="font-mono text-white">crypto.randomInt</span>.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                {!currentUser ? (
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={onOpenAccount}
                    leftIcon={<Lock className="w-4 h-4" />}
                    className="w-full sm:w-auto min-h-[52px]"
                  >
                    Entrar para sortear com auditoria
                  </Button>
                ) : (
                  <Button
                    variant="success"
                    size="lg"
                    loading={drawingPhase !== 'idle'}
                    disabled={evaluation.eligibleEntries.length === 0}
                    onClick={() => {
                      triggerHaptic('medium');
                      handleExecuteOfficialDraw();
                    }}
                    leftIcon={drawingPhase === 'idle' ? <Sparkles className="w-5 h-5" /> : undefined}
                    className="w-full sm:w-auto min-h-[52px] px-7"
                  >
                    {drawingPhase === 'committing'
                      ? 'Congelando snapshot SHA-256...'
                      : drawingPhase === 'drawing'
                      ? 'Sorteando no servidor...'
                      : `Realizar sorteio (${rules.winnerCount} ${
                          rules.winnerCount === 1 ? 'vencedor' : 'vencedores'
                        })`}
                  </Button>
                )}
              </div>
            </div>

            {drawError && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-xs sm:text-sm text-rose-100 flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{drawError}</span>
              </div>
            )}

            {activeCertificate && (
              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#35D07F] font-semibold inline-flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" aria-hidden="true" />
                  Último sorteio concluído: {activeCertificate.winners.map((w) => w.handle).join(', ')}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setActiveCertificate({ ...activeCertificate })}
                >
                  Reabrir certificado
                </Button>
              </div>
            )}
          </Card>
        </>
      )}

      {/* Official Result & Audit Certificate Modal */}
      <DrawResultCertificateModal
        execution={activeCertificate}
        onClose={() => setActiveCertificate(null)}
      />
    </div>
  );
};
