import React, { useState, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Participant, RaffleSettings } from '../types';
import {
  parseRawTextList,
  parseExcelBuffer,
  generateSampleExcelBlob,
  generateSampleCsvContent,
  generateSampleTxtContent,
  generateUid,
} from '../utils/raffle';
import { parseParticipantCsv } from '../utils/csvImport';
import {
  MAX_IMPORT_FILE_BYTES,
  validateSpreadsheetMagicBytes,
  validateTextUploadContent,
} from '../utils/security';
import { Modal } from './ui';

interface ParticipantImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentParticipants: Participant[];
  settings: RaffleSettings;
  onConfirmImport: (newParticipants: Participant[], replace: boolean) => void;
}

export const ParticipantImportModal: React.FC<ParticipantImportModalProps> = ({
  isOpen,
  onClose,
  currentParticipants,
  settings,
  onConfirmImport,
}) => {
  const [activeTab, setActiveTab] = useState<'file' | 'paste'>('file');
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [duplicateStrategy, setDuplicateStrategy] = useState<'sum' | 'overwrite' | 'ignore' | 'separate'>('sum');
  const [defaultCoins, setDefaultCoins] = useState<number>(settings.rate || 100);

  const [pastedText, setPastedText] = useState('');
  const [rawCsvText, setRawCsvText] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [parsedItems, setParsedItems] = useState<{ name: string; coins: number }[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleParseText = (text: string) => {
    setErrorMsg(null);
    setRawCsvText(null);
    if (!text.trim()) {
      setParsedItems([]);
      return;
    }
    if (text.length > MAX_IMPORT_FILE_BYTES) {
      setErrorMsg('O texto colado excede o limite seguro de 2 MB.');
      setParsedItems([]);
      return;
    }
    const results = parseRawTextList(text, defaultCoins);
    if (results.length === 0) {
      setErrorMsg('Nenhum participante válido foi encontrado. Verifique o formato.');
    }
    setParsedItems(results);
  };

  const handleProcessFile = async (file: File) => {
    setErrorMsg(null);
    setRawCsvText(null);
    setFileName(file.name);
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      setErrorMsg('O arquivo excede o limite máximo de 2 MB. Divida em arquivos menores.');
      setParsedItems([]);
      return;
    }
    setFileLoading(true);
    const extension = file.name.split('.').pop()?.toLowerCase();

    try {
      if (extension === 'xlsx' || extension === 'xls') {
        if (extension === 'xls') {
          setErrorMsg(
            'Formato legado .xls (Excel 97-2003) não é suportado por segurança. Salve a planilha como .xlsx ou .csv e tente novamente.'
          );
          setParsedItems([]);
          return;
        }
        const buffer = await file.arrayBuffer();
        const magicCheck = validateSpreadsheetMagicBytes(new Uint8Array(buffer), extension);
        if (!magicCheck.ok) {
          setErrorMsg(magicCheck.error);
          setParsedItems([]);
          return;
        }
        const results = await parseExcelBuffer(buffer, defaultCoins);
        if (results.length === 0) {
          setErrorMsg('Nenhum participante encontrado na planilha. Verifique se há uma coluna com nomes.');
        }
        setParsedItems(results);
      } else if (extension === 'csv' || extension === 'tsv') {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const textCheck = validateTextUploadContent(bytes);
        if (!textCheck.ok) {
          setErrorMsg(textCheck.error);
          setParsedItems([]);
          return;
        }
        const text = new TextDecoder('utf-8').decode(bytes);
        setRawCsvText(text);
        const parsed = parseParticipantCsv(text, {
          defaultCoins,
          delimiter: extension === 'tsv' ? '\t' : undefined,
        });
        if (parsed.participants.length === 0) {
          setErrorMsg('Nenhum participante válido encontrado no arquivo. Verifique as colunas de nome e moedas.');
        }
        setParsedItems(parsed.participants);
      } else if (extension === 'json' || extension === 'txt') {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const textCheck = validateTextUploadContent(bytes);
        if (!textCheck.ok) {
          setErrorMsg(textCheck.error);
          setParsedItems([]);
          return;
        }
        const text = new TextDecoder('utf-8').decode(bytes);
        const results = parseRawTextList(text, defaultCoins);
        if (results.length === 0) {
          setErrorMsg(
            extension === 'json'
              ? 'JSON inválido ou sem array de participantes.'
              : 'Nenhum participante encontrado no arquivo de texto.'
          );
        }
        setParsedItems(results);
      } else {
        setErrorMsg('Extensão de arquivo não permitida. Use .xlsx, .csv, .tsv, .txt ou .json.');
        setParsedItems([]);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : 'Erro ao ler o arquivo. Certifique-se de que o arquivo não está corrompido.'
      );
    } finally {
      setFileLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleProcessFile(file);
  };

  const generateMergedList = (): Participant[] => {
    const baseList: Participant[] = replaceExisting
      ? []
      : currentParticipants.map((p) => ({ ...p }));

    const existingMap = new Map<string, Participant>();
    baseList.forEach((p) => existingMap.set(p.name.toLowerCase().trim(), p));

    for (const item of parsedItems) {
      const key = item.name.toLowerCase().trim();
      if (!key) continue;

      if (existingMap.has(key)) {
        const existing = existingMap.get(key)!;
        if (duplicateStrategy === 'sum') {
          existing.coins += item.coins;
        } else if (duplicateStrategy === 'overwrite') {
          existing.coins = item.coins;
        } else if (duplicateStrategy === 'separate') {
          baseList.push({
            id: generateUid(),
            name: `${item.name} (2)`,
            coins: item.coins,
            addedAt: Date.now(),
          });
        }
      } else {
        const newP: Participant = {
          id: generateUid(),
          name: item.name,
          coins: item.coins,
          addedAt: Date.now(),
        };
        existingMap.set(key, newP);
        baseList.push(newP);
      }
    }

    return baseList;
  };

  const finalPreview = generateMergedList();
  const totalCoins = parsedItems.reduce((acc, p) => acc + p.coins, 0);
  const estimatedTickets = Math.floor(totalCoins / (settings.rate || 100));

  const handleDownloadSampleExcel = async () => {
    try {
      const blob = await generateSampleExcelBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'modelo_participantes_gio_da_sorte.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setErrorMsg('Não foi possível gerar a planilha modelo .xlsx no momento.');
    }
  };

  const handleDownloadSampleCsv = () => {
    const content = generateSampleCsvContent();
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modelo_participantes_gio_da_sorte.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadSampleTxt = () => {
    const content = generateSampleTxtContent();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modelo_participantes_gio_da_sorte.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirm = () => {
    if (parsedItems.length === 0) return;
    const merged = generateMergedList();
    onConfirmImport(merged, true);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Importar Lista de Participantes"
      subtitle="Excel (.xlsx), CSV, Bloco de Notas (.txt), TSV ou JSON"
      icon={<FileSpreadsheet className="w-5 h-5" />}
      maxWidth="2xl"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border-strong text-gio-text-primary text-xs font-bold rounded-xl transition cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={parsedItems.length === 0 || fileLoading}
            className="min-h-[44px] px-5 py-2.5 bg-gio-primary hover:bg-gio-primary-hover disabled:opacity-50 text-white text-xs font-bold rounded-xl transition shadow-[var(--gio-shadow-primary)] flex items-center gap-1.5 active:scale-95 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-[#2CE07A]" />
            <span>
              {parsedItems.length === 0
                ? 'Selecione ou Cole uma Lista'
                : `Importar ${parsedItems.length} Participantes`}
            </span>
          </button>
        </div>
      }
    >
      {/* Mode Switcher */}
      <div className="p-2.5 bg-gio-bg-deep border border-gio-border rounded-2xl flex items-center justify-between gap-2 flex-wrap">
        <div className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-1 p-1 bg-gio-surface rounded-xl border border-gio-border">
          <button
            type="button"
            onClick={() => setActiveTab('file')}
            className={`min-h-[42px] flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-bold min-w-0 transition cursor-pointer ${
              activeTab === 'file'
                ? 'bg-gio-primary text-white shadow-xs'
                : 'text-gio-text-secondary hover:text-gio-text-primary'
            }`}
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Enviar Arquivo</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('paste')}
            className={`min-h-[42px] flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-bold min-w-0 transition cursor-pointer ${
              activeTab === 'paste'
                ? 'bg-gio-primary text-white shadow-xs'
                : 'text-gio-text-secondary hover:text-gio-text-primary'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Colar Texto / Chat</span>
          </button>
        </div>

        {/* Sample template links */}
        <div className="flex items-center gap-1 text-[11px] text-gio-text-secondary">
          <span className="hidden sm:inline">Modelos:</span>
          <button
            type="button"
            onClick={handleDownloadSampleExcel}
            className="text-[#7CA0FF] hover:text-[#93B4FF] hover:underline px-1.5 py-1 rounded hover:bg-[#0131CD]/20 font-bold transition cursor-pointer"
          >
            .XLSX
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="text-[#7CA0FF] hover:text-[#93B4FF] hover:underline px-1.5 py-1 rounded hover:bg-[#0131CD]/20 font-bold transition cursor-pointer"
          >
            .CSV
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={handleDownloadSampleTxt}
            className="text-[#7CA0FF] hover:text-[#93B4FF] hover:underline px-1.5 py-1 rounded hover:bg-[#0131CD]/20 font-bold transition cursor-pointer"
          >
            .TXT
          </button>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3 bg-rose-500/15 border border-rose-500/35 rounded-xl text-rose-300 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* File Upload Tab */}
      {activeTab === 'file' && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Selecionar ou arrastar arquivo de participantes"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`p-6 border-2 border-dashed rounded-2xl text-center cursor-pointer transition flex flex-col items-center justify-center gap-2.5 ${
            isDragOver
              ? 'border-[#7CA0FF] bg-[#0131CD]/20'
              : 'border-gio-border-strong bg-gio-bg-deep hover:border-[#7CA0FF] hover:bg-[#0131CD]/15'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv,.txt,.tsv,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleProcessFile(file);
            }}
          />
          <div className="w-12 h-12 rounded-2xl bg-[#0131CD]/20 border border-[#0131CD]/35 text-[#7CA0FF] flex items-center justify-center">
            <Upload className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-bold text-gio-text-primary">
              {fileName ? `Arquivo: ${fileName}` : 'Clique para escolher ou arraste o arquivo aqui'}
            </p>
            <p className="text-xs text-gio-text-secondary mt-1">
              Formatos aceitos: Planilhas Excel (.xlsx), Arquivos CSV (.csv), Texto (.txt) ou JSON (.json)
            </p>
          </div>
        </div>
      )}

      {/* Paste Tab */}
      {activeTab === 'paste' && (
        <div className="space-y-2">
          <label htmlFor="import-paste-textarea" className="text-xs font-semibold text-gio-text-secondary block">
            Cole a lista de participantes (um por linha):
          </label>
          <textarea
            id="import-paste-textarea"
            rows={5}
            value={pastedText}
            onChange={(e) => {
              setPastedText(e.target.value);
              handleParseText(e.target.value);
            }}
            placeholder="Exemplos aceitos:&#10;Ana Beatriz 350&#10;Carlos Eduardo, 500&#10;Mariana Silva - 200 moedas&#10;Lucas Gabriel (apenas o nome também funciona!)"
            className="w-full bg-gio-bg-deep border border-gio-border-strong rounded-xl p-3 text-xs sm:text-sm text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-[#7CA0FF] font-mono"
          />
          <p className="text-[11px] text-gio-text-muted">
            Aceita separadores como vírgula, ponto-e-vírgula, dois-pontos, traço, espaços ou apenas nomes.
          </p>
        </div>
      )}

      {/* ADVANCED IMPORT CONFIGURATION OPTIONS */}
      <div className="bg-gio-bg-deep border border-gio-border rounded-2xl p-4 space-y-4 text-xs">
        <span className="font-bold uppercase tracking-wider text-[#7CA0FF] block">
          Opções Avançadas de Importação
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="text-gio-text-primary font-semibold mb-1.5">Ação na lista atual:</div>
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-gio-text-secondary cursor-pointer">
                <input
                  type="radio"
                  name="action_mode"
                  checked={!replaceExisting}
                  onChange={() => setReplaceExisting(false)}
                  className="accent-[#0131CD]"
                />
                <span>Adicionar à lista existente ({currentParticipants.length} atuais)</span>
              </label>
              <label className="flex items-center gap-2 text-gio-text-secondary cursor-pointer">
                <input
                  type="radio"
                  name="action_mode"
                  checked={replaceExisting}
                  onChange={() => setReplaceExisting(true)}
                  className="accent-[#0131CD]"
                />
                <span>Substituir lista existente (apagar atuais)</span>
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="import-dup-strategy" className="block text-gio-text-primary font-semibold mb-1.5">
              Se um participante já existir:
            </label>
            <select
              id="import-dup-strategy"
              value={duplicateStrategy}
              onChange={(e) => setDuplicateStrategy(e.target.value as typeof duplicateStrategy)}
              className="w-full min-h-[42px] bg-gio-surface border border-gio-border-strong rounded-xl p-2 text-xs text-gio-text-primary focus:outline-none focus:border-[#7CA0FF]"
            >
              <option value="sum">Somar moedas (+) [Recomendado para Lives]</option>
              <option value="overwrite">Sobrescrever saldo com novo valor</option>
              <option value="ignore">Ignorar (manter saldo original)</option>
              <option value="separate">Cadastrar como nova entrada (&quot;Nome (2)&quot;)</option>
            </select>
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-gio-border">
            <div>
              <label htmlFor="import-default-coins" className="text-gio-text-primary font-semibold block">
                Moedas padrão para nomes sem valor:
              </label>
              <span className="text-gio-text-muted text-[11px]">
                Se uma linha tiver apenas o nome da pessoa, ela receberá esta quantia.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                id="import-default-coins"
                type="number"
                min="1"
                value={defaultCoins}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (val > 0) {
                    setDefaultCoins(val);
                    if (activeTab === 'paste' && pastedText) {
                      setParsedItems(parseRawTextList(pastedText, val));
                    } else if (activeTab === 'file' && rawCsvText) {
                      setParsedItems(parseParticipantCsv(rawCsvText, { defaultCoins: val }).participants);
                    }
                  }
                }}
                className="w-24 min-h-[40px] bg-gio-surface border border-gio-border-strong rounded-xl px-3 py-1.5 text-xs text-gio-text-primary focus:outline-none focus:border-[#7CA0FF] tabular-nums font-bold"
              />
              <span className="text-gio-text-secondary text-xs">moedas</span>
            </div>
          </div>
        </div>
      </div>

      {/* PREVIEW SECTION */}
      {parsedItems.length > 0 && (
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
            <div className="bg-gio-bg-deep p-2.5 sm:p-3 rounded-xl border border-gio-border text-center min-w-0">
              <span className="text-[10px] text-gio-text-secondary uppercase tracking-wider block truncate">Detectados</span>
              <span className="text-sm sm:text-lg font-mono font-black tabular-nums text-gio-text-primary truncate block">
                {parsedItems.length.toLocaleString('pt-BR')}
              </span>
            </div>
            <div className="bg-[#0131CD]/15 p-2.5 sm:p-3 rounded-xl border border-[#0131CD]/35 text-center min-w-0">
              <span className="text-[10px] text-gio-text-secondary uppercase tracking-wider block truncate">Total Moedas</span>
              <span className="text-sm sm:text-lg font-mono font-black tabular-nums text-[#7CA0FF] truncate block">
                {totalCoins.toLocaleString('pt-BR')}
              </span>
            </div>
            <div className="bg-[#018D3E]/15 p-2.5 sm:p-3 rounded-xl border border-[#018D3E]/40 text-center min-w-0">
              <span className="text-[10px] text-gio-text-secondary uppercase tracking-wider block truncate">Bilhetes</span>
              <span className="text-sm sm:text-lg font-mono font-black tabular-nums text-[#2CE07A] truncate block">
                ~{estimatedTickets.toLocaleString('pt-BR')}
              </span>
            </div>
          </div>

          <div className="bg-gio-bg-deep border border-gio-border rounded-xl p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gio-text-secondary">
              <span className="font-semibold text-gio-text-primary">
                Prévia dos primeiros participantes ({Math.min(parsedItems.length, 6)} de {parsedItems.length}):
              </span>
              <span>{replaceExisting ? 'Substituirá lista' : `Total final: ${finalPreview.length} pessoas`}</span>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1">
              {parsedItems.slice(0, 8).map((p, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded-lg bg-gio-surface border border-gio-border text-xs"
                >
                  <span className="font-bold text-gio-text-primary truncate">{p.name}</span>
                  <span className="text-[#7CA0FF] font-mono font-extrabold">{p.coins} moedas</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};
