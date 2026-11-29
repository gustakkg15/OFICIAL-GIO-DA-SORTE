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
  Terminal,
  Copy,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Button, Card } from '../ui';
import {
  parseManualCommentsCsv,
  parseManualCommentsJson,
  parseManualCommentsText,
  validateManualImportFile,
  normalizeHandle,
  deduplicateComments,
  makeCommentDedupeKey,
  type ManualImportParseResult,
  type CsvColumnMappingOverride,
} from '../../utils/commentRaffle/manualImportParser';
import {
  TIKTOK_DEMO_COMMENTS_TEXT,
  TIKTOK_QUICK_CAPTURE_SCRIPT,
} from '../../utils/commentRaffle/tiktokHelper';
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

type ImportMode = 'tiktok_capture' | 'paste' | 'file';

function getDraftOriginLabel(
  origin: Extract<DataOrigin, 'manual_paste' | 'manual_csv' | 'manual_txt'>,
  fileKind: 'csv' | 'txt' | 'json' | null
): string {
  if (origin === 'manual_csv') return 'Importação Manual — Arquivo CSV';
  if (origin === 'manual_txt') {
    return fileKind === 'json'
      ? 'Importação Manual — Arquivo JSON (TikTok/Export)'
      : 'Importação Manual — Arquivo TXT';
  }
  return 'Importação Manual — Comentários do Vídeo';
}

