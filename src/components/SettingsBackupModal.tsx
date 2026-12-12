import React, { useState, useRef, useEffect } from 'react';
import {
  Settings,
  Shuffle,
  Download,
  FileText,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Volume2,
  Play,
} from 'lucide-react';
import {
  RaffleSettings,
  Participant,
  Winner,
  ComputedRaffle,
  TicketOrder,
  WinnerSoundEffect,
} from '../types';
import { exportToCsv, generateRaffleCode, secureRandomInt } from '../utils/raffle';
import { MAX_IMPORT_FILE_BYTES, sanitizeBackupPayload, validateTextUploadContent } from '../utils/security';
import { WINNER_SOUND_OPTIONS, playWinnerSound, setWinnerSound } from '../utils/audio';
import { useLanguage } from '../i18n/LanguageContext';
import { useGuardedAction } from '../utils/clipboardFeedback';
import { getStage3Feedback } from '../utils/feedbackI18n';
import { Modal } from './ui';
import { CollapsibleSection, IconSwap, useToast } from './ui/motion';

interface SettingsBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: RaffleSettings;
  participants: Participant[];
  winners: Winner[];
  computed: ComputedRaffle;
  onUpdateSettings: (patch: Partial<RaffleSettings>) => void;
  onRestoreState: (state: { settings: RaffleSettings; participants: Participant[]; winners: Winner[] }) => void;
  onResetToSample: () => void;
  onResetCoinsOnly: () => void;
}

