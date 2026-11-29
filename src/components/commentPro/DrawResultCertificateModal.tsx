import React, { useState, useEffect } from 'react';
import {
  Trophy,
  ShieldCheck,
  Download,
  FileJson,
  Copy,
  Check,
  AlertTriangle,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { Button, Modal } from '../ui';
import {
  downloadCommentAuditCertificateJson,
  downloadCommentAuditCertificatePdf,
} from '../../utils/commentRaffle/certificatePdf';
import { verifyLocalExecutionHashes } from '../../utils/commentRaffle/localDrawEngine';
import type {
  DrawExecutionRecord,
  VerifyCertificateResponse,
} from '../../utils/commentRaffle/types';

export interface DrawResultCertificateModalProps {
  execution: DrawExecutionRecord | null;
  onClose: () => void;
  onDrawReserveWinner?: (execution: DrawExecutionRecord) => void;
  canDrawReserve?: boolean;
}

function formatPtBr(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(d);
}

export const DrawResultCertificateModal: React.FC<DrawResultCertificateModalProps> = ({
  execution,
  onClose,
  onDrawReserveWinner,
  canDrawReserve = false,
}) => {
  const [copied, setCopied] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<VerifyCertificateResponse | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  useEffect(() => {
    setVerifyResult(null);
    setVerifyError(null);
    setCopied(false);
  }, [execution?.id]);

  if (!execution) return null;

  const platformName = execution.platform === 'tiktok' ? 'TikTok' : 'Instagram';
  const isLocalDraw = execution.coordinationMode === 'local_webcrypto_browser';

  const handleCopySummary = async () => {
    const winnersText = execution.winners
      .map((w) => `#${w.rank} ${w.handle} — "${w.commentText || '(sem texto)'}"`)
      .join('\n');
    const summary = [
      `GIO DA SORTE — Certificado de Auditoria (${execution.title})`,
      `Plataforma: ${platformName} | Publicação: ${execution.sourceUrl}`,
      `Modo: ${isLocalDraw ? 'Modo PRO Local (Sem Homologação · Web Crypto CSPRNG)' : 'Servidor Commit-Reveal (Cloud Firestore)'}`,
      `Origem dos dados: ${execution.dataOriginLabel}`,
      `Executado em: ${formatPtBr(execution.executedAt)}`,
      `Vencedores:\n${winnersText}`,
      `Snapshot Hash (SHA-256): ${execution.snapshotHash}`,
      `Commitment Hash (SHA-256): ${execution.commitmentHash}`,
      `${isLocalDraw ? 'Seed Revelada' : 'Server Seed Revelada'}: ${execution.serverSeedRevealed}`,
      `Result Hash (SHA-256): ${execution.resultHash}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleVerifyIntegrity = async () => {
    setVerifying(true);
    setVerifyError(null);
    try {
      if (isLocalDraw) {
        const localCheck = await verifyLocalExecutionHashes(execution);
        setVerifyResult(localCheck);
        return;
      }

      const res = await fetch('/api/comment-raffle/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          executionId: execution.id,
          raffleId: execution.raffleId,
          snapshotHash: execution.snapshotHash,
          commitmentHash: execution.commitmentHash,
          serverSeedRevealed: execution.serverSeedRevealed,
          resultHash: execution.resultHash,
          winners: execution.winners,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVerifyError(data.message || 'Falha na verificação criptográfica.');
      } else {
        setVerifyResult(data as VerifyCertificateResponse);
      }
    } catch {
      setVerifyError('Não foi possível contatar o verificador criptográfico.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(execution)}
      onClose={onClose}
      title="Resultado Oficial & Certificado de Auditoria"
      subtitle={`${execution.title} · ${platformName}`}
      icon={<Trophy className="w-5 h-5 text-[#FCD34D]" />}
      maxWidth="3xl"
      footer={
        <>
          {onDrawReserveWinner && canDrawReserve && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onDrawReserveWinner(execution)}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Sortear Reserva
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopySummary}
            leftIcon={copied ? <Check className="w-4 h-4 text-[#35D07F]" /> : <Copy className="w-4 h-4" />}
          >
            {copied ? 'Copiado' : 'Copiar resumo'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => downloadCommentAuditCertificateJson(execution)}
            leftIcon={<FileJson className="w-4 h-4" />}
          >
            Baixar JSON
          </Button>
          <Button
            variant="success"
            size="sm"
            onClick={() => downloadCommentAuditCertificatePdf(execution)}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Baixar Certificado PDF
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Winners Showcase */}
        <div className="space-y-2.5">
          {execution.winners.map((winner) => (
            <div
              key={`${winner.rank}-${winner.entryId}`}
              className="p-4 rounded-2xl bg-gradient-to-r from-[#018D3E]/25 via-[#0B1F44] to-[#0131CD]/25 border border-[#20C997]/45 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-[#F5B942]/20 border border-[#F5B942]/50 text-[#FCD34D] font-display font-black text-sm flex items-center justify-center shrink-0 tabular-nums">
                    #{winner.rank}
                  </span>
                  <div className="min-w-0">
                    <div className="font-display font-extrabold text-base sm:text-lg text-white truncate">
                      {winner.handle}
                    </div>
                    {winner.displayName !== winner.handle.replace(/^@/, '') && (
                      <div className="text-xs text-gio-text-secondary truncate">
                        {winner.displayName}
                      </div>
                    )}
                  </div>
                </div>
                <span className="text-xs font-mono text-[#7CA0FF] tabular-nums">
                  Índice CSPRNG: {winner.drawnIndex} / {winner.poolSizeAtDraw}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-white/90 bg-[#050D20]/65 rounded-xl p-3 border border-white/10 break-words">
                “{winner.commentText || '(comentário sem texto)'}”
              </p>
            </div>
          ))}
        </div>

        {/* Data Origin & Authenticity Disclaimer */}
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/35 flex items-start gap-2.5 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 min-w-0">
            <div className="font-bold text-amber-200">
              Origem dos participantes: {execution.dataOriginLabel}
            </div>
            <p className="text-gio-text-secondary leading-relaxed">
              {execution.dataAuthenticityDisclaimer}
            </p>
            <a
              href={execution.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#7CA0FF] hover:text-[#00D2FF] underline break-all"
            >
              {execution.sourceUrl}
              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Cryptographic Audit Proof */}
        <div className="p-4 rounded-2xl bg-[#050D20]/90 border border-[#3875E0]/35 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
              <ShieldCheck className="w-4 h-4 text-[#35D07F] shrink-0" aria-hidden="true" />
              <span>
                {isLocalDraw
                  ? 'Prova Criptográfica Local (Web Crypto CSPRNG · Sem Homologação)'
                  : 'Prova Criptográfica Commit-Reveal (Backend)'}
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              loading={verifying}
              onClick={handleVerifyIntegrity}
              leftIcon={!verifying ? <CheckCircle2 className="w-3.5 h-3.5" /> : undefined}
            >
              Verificar hashes agora
            </Button>
          </div>

          {verifyResult && (
            <div
              role="status"
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                verifyResult.valid
                  ? 'bg-[#018D3E]/20 border-[#20C997]/45 text-[#35D07F]'
                  : 'bg-rose-500/20 border-rose-400/45 text-rose-200'
              }`}
            >
              {verifyResult.valid ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Integridade criptográfica confirmada: Commitment SHA-256 e Result Hash conferem com a seed revelada.
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Divergência detectada na verificação dos hashes.</span>
                </>
              )}
            </div>
          )}

          {verifyError && (
            <div role="alert" className="text-xs text-rose-300">
              {verifyError}
            </div>
          )}

          <dl className="grid grid-cols-1 gap-2 text-xs">
            {[
              ['Execução', execution.id],
              ['Algoritmo', execution.algorithm],
              [
                'Coordenação',
                isLocalDraw
                  ? 'Web Crypto CSPRNG Local (Sem Homologação / Sem Login)'
                  : 'Cloud Firestore Precondition (exists: false)',
              ],
              ['Elegíveis congelados', `${execution.eligibleEntriesCount} entradas · ${execution.uniqueParticipantsCount} participantes`],
              ['Congelado / Executado', `${formatPtBr(execution.frozenAt)} → ${formatPtBr(execution.executedAt)}`],
              ['Snapshot Hash (SHA-256)', execution.snapshotHash],
              ['Commitment Hash (SHA-256)', execution.commitmentHash],
              [isLocalDraw ? 'Seed Revelada' : 'Server Seed Revelada', execution.serverSeedRevealed],
              ['Result Hash (SHA-256)', execution.resultHash],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-4 py-1.5 border-b border-white/5 last:border-0"
              >
                <dt className="text-gio-text-muted shrink-0">{label}</dt>
                <dd className="font-mono text-[11px] text-white/90 break-all sm:text-right">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Modal>
  );
};