export const ManualImportPanel: React.FC<ManualImportPanelProps> = ({
  platform,
  postId,
  sourceUrl,
  onConfirmImport,
  hasConfirmedComments,
}) => {
  const [mode, setMode] = useState<ImportMode>(platform === 'tiktok' ? 'tiktok_capture' : 'paste');
  const [pasteText, setPasteText] = useState('');
  const [removeDuplicates, setRemoveDuplicates] = useState(true);
  const [rawFileContent, setRawFileContent] = useState('');
  const [uploadedFileKind, setUploadedFileKind] = useState<'csv' | 'txt' | 'json' | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [csvMapping, setCsvMapping] = useState<CsvColumnMappingOverride>({});
  const [copiedScript, setCopiedScript] = useState(false);
  const [showScriptCode, setShowScriptCode] = useState(false);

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
    setMode(platform === 'tiktok' ? 'tiktok_capture' : 'paste');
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

  // Parse pasted text (both in 'paste' and 'tiktok_capture' modes) into base working list
  useEffect(() => {
    if (mode !== 'paste' && mode !== 'tiktok_capture') return;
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

  // Parse uploaded CSV/TXT/JSON file into base working list whenever file or CSV column mapping changes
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
    } else if (uploadedFileKind === 'json') {
      const parsed = parseManualCommentsJson(rawFileContent, {
        platform,
        postId,
        removeExactDuplicates: false,
      });
      setPreviewResult(parsed);
      setWorkingComments(parsed.comments);
      setDraftOrigin('manual_txt');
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

  const handleCopyCaptureScript = async () => {
    setFileError(null);
    try {
      await navigator.clipboard.writeText(TIKTOK_QUICK_CAPTURE_SCRIPT);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 2600);
    } catch {
      setShowScriptCode(true);
      setFileError('Copie o código exibido abaixo manualmente e cole no Console do navegador na aba do vídeo do TikTok.');
    }
  };

  const handlePasteFromClipboard = async () => {
    setFileError(null);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
        const text = await navigator.clipboard.readText();
        if (!text.trim()) {
          setFileError('Sua área de transferência está vazia. Copie os comentários do vídeo primeiro.');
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

  const handleLoadTikTokExampleComments = () => {
    setFileError(null);
    setPasteText(TIKTOK_DEMO_COMMENTS_TEXT);
  };

  const handleFileSelected = async (file: File | undefined) => {
    setFileError(null);
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const detectedKind: 'csv' | 'txt' | 'json' | null = lowerName.endsWith('.csv')
      ? 'csv'
      : lowerName.endsWith('.txt')
      ? 'txt'
      : lowerName.endsWith('.json')
      ? 'json'
      : null;

    if (!detectedKind) {
      setFileError('Formato não suportado. Envie um arquivo .CSV, .TXT ou .JSON.');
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
    if (nextMode === 'file') {
      setUploadedFileName('');
      setUploadedFileKind(null);
      setRawFileContent('');
      setPreviewResult(null);
      setWorkingComments([]);
    }
    setEditingId(null);
  };

  const importTabs =
    platform === 'tiktok'
      ? [
          { id: 'tiktok_capture' as const, label: 'Coletor Rápido TikTok', icon: Terminal },
          { id: 'paste' as const, label: 'Colar comentários', icon: ClipboardPaste },
          { id: 'file' as const, label: 'CSV, TXT ou JSON', icon: Upload },
        ]
      : [
          { id: 'paste' as const, label: 'Colar comentários copiados', icon: ClipboardPaste },
          { id: 'file' as const, label: 'Enviar CSV, TXT ou JSON', icon: Upload },
        ];

  return (
    <Card padding="md" className="space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <h2 className="font-display font-bold text-lg sm:text-xl text-white">
            2. Importar comentários {platform === 'tiktok' ? 'do vídeo TikTok (Sem Homologação)' : 'da publicação'}
          </h2>
          <p className="text-xs sm:text-sm text-gio-text-secondary">
            {platform === 'tiktok'
              ? 'Capture direto da aba do vídeo no navegador, cole comentários copiados ou envie um arquivo CSV/TXT/JSON — 100% gratuito e sem aprovação de API.'
              : 'Escolha como trazer os comentários da publicação do Instagram.'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Método de importação de comentários"
          className="inline-flex items-center p-1 rounded-2xl bg-[#050D20]/90 border border-white/10 self-start max-w-full overflow-x-auto"
        >
          {importTabs.map((tab) => {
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

      {/* Option A (TikTok): Zero-Homologation Quick-Capture Helper */}
      {mode === 'tiktok_capture' && platform === 'tiktok' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#08193A] via-[#07132B] to-[#050D20] border border-[#00D2FF]/35 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-sm font-bold text-white flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-[#00D2FF] shrink-0" aria-hidden="true" />
                  <span>Coletor Rápido TikTok — Zero Homologação & 100% Local</span>
                </div>
                <p className="text-xs text-gio-text-secondary leading-relaxed">
                  Lê apenas os comentários já visíveis na sua aba do TikTok Web e formata tudo em{' '}
                  <span className="font-mono text-white">@usuario | comentário | curtidas</span>. Não usa senha, não faz login e não envia dados para servidores externos.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLoadTikTokExampleComments}
                leftIcon={<Sparkles className="w-3.5 h-3.5 text-[#FCD34D]" />}
                className="self-start sm:self-center shrink-0"
              >
                Carregar exemplo TikTok
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#050D20]/85 border border-white/10 space-y-2">
                <div className="font-bold text-[#00D2FF]">Passo 1 · Abra o vídeo</div>
                <p className="text-gio-text-secondary">
                  Abra o vídeo no TikTok Web e role a barra de comentários até carregar os participantes desejados.
                </p>
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[36px] px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 font-semibold text-white inline-flex items-center gap-1.5 gio-transition"
                >
                  <span>Abrir vídeo no TikTok</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              <div className="p-3 rounded-xl bg-[#050D20]/85 border border-white/10 space-y-2">
                <div className="font-bold text-[#00D2FF]">Passo 2 · Copie e rode no Console</div>
                <p className="text-gio-text-secondary">
                  Na aba do TikTok, pressione <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white font-mono">F12</kbd> → aba <strong>Console</strong>, cole o coletor e pressione Enter.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleCopyCaptureScript}
                    leftIcon={copiedScript ? <Check className="w-3.5 h-3.5 text-[#35D07F]" /> : <Copy className="w-3.5 h-3.5" />}
                  >
                    {copiedScript ? 'Coletor copiado!' : 'Copiar Coletor Rápido'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setShowScriptCode((v) => !v)}
                    className="text-[11px] text-[#7CA0FF] hover:text-[#00D2FF] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{showScriptCode ? 'Ocultar código' : 'Ver código'}</span>
                    {showScriptCode ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#050D20]/85 border border-white/10 space-y-2">
                <div className="font-bold text-[#35D07F]">Passo 3 · Cole aqui e sorteie</div>
                <p className="text-gio-text-secondary">
                  O coletor copia os comentários para sua área de transferência. Volte aqui e clique para colar!
                </p>
                <Button
                  variant="success"
                  size="sm"
                  onClick={handlePasteFromClipboard}
                  leftIcon={<ClipboardPaste className="w-3.5 h-3.5" />}
                >
                  Colar comentários capturados
                </Button>
              </div>
            </div>

            {showScriptCode && (
              <pre className="p-3 rounded-xl bg-[#030814] border border-white/10 text-[11px] text-[#9FB3D1] font-mono overflow-x-auto max-h-44 leading-relaxed">
                {TIKTOK_QUICK_CAPTURE_SCRIPT}
              </pre>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tiktok-captured-comments" className="block text-xs font-semibold text-gio-text-secondary">
              Área de colagem dos comentários capturados do TikTok
            </label>
            <textarea
              id="tiktok-captured-comments"
              rows={5}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={
                'Cole aqui o resultado do Coletor Rápido ou copie e cole direto da página do vídeo do TikTok...\nEx.: @ana.carolina | Eu quero ganhar! @amigo #sorteio | 24 curtidas'
              }
              className="w-full p-4 rounded-2xl bg-[#050D20]/90 border border-[#3875E0]/35 focus:border-[#00D2FF] focus:outline-none text-xs sm:text-sm text-white placeholder:text-gio-text-muted font-mono leading-relaxed resize-y"
            />
            {pasteText.trim() && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setPasteText('')}
                  className="text-xs text-rose-300 hover:text-rose-200 underline cursor-pointer"
                >
                  Limpar texto
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Option B: Paste Comments (direct copy-paste from TikTok/Instagram or structured text) */}
      {mode === 'paste' && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-[#050D20]/80 border border-[#3875E0]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5 text-gio-text-secondary">
              <div className="font-bold text-white">
                Passo a passo rápido ({platform === 'tiktok' ? 'TikTok' : 'Instagram'}):
              </div>
              <p>
                1. Abra a publicação · 2. Selecione e copie os comentários (Ctrl+C) · 3. Cole abaixo. Limpamos automaticamente datas, selos “Verificado”, “Criador”, botões “Responder” e duplicados.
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
                'Cole direto da página do TikTok/Instagram ou digite:\n@ana.silva: Quero muito ganhar! @joao @maria\n@lucas.play - Participando do sorteio!\n@beatriz.costa | Eu quero #giodasorte | 24 curtidas'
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
            <div className="flex items-center gap-3">
              {platform === 'tiktok' && (
                <button
                  type="button"
                  onClick={handleLoadTikTokExampleComments}
                  className="text-[#00D2FF] hover:text-white underline cursor-pointer"
                >
                  Usar exemplo TikTok
                </button>
              )}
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
        </div>
      )}

      {/* Option C: Unified File Upload (CSV, TXT or JSON) */}
      {mode === 'file' && (
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt,.json,text/csv,text/plain,application/json"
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
                  : 'Selecionar arquivo .CSV, .TXT ou .JSON'}
              </div>
              <p className="text-xs text-gio-text-secondary max-w-lg">
                Compatível com planilhas <strong className="text-white">.CSV</strong> (incluindo colunas{' '}
                <span className="font-mono">unique_id</span> / <span className="font-mono">digg_count</span>),{' '}
                <strong className="text-white">.JSON</strong> de exportadores gratuitos do TikTok e arquivos{' '}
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
                Origem registrada: <strong className="text-white/90">{getDraftOriginLabel(draftOrigin, uploadedFileKind)}</strong>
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
              Nenhum comentário válido foi identificado. Revise o formato do texto ou o arquivo enviado.
            </p>
          )}
        </div>
      )}
    </Card>
  );
};
