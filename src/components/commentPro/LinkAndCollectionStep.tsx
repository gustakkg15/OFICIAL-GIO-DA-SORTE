import React from 'react';
import {
  Link2,
  Loader2,
  ClipboardPaste,
  AlertTriangle,
  ExternalLink,
  CheckCircle2,
  Clock,
  Info,
  RotateCcw,
} from 'lucide-react';
import { Button, Card } from '../ui';
import { detectSocialLinkClient } from '../../utils/commentRaffle/linkDetector';
import type { InspectLinkResponse } from '../../utils/commentRaffle/types';

export interface LinkAndCollectionStepProps {
  urlInput: string;
  onUrlChange: (value: string) => void;
  onInspect: () => void;
  onReset: () => void;
  inspecting: boolean;
  progressText: string;
  inspectError: string | null;
  inspection: InspectLinkResponse | null;
  confirmedSummary?: {
    totalComments: number;
    uniqueParticipants: number;
    validComments: number;
    duplicateRemovedCount: number;
    collectedAt: string;
    dataOriginLabel: string;
  } | null;
}

function formatDateTimePtBr(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dt);
}

export const LinkAndCollectionStep: React.FC<LinkAndCollectionStepProps> = ({
  urlInput,
  onUrlChange,
  onInspect,
  onReset,
  inspecting,
  progressText,
  inspectError,
  inspection,
  confirmedSummary,
}) => {
  const preview = detectSocialLinkClient(urlInput);
  const canSubmit = preview.status === 'valid' && !inspecting;
  const openPostUrl =
    inspection?.link.normalizedUrl ||
    (preview.status === 'valid' ? preview.normalizedUrl : undefined);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (canSubmit) {
      onInspect();
    }
  };

  return (
    <Card variant="highlight" padding="md" className="space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <h2 className="font-display font-bold text-lg sm:text-xl text-white">
            1. Publicação (Instagram ou TikTok)
          </h2>
          <p className="text-xs sm:text-sm text-gio-text-secondary leading-relaxed">
            Cole o link de uma publicação do <strong className="text-white">Instagram</strong> ou{' '}
            <strong className="text-white">TikTok</strong> para validar, abrir o post e importar os comentários gratuitamente.
          </p>
        </div>

        {inspection && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            className="self-start"
          >
            Trocar link
          </Button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <div className="pointer-events-none absolute inset-y-0 left-0 pl-4 flex items-center text-[#7CA0FF]">
              <Link2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <label htmlFor="comment-raffle-url-input" className="sr-only">
              Link do vídeo do TikTok ou publicação do Instagram
            </label>
            <input
              id="comment-raffle-url-input"
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={urlInput}
              onChange={(e) => onUrlChange(e.target.value)}
              placeholder="https://www.instagram.com/reel/... ou https://www.tiktok.com/@usuario/video/..."
              className="w-full min-h-[52px] pl-12 pr-4 py-3 rounded-2xl bg-[#050D20]/90 border border-[#3875E0]/45 focus:border-[#00D2FF] focus:outline-none text-sm sm:text-base text-white placeholder:text-gio-text-muted gio-transition"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            {openPostUrl && (
              <a
                href={openPostUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[52px] px-5 rounded-2xl bg-[#0B1730] hover:bg-[#13264D] border border-[#3875E0]/50 hover:border-[#00D2FF] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 whitespace-nowrap gio-transition"
              >
                <span>Abrir publicação</span>
                <ExternalLink className="w-4 h-4 shrink-0 text-[#7CA0FF]" aria-hidden="true" />
              </a>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={inspecting}
              disabled={!canSubmit}
              leftIcon={!inspecting ? <ClipboardPaste className="w-4 h-4" /> : undefined}
              className="w-full sm:w-auto min-h-[52px] px-7"
            >
              Importar comentários
            </Button>
          </div>
        </div>

        {/* Instant platform detection feedback line */}
        <div className="min-h-[22px] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          {preview.status === 'valid' && preview.platform && (
            <span className="inline-flex items-center gap-1.5 text-[#35D07F] font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              {preview.platform === 'tiktok' ? 'TikTok identificado' : 'Instagram identificado'}
              <span className="text-gio-text-muted font-normal">·</span>
              <span className="font-mono text-gio-text-secondary">ID {preview.postId}</span>
            </span>
          )}

          {(preview.status === 'unsupported' || preview.status === 'invalid') && preview.message && (
            <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{preview.message}</span>
            </span>
          )}

          {inspecting && progressText && (
            <span className="inline-flex items-center gap-1.5 text-[#00D2FF] font-medium" role="status" aria-live="polite">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
              <span>{progressText}</span>
            </span>
          )}
        </div>
      </form>

      {inspectError && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-xs sm:text-sm text-rose-100 flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{inspectError}</span>
        </div>
      )}

      {/* Inspection Result Card */}
      {inspection && (
        <div className="pt-2 border-t border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start justify-between">
            <div className="flex items-start gap-3.5 min-w-0 flex-1">
              {inspection.metadata.thumbnailUrl && (
                <img
                  src={inspection.metadata.thumbnailUrl}
                  alt={inspection.metadata.title || 'Miniatura da publicação'}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-white/15 shrink-0 bg-[#050D20]"
                />
              )}
              <div className="min-w-0 space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gio-text-secondary">
                  <span className="font-bold text-[#00D2FF]">
                    {inspection.link.platform === 'tiktok' ? 'TikTok' : 'Instagram'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-white/90">Publicação {inspection.link.postId}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {formatDateTimePtBr(inspection.metadata.checkedAt)}
                  </span>
                </div>

                {inspection.metadata.title && (
                  <p className="text-sm font-semibold text-white line-clamp-2">
                    {inspection.metadata.title}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gio-text-secondary">
                  {inspection.metadata.authorName && (
                    <span>
                      Perfil: <strong className="text-white">{inspection.metadata.authorName}</strong>
                    </span>
                  )}
                  <a
                    href={inspection.link.normalizedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#7CA0FF] hover:text-[#00D2FF] underline underline-offset-2 break-all"
                  >
                    Abrir publicação original
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            <div className="text-xs text-left sm:text-right shrink-0 space-y-0.5">
              <div className="text-gio-text-muted">Modo de importação</div>
              <div className="font-bold text-[#00D2FF]">
                {inspection.collectionStatus === 'complete'
                  ? 'Coleta oficial completa'
                  : inspection.collectionStatus === 'partial'
                  ? 'Coleta parcial'
                  : 'Importação gratuita via publicação'}
              </div>
            </div>
          </div>

          {/* Transparent Platform Guidance Notice (calm informative styling, never alarming) */}
          <div className="p-4 rounded-2xl bg-[#081633]/85 border border-[#3875E0]/45 flex items-start gap-3">
            <Info className="w-4 h-4 text-[#00D2FF] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 text-xs sm:text-sm min-w-0">
              <div className="font-bold text-white">{inspection.reasonTitle}</div>
              <p className="text-gio-text-secondary leading-relaxed">{inspection.reasonMessage}</p>
            </div>
          </div>

          {/* Post-Confirmation Summary Bar */}
          {confirmedSummary && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="p-3 rounded-2xl bg-[#050D20]/80 border border-white/10">
                <div className="text-[11px] text-gio-text-secondary">Comentários carregados</div>
                <div className="font-display font-extrabold text-xl text-white tabular-nums mt-0.5">
                  {confirmedSummary.totalComments.toLocaleString('pt-BR')}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[#050D20]/80 border border-white/10">
                <div className="text-[11px] text-gio-text-secondary">Participantes identificados</div>
                <div className="font-display font-extrabold text-xl text-[#7CA0FF] tabular-nums mt-0.5">
                  {confirmedSummary.uniqueParticipants.toLocaleString('pt-BR')}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[#050D20]/80 border border-white/10">
                <div className="text-[11px] text-gio-text-secondary">Comentários válidos</div>
                <div className="font-display font-extrabold text-xl text-[#35D07F] tabular-nums mt-0.5">
                  {confirmedSummary.validComments.toLocaleString('pt-BR')}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[#050D20]/80 border border-white/10">
                <div className="text-[11px] text-gio-text-secondary">Duplicados removidos</div>
                <div className="font-display font-extrabold text-xl text-amber-300 tabular-nums mt-0.5">
                  {confirmedSummary.duplicateRemovedCount.toLocaleString('pt-BR')}
                </div>
              </div>
              <div className="col-span-2 sm:col-span-4 text-xs text-gio-text-secondary flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  Origem registrada: <strong className="text-white">{confirmedSummary.dataOriginLabel}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Carregado em {formatDateTimePtBr(confirmedSummary.collectedAt)}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
};
