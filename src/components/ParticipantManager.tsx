import React, { useState, useRef, useMemo, useEffect, lazy, Suspense } from 'react';
import {
  UserPlus,
  FileSpreadsheet,
  FileUp,
  Trash2,
  Coins,
  Search,
  ArrowUpDown,
  AlertTriangle,
  Upload,
  FlaskConical,
  Download,
  CheckCircle2,
  ChevronDown,
  X,
} from 'lucide-react';
import { Participant, RaffleSettings, ComputedRaffle, Winner } from '../types';
import {
  parseRawTextList,
  generateSampleCsvContent,
  INITIAL_SAMPLE_PARTICIPANTS,
} from '../utils/raffle';
import {
  parseParticipantCsv,
  validateCsvFile,
  type CsvImportResult,
} from '../utils/csvImport';
import { validateTextUploadContent } from '../utils/security';
import { playCoinChime } from '../utils/audio';
import { useLanguage } from '../i18n/LanguageContext';
import { useGuardedAction } from '../utils/clipboardFeedback';
import { getStage3Feedback } from '../utils/feedbackI18n';
import {
  DEFAULT_PARTICIPANT_BATCH_SIZE,
  formatTicketRanges,
  sliceProgressiveList,
} from '../utils/progressiveList';
import { Alert, Badge, Button, Card } from './ui';
import { CollapsibleSection, IconSwap, useToast } from './ui/motion';

const ParticipantImportModal = lazy(() =>
  import('./ParticipantImportModal').then((m) => ({ default: m.ParticipantImportModal }))
);
const TestParticipantGeneratorModal = lazy(() =>
  import('./TestParticipantGeneratorModal').then((m) => ({ default: m.TestParticipantGeneratorModal }))
);

interface ParticipantManagerProps {
  participants: Participant[];
  computed: ComputedRaffle;
  settings: RaffleSettings;
  winners: Winner[];
  onAddParticipant: (name: string, coins: number) => void;
  onUpdateCoins: (id: string, coins: number) => void;
  onRemoveParticipant: (id: string) => void;
  onClearAll: () => void;
  onBulkAdd: (list: { name: string; coins: number }[], replace: boolean) => void;
  onSetParticipants?: (list: Participant[]) => void;
}

