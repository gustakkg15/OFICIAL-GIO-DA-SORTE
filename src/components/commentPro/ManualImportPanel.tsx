import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ClipboardPaste,
  Upload,
  Check,
  Pencil,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { Button, Card } from '../ui';
import {
  parseManualCommentsCsv,
  parseManualCommentsText,
  validateManualImportFile,
  normalizeHandle,
  deduplicateComments,
  makeCommentDedupeKey,
  type ManualImportParseResult,
  type CsvColumnMappingOverride,
} from '../../utils/commentRaffle/manualImportParser';
import { validateTextUploadContent } from '../../utils/security';
import type { CommentItem, DataOrigin, SupportedPlatform } from '../../utils/commentRaffle/types';

export interface ManualImportPanelProps {
  platform: SupportedPlatform;
  postId: string;
  sourceUrl: string;
  onConfirmImport: (payload: {
    comments: CommentItem[];
    dataOrigin: Extract<DataOrigin, 'manual_paste' | 'manual_csv' | 'manual_txt'>;
    duplicateRemovedCount: number;
    skippedInvalidCount: number;
  }) => void;
  hasConfirmedComments: boolean;
}

type ImportMode = 'paste' | 'file';

function getDraftOriginLabel(
  origin: Extract<DataOrigin, 'manual_paste' | 'manual_csv' | 'manual_txt'>
): string {
  if (origin === 'manual_csv') return 'Importação Manual — Arquivo CSV';
  if (origin === 'manual_txt') return 'Importação Manual — Arquivo TXT';
  return 'Importação Manual — Comentários Colados';
}