export const SettingsBackupModal: React.FC<SettingsBackupModalProps> = ({
  isOpen,
  onClose,
  settings,
  participants,
  winners,
  computed,
  onUpdateSettings,
  onRestoreState,
  onResetToSample,
  onResetCoinsOnly,
}) => {
  const { locale } = useLanguage();
  const fb = getStage3Feedback(locale);
  const toast = useToast();
  const { runGuarded, isBusy } = useGuardedAction(350);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [backupJsonText, setBackupJsonText] = useState('');
  const [isJsonDrawerOpen, setIsJsonDrawerOpen] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'rules' | 'identity' | 'backup'>('rules');
  const [doneAction, setDoneAction] = useState<'backup' | 'csv' | null>(null);
  const restoreFileRef = useRef<HTMLInputElement>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => clearTimeout(id));
    };
  }, []);

  const notify = (msg: string, tone: 'success' | 'error' = 'success') => {
    setFeedback(msg);
    if (tone === 'error') {
      toast.error(msg);
    } else {
      toast.success(msg);
    }
    const timer = setTimeout(() => setFeedback(null), 3500);
    timersRef.current.push(timer);
  };

  const flashDone = (kind: 'backup' | 'csv') => {
    setDoneAction(kind);
    const timer = setTimeout(() => {
      setDoneAction((prev) => (prev === kind ? null : prev));
    }, 1800);
    timersRef.current.push(timer);
  };

  const handleDownloadBackup = async () => {
    await runGuarded('download-backup-json', () => {
      try {
        const backupData = {
          app: 'GIO DA SORTE',
          version: 2,
          savedAt: new Date().toISOString(),
          settings,
          participants,
          winners,
        };

        const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `gio-da-sorte-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        flashDone('backup');
        notify(fb.backupExportSuccess);
      } catch {
        notify(fb.exportError, 'error');
      }
    });
  };

  const handleDownloadCsv = async () => {
    await runGuarded('download-settings-csv', () => {
      try {
        const csvContent = exportToCsv(computed.allocations, settings);
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `gio-da-sorte-participantes-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        flashDone('csv');
        notify(fb.csvExportSuccess);
      } catch {
        notify(fb.exportError, 'error');
      }
    });
  };

  const handleRestoreJson = (text: string) => {
    const result = sanitizeBackupPayload(text, settings);
    if (!result.ok) {
      notify(result.error, 'error');
      return;
    }

    onRestoreState(result.data);
    notify(fb.backupRestoreSuccess(result.data.participants.length));
    setIsJsonDrawerOpen(false);
    setBackupJsonText('');
  };

  const handleFileRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      notify('O arquivo de backup excede o limite seguro de 2 MB.', 'error');
      if (restoreFileRef.current) restoreFileRef.current.value = '';
      return;
    }

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const check = validateTextUploadContent(bytes);
      if (!check.ok) {
        notify(check.error, 'error');
        return;
      }
      const text = new TextDecoder('utf-8').decode(bytes);
      handleRestoreJson(text);
    } catch {
      notify('Erro ao ler o arquivo de backup.', 'error');
    } finally {
      if (restoreFileRef.current) restoreFileRef.current.value = '';
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Configurações, Regras & Backup da Mesa"
      subtitle="Gerencie regras matemáticas, código público e backup de dados"
      icon={<Settings className="w-5 h-5" />}
      maxWidth="2xl"
    >
      {/* Sub-Tab Navigation */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-1 p-1 bg-gio-bg-deep border border-gio-border rounded-xl text-xs font-semibold mb-4">
        <button
          type="button"
          onClick={() => setActiveSubTab('rules')}
          className={`min-h-[44px] py-2 px-2.5 rounded-lg text-center leading-tight transition cursor-pointer ${
            activeSubTab === 'rules'
              ? 'bg-gio-primary text-white shadow-xs font-bold'
              : 'text-gio-text-secondary hover:text-gio-text-primary'
          }`}
        >
          Regras da Série
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('identity')}
          className={`min-h-[44px] py-2 px-2.5 rounded-lg text-center leading-tight transition cursor-pointer ${
            activeSubTab === 'identity'
              ? 'bg-gio-primary text-white shadow-xs font-bold'
              : 'text-gio-text-secondary hover:text-gio-text-primary'
          }`}
        >
          Identificação Pública
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('backup')}
          className={`min-h-[44px] py-2 px-2.5 rounded-lg text-center leading-tight transition cursor-pointer ${
            activeSubTab === 'backup'
              ? 'bg-gio-primary text-white shadow-xs font-bold'
              : 'text-gio-text-secondary hover:text-gio-text-primary'
          }`}
        >
          Backup & Manutenção
        </button>
      </div>

      {feedback && (
        <div className="p-3 mb-4 bg-[#018D3E]/20 border border-[#018D3E]/40 rounded-xl text-xs font-medium text-[#2CE07A] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#2CE07A] shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* SUB-TAB 1: RULES */}
      {activeSubTab === 'rules' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cfg-modal-rate" className="block text-xs font-semibold text-gio-text-secondary mb-1.5">
                Moedas por bilhete (Taxa de conversão)
              </label>
              <input
                id="cfg-modal-rate"
                type="number"
                min="1"
                step="1"
                value={settings.rate}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (val > 0) onUpdateSettings({ rate: val });
                }}
                className="w-full min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3.5 py-2.5 text-sm text-gio-text-primary focus:outline-none focus:border-gio-primary tabular-nums"
              />
              <p className="text-[11px] text-gio-text-muted mt-1">
                Exemplo: 100 moedas = 1 bilhete. Uma pessoa com 250 moedas receberá 2 bilhetes.
              </p>
            </div>

            <div>
              <label htmlFor="cfg-modal-total" className="block text-xs font-semibold text-gio-text-secondary mb-1.5">
                Quantidade de números no sorteio
              </label>
              <input
                id="cfg-modal-total"
                type="number"
                min="1"
                max="1000000000"
                step="1"
                value={settings.total}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (val > 0) onUpdateSettings({ total: Math.min(1000000000, val) });
                }}
                className="w-full min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3.5 py-2.5 text-sm text-gio-text-primary focus:outline-none focus:border-gio-primary tabular-nums"
              />
              <p className="text-[11px] text-gio-text-muted mt-1">
                Capacidade máxima de bilhetes gerados para toda a série (máx. 1 bilhão).
              </p>
            </div>

            <div>
              <label htmlFor="cfg-modal-start" className="block text-xs font-semibold text-gio-text-secondary mb-1.5">
                Primeiro número da série
              </label>
              <input
                id="cfg-modal-start"
                type="number"
                step="1"
                value={settings.start}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val)) onUpdateSettings({ start: val });
                }}
                className="w-full min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3.5 py-2.5 text-sm text-gio-text-primary focus:outline-none focus:border-gio-primary tabular-nums"
              />
              <p className="text-[11px] text-gio-text-muted mt-1">
                Com início em 1 e 100 números, a série vai de 1 a 100.
              </p>
            </div>

            <div>
              <label htmlFor="cfg-modal-order" className="block text-xs font-semibold text-gio-text-secondary mb-1.5">
                Ordem de entrega dos bilhetes
              </label>
              <select
                id="cfg-modal-order"
                value={settings.order}
                onChange={(e) => onUpdateSettings({ order: e.target.value as TicketOrder })}
                className="w-full min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3.5 py-2.5 text-sm text-gio-text-primary focus:outline-none focus:border-gio-primary cursor-pointer"
              >
                <option value="asc" className="bg-gio-surface text-gio-text-primary">Crescente (1, 2, 3...)</option>
                <option value="desc" className="bg-gio-surface text-gio-text-primary">Decrescente (100, 99, 98...)</option>
                <option value="random" className="bg-gio-surface text-gio-text-primary">Aleatória (embaralhada)</option>
              </select>
              <p className="text-[11px] text-gio-text-muted mt-1">
                {settings.order === 'random'
                  ? 'Os números foram embaralhados de forma justa e determinística.'
                  : 'Distribui sequencialmente na ordem da lista.'}
              </p>
            </div>
          </div>

          {settings.order === 'random' && (
            <div className="pt-2 flex justify-start">
              <button
                type="button"
                onClick={() => {
                  onUpdateSettings({ seed: secureRandomInt(4_000_000_000) + 1 });
                  notify('Números reembaralhados com nova semente criptográfica!');
                }}
                className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-[#93B4FF] bg-[var(--gio-primary-soft)] hover:bg-gio-primary hover:text-white border border-[var(--gio-primary-border)] rounded-xl transition cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5 shrink-0" />
                <span>Embaralhar Novamente</span>
              </button>
            </div>
          )}

          {/* Sound Configuration Panel */}
          <div className="pt-4 border-t border-gio-border space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <div className="text-xs font-bold text-gio-text-primary flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-[#00D2FF] shrink-0" />
                <span>Painel de Configuração Sonora</span>
              </div>
              <span className="text-[11px] text-gio-text-muted">
                Tema de áudio tocado ao revelar o ganhador
              </span>
            </div>

            {/* Featured Sound Themes Grid: Clássico · Futurista · Animado */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {WINNER_SOUND_OPTIONS.slice(0, 3).map((opt) => {
                const isSelected = (settings.winnerSound || 'fanfare') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ winnerSound: opt.id });
                      setWinnerSound(opt.id);
                      playWinnerSound(opt.id, true);
                    }}
                    className={`min-h-[60px] p-2.5 rounded-xl text-left transition cursor-pointer flex flex-col justify-between gap-1 ${
                      isSelected
                        ? 'gio-gradient-primary text-white shadow-[0_6px_18px_rgba(8,102,245,0.34)] border border-[#5CA4FF]/60'
                        : 'bg-gio-bg-deep hover:bg-gio-surface-interactive text-gio-text-primary border border-gio-border hover:border-gio-border-strong'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 w-full">
                      <span className="text-xs font-bold">{opt.label}</span>
                      <Play className={`w-3 h-3 shrink-0 ${isSelected ? 'text-white fill-current' : 'text-[#7CA0FF]'}`} />
                    </div>
                    <span className={`text-[10.5px] leading-snug ${isSelected ? 'text-blue-100' : 'text-gio-text-muted'}`}>
                      {opt.description}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Additional Celebration Effects + Test Button */}
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                id="cfg-winner-sound"
                aria-label="Selecionar tema ou efeito sonoro do sorteio"
                value={settings.winnerSound || 'fanfare'}
                onChange={(e) => {
                  const chosen = e.target.value as WinnerSoundEffect;
                  onUpdateSettings({ winnerSound: chosen });
                  setWinnerSound(chosen);
                  playWinnerSound(chosen, true);
                }}
                className="flex-1 min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3.5 py-2.5 text-sm text-gio-text-primary focus:outline-none focus:border-gio-primary cursor-pointer"
              >
                {WINNER_SOUND_OPTIONS.map((option) => (
                  <option
                    key={option.id}
                    value={option.id}
                    className="bg-gio-surface text-gio-text-primary"
                  >
                    {option.label} — {option.description}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => playWinnerSound(settings.winnerSound || 'fanfare', true)}
                className="min-h-[44px] px-4 py-2 bg-[var(--gio-primary-soft)] hover:bg-gio-primary border border-[var(--gio-primary-border)] text-[#93B4FF] hover:text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Testar Som</span>
              </button>
            </div>

            <div className="pt-2 space-y-3">
              <label htmlFor="cfg-sound-enabled" className="flex items-center gap-2.5 text-xs font-semibold text-gio-text-primary cursor-pointer select-none">
                <input
                  id="cfg-sound-enabled"
                  type="checkbox"
                  checked={settings.soundEnabled !== false}
                  onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
                  className="w-4 h-4 rounded bg-gio-bg-deep border-gio-border accent-[var(--gio-primary)] cursor-pointer"
                />
                <span>Habilitar efeitos sonoros e fanfarras neste sorteio</span>
              </label>

              <div className="pt-3 border-t border-gio-border">
                <label
                  htmlFor="cfg-clear-participants-on-finish"
                  className="flex items-start gap-2.5 text-xs font-semibold text-gio-text-primary cursor-pointer select-none"
                >
                  <input
                    id="cfg-clear-participants-on-finish"
                    type="checkbox"
                    checked={Boolean(settings.clearParticipantsOnFinish)}
                    onChange={(e) =>
                      onUpdateSettings({ clearParticipantsOnFinish: e.target.checked })
                    }
                    className="mt-0.5 w-4 h-4 rounded bg-gio-bg-deep border-gio-border accent-[var(--gio-primary)] cursor-pointer shrink-0"
                  />
                  <span>
                    Limpar participantes automaticamente após concluir um sorteio
                    <span className="block text-[11px] font-normal text-gio-text-muted mt-0.5">
                      Facilita sorteios recorrentes: esvazia a lista de participantes desta sala assim que o ganhador for revelado, mantendo o histórico de vencedores preservado.
                    </span>
                  </span>
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: IDENTITY */}
      {activeSubTab === 'identity' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <p className="text-xs text-gio-text-secondary leading-relaxed">
            Essas informações aparecem na aba <b className="text-gio-text-primary">Portal e Consulta</b> para que seus participantes tenham certeza de que estão no sorteio certo.
          </p>

          <div className="space-y-3.5 text-xs">
            <div>
              <label htmlFor="cfg-modal-organizer-name" className="block font-semibold text-gio-text-secondary mb-1">
                Nome do Sorteador ou Canal
              </label>
              <input
                id="cfg-modal-organizer-name"
                type="text"
                value={settings.organizerName || ''}
                onChange={(e) => onUpdateSettings({ organizerName: e.target.value })}
                placeholder="Ex: Principessa"
                className="w-full min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3.5 py-2.5 text-sm text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-gio-primary"
              />
            </div>

            <div>
              <label htmlFor="cfg-modal-raffle-title" className="block font-semibold text-gio-text-secondary mb-1">
                Título do Sorteio
              </label>
              <input
                id="cfg-modal-raffle-title"
                type="text"
                value={settings.raffleTitle || ''}
                onChange={(e) => onUpdateSettings({ raffleTitle: e.target.value })}
                placeholder="Ex: Sorteio Especial de Natal"
                className="w-full min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3.5 py-2.5 text-sm text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-gio-primary"
              />
            </div>

            <div>
              <label htmlFor="cfg-modal-raffle-code" className="block font-semibold text-gio-text-secondary mb-1">
                Código Único de Consulta (Hash de Auditoria)
              </label>
              <p className="text-[11px] text-gio-text-muted mb-2">
                Identificador exclusivo deste sorteio para validação e consulta dos participantes. Caso o código atual seja comprometido ou expirado, você pode gerar um novo hash a qualquer momento.
              </p>
              <div className="flex flex-col min-[380px]:flex-row gap-2 min-w-0">
                <input
                  id="cfg-modal-raffle-code"
                  type="text"
                  value={settings.raffleCode || 'GIO-7492'}
                  onChange={(e) => onUpdateSettings({ raffleCode: e.target.value.toUpperCase().trim() })}
                  placeholder="Ex: GIO-7492"
                  className="w-full min-w-0 flex-1 min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3.5 py-2.5 text-sm text-[#7CA0FF] font-mono font-bold uppercase focus:outline-none focus:border-gio-primary"
                />
                <button
                  type="button"
                  onClick={() => {
                    const newCode = generateRaffleCode();
                    onUpdateSettings({ raffleCode: newCode });
                    notify(`Novo Código Único de Consulta (Hash de Auditoria) gerado: #${newCode}`);
                  }}
                  className="min-h-[44px] px-4 py-2 bg-[var(--gio-primary-soft)] hover:bg-gio-primary border border-[var(--gio-primary-border)] text-[#93B4FF] hover:text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                  <span>Gerar Novo Hash</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: BACKUP */}
      {activeSubTab === 'backup' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <p className="text-xs text-gio-text-secondary leading-relaxed">
            Seus dados são salvos localmente no navegador. Baixe um backup em JSON ou exporte a planilha em CSV para auditoria externa.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isBusy('download-backup-json')}
              onClick={handleDownloadBackup}
              className="min-h-[46px] flex items-center justify-center gap-2 p-3 rounded-xl bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border disabled:opacity-50 text-gio-text-primary font-bold text-xs transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
            >
              <IconSwap iconKey={doneAction === 'backup' ? 'backup-done' : 'backup'}>
                {doneAction === 'backup' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#20C997]" aria-hidden="true" />
                ) : (
                  <Download className="w-4 h-4 text-[#7CA0FF]" aria-hidden="true" />
                )}
              </IconSwap>
              <span>Baixar Backup Completo (.json)</span>
            </button>

            <button
              type="button"
              disabled={isBusy('download-settings-csv')}
              onClick={handleDownloadCsv}
              className="min-h-[46px] flex items-center justify-center gap-2 p-3 rounded-xl bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border disabled:opacity-50 text-gio-text-primary font-bold text-xs transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
            >
              <IconSwap iconKey={doneAction === 'csv' ? 'csv-done' : 'csv'}>
                {doneAction === 'csv' ? (
                  <CheckCircle2 className="w-4 h-4 text-[#20C997]" aria-hidden="true" />
                ) : (
                  <FileText className="w-4 h-4 text-[#7CA0FF]" aria-hidden="true" />
                )}
              </IconSwap>
              <span>Exportar Planilha CSV</span>
            </button>
          </div>

          <div className="pt-3 border-t border-gio-border space-y-2">
            <div className="text-xs font-semibold text-gio-text-primary">Restaurar de um Arquivo de Backup (.json)</div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <input
                ref={restoreFileRef}
                type="file"
                accept=".json"
                aria-label="Selecionar arquivo de backup JSON"
                onChange={handleFileRestore}
                className="text-xs text-gio-text-secondary file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gio-primary file:text-white hover:file:bg-gio-primary-hover cursor-pointer w-full max-w-full min-w-0"
              />
              <button
                type="button"
                aria-expanded={isJsonDrawerOpen}
                aria-controls="settings-json-restore-panel"
                onClick={() => setIsJsonDrawerOpen(!isJsonDrawerOpen)}
                className="w-full sm:w-auto min-h-[44px] px-3 py-2 text-xs font-semibold text-[#7CA0FF] hover:bg-gio-surface-elevated rounded-lg whitespace-nowrap cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
              >
                {isJsonDrawerOpen ? 'Fechar texto' : 'Colar JSON'}
              </button>
            </div>

            <CollapsibleSection
              id="settings-json-restore-panel"
              isOpen={isJsonDrawerOpen}
              ariaLabel="Colar JSON de backup"
            >
              <div className="pt-2 space-y-2">
                <textarea
                  rows={3}
                  value={backupJsonText}
                  onChange={(e) => setBackupJsonText(e.target.value)}
                  placeholder="Cole o conteúdo do backup .json aqui..."
                  className="w-full bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl p-2.5 text-xs text-gio-text-primary placeholder:text-gio-text-muted font-mono focus:outline-none focus:border-gio-primary"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleRestoreJson(backupJsonText)}
                    className="min-h-[44px] px-4 py-2 text-xs font-bold bg-gio-primary hover:bg-gio-primary-hover text-white rounded-lg transition cursor-pointer"
                  >
                    Restaurar do Texto
                  </button>
                </div>
              </div>
            </CollapsibleSection>
          </div>

          <div className="pt-3 border-t border-gio-border space-y-2">
            <div className="text-xs font-semibold text-gio-text-primary">Ações Rápidas de Manutenção</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onResetCoinsOnly}
                className="min-h-[44px] px-3.5 py-2 text-xs font-semibold bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border text-gio-text-primary rounded-lg transition cursor-pointer"
              >
                Zerar moedas de todos
              </button>
              <button
                type="button"
                onClick={onResetToSample}
                className="min-h-[44px] px-3.5 py-2 text-xs font-semibold bg-[var(--gio-primary-soft)] hover:bg-gio-primary border border-[var(--gio-primary-border)] text-[#93B4FF] hover:text-white rounded-lg transition flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Carregar Exemplo</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};