export const ParticipantManager: React.FC<ParticipantManagerProps> = React.memo(({
  participants,
  computed,
  settings,
  winners,
  onAddParticipant,
  onUpdateCoins,
  onRemoveParticipant,
  onClearAll,
  onBulkAdd,
  onSetParticipants,
}) => {
  const { locale } = useLanguage();
  const fb = getStage3Feedback(locale);
  const toast = useToast();
  const { runGuarded, isBusy } = useGuardedAction(300);

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isTestGeneratorOpen, setIsTestGeneratorOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [coinsInput, setCoinsInput] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'success' | 'warn' | 'error' } | null>(null);
  const [justAddedSingle, setJustAddedSingle] = useState(false);
  const [justDownloadedSample, setJustDownloadedSample] = useState(false);
  const [expandedParticipantIds, setExpandedParticipantIds] = useState<Record<string, boolean>>({});
  const [visibleCount, setVisibleCount] = useState<number>(DEFAULT_PARTICIPANT_BATCH_SIZE);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => clearTimeout(id));
    };
  }, []);

  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const [isCsvImportOpen, setIsCsvImportOpen] = useState(false);
  const [replaceOnImport, setReplaceOnImport] = useState(false);
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [csvRawText, setCsvRawText] = useState<string | null>(null);
  const [csvHasHeader, setCsvHasHeader] = useState<boolean | undefined>(undefined);
  const [csvNameColIdx, setCsvNameColIdx] = useState<number | undefined>(undefined);
  const [csvCoinsColIdx, setCsvCoinsColIdx] = useState<number | undefined>(undefined);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [isCsvDragOver, setIsCsvDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [filterQuery, setFilterQuery] = useState('');
  const [sortBy, setSortBy] = useState<'coins-desc' | 'name-asc' | 'tickets-desc' | 'recent'>('tickets-desc');

  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  // Reset progressive list window cleanly when search or sort changes
  useEffect(() => {
    setVisibleCount(DEFAULT_PARTICIPANT_BATCH_SIZE);
  }, [filterQuery, sortBy]);

  const wonIds = useMemo(() => new Set(winners.map((w) => w.participantId)), [winners]);

  const totalAccumulatedCoins = useMemo(
    () => participants.reduce((acc, p) => acc + p.coins, 0),
    [participants]
  );

  const isUsingSampleData = useMemo(() => {
    if (participants.length !== INITIAL_SAMPLE_PARTICIPANTS.length) return false;
    const sampleIds = new Set(INITIAL_SAMPLE_PARTICIPANTS.map((s) => `${s.id}:${s.name}`));
    return participants.every((p) => sampleIds.has(`${p.id}:${p.name}`));
  }, [participants]);

  const showFeedback = (text: string, type: 'success' | 'warn' | 'error' = 'success') => {
    setFeedbackMsg({ text, type });
    if (type === 'error') {
      toast.error(text);
    } else if (type === 'warn') {
      toast.warning(text);
    } else {
      toast.success(text);
    }
    const timer = setTimeout(() => setFeedbackMsg(null), 4000);
    timersRef.current.push(timer);
  };

  const toggleParticipantDetails = (participantId: string) => {
    setExpandedParticipantIds((prev) => ({
      ...prev,
      [participantId]: !prev[participantId],
    }));
  };

  const csvResult: CsvImportResult | null = useMemo(() => {
    if (csvRawText === null) return null;
    return parseParticipantCsv(csvRawText, {
      hasHeader: csvHasHeader,
      nameColIdx: csvNameColIdx,
      coinsColIdx: csvCoinsColIdx,
    });
  }, [csvRawText, csvHasHeader, csvNameColIdx, csvCoinsColIdx]);

  const resetCsvImportState = () => {
    setCsvFileName(null);
    setCsvRawText(null);
    setCsvHasHeader(undefined);
    setCsvNameColIdx(undefined);
    setCsvCoinsColIdx(undefined);
    setCsvError(null);
    setIsCsvDragOver(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    const parsedCoins = parseInt(coinsInput, 10);

    if (!cleanName) {
      showFeedback('Por favor, informe o nome do participante.', 'warn');
      return;
    }
    if (isNaN(parsedCoins) || parsedCoins < 0) {
      showFeedback('Informe uma quantidade válida de moedas.', 'warn');
      return;
    }

    await runGuarded('add-single', () => {
      onAddParticipant(cleanName, parsedCoins);
      playCoinChime();
      setJustAddedSingle(true);
      const timer = setTimeout(() => setJustAddedSingle(false), 1400);
      timersRef.current.push(timer);
      showFeedback(fb.participantAdded(cleanName, parsedCoins));
      setNameInput('');
      setCoinsInput('');
    });
  };

  const handleBulkSubmit = async () => {
    if (!bulkText.trim()) {
      showFeedback('Cole os dados no campo de texto.', 'warn');
      return;
    }

    const parsed = parseRawTextList(bulkText);
    if (parsed.length === 0) {
      showFeedback('Nenhum formato válido encontrado. Use: Nome 200 (uma linha por pessoa).', 'error');
      return;
    }

    await runGuarded('add-bulk', () => {
      onBulkAdd(parsed, false);
      playCoinChime();
      showFeedback(fb.participantsBulkAdded(parsed.length));
      setBulkText('');
      setIsBulkOpen(false);
    });
  };

  const handleCsvFileSelected = async (file: File) => {
    setCsvError(null);
    const validation = validateCsvFile(file);
    if (!validation.ok) {
      setCsvError(validation.error);
      setCsvFileName(null);
      setCsvRawText(null);
      return;
    }

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const contentCheck = validateTextUploadContent(bytes);
      if (!contentCheck.ok) {
        setCsvError(contentCheck.error);
        setCsvFileName(null);
        setCsvRawText(null);
        return;
      }
      const text = new TextDecoder('utf-8').decode(bytes);
      const initialParse = parseParticipantCsv(text);
      if (initialParse.columnCount === 0) {
        setCsvError('O arquivo CSV não possui linhas de dados válidas.');
        setCsvFileName(null);
        setCsvRawText(null);
        return;
      }

      setCsvFileName(file.name);
      setCsvRawText(text);
      setCsvHasHeader(initialParse.hasHeader);
      setCsvNameColIdx(initialParse.nameColIdx);
      setCsvCoinsColIdx(initialParse.coinsColIdx);
    } catch {
      setCsvError('Erro ao ler o arquivo CSV. Verifique a codificação UTF-8 e tente novamente.');
      setCsvFileName(null);
      setCsvRawText(null);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await handleCsvFileSelected(file);
  };

  const handleCsvDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsCsvDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await handleCsvFileSelected(file);
    }
  };

  const handleConfirmCsvImport = async () => {
    if (!csvResult || csvResult.participants.length === 0) {
      setCsvError('Nenhum participante válido encontrado para importar.');
      toast.warning('Nenhum participante válido encontrado para importar.');
      return;
    }
    if (csvResult.nameColIdx === csvResult.coinsColIdx) {
      setCsvError('Selecione colunas diferentes para Nome e Moedas.');
      toast.warning('Selecione colunas diferentes para Nome e Moedas.');
      return;
    }

    const importedCount = csvResult.participants.length;
    const skippedCount = csvResult.skippedRows.length;
    await runGuarded('confirm-csv-import', () => {
      onBulkAdd(csvResult.participants, replaceOnImport);
      playCoinChime();
      showFeedback(
        skippedCount > 0
          ? `${importedCount} participantes importados do CSV (${skippedCount} linha${skippedCount === 1 ? '' : 's'} ignorada${skippedCount === 1 ? '' : 's'}).`
          : `${importedCount} participante${importedCount === 1 ? '' : 's'} importado${importedCount === 1 ? '' : 's'} do CSV com sucesso!`
      );
      resetCsvImportState();
      setIsCsvImportOpen(false);
    });
  };

  const handleDownloadSampleCsv = async () => {
    await runGuarded('download-sample-csv', () => {
      try {
        const content = generateSampleCsvContent();
        const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'modelo_participantes_gio_da_sorte.csv';
        a.click();
        URL.revokeObjectURL(url);
        setJustDownloadedSample(true);
        const timer = setTimeout(() => setJustDownloadedSample(false), 1800);
        timersRef.current.push(timer);
        toast.success(fb.csvSampleDownloaded);
      } catch {
        toast.error(fb.exportError);
      }
    });
  };

  const filteredAllocations = useMemo(() => {
    const query = filterQuery.toLowerCase();
    const list = query
      ? computed.allocations.filter((a) => a.participant.name.toLowerCase().includes(query))
      : [...computed.allocations];

    list.sort((a, b) => {
      if (sortBy === 'coins-desc') return b.participant.coins - a.participant.coins;
      if (sortBy === 'tickets-desc') return b.assignedTickets - a.assignedTickets;
      if (sortBy === 'name-asc') return a.participant.name.localeCompare(b.participant.name);
      return b.participant.addedAt - a.participant.addedAt;
    });

    return list;
  }, [computed.allocations, filterQuery, sortBy]);

  const progressiveSlice = useMemo(
    () => sliceProgressiveList(filteredAllocations, visibleCount, DEFAULT_PARTICIPANT_BATCH_SIZE),
    [filteredAllocations, visibleCount]
  );

  const isCapacityExceeded = computed.usedCount >= settings.total;

  return (
    <div className="space-y-6">
      {/* Add Participant Card */}
      <Card variant="default" padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#00A9FF]" aria-hidden="true" />
            <h2 className="font-display font-bold text-base sm:text-lg text-gio-text-primary">
              Adicionar Participante
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsImportModalOpen(false);
                setIsTestGeneratorOpen(true);
              }}
              className="min-h-[44px] text-xs font-medium px-3 py-2 rounded-lg bg-gio-bg-deep border border-white/[0.1] text-gio-text-secondary hover:text-gio-text-primary hover:border-white/[0.18] gio-transition inline-flex items-center gap-1.5 whitespace-nowrap active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
              title="Gerar participantes fictícios para testar o sorteio"
            >
              <FlaskConical className="w-3.5 h-3.5 shrink-0 text-[#8B7CFF]" aria-hidden="true" />
              <span>Teste</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsBulkOpen((prev) => !prev);
                setIsCsvImportOpen(false);
              }}
              aria-expanded={isBulkOpen}
              aria-controls="participant-bulk-panel"
              className={`min-h-[44px] text-xs font-medium px-3 py-2 rounded-lg border gio-transition whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] ${
                isBulkOpen
                  ? 'bg-[#0866F5] border-[#00A9FF]/60 text-white font-semibold'
                  : 'bg-gio-bg-deep border-white/[0.1] text-gio-text-secondary hover:text-gio-text-primary hover:border-white/[0.18]'
              }`}
            >
              {isBulkOpen ? 'Fechar Lista' : 'Colar Lista'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsCsvImportOpen((prev) => !prev);
                setIsBulkOpen(false);
              }}
              aria-expanded={isCsvImportOpen}
              aria-controls="participant-csv-panel"
              className={`min-h-[44px] text-xs font-medium px-3 py-2 rounded-lg border gio-transition inline-flex items-center gap-1.5 whitespace-nowrap active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] ${
                isCsvImportOpen
                  ? 'bg-[#20C997] border-[#20C997]/70 text-[#050D20] font-bold'
                  : 'bg-gio-bg-deep border-white/[0.1] text-gio-text-secondary hover:text-gio-text-primary hover:border-white/[0.18]'
              }`}
              title="Enviar arquivo .CSV com colunas de nome e moedas"
            >
              <FileUp
                className={`w-3.5 h-3.5 shrink-0 ${isCsvImportOpen ? 'text-[#050D20]' : 'text-[#20C997]'}`}
                aria-hidden="true"
              />
              <span>{isCsvImportOpen ? 'Fechar CSV' : 'CSV'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsTestGeneratorOpen(false);
                setIsImportModalOpen(true);
              }}
              title="Importar arquivo .xlsx, .csv, .txt ou .json"
              className="min-h-[44px] text-xs font-medium px-3 py-2 rounded-lg bg-gio-surface-elevated border border-white/[0.12] text-gio-text-primary hover:bg-gio-surface-interactive gio-transition inline-flex items-center gap-1.5 whitespace-nowrap active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-[#00A9FF]" aria-hidden="true" />
              <span>Importar Arquivo</span>
            </button>
          </div>
        </div>

        {/* Single participant form (5 / 4 / 3 column distribution for clean tablet & desktop fit) */}
        <form onSubmit={handleSingleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-5">
              <label
                htmlFor="participant-name-input"
                className="block text-xs text-gio-text-secondary mb-1 font-semibold"
              >
                Nome da pessoa
              </label>
              <input
                id="participant-name-input"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Ex.: Mariana Silva"
                className="w-full min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-[var(--gio-radius-md)] px-3.5 py-2.5 text-sm text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-gio-primary gio-transition"
              />
            </div>
            <div className="sm:col-span-4">
              <label
                htmlFor="participant-coins-input"
                className="block text-xs text-gio-text-secondary mb-1 font-semibold whitespace-nowrap"
              >
                Moedas acumuladas
              </label>
              <div className="relative">
                <input
                  id="participant-coins-input"
                  type="number"
                  min="0"
                  step="1"
                  value={coinsInput}
                  onChange={(e) => setCoinsInput(e.target.value)}
                  placeholder="Ex.: 300"
                  className="w-full min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-[var(--gio-radius-md)] pl-3.5 pr-9 py-2.5 text-sm text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-gio-primary tabular-nums gio-transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <Coins className="w-4 h-4 text-[#7CA0FF] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
            <div className="sm:col-span-3 flex items-end">
              <Button
                type="submit"
                variant={justAddedSingle ? 'success' : 'primary'}
                fullWidth
                disabled={isBusy('add-single')}
                leftIcon={
                  <IconSwap iconKey={justAddedSingle ? 'added' : 'add'}>
                    {justAddedSingle ? (
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <UserPlus className="w-4 h-4" aria-hidden="true" />
                    )}
                  </IconSwap>
                }
              >
                {justAddedSingle ? 'Adicionado!' : 'Adicionar'}
              </Button>
            </div>
          </div>
        </form>

        {/* Bulk Paste Smooth Collapsible Panel */}
        <CollapsibleSection
          id="participant-bulk-panel"
          isOpen={isBulkOpen}
          ariaLabel="Colar Lista de Participantes"
        >
          <div className="pt-3 border-t border-gio-border space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs text-gio-text-secondary">
              <label htmlFor="participant-bulk-textarea" className="font-semibold text-gio-text-primary">
                Colar Lista de Participantes
              </label>
              <span className="text-gio-text-muted">Formato: Nome 200 (um por linha)</span>
            </div>
            <textarea
              id="participant-bulk-textarea"
              rows={4}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder="Ana 250&#10;Bruno, 100&#10;Carla; 340&#10;Diego 500"
              className="w-full bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-[var(--gio-radius-md)] p-3 text-xs sm:text-sm text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-gio-primary font-mono gio-transition"
            />
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkText('')}
                className="min-h-[44px] px-3 py-2 text-xs text-gio-text-secondary hover:text-gio-text-primary gio-transition cursor-pointer"
              >
                Limpar
              </button>
              <button
                type="button"
                disabled={isBusy('add-bulk')}
                onClick={handleBulkSubmit}
                className="min-h-[44px] px-4 py-2 bg-gio-primary hover:bg-gio-primary-hover disabled:opacity-50 text-white font-bold text-xs rounded-[var(--gio-radius-sm)] gio-transition cursor-pointer"
              >
                Processar e Adicionar
              </button>
            </div>
          </div>
        </CollapsibleSection>

        {/* Dedicated CSV Import Smooth Collapsible Panel */}
        <CollapsibleSection
          id="participant-csv-panel"
          isOpen={isCsvImportOpen}
          ariaLabel="Importar Participantes via CSV"
        >
          <div className="pt-4 border-t border-gio-border space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-gio-text-primary flex items-center gap-1.5">
                  <FileUp className="w-4 h-4 text-[#35D07F]" />
                  <span>Importar Participantes via CSV</span>
                </h3>
                <p className="text-xs text-gio-text-secondary mt-0.5">
                  Envie um arquivo <span className="font-mono text-gio-text-primary">.csv</span> com colunas de{' '}
                  <span className="font-semibold text-gio-text-primary">nome</span> e{' '}
                  <span className="font-semibold text-gio-text-primary">moedas</span> (suporta vírgula, ponto e vírgula ou tabulação).
                </p>
              </div>
              <button
                type="button"
                disabled={isBusy('download-sample-csv')}
                onClick={handleDownloadSampleCsv}
                className="min-h-[44px] px-3.5 py-2 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep border border-gio-border hover:border-[#00A9FF]/50 text-xs font-semibold text-[#00A9FF] hover:text-white flex items-center gap-1.5 gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
              >
                <IconSwap iconKey={justDownloadedSample ? 'downloaded' : 'download'}>
                  {justDownloadedSample ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#20C997]" aria-hidden="true" />
                  ) : (
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </IconSwap>
                <span>Baixar modelo .CSV</span>
              </button>
            </div>

            {csvError && (
              <div
                role="alert"
                className="p-2.5 rounded-[var(--gio-radius-md)] bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-medium flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{csvError}</span>
              </div>
            )}

            <div
              role="button"
              tabIndex={0}
              aria-label="Selecionar ou arrastar arquivo CSV de participantes"
              onDragOver={(e) => {
                e.preventDefault();
                setIsCsvDragOver(true);
              }}
              onDragLeave={() => setIsCsvDragOver(false)}
              onDrop={handleCsvDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`p-5 border-2 border-dashed rounded-[var(--gio-radius-lg)] text-center space-y-2 gio-transition cursor-pointer ${
                isCsvDragOver
                  ? 'border-[#35D07F] bg-[#018D3E]/15'
                  : 'border-gio-border-strong bg-gio-bg-deep hover:border-[#7CA0FF] hover:bg-[#0131CD]/10'
              }`}
            >
              <input
                ref={fileInputRef}
                id="participant-file-upload-input"
                type="file"
                accept=".csv,text/csv"
                aria-label="Selecionar arquivo CSV de participantes"
                onChange={handleFileUpload}
                className="hidden"
              />
              <Upload className="w-6 h-6 text-[#7CA0FF] mx-auto" />
              <p className="text-xs sm:text-sm font-semibold text-gio-text-primary">
                {csvFileName
                  ? `Arquivo carregado: ${csvFileName}`
                  : 'Clique para selecionar ou arraste seu arquivo .CSV aqui'}
              </p>
              <p className="text-[11px] text-gio-text-muted">
                Exemplo: <span className="font-mono">name,coin</span> ou <span className="font-mono">Nome;Moedas</span> · Máx. 2 MB
              </p>
            </div>

            {csvResult && (
              <div className="space-y-3 p-3.5 rounded-[var(--gio-radius-lg)] bg-gio-bg-deep border border-gio-border">
                {/* Column Mapping & Header Detection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="csv-name-column-select"
                      className="block text-[11px] font-semibold text-gio-text-secondary mb-1"
                    >
                      Coluna de Nome (name / nome)
                    </label>
                    <select
                      id="csv-name-column-select"
                      value={csvResult.nameColIdx}
                      onChange={(e) => setCsvNameColIdx(Number(e.target.value))}
                      className="w-full min-h-[44px] bg-gio-surface border border-gio-border-strong rounded-[var(--gio-radius-sm)] px-3 py-2 text-xs text-gio-text-primary focus:outline-none focus:border-gio-primary cursor-pointer"
                    >
                      {csvResult.headers.map((header, idx) => (
                        <option key={idx} value={idx} className="bg-gio-surface text-gio-text-primary">
                          Coluna {idx + 1}: {header}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="csv-coins-column-select"
                      className="block text-[11px] font-semibold text-gio-text-secondary mb-1"
                    >
                      Coluna de Moedas (coin / moedas)
                    </label>
                    <select
                      id="csv-coins-column-select"
                      value={csvResult.coinsColIdx}
                      onChange={(e) => setCsvCoinsColIdx(Number(e.target.value))}
                      className="w-full min-h-[44px] bg-gio-surface border border-gio-border-strong rounded-[var(--gio-radius-sm)] px-3 py-2 text-xs text-gio-text-primary focus:outline-none focus:border-gio-primary cursor-pointer"
                    >
                      {csvResult.headers.map((header, idx) => (
                        <option key={idx} value={idx} className="bg-gio-surface text-gio-text-primary">
                          Coluna {idx + 1}: {header}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <label
                    htmlFor="csv-has-header-checkbox"
                    className="flex items-center gap-2 text-gio-text-secondary cursor-pointer select-none"
                  >
                    <input
                      id="csv-has-header-checkbox"
                      type="checkbox"
                      checked={csvResult.hasHeader}
                      onChange={(e) => setCsvHasHeader(e.target.checked)}
                      className="w-3.5 h-3.5 rounded bg-gio-surface border-gio-border accent-[var(--gio-primary)]"
                    />
                    <span>Primeira linha é cabeçalho</span>
                  </label>

                  <span className="text-[11px] text-gio-text-muted font-mono">
                    Delimitador:{' '}
                    {csvResult.delimiter === ','
                      ? 'Vírgula (,)'
                      : csvResult.delimiter === ';'
                      ? 'Ponto e vírgula (;)'
                      : 'Tabulação (TAB)'}
                  </span>
                </div>

                {csvResult.nameColIdx === csvResult.coinsColIdx && (
                  <div
                    role="alert"
                    className="p-2 rounded-[var(--gio-radius-sm)] bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-medium"
                  >
                    As colunas de Nome e Moedas precisam ser diferentes.
                  </div>
                )}

                {/* Preview KPI Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="p-2.5 rounded-[var(--gio-radius-sm)] bg-gio-surface border border-gio-border text-center">
                    <span className="block text-[10px] uppercase tracking-wider text-gio-text-muted">Válidos</span>
                    <span className="font-mono font-bold text-sm text-[#35D07F] tabular-nums">
                      {csvResult.participants.length.toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-[var(--gio-radius-sm)] bg-gio-surface border border-gio-border text-center">
                    <span className="block text-[10px] uppercase tracking-wider text-gio-text-muted">Moedas</span>
                    <span className="font-mono font-bold text-sm text-[#7CA0FF] tabular-nums">
                      {csvResult.participants
                        .reduce((sum, item) => sum + item.coins, 0)
                        .toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-[var(--gio-radius-sm)] bg-gio-surface border border-gio-border text-center">
                    <span className="block text-[10px] uppercase tracking-wider text-gio-text-muted">Bilhetes Est.</span>
                    <span className="font-mono font-bold text-sm text-gio-text-primary tabular-nums">
                      ~
                      {Math.floor(
                        csvResult.participants.reduce((sum, item) => sum + item.coins, 0) /
                          Math.max(1, settings.rate)
                      ).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-[var(--gio-radius-sm)] bg-gio-surface border border-gio-border text-center">
                    <span className="block text-[10px] uppercase tracking-wider text-gio-text-muted">Ignoradas</span>
                    <span
                      className={`font-mono font-bold text-sm tabular-nums ${
                        csvResult.skippedRows.length > 0 ? 'text-amber-300' : 'text-gio-text-secondary'
                      }`}
                    >
                      {csvResult.skippedRows.length.toLocaleString('pt-BR')}
                    </span>
                  </div>
                </div>

                {/* Skipped rows diagnostic */}
                {csvResult.skippedRows.length > 0 && (
                  <div className="p-2.5 rounded-[var(--gio-radius-sm)] bg-amber-500/10 border border-amber-500/30 space-y-1 text-[11px] text-amber-200">
                    <p className="font-semibold">
                      {csvResult.skippedRows.length} linha{csvResult.skippedRows.length === 1 ? '' : 's'} ignorada{csvResult.skippedRows.length === 1 ? '' : 's'} por dados inválidos:
                    </p>
                    <ul className="space-y-0.5 text-amber-300/90 max-h-20 overflow-y-auto">
                      {csvResult.skippedRows.slice(0, 5).map((row) => (
                        <li key={row.rowNumber} className="truncate">
                          Linha {row.rowNumber}: {row.reason}
                        </li>
                      ))}
                      {csvResult.skippedRows.length > 5 && (
                        <li>+{csvResult.skippedRows.length - 5} outras linhas ignoradas</li>
                      )}
                    </ul>
                  </div>
                )}

                {csvResult.truncated && (
                  <p className="text-[11px] text-amber-300">
                    Aviso: O arquivo excede o limite de 10.000 participantes por importação; apenas os primeiros 10.000 registros válidos serão carregados.
                  </p>
                )}

                {/* Preview Table */}
                {csvResult.participants.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-gio-text-secondary">
                      <span className="font-semibold text-gio-text-primary">
                        Prévia ({Math.min(csvResult.participants.length, 6)} de {csvResult.participants.length})
                      </span>
                      <span>Taxa atual: {settings.rate} moedas/bilhete</span>
                    </div>
                    <div className="overflow-x-auto rounded-[var(--gio-radius-sm)] border border-gio-border">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-gio-surface text-gio-text-secondary border-b border-gio-border">
                          <tr>
                            <th className="px-3 py-1.5 font-semibold">Participante</th>
                            <th className="px-3 py-1.5 font-semibold text-right">Moedas</th>
                            <th className="px-3 py-1.5 font-semibold text-right">Bilhetes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gio-border/60">
                          {csvResult.participants.slice(0, 6).map((item, idx) => (
                            <tr key={`${item.name}-${idx}`} className="bg-gio-bg-deep/60">
                              <td className="px-3 py-1.5 font-medium text-gio-text-primary truncate max-w-[200px]">
                                {item.name}
                              </td>
                              <td className="px-3 py-1.5 text-right font-mono font-bold text-[#7CA0FF] tabular-nums">
                                {item.coins.toLocaleString('pt-BR')}
                              </td>
                              <td className="px-3 py-1.5 text-right font-mono text-gio-text-secondary tabular-nums">
                                {Math.floor(item.coins / Math.max(1, settings.rate))}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Replace option & Actions */}
                <div className="pt-2 border-t border-gio-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label
                    htmlFor="participant-replace-on-import"
                    className="flex items-center gap-2 text-xs text-gio-text-secondary cursor-pointer select-none"
                  >
                    <input
                      id="participant-replace-on-import"
                      type="checkbox"
                      checked={replaceOnImport}
                      onChange={(e) => setReplaceOnImport(e.target.checked)}
                      className="w-3.5 h-3.5 rounded bg-gio-surface border-gio-border accent-[var(--gio-primary)]"
                    />
                    <span>Substituir a lista existente (apagar os atuais)</span>
                  </label>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={resetCsvImportState}
                      className="min-h-[44px] px-3 py-2 text-xs font-semibold text-gio-text-secondary hover:text-gio-text-primary flex items-center gap-1 gio-transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Limpar</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmCsvImport}
                      disabled={
                        csvResult.participants.length === 0 ||
                        csvResult.nameColIdx === csvResult.coinsColIdx
                      }
                      className="min-h-[44px] px-4 py-2 bg-[#018D3E] hover:bg-[#02A649] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs rounded-[var(--gio-radius-sm)] flex items-center gap-1.5 gio-transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        Importar {csvResult.participants.length.toLocaleString('pt-BR')} Participante
                        {csvResult.participants.length === 1 ? '' : 's'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CollapsibleSection>

        {/* Feedback Alert Bar */}
        {feedbackMsg && (
          <div
            role={feedbackMsg.type === 'error' ? 'alert' : 'status'}
            className={`text-xs p-2.5 rounded-[var(--gio-radius-md)] border flex items-center justify-between font-medium ${
              feedbackMsg.type === 'error'
                ? 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                : feedbackMsg.type === 'warn'
                ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                : 'bg-[#018D3E]/20 border-[#35D07F]/40 text-[#35D07F]'
            }`}
          >
            <span>{feedbackMsg.text}</span>
          </div>
        )}
      </Card>

      {/* Capacity & Distribution Warning */}
      {isCapacityExceeded && (
        <Alert variant="warning" title="Capacidade de bilhetes esgotada!">
          Os participantes acumularam moedas para mais bilhetes do que o total disponível ({settings.total}). Os
          últimos participantes da lista ficaram sem alguns números. Aumente a &quot;Quantidade de números&quot; em
          Configurações para contemplar todos.
        </Alert>
      )}

      {/* Sample Data Transparency Banner */}
      {isUsingSampleData && (
        <Alert variant="info" title="Lista de exemplo demonstrativa carregada">
          Os nomes exibidos abaixo (Ana Beatriz, Carlos Eduardo, Mariana Silva, Lucas Gabriel e Juliana Costa) são
          exemplos locais para demonstração. Substitua ou limpe a lista antes de realizar um sorteio real.
        </Alert>
      )}

      {/* Participants Table & List View */}
      <Card variant="default" padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gio-border">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-lg text-gio-text-primary">Participantes</h2>
              <Badge variant="active" className="tabular-nums">
                {participants.length}
              </Badge>
            </div>
            <p className="text-xs text-gio-text-secondary mt-0.5">
              <b className="text-gio-text-primary">{computed.usedCount}</b> de{' '}
              <b className="text-gio-text-primary">{settings.total}</b> bilhetes entregues (a cada{' '}
              {settings.rate} moedas = 1 bilhete)
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative w-full min-[400px]:w-auto">
              <input
                id="participant-filter-input"
                type="text"
                aria-label="Filtrar participantes pelo nome"
                placeholder="Filtrar nome..."
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                className="min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-[var(--gio-radius-sm)] pl-8 pr-2.5 py-2 text-xs text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-gio-primary gio-transition w-full min-[400px]:w-40 sm:w-44"
              />
              <Search className="w-3.5 h-3.5 text-gio-text-muted absolute left-2.5 top-3.5 pointer-events-none" />
            </div>

            <div className="w-full min-[400px]:w-auto min-h-[44px] flex items-center gap-1 bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-[var(--gio-radius-sm)] px-2.5 py-2 text-xs text-gio-text-secondary gio-transition">
              <ArrowUpDown className="w-3.5 h-3.5 text-gio-text-muted shrink-0" />
              <select
                id="participant-sort-select"
                aria-label="Ordenar lista de participantes"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="w-full min-[400px]:w-auto bg-transparent text-xs text-gio-text-primary focus:outline-none cursor-pointer font-medium"
              >
                <option value="tickets-desc" className="bg-gio-surface text-gio-text-primary">
                  Mais bilhetes
                </option>
                <option value="coins-desc" className="bg-gio-surface text-gio-text-primary">
                  Mais moedas
                </option>
                <option value="name-asc" className="bg-gio-surface text-gio-text-primary">
                  Nome (A-Z)
                </option>
                <option value="recent" className="bg-gio-surface text-gio-text-primary">
                  Adicionados recente
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Participant List */}
        {participants.length === 0 ? (
          <div className="py-12 text-center space-y-2 border border-dashed border-gio-border rounded-[var(--gio-radius-lg)] bg-gio-bg-deep/70">
            <p className="text-sm font-semibold text-gio-text-secondary">
              Nenhum participante cadastrado ainda.
            </p>
            <p className="text-xs text-gio-text-muted">
              Adicione pessoas individualmente ou importe uma planilha acima.
            </p>
          </div>
        ) : filteredAllocations.length === 0 ? (
          <div className="py-8 text-center text-xs text-gio-text-muted">
            Nenhum participante encontrado com o termo &quot;{filterQuery}&quot;.
          </div>
        ) : (
          <div className="space-y-3">
            <div
              data-participant-list="true"
              className="space-y-2.5 max-h-[520px] overflow-y-auto overscroll-contain pr-1"
            >
              {progressiveSlice.visibleItems.map((alloc) => {
                const p = alloc.participant;
                const hasWon = wonIds.has(p.id);
                const neededNext = settings.rate - alloc.remainderCoins;
                const isDetailsOpen = Boolean(expandedParticipantIds[p.id]);
                const detailPanelId = `participant-details-${p.id}`;
                const formattedRanges = isDetailsOpen ? formatTicketRanges(alloc.tickets, 10) : null;

                return (
                  <div
                    key={p.id}
                    data-participant-row="true"
                    className={`p-3.5 rounded-[var(--gio-radius-lg)] border gio-transition [content-visibility:auto] [contain-intrinsic-size:auto_112px] ${
                      hasWon
                        ? 'bg-[var(--gio-primary-soft)] border-[var(--gio-primary-border)]'
                        : 'bg-gio-bg-deep/80 border-gio-border hover:border-gio-border-strong'
                    }`}
                  >
                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 min-w-[140px] flex-1">
                        <span title={p.name} className="font-bold text-sm text-gio-text-primary truncate">
                          {p.name}
                        </span>
                        {hasWon && <Badge variant="active" className="shrink-0">Já Ganhou</Badge>}
                      </div>

                      <div className="flex items-center gap-2 shrink-0 ml-auto">
                        <div className="flex items-center gap-1.5 min-h-[44px] bg-gio-surface border border-gio-border rounded-[var(--gio-radius-sm)] px-2.5 py-1">
                          <label
                            htmlFor={`participant-coins-${p.id}`}
                            className="text-xs text-gio-text-secondary font-medium"
                          >
                            Moedas:
                          </label>
                          <input
                            id={`participant-coins-${p.id}`}
                            aria-label={`Moedas de ${p.name}`}
                            type="number"
                            inputMode="numeric"
                            min="0"
                            step="1"
                            value={p.coins}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              onUpdateCoins(p.id, isNaN(val) || val < 0 ? 0 : val);
                            }}
                            className="w-16 min-h-[34px] bg-gio-bg-deep border border-white/[0.12] rounded-md px-2 py-1 text-xs text-right text-gio-text-primary font-semibold focus:outline-none focus:border-[#00A9FF] tabular-nums"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleParticipantDetails(p.id)}
                          aria-expanded={isDetailsOpen}
                          aria-controls={detailPanelId}
                          aria-label={`${isDetailsOpen ? fb.detailsCollapse : fb.detailsExpand}: ${p.name}`}
                          title={isDetailsOpen ? fb.detailsCollapse : fb.detailsExpand}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-gio-text-secondary hover:text-white hover:bg-white/[0.08] active:scale-[0.96] rounded-xl gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                        >
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ${isDetailsOpen ? 'rotate-180' : ''}`}
                            aria-hidden="true"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onRemoveParticipant(p.id);
                            toast.info(fb.participantRemoved(p.name));
                          }}
                          title={`Remover ${p.name}`}
                          aria-label={`Remover participante ${p.name}`}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-gio-text-muted hover:text-rose-400 hover:bg-rose-500/15 active:scale-[0.96] rounded-xl gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="text-gio-text-secondary">
                          {alloc.assignedTickets === 0 ? (
                            <span className="text-gio-text-muted">
                              Sem bilhete ainda · Faltam <b>{neededNext}</b> moedas
                            </span>
                          ) : (
                            <span>
                              <b className="text-gio-text-primary">{alloc.assignedTickets}</b>{' '}
                              {alloc.assignedTickets === 1 ? 'bilhete' : 'bilhetes'}:
                            </span>
                          )}
                        </span>

                        {alloc.tickets.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1">
                            {alloc.tickets.slice(0, 8).map((num) => (
                              <span
                                key={num}
                                className="bg-white/[0.06] border border-white/[0.1] text-gio-text-primary font-mono font-medium px-1.5 py-0.5 rounded-md text-[11px] tabular-nums"
                              >
                                #{num}
                              </span>
                            ))}
                            {alloc.tickets.length > 8 && (
                              <button
                                type="button"
                                onClick={() => toggleParticipantDetails(p.id)}
                                className="text-[#00A9FF] hover:text-white text-[11px] font-semibold underline underline-offset-2 cursor-pointer"
                              >
                                +{alloc.tickets.length - 8} mais
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="text-gio-text-secondary text-[11px] flex items-center gap-2 ml-auto">
                        {alloc.assignedTickets > 0 && (
                          <span className="text-[#60A5FA] font-medium tabular-nums">
                            {alloc.winProbability}% de chance
                          </span>
                        )}
                        {alloc.assignedTickets < alloc.wantedTickets && (
                          <span className="text-rose-400 font-medium">
                            (Faltaram {alloc.wantedTickets - alloc.assignedTickets} por limite de vagas)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Smooth Expandable Details per Participant */}
                    <CollapsibleSection
                      id={detailPanelId}
                      isOpen={isDetailsOpen}
                      ariaLabel={`${fb.detailsExpand}: ${p.name}`}
                    >
                      <div className="mt-2.5 pt-2.5 border-t border-white/[0.07] space-y-2 text-[11px] text-gio-text-secondary">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          <div className="p-2 rounded-lg bg-gio-surface border border-white/[0.06]">
                            <span className="block text-[10px] uppercase tracking-wider text-gio-text-muted">
                              Moedas / Taxa
                            </span>
                            <span className="font-mono font-semibold text-gio-text-primary tabular-nums">
                              {p.coins.toLocaleString('pt-BR')} ({settings.rate}/bilhete)
                            </span>
                          </div>
                          <div className="p-2 rounded-lg bg-gio-surface border border-white/[0.06]">
                            <span className="block text-[10px] uppercase tracking-wider text-gio-text-muted">
                              Sobra atual
                            </span>
                            <span className="font-mono font-semibold text-[#00A9FF] tabular-nums">
                              {alloc.remainderCoins} · faltam {neededNext}
                            </span>
                          </div>
                          <div className="p-2 rounded-lg bg-gio-surface border border-white/[0.06] col-span-2 sm:col-span-1">
                            <span className="block text-[10px] uppercase tracking-wider text-gio-text-muted">
                              Probabilidade
                            </span>
                            <span className="font-mono font-semibold text-[#20C997] tabular-nums">
                              {alloc.winProbability}% ({alloc.assignedTickets} bilhetes)
                            </span>
                          </div>
                        </div>

                        {formattedRanges && formattedRanges.ranges.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-[10px] uppercase tracking-wider text-gio-text-muted font-semibold">
                              {fb.ticketRangesLabel}
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {formattedRanges.ranges.map((range) => (
                                <span
                                  key={range}
                                  className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.1] font-mono text-[11px] text-[#D6E4FA] tabular-nums"
                                >
                                  {range}
                                </span>
                              ))}
                              {formattedRanges.overflowCount > 0 && (
                                <span className="text-gio-text-muted font-mono text-[11px] px-1.5 py-0.5">
                                  +{formattedRanges.overflowCount} faixas
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </CollapsibleSection>
                  </div>
                );
              })}
            </div>

            {/* Progressive Pagination Controls for Large Lists (up to 10,000 participants) */}
            {progressiveSlice.totalCount > DEFAULT_PARTICIPANT_BATCH_SIZE && (
              <div
                data-progressive-pagination="true"
                className="pt-2.5 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <span className="text-gio-text-muted tabular-nums">
                  {fb.showingCountSummary(progressiveSlice.visibleCount, progressiveSlice.totalCount)}
                </span>

                {progressiveSlice.hasMore && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-action="load-more-participants"
                      onClick={() => setVisibleCount(progressiveSlice.nextVisibleCount)}
                      className="min-h-[44px] px-3.5 rounded-[var(--gio-radius-sm)] bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border-strong text-gio-text-primary font-semibold text-xs gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                    >
                      {fb.showMoreParticipants(progressiveSlice.nextBatchSize, progressiveSlice.remainingCount)}
                    </button>
                    {progressiveSlice.remainingCount <= 500 && (
                      <button
                        type="button"
                        data-action="show-all-participants"
                        onClick={() => setVisibleCount(progressiveSlice.totalCount)}
                        className="min-h-[44px] px-3 rounded-[var(--gio-radius-sm)] bg-gio-bg-deep hover:bg-gio-surface border border-gio-border text-gio-text-secondary hover:text-white font-semibold text-xs gio-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
                      >
                        {fb.showAllParticipants(progressiveSlice.totalCount)}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {participants.length > 0 && (
          <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-gio-text-muted">
              Total de moedas acumuladas:{' '}
              <b className="text-gio-text-primary font-semibold tabular-nums">
                {totalAccumulatedCoins.toLocaleString('pt-BR')}
              </b>
            </span>

            {isConfirmingClear ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-rose-400 font-semibold">Tem certeza?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setIsConfirmingClear(false);
                    showFeedback(fb.participantsCleared);
                  }}
                  className="min-h-[44px] px-3.5 py-2 text-xs font-bold bg-gio-danger hover:bg-rose-600 text-white rounded-[var(--gio-radius-sm)] gio-transition cursor-pointer"
                >
                  Sim, Apagar Tudo
                </button>
                <button
                  type="button"
                  onClick={() => setIsConfirmingClear(false)}
                  className="min-h-[44px] px-3 py-2 text-xs text-gio-text-secondary hover:text-gio-text-primary gio-transition cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsConfirmingClear(true)}
                className="min-h-[44px] px-2.5 text-xs text-gio-text-muted hover:text-rose-400 gio-transition cursor-pointer font-medium"
              >
                Limpar todos os participantes
              </button>
            )}
          </div>
        )}
      </Card>

      {/* Advanced File & Participant Import Modal (lazy-mounted only when open) */}
      {isImportModalOpen && (
        <Suspense fallback={null}>
          <ParticipantImportModal
            isOpen={isImportModalOpen}
            onClose={() => setIsImportModalOpen(false)}
            currentParticipants={participants}
            settings={settings}
            onConfirmImport={(newParticipants) => {
              if (onSetParticipants) {
                onSetParticipants(newParticipants);
              } else {
                onBulkAdd(newParticipants.map((p) => ({ name: p.name, coins: p.coins })), true);
              }
              playCoinChime();
              showFeedback(`${newParticipants.length} participantes configurados na lista com sucesso!`);
            }}
          />
        </Suspense>
      )}
      {/* Test Participant Generator Modal (lazy-mounted only when open) */}
      {isTestGeneratorOpen && (
        <Suspense fallback={null}>
          <TestParticipantGeneratorModal
            isOpen={isTestGeneratorOpen}
            onClose={() => setIsTestGeneratorOpen(false)}
            currentParticipantsCount={participants.length}
            settings={settings}
            onApplyGenerated={(generated, replace) => {
              if (replace && onSetParticipants) {
                onSetParticipants(generated);
              } else {
                onBulkAdd(
                  generated.map((p) => ({ name: p.name, coins: p.coins })),
                  replace
                );
              }
              playCoinChime();
              showFeedback(
                `${generated.length} participantes de teste ${replace ? 'aplicados (lista substituída)' : 'adicionados à lista'}!`
              );
            }}
          />
        </Suspense>
      )}
    </div>
  );
});