export const ManualImportPanel: React.FC<ManualImportPanelProps> = ({
  platform,
  postId,
  sourceUrl,
  onConfirmImport,
  hasConfirmedComments,
}) => {
  const [mode, setMode] = useState<ImportMode>('paste');
  const [pasteText, setPasteText] = useState('');
  const [removeDuplicates, setRemoveDuplicates] = useState(true);
  const [rawFileContent, setRawFileContent] = useState('');
  const [uploadedFileKind, setUploadedFileKind] = useState<'csv' | 'txt' | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [csvMapping, setCsvMapping] = useState<CsvColumnMappingOverride>({});

  const [previewResult, setPreviewResult] = useState<ManualImportParseResult | null>(null);
  const [workingComments, setWorkingComments] = useState<CommentItem[]>([]);
  const [draftOrigin, setDraftOrigin] = useState<
    Extract<DataOrigin, 'manual_paste' | 'manual_csv' | 'manual_txt'>
  >('manual_paste');
  const [lastConfirmedSignature, setLastConfirmedSignature] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editHandle, setEditHandle] = useState('');
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editText, setEditText] = useState('');
  const [editLikes, setEditLikes] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset import draft when the user switches to a different publication
  useEffect(() => {
    setPasteText('');
    setRawFileContent('');
    setUploadedFileKind(null);
    setUploadedFileName('');
    setCsvMapping({});
    setPreviewResult(null);
    setWorkingComments([]);
    setLastConfirmedSignature(null);
    setEditingId(null);
    setFileError(null);
  }, [platform, postId]);

  // Parse pasted text into base working list (deduplication runs reactively in useMemo without wiping edits)
  useEffect(() => {
    if (mode !== 'paste') return;
    if (!pasteText.trim()) {
      setPreviewResult(null);
      setWorkingComments([]);
      setEditingId(null);
      return;
    }
    const parsed = parseManualCommentsText(pasteText, {
      platform,
      postId,
      origin: 'manual_paste',
      removeExactDuplicates: false,
    });
    setPreviewResult(parsed);
    setWorkingComments(parsed.comments);
    setDraftOrigin('manual_paste');
    setEditingId(null);
    setFileError(null);
  }, [pasteText, mode, platform, postId]);

  // Parse uploaded CSV/TXT file into base working list whenever file or CSV column mapping changes
  useEffect(() => {
    if (mode !== 'file' || !rawFileContent || !uploadedFileKind) return;
    if (uploadedFileKind === 'csv') {
      const parsed = parseManualCommentsCsv(rawFileContent, {
        platform,
        postId,
        removeExactDuplicates: false,
        mapping: csvMapping,
      });
      setPreviewResult(parsed);
      setWorkingComments(parsed.comments);
      setDraftOrigin('manual_csv');
      setEditingId(null);
    } else {
      const parsed = parseManualCommentsText(rawFileContent, {
        platform,
        postId,
        origin: 'manual_txt',
        removeExactDuplicates: false,
      });
      setPreviewResult(parsed);
      setWorkingComments(parsed.comments);
      setDraftOrigin('manual_txt');
      setEditingId(null);
    }
  }, [mode, rawFileContent, uploadedFileKind, csvMapping, platform, postId]);

  // Apply deterministic deduplication on top of workingComments so inline edits survive toggle changes
  const { comments: draftComments, duplicateRemovedCount } = useMemo(
    () => deduplicateComments(workingComments, removeDuplicates),
    [workingComments, removeDuplicates]
  );

  const currentDraftSignature = useMemo(() => {
    if (draftComments.length === 0) return '';
    return `${draftOrigin}:${draftComments
      .map((c) => `${c.id}|${c.participantKey}|${c.handle}|${c.displayName}|${c.text}|${c.likesCount ?? ''}`)
      .join('~')}`;
  }, [draftComments, draftOrigin]);

  const hasUnconfirmedChanges =
    hasConfirmedComments &&
    draftComments.length > 0 &&
    lastConfirmedSignature !== null &&
    currentDraftSignature !== lastConfirmedSignature;

  const previewStats = useMemo(() => {
    const uniqueKeys = new Set(draftComments.map((c) => c.participantKey));
    const emptyTextCount = draftComments.filter((c) => !c.text.trim()).length;
    return {
      uniqueParticipants: uniqueKeys.size,
      emptyTextCount,
    };
  }, [draftComments]);

  const handlePasteFromClipboard = async () => {
    setFileError(null);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
        const text = await navigator.clipboard.readText();
        if (!text.trim()) {
          setFileError('Sua área de transferência está vazia. Copie os comentários da publicação primeiro.');
          return;
        }
        setPasteText(text);
      } else {
        setFileError('Seu navegador não liberou colagem automática. Clique dentro da caixa e pressione Ctrl+V (ou segure e toque em Colar).');
      }
    } catch {
      setFileError('Clique dentro da caixa abaixo e pressione Ctrl+V (ou segure e toque em Colar no celular).');
    }
  };

  const handleFileSelected = async (file: File | undefined) => {
    setFileError(null);
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const detectedKind: 'csv' | 'txt' | null = lowerName.endsWith('.csv')
      ? 'csv'
      : lowerName.endsWith('.txt')
      ? 'txt'
      : null;

    if (!detectedKind) {
      setFileError('Formato não suportado. Envie um arquivo .CSV ou .TXT.');
      return;
    }

    const validation = validateManualImportFile(file, detectedKind);
    if (!validation.ok) {
      setFileError(validation.error);
      return;
    }

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const contentCheck = validateTextUploadContent(bytes);
      if (!contentCheck.ok) {
        setFileError(contentCheck.error);
        return;
      }
      const text = new TextDecoder('utf-8').decode(bytes);
      setUploadedFileName(file.name);
      setUploadedFileKind(detectedKind);
      setCsvMapping({});
      setRawFileContent(text);
    } catch {
      setFileError('Não foi possível ler o arquivo selecionado.');
    }
  };

  const handleCsvColumnChange = (patch: Partial<CsvColumnMappingOverride>) => {
    setCsvMapping((prev) => ({ ...prev, ...patch }));
  };

  const startEdit = (item: CommentItem) => {
    setEditingId(item.id);
    setEditHandle(item.handle);
    setEditDisplayName(item.displayName);
    setEditText(item.text);
    setEditLikes(typeof item.likesCount === 'number' ? String(item.likesCount) : '');
  };

  const saveEdit = (id: string) => {
    const { handle, participantKey } = normalizeHandle(editHandle);
    if (!handle || !participantKey) return;
    const parsedLikes =
      editLikes.trim() !== '' && /^\d+$/.test(editLikes.trim())
        ? Number.parseInt(editLikes.trim(), 10)
        : undefined;

    setWorkingComments((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              handle,
              participantKey,
              displayName: editDisplayName.trim().slice(0, 140) || handle.replace(/^@/, ''),
              text: editText.trim().slice(0, 600),
              likesCount: parsedLikes,
            }
          : item
      )
    );
    setEditingId(null);
  };

  const removeDraftItem = (id: string) => {
    setWorkingComments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (!target) return prev;
      if (removeDuplicates) {
        const targetKey = makeCommentDedupeKey(target.participantKey, target.text);
        return prev.filter((item) => makeCommentDedupeKey(item.participantKey, item.text) !== targetKey);
      }
      return prev.filter((item) => item.id !== id);
    });
    if (editingId === id) setEditingId(null);
  };

  const handleConfirm = () => {
    if (draftComments.length === 0) return;
    setLastConfirmedSignature(currentDraftSignature);
    onConfirmImport({
      comments: draftComments,
      dataOrigin: draftOrigin,
      duplicateRemovedCount,
      skippedInvalidCount: previewResult?.skippedLines.length ?? 0,
    });
  };

  const switchMode = (nextMode: ImportMode) => {
    setMode(nextMode);
    setFileError(null);
    setUploadedFileName('');
    setUploadedFileKind(null);
    setRawFileContent('');
    setPreviewResult(null);
    setWorkingComments([]);
    setEditingId(null);
  };

  return (
    <Card padding="md" className="space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <h2 className="font-display font-bold text-lg sm:text-xl text-white">
            2. Importação de comentários
          </h2>
          <p className="text-xs sm:text-sm text-gio-text-secondary">
            Escolha como trazer os comentários da publicação{' '}
            {platform === 'tiktok' ? 'do TikTok' : 'do Instagram'}. A origem fica registrada como{' '}
            <strong className="text-white">Importação Manual</strong>.
          </p>
        </div>

        {/* Two clear import alternatives */}
        <div
          role="tablist"
          aria-label="Método de importação de comentários"
          className="inline-flex items-center p-1 rounded-2xl bg-[#050D20]/90 border border-white/10 self-start max-w-full overflow-x-auto"
        >
          {[
            { id: 'paste' as const, label: 'Colar comentários copiados', icon: ClipboardPaste },
            { id: 'file' as const, label: 'Enviar arquivo CSV ou TXT', icon: Upload },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => switchMode(tab.id)}
                className={[
                  'min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 gio-transition cursor-pointer',
                  active
                    ? 'bg-[#0131CD] text-white shadow-[0_4px_14px_rgba(8,102,245,0.45)]'
                    : 'text-gio-text-secondary hover:text-white',
                ].join(' ')}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Shared Deduplication Toggle */}
      <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-gio-text-secondary cursor-pointer select-none">
        <input
          type="checkbox"
          checked={removeDuplicates}
          onChange={(e) => setRemoveDuplicates(e.target.checked)}
          className="w-4 h-4 rounded accent-[#0866F5] cursor-pointer"
        />
        <span>Remover automaticamente comentários duplicados idênticos (mesmo @usuário e mesmo texto)</span>
      </label>

      {/* Option 1: Paste Comments (direct copy-paste from Instagram/TikTok or structured text) */}
      {mode === 'paste' && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-[#050D20]/80 border border-[#3875E0]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5 text-gio-text-secondary">
              <div className="font-bold text-white">
                Passo a passo rápido ({platform === 'tiktok' ? 'TikTok' : 'Instagram'}):
              </div>
              <p>
                1. Abra a publicação · 2. Selecione e copie os comentários (Ctrl+C) · 3. Cole abaixo. Limpamos automaticamente datas, selos “Verificado”, botões “Responder” e duplicados.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 gio-transition"
              >
                <span>Abrir publicação</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <Button
                variant="secondary"
                size="sm"
                onClick={handlePasteFromClipboard}
                leftIcon={<ClipboardPaste className="w-3.5 h-3.5" />}
              >
                Colar da área de transferência
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="manual-comments-paste" className="block text-xs font-semibold text-gio-text-secondary">
              Cole aqui os comentários copiados da publicação (ou um por linha no formato{' '}
              <span className="font-mono text-white">@usuario: comentário</span>)
            </label>
            <textarea
              id="manual-comments-paste"
              rows={6}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={
                'Cole direto da página do Instagram/TikTok ou digite:\n@ana.silva: Quero muito ganhar! @joao @maria\n@lucas.play - Participando do sorteio!\n@beatriz.costa | Eu quero #giodasorte | 24 curtidas'
              }
              className="w-full p-4 rounded-2xl bg-[#050D20]/90 border border-[#3875E0]/35 focus:border-[#00D2FF] focus:outline-none text-xs sm:text-sm text-white placeholder:text-gio-text-muted font-mono leading-relaxed resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gio-text-muted">
            <span>
              Reconhece cópia direta do {platform === 'tiktok' ? 'TikTok' : 'Instagram'},{' '}
              <span className="font-mono">@user: texto</span>,{' '}
              <span className="font-mono">@user | texto | curtidas</span> ou{' '}
              <span className="font-mono">@user</span>.
            </span>
            {pasteText.trim() && (
              <button
                type="button"
                onClick={() => setPasteText('')}
                className="text-rose-300 hover:text-rose-200 underline cursor-pointer"
              >
                Limpar texto
              </button>
            )}
          </div>
        </div>
      )}

      {/* Option 2: Unified File Upload (CSV or TXT) */}
      {mode === 'file' && (
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            onChange={(e) => {
              handleFileSelected(e.target.files?.[0]);
              e.target.value = '';
            }}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full p-6 sm:p-8 rounded-2xl border border-dashed border-[#3875E0]/55 hover:border-[#00D2FF] bg-[#050D20]/70 hover:bg-[#081633]/80 flex flex-col items-center justify-center gap-2.5 text-center gio-transition cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#0131CD]/25 border border-[#3898FF]/45 flex items-center justify-center text-[#7CA0FF]">
              <Upload className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-bold text-white">
                {uploadedFileName
                  ? `Arquivo carregado: ${uploadedFileName}`
                  : 'Selecionar arquivo .CSV ou .TXT'}
              </div>
              <p className="text-xs text-gio-text-secondary max-w-md">
                Aceita planilhas <strong className="text-white">.CSV</strong> (vírgula, ponto e vírgula ou tabulação com detecção automática de colunas) e arquivos de texto{' '}
                <strong className="text-white">.TXT</strong> (máx. 2 MB).
              </p>
            </div>
          </button>

          {/* Automatic CSV Column Mapper when a CSV file is uploaded */}
          {uploadedFileKind === 'csv' && previewResult?.csvMeta && previewResult.csvMeta.headers.length > 0 && (
            <div className="p-4 rounded-2xl bg-[#050D20]/80 border border-white/10 space-y-3">
              <div className="text-xs font-bold text-white">
                Mapeamento de colunas CSV detectado (ajuste se necessário)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {
                    label: 'Coluna @Usuário',
                    key: 'handleColIdx' as const,
                    value: previewResult.csvMeta.handleColIdx,
                    allowNone: false,
                  },
                  {
                    label: 'Coluna Nome',
                    key: 'nameColIdx' as const,
                    value: previewResult.csvMeta.nameColIdx,
                    allowNone: true,
                  },
                  {
                    label: 'Coluna Comentário',
                    key: 'textColIdx' as const,
                    value: previewResult.csvMeta.textColIdx,
                    allowNone: true,
                  },
                  {
                    label: 'Coluna Curtidas',
                    key: 'likesColIdx' as const,
                    value: previewResult.csvMeta.likesColIdx,
                    allowNone: true,
                  },
                ].map((col) => (
                  <label key={col.key} className="space-y-1 text-xs">
                    <span className="block text-gio-text-secondary font-medium">{col.label}</span>
                    <select
                      value={col.value}
                      onChange={(e) =>
                        handleCsvColumnChange({ [col.key]: Number.parseInt(e.target.value, 10) })
                      }
                      className="w-full min-h-[40px] px-3 rounded-xl bg-[#0B1730] border border-[#3875E0]/40 text-white text-xs focus:border-[#00D2FF] focus:outline-none"
                    >
                      {col.allowNone && <option value={-1}>Não usar</option>}
                      {previewResult.csvMeta!.headers.map((h, idx) => (
                        <option key={idx} value={idx}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {fileError && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-xs text-rose-100 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{fileError}</span>
        </div>
      )}

      {/* Pre-Confirmation Review Section */}
      {previewResult && (
        <div className="pt-4 border-t border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#35D07F] shrink-0" aria-hidden="true" />
                Prévia antes de confirmar
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-gio-text-secondary tabular-nums">
                <span>
                  <strong className="text-white">{draftComments.length}</strong> comentários
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-[#7CA0FF]">{previewStats.uniqueParticipants}</strong> participantes únicos
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-amber-300">{duplicateRemovedCount}</strong> duplicações removidas
                </span>
                {previewStats.emptyTextCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong className="text-amber-200">{previewStats.emptyTextCount}</strong> sem texto
                    </span>
                  </>
                )}
                {previewResult.skippedLines.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong className="text-rose-300">{previewResult.skippedLines.length}</strong> linhas inválidas ignoradas
                    </span>
                  </>
                )}
              </div>
              <div className="text-[11px] text-gio-text-muted">
                Origem registrada: <strong className="text-white/90">{getDraftOriginLabel(draftOrigin)}</strong>
                {hasUnconfirmedChanges && (
                  <span className="ml-2 text-amber-300 font-semibold">
                    · Alterações pendentes — clique em Atualizar lista de participantes
                  </span>
                )}
              </div>
            </div>

            <Button
              variant="success"
              size="md"
              disabled={draftComments.length === 0}
              onClick={handleConfirm}
              leftIcon={<Check className="w-4 h-4" />}
              className="shrink-0"
            >
              {hasConfirmedComments ? 'Atualizar lista de participantes' : 'Confirmar e ir para participantes'}
            </Button>
          </div>

          {draftComments.length > 0 ? (
            <div className="max-h-[340px] overflow-y-auto space-y-2 pr-1">
              {draftComments.slice(0, 120).map((item) => {
                const isEditing = editingId === item.id;
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-[#050D20]/85 border border-white/10 flex flex-col gap-2"
                  >
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={editHandle}
                            onChange={(e) => setEditHandle(e.target.value)}
                            placeholder="@usuario"
                            aria-label="Editar @usuário"
                            className="min-h-[40px] px-3 rounded-xl bg-[#0B1730] border border-[#3875E0]/50 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={editDisplayName}
                            onChange={(e) => setEditDisplayName(e.target.value)}
                            placeholder="Nome de exibição"
                            aria-label="Editar nome"
                            className="min-h-[40px] px-3 rounded-xl bg-[#0B1730] border border-[#3875E0]/50 text-xs text-white"
                          />
                          <input
                            type="number"
                            min={0}
                            value={editLikes}
                            onChange={(e) => setEditLikes(e.target.value)}
                            placeholder="Curtidas (opcional)"
                            aria-label="Editar curtidas"
                            className="min-h-[40px] px-3 rounded-xl bg-[#0B1730] border border-[#3875E0]/50 text-xs text-white"
                          />
                        </div>
                        <input
                          type="text"
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          placeholder="Texto do comentário"
                          aria-label="Editar texto do comentário"
                          className="w-full min-h-[40px] px-3 rounded-xl bg-[#0B1730] border border-[#3875E0]/50 text-xs text-white"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => setEditingId(null)} leftIcon={<X className="w-3.5 h-3.5" />}>
                            Cancelar
                          </Button>
                          <Button variant="success" size="sm" onClick={() => saveEdit(item.id)} leftIcon={<Check className="w-3.5 h-3.5" />}>
                            Salvar
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                            <span className="font-bold text-white">{item.handle}</span>
                            {item.displayName && item.displayName !== item.handle.replace(/^@/, '') && (
                              <span className="text-gio-text-secondary">{item.displayName}</span>
                            )}
                            {typeof item.likesCount === 'number' && (
                              <span className="text-gio-text-muted tabular-nums">
                                · {item.likesCount.toLocaleString('pt-BR')} curtidas
                              </span>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-gio-text-secondary break-words">
                            {item.text || <span className="italic text-gio-text-muted">(sem texto)</span>}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            aria-label={`Editar comentário de ${item.handle}`}
                            className="min-w-[36px] min-h-[36px] rounded-xl hover:bg-white/10 text-gio-text-secondary hover:text-white inline-flex items-center justify-center cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeDraftItem(item.id)}
                            aria-label={`Remover comentário de ${item.handle}`}
                            className="min-w-[36px] min-h-[36px] rounded-xl hover:bg-rose-500/20 text-gio-text-secondary hover:text-rose-300 inline-flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {draftComments.length > 120 && (
                <p className="text-xs text-center text-gio-text-muted py-2">
                  Exibindo os primeiros 120 de {draftComments.length.toLocaleString('pt-BR')} comentários. Todos serão incluídos ao confirmar.
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-amber-300">
              Nenhum comentário válido foi identificado. Revise o formato do texto ou o mapeamento de colunas.
            </p>
          )}
        </div>
      )}
    </Card>
  );
};
