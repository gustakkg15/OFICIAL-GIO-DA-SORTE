import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';
import {
  Sparkles,
  History,
  ShieldCheck,
  Trophy,
  Download,
  AlertTriangle,
  Eye,
  LogIn,
  Zap,
  Cloud,
  Trash2,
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
import {
  ensureUniqueCommentIds,
  parseManualCommentsText,
} from '../../utils/commentRaffle/manualImportParser';
import {
  executeLocalCryptographicCommentDraw,
  loadLocalCommentDraws,
  saveLocalCommentDraw,
} from '../../utils/commentRaffle/localDrawEngine';
import {
  TIKTOK_DEMO_COMMENTS_TEXT,
  TIKTOK_DEMO_URL,
  buildTikTokDemoInspection,
} from '../../utils/commentRaffle/tiktokHelper';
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
  EvaluatedComment,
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
      return 'Importação Manual (Arquivo TXT/JSON)';
    case 'official_auto':
      return 'Coleta Automática Oficial';
    case 'manual_paste':
    default:
      return 'Importação Manual (Comentários do Vídeo)';
  }
}

function generateClientId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${secureRandomInt(1_000_000_000).toString(36)}`;
}

function mergeDrawHistories(
  cloudItems: readonly DrawExecutionRecord[],
  localItems: readonly DrawExecutionRecord[]
): DrawExecutionRecord[] {
  const byId = new Map<string, DrawExecutionRecord>();
  for (const item of [...cloudItems, ...localItems]) {
    if (item && typeof item.id === 'string' && !byId.has(item.id)) {
      byId.set(item.id, item);
    }
  }
  return Array.from(byId.values()).sort((a, b) =>
    (b.executedAt || '').localeCompare(a.executedAt || '')
  );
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

  // Step 4 & 5: Instant Zero-Homologation / Cloud Audited Draw & Live Animation
  const [drawingPhase, setDrawingPhase] = useState<'idle' | 'animating' | 'committing' | 'drawing'>('idle');
  const [rollingCandidate, setRollingCandidate] = useState<EvaluatedComment | null>(null);
  const [drawError, setDrawError] = useState<string | null>(null);
  const [activeCertificate, setActiveCertificate] = useState<DrawExecutionRecord | null>(null);
  const [cloudHistory, setCloudHistory] = useState<DrawExecutionRecord[]>([]);
  const [localHistory, setLocalHistory] = useState<DrawExecutionRecord[]>(() => loadLocalCommentDraws());
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const importSectionRef = useRef<HTMLDivElement>(null);
  const drawSectionRef = useRef<HTMLDivElement>(null);

  const historyExecutions = useMemo(
    () => mergeDrawHistories(cloudHistory, localHistory),
    [cloudHistory, localHistory]
  );

  // Load persisted draw history from Cloud Firestore for the authenticated user
  const fetchHistory = useCallback(async () => {
    if (!currentUser) {
      setCloudHistory([]);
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
      setCloudHistory(loaded);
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

  const runLiveSlotAnimation = useCallback(
    async (pool: readonly EvaluatedComment[]) => {
      if (pool.length === 0) return;
      setDrawingPhase('animating');
      const totalSteps = 16;
      for (let step = 0; step < totalSteps; step++) {
        const pick = pool[secureRandomInt(pool.length)];
        setRollingCandidate(pick);
        playTick(0.85 + (step / totalSteps) * 0.55);
        const delayMs = 65 + Math.round((step / totalSteps) ** 2 * 135);
        await new Promise((resolve) => window.setTimeout(resolve, delayMs));
      }
      setRollingCandidate(null);
    },
    []
  );

  const handleLoadTikTokDemo = () => {
    triggerHaptic('light');
    const demoInspection = buildTikTokDemoInspection();
    const parsed = parseManualCommentsText(TIKTOK_DEMO_COMMENTS_TEXT, {
      platform: 'tiktok',
      postId: demoInspection.link.postId,
      origin: 'manual_paste',
      removeExactDuplicates: true,
    });

    setUrlInput(TIKTOK_DEMO_URL);
    setInspectError(null);
    setInspection(demoInspection);
    setRaffleTitle('Sorteio TikTok PRO — #giodasorte');
    setComments(ensureUniqueCommentIds(parsed.comments));
    setDataOrigin('manual_paste');
    setDuplicateRemovedCount(parsed.duplicateRemovedCount);
    setSkippedInvalidCount(parsed.skippedLines.length);
    setCollectedAt(new Date().toISOString());
    setRules({
      ...DEFAULT_COMMENT_RAFFLE_RULES,
      requiredKeyword: '#giodasorte',
      minMentions: 1,
      winnerCount: 1,
    });
    setDrawError(null);

    window.setTimeout(() => {
      drawSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 140);
  };

  const handleInspectLink = async () => {
    setInspecting(true);
    setInspectError(null);
    setProgressText('Validando vídeo e consultando metadados públicos sem homologação...');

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
          : `Sorteio ${result.link.platform === 'tiktok' ? 'TikTok PRO' : 'Instagram'} (${result.link.postId})`;
        setRaffleTitle(defaultName);
      }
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

  const handleClearTab = () => {
    setUrlInput('');
    setInspection(null);
    setInspectError(null);
    setComments([]);
    setDataOrigin('manual_paste');
    setDuplicateRemovedCount(0);
    setSkippedInvalidCount(0);
    setCollectedAt(null);
    setRaffleTitle('');
    setRules(DEFAULT_COMMENT_RAFFLE_RULES);
    setActiveCertificate(null);
    setDrawingPhase('idle');
    setDrawError(null);
    setShowHistory(false);
    setLocalHistory([]);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem('gio_comment_raffle_local_history_v1');
      } catch {
        // Ignore
      }
    }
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

  const executeDrawWithRules = async (
    targetRules: CommentRaffleRules,
    modeOverride?: 'local' | 'cloud'
  ) => {
    setDrawError(null);

    if (!inspection) {
      setDrawError('Informe e valide o link do vídeo antes de sortear.');
      return;
    }

    const activeEval = evaluateCommentRaffle(comments, targetRules, duplicateRemovedCount);
    if (activeEval.eligibleEntries.length === 0) {
      setDrawError('Nenhum comentário elegível restante com as regras atuais.');
      return;
    }

    const useCloudServer = modeOverride === 'cloud' || (modeOverride !== 'local' && Boolean(currentUser));

    try {
      // Exciting live comment reel animation before revealing winner(s)
      await runLiveSlotAnimation(activeEval.eligibleEntries);

      if (!useCloudServer || !currentUser) {
        setDrawingPhase('drawing');
        const localOutcome = await executeLocalCryptographicCommentDraw({
          title:
            raffleTitle.trim() ||
            `Sorteio ${inspection.link.platform === 'tiktok' ? 'TikTok PRO' : 'Instagram'}`,
          platform: inspection.link.platform,
          sourceUrl: inspection.link.normalizedUrl,
          postId: inspection.link.postId,
          dataOrigin,
          comments,
          rules: targetRules,
          duplicateRemovedCount,
        });

        if (!localOutcome.ok) {
          setDrawError(localOutcome.error);
          return;
        }

        triggerHaptic('success');
        playWinnerFanfare();
        fireWinnerConfetti();

        setActiveCertificate(localOutcome.execution);
        setLocalHistory(saveLocalCommentDraw(localOutcome.execution));
        return;
      }

      // Authenticated Cloud Server Commit-Reveal Draw
      const raffleId = generateClientId('cr');
      const idempotencyKey = generateClientId('idem');

      const snapshotBuild = buildAuthoritativeSnapshotPayload({
        raffleId,
        title:
          raffleTitle.trim() ||
          `Sorteio ${inspection.link.platform === 'tiktok' ? 'TikTok PRO' : 'Instagram'}`,
        platform: inspection.link.platform,
        sourceUrl: inspection.link.normalizedUrl,
        postId: inspection.link.postId,
        dataOrigin,
        collectionStatus: inspection.collectionStatus,
        comments,
        rules: targetRules,
        duplicateRemovedCount,
      });

      if (!snapshotBuild.ok) {
        setDrawError(snapshotBuild.error);
        return;
      }

      setDrawingPhase('committing');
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

      const { res: commitRes, data: commitData } = await postAuthed(
        '/api/comment-raffle/commit',
        snapshotBuild.payload as unknown as Record<string, unknown>
      );

      if (!commitRes.ok) {
        setDrawError(commitData.message || 'Não foi possível congelar o snapshot do sorteio.');
        return;
      }

      const committed = commitData as CommitSnapshotResponse;
      setDrawingPhase('drawing');
      playTick(1.15);

      const { res: drawRes, data: drawData } = await postAuthed('/api/comment-raffle/draw', {
        snapshotId: committed.snapshotId,
        idempotencyKey,
      });

      if (!drawRes.ok) {
        setDrawError(drawData.message || 'Falha ao executar o sorteio no servidor.');
        return;
      }

      const execution = drawData.execution as DrawExecutionRecord;
      triggerHaptic('success');
      playWinnerFanfare();
      fireWinnerConfetti();

      setActiveCertificate(execution);
      setCloudHistory((prev) => [
        execution,
        ...prev.filter((item) => item.id !== execution.id),
      ]);
    } catch {
      setDrawError('Erro ao executar o sorteio criptográfico. Tente novamente.');
    } finally {
      setRollingCandidate(null);
      setDrawingPhase('idle');
    }
  };

  const handleDrawReserveWinner = (previousExecution: DrawExecutionRecord) => {
    const prevWinnerKeys = previousExecution.winners.map((w) => w.participantKey);
    const nextExcludedKeys = Array.from(
      new Set([...rules.excludedParticipantKeys, ...prevWinnerKeys])
    );
    const reserveRules: CommentRaffleRules = {
      ...rules,
      winnerCount: 1,
      excludedParticipantKeys: nextExcludedKeys,
    };

    setRules(reserveRules);
    setActiveCertificate(null);
    triggerHaptic('medium');
    executeDrawWithRules(
      reserveRules,
      previousExecution.coordinationMode === 'local_webcrypto_browser' ? 'local' : undefined
    );
  };

  const currentStep = !inspection ? 1 : comments.length === 0 ? 2 : activeCertificate ? 5 : 4;
  const emptyCommentsCount = useMemo(
    () => comments.filter((c) => !c.text.trim()).length,
    [comments]
  );
  const dataOriginLabel = getOriginLabel(dataOrigin);
  const canDrawReserve = Boolean(
    inspection &&
      comments.length > 0 &&
      activeCertificate &&
      evaluation.stats.eligibleParticipants > activeCertificate.winners.length
  );

  return (
    <div className="space-y-5 sm:space-y-6 pb-20 md:pb-8 min-w-0">
      {/* Compact Header & 5-Stage Progress */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h1 className="font-display font-black text-2xl sm:text-3xl text-white tracking-tight">
            Sorteio por Comentário PRO — TikTok &amp; Instagram
          </h1>
          <p className="text-xs sm:text-sm text-gio-text-secondary">
            Sorteio PRO de comentários de vídeo do TikTok <strong className="text-[#35D07F]">sem homologação</strong>, sem OAuth e sem custo · CSPRNG + certificado verificável SHA-256.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="text-xs text-gio-text-secondary flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
            <span className={currentStep >= 1 ? 'text-[#00D2FF] font-bold' : ''}>1. Vídeo</span>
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
            variant="ghost"
            size="sm"
            onClick={handleClearTab}
            leftIcon={<Trash2 className="w-4 h-4 text-rose-300" />}
          >
            Limpar aba
          </Button>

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

      {/* Collapsible Audit Draw History (supports both Local Zero-Homologation & Cloud Firestore draws) */}
      {showHistory && (
        <Card padding="md" className="space-y-3.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-white">
                Histórico de sorteios auditados
              </h2>
              <p className="text-xs text-gio-text-secondary">
                {currentUser
                  ? 'Exibindo sorteios salvos na nuvem e nesta sessão local.'
                  : 'Sorteios sem login ficam salvos neste navegador. Entre na conta se quiser sincronizar na nuvem.'}
              </p>
            </div>
            {!currentUser && (
              <Button variant="secondary" size="sm" onClick={onOpenAccount} leftIcon={<LogIn className="w-3.5 h-3.5" />}>
                Sincronizar na nuvem
              </Button>
            )}
          </div>

          {loadingHistory ? (
            <p className="text-xs text-gio-text-muted">Carregando histórico auditado...</p>
          ) : historyExecutions.length === 0 ? (
            <p className="text-xs sm:text-sm text-gio-text-muted">
              Nenhum sorteio por comentário foi realizado ainda.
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
                      <span>
                        {exec.coordinationMode === 'local_webcrypto_browser'
                          ? 'Modo Local PRO'
                          : 'Nuvem Commit-Reveal'}
                      </span>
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

      {/* Step 1: Link Input & Official Public Metadata Check */}
      <LinkAndCollectionStep
        urlInput={urlInput}
        onUrlChange={setUrlInput}
        onInspect={handleInspectLink}
        onReset={handleResetLink}
        onLoadTikTokDemo={handleLoadTikTokDemo}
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

      {/* Step 2: Integrated Zero-Homologation Import */}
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

      {/* Step 3, 4 & 5: Participants, Rules & Instant / Cloud Audited Draw Bar */}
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

          {/* Live Rolling Comment Animation Stage */}
          {drawingPhase !== 'idle' && rollingCandidate && (
            <Card accent="success" padding="md" className="border-[#00D2FF]/60 bg-gradient-to-r from-[#081C44] via-[#0B2352] to-[#063628]">
              <div className="flex flex-col items-center justify-center text-center py-4 space-y-2">
                <span className="text-xs font-bold uppercase tracking-widest text-[#00D2FF]">
                  Sorteando comentário vencedor...
                </span>
                <div className="font-display font-black text-2xl sm:text-4xl text-white tracking-tight">
                  {rollingCandidate.handle}
                </div>
                <p className="text-xs sm:text-sm text-gio-text-secondary max-w-xl line-clamp-2">
                  “{rollingCandidate.text || '(comentário sem texto)'}”
                </p>
              </div>
            </Card>
          )}

          {/* Official Draw Execution Bar */}
          <div ref={drawSectionRef} className="scroll-mt-20">
            <Card accent="success" padding="md" className="space-y-4 min-w-0">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#35D07F]">
                    <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>5. Sorteio PRO verificável com certificado PDF &amp; SHA-256</span>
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
                      placeholder="Ex.: Sorteio Oficial TikTok PRO"
                      className="w-full max-w-xl min-h-[44px] px-3.5 rounded-xl bg-[#050D20]/90 border border-[#20C997]/40 focus:border-[#35D07F] focus:outline-none text-sm text-white"
                    />
                  </label>
                  <p className="text-xs text-gio-text-secondary">
                    Pool pronto com{' '}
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
                    {evaluation.stats.eligibleParticipants === 1 ? 'participante' : 'participantes'} ·{' '}
                    {currentUser ? (
                      <>
                        Servidor Commit-Reveal + CSPRNG <span className="font-mono text-white">crypto.randomInt</span>.
                      </>
                    ) : (
                      <>
                        Modo Instantâneo Sem Homologação · Web Crypto CSPRNG + SHA-256 (sem login obrigatório).
                      </>
                    )}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                  {currentUser ? (
                    <>
                      <Button
                        variant="secondary"
                        size="lg"
                        disabled={drawingPhase !== 'idle' || evaluation.eligibleEntries.length === 0}
                        onClick={() => {
                          triggerHaptic('light');
                          executeDrawWithRules(rules, 'local');
                        }}
                        leftIcon={<Zap className="w-4 h-4 text-[#00D2FF]" />}
                        className="w-full sm:w-auto min-h-[52px]"
                      >
                        Sortear Local
                      </Button>
                      <Button
                        variant="success"
                        size="lg"
                        loading={drawingPhase !== 'idle'}
                        disabled={evaluation.eligibleEntries.length === 0}
                        onClick={() => {
                          triggerHaptic('medium');
                          executeDrawWithRules(rules, 'cloud');
                        }}
                        leftIcon={drawingPhase === 'idle' ? <Cloud className="w-5 h-5" /> : undefined}
                        className="w-full sm:w-auto min-h-[52px] px-7"
                      >
                        {drawingPhase === 'animating'
                          ? 'Sorteando...'
                          : drawingPhase === 'committing'
                          ? 'Congelando snapshot SHA-256...'
                          : drawingPhase === 'drawing'
                          ? 'Registrando no servidor...'
                          : `Sortear na Nuvem (${rules.winnerCount} ${
                              rules.winnerCount === 1 ? 'vencedor' : 'vencedores'
                            })`}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="success"
                        size="lg"
                        loading={drawingPhase !== 'idle'}
                        disabled={evaluation.eligibleEntries.length === 0}
                        onClick={() => {
                          triggerHaptic('medium');
                          executeDrawWithRules(rules, 'local');
                        }}
                        leftIcon={drawingPhase === 'idle' ? <Sparkles className="w-5 h-5" /> : undefined}
                        className="w-full sm:w-auto min-h-[52px] px-7"
                      >
                        {drawingPhase !== 'idle'
                          ? 'Sorteando vencedor...'
                          : `Sortear Agora (${rules.winnerCount} ${
                              rules.winnerCount === 1 ? 'vencedor' : 'vencedores'
                            })`}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={onOpenAccount}
                        leftIcon={<LogIn className="w-4 h-4" />}
                        className="w-full sm:w-auto"
                      >
                        Entrar p/ nuvem
                      </Button>
                    </>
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
          </div>
        </>
      )}

      {/* Official Result & Audit Certificate Modal */}
      <DrawResultCertificateModal
        execution={activeCertificate}
        onClose={() => setActiveCertificate(null)}
        onDrawReserveWinner={handleDrawReserveWinner}
        canDrawReserve={canDrawReserve}
      />
    </div>
  );
};
