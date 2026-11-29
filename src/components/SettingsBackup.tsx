import React, { useState, useRef } from 'react';
import {
  Settings,
  Shuffle,
  Download,
  FileText,
  CheckCircle2,
  Sparkles,
  User,
  RefreshCw,
  Volume2,
  Play,
} from 'lucide-react';
import { RaffleSettings, Participant, Winner, ComputedRaffle, TicketOrder, WinnerSoundEffect } from '../types';
import { exportToCsv, generateRaffleCode, secureRandomInt } from '../utils/raffle';
import { MAX_IMPORT_FILE_BYTES, sanitizeBackupPayload, validateTextUploadContent } from '../utils/security';
import { WINNER_SOUND_OPTIONS, playWinnerSound, setWinnerSound } from '../utils/audio';

interface SettingsBackupProps {
  settings: RaffleSettings;
  participants: Participant[];
  winners: Winner[];
  computed: ComputedRaffle;
  onUpdateSettings: (patch: Partial<RaffleSettings>) => void;
  onRestoreState: (state: { settings: RaffleSettings; participants: Participant[]; winners: Winner[] }) => void;
  onResetToSample: () => void;
  onResetCoinsOnly: () => void;
}

export const SettingsBackup: React.FC<SettingsBackupProps> = ({
  settings,
  participants,
  winners,
  computed,
  onUpdateSettings,
  onRestoreState,
  onResetToSample,
  onResetCoinsOnly,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [backupJsonText, setBackupJsonText] = useState('');
  const [isJsonDrawerOpen, setIsJsonDrawerOpen] = useState(false);
  const restoreFileRef = useRef<HTMLInputElement>(null);

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleDownloadBackup = () => {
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
    notify('Backup do GIO DA SORTE baixado com sucesso!');
  };

  const handleDownloadCsv = () => {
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
    notify('Planilha CSV gerada e baixada com sucesso!');
  };

  const handleRestoreJson = (text: string) => {
    const result = sanitizeBackupPayload(text, settings);
    if (!result.ok) {
      notify(result.error);
      return;
    }

    onRestoreState(result.data);
    notify(`Backup restaurado com segurança: ${result.data.participants.length} participantes carregados.`);
    setIsJsonDrawerOpen(false);
    setBackupJsonText('');
  };

  const handleFileRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      notify('O arquivo de backup excede o limite seguro de 2 MB.');
      if (restoreFileRef.current) restoreFileRef.current.value = '';
      return;
    }

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const check = validateTextUploadContent(bytes);
      if (!check.ok) {
        notify(check.error);
        return;
      }
      const text = new TextDecoder('utf-8').decode(bytes);
      handleRestoreJson(text);
    } catch {
      notify('Erro ao ler o arquivo de backup.');
    } finally {
      if (restoreFileRef.current) restoreFileRef.current.value = '';
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Settings Card */}
      <div className="bg-gio-surface border border-gio-border rounded-2xl p-4 sm:p-6 shadow-[var(--gio-shadow-sm)] space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-gio-border">
          <Settings className="w-5 h-5 text-[#7CA0FF]" />
          <h2 className="font-display font-bold text-lg text-gio-text-primary">Regras e Configurações · GIO DA SORTE</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cfg-rate" className="block text-xs font-semibold text-gio-text-secondary mb-1.5">
              Moedas por bilhete (Taxa de conversão)
            </label>
            <input
              id="cfg-rate"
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
              Exemplo: 100 moedas = 1 bilhete. Uma pessoa com 250 moedas receberá 2 bilhetes (sobrando 50).
            </p>
          </div>

          <div>
            <label htmlFor="cfg-total" className="block text-xs font-semibold text-gio-text-secondary mb-1.5">
              Quantidade de números no sorteio
            </label>
            <input
              id="cfg-total"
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
            <label htmlFor="cfg-start" className="block text-xs font-semibold text-gio-text-secondary mb-1.5">
              Primeiro número da série
            </label>
            <input
              id="cfg-start"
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
            <label htmlFor="cfg-order" className="block text-xs font-semibold text-gio-text-secondary mb-1.5">
              Ordem de entrega dos bilhetes
            </label>
            <select
              id="cfg-order"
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
                : 'Distribui sequencialmente na ordem da lista de participantes.'}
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
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#93B4FF] bg-[var(--gio-primary-soft)] hover:bg-gio-primary hover:text-white border border-[var(--gio-primary-border)] rounded-xl transition cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 shrink-0" />
              <span>Embaralhar Novamente</span>
            </button>
          </div>
        )}

        <div className="pt-4 border-t border-gio-border space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <div className="text-xs font-bold text-gio-text-primary flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-[#00D2FF] shrink-0" />
              <span>Painel de Configuração Sonora</span>
            </div>
            <span className="text-[11px] text-gio-text-muted">Tema de áudio dos sorteios</span>
          </div>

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

          <div className="flex flex-col sm:flex-row gap-2">
            <select
              id="cfg-page-winner-sound"
              aria-label="Selecionar tema sonoro do sorteio"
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
                <option key={option.id} value={option.id} className="bg-gio-surface text-gio-text-primary">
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

          <label htmlFor="cfg-page-sound-enabled" className="flex items-center gap-2.5 text-xs font-semibold text-gio-text-primary cursor-pointer select-none">
            <input
              id="cfg-page-sound-enabled"
              type="checkbox"
              checked={settings.soundEnabled !== false}
              onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
              className="w-4 h-4 rounded bg-gio-bg-deep border-gio-border accent-[var(--gio-primary)] cursor-pointer"
            />
            <span>Habilitar efeitos sonoros e fanfarras neste sorteio</span>
          </label>
        </div>

        <div className="pt-4 border-t border-gio-border">
          <label
            htmlFor="cfg-page-clear-participants-on-finish"
            className="flex items-start gap-2.5 text-xs font-semibold text-gio-text-primary cursor-pointer select-none"
          >
            <input
              id="cfg-page-clear-participants-on-finish"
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
                Facilita sorteios recorrentes: esvazia a lista de participantes automaticamente logo após revelar o ganhador, preservando o histórico de vencedores.
              </span>
            </span>
          </label>
        </div>
      </div>

      {/* Host Public Identification for Participants */}
      <div className="bg-gio-surface border border-gio-border rounded-2xl p-4 sm:p-6 shadow-[var(--gio-shadow-sm)] space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-gio-border">
          <User className="w-5 h-5 text-[#7CA0FF]" />
          <h2 className="font-display font-bold text-lg text-gio-text-primary">Identificação para os Participantes</h2>
        </div>

        <p className="text-xs text-gio-text-secondary leading-relaxed">
          Essas informações aparecem na aba <b className="text-gio-text-primary">Portal e Consulta</b> para que seus participantes tenham certeza de que
          estão no sorteio certo.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div>
            <label htmlFor="cfg-organizer-name" className="block text-xs font-semibold text-gio-text-secondary mb-1.5">
              Nome do Sorteador ou Canal
            </label>
            <input
              id="cfg-organizer-name"
              type="text"
              value={settings.organizerName || ''}
              onChange={(e) => onUpdateSettings({ organizerName: e.target.value })}
              placeholder="Ex: Canal do Pedro, Gusta Games, Rifa Solidária"
              className="w-full min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3.5 py-2.5 text-sm text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-gio-primary"
            />
          </div>

          <div>
            <label htmlFor="cfg-raffle-title" className="block text-xs font-semibold text-gio-text-secondary mb-1.5">
              Título do Sorteio
            </label>
            <input
              id="cfg-raffle-title"
              type="text"
              value={settings.raffleTitle || ''}
              onChange={(e) => onUpdateSettings({ raffleTitle: e.target.value })}
              placeholder="Ex: Sorteio Especial de 1000 Moedas"
              className="w-full min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3.5 py-2.5 text-sm text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-gio-primary"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="cfg-raffle-code" className="block text-xs font-semibold text-gio-text-secondary mb-1.5">
              Código Único de Consulta (para participantes digitarem)
            </label>
            <div className="flex flex-col min-[380px]:flex-row gap-2 min-w-0">
              <input
                id="cfg-raffle-code"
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
                  notify(`Novo código gerado: #${newCode}`);
                }}
                className="min-h-[44px] px-4 py-2.5 bg-[var(--gio-primary-soft)] hover:bg-gio-primary border border-[var(--gio-primary-border)] text-[#93B4FF] hover:text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span>Gerar Novo</span>
              </button>
            </div>
            <p className="text-[11px] text-gio-text-muted mt-1">
              Os participantes podem digitar esse código no Portal para carregar automaticamente seus bilhetes.
            </p>
          </div>
        </div>
      </div>

      {/* Backup and Export Card */}
      <div className="bg-gio-surface border border-gio-border rounded-2xl p-4 sm:p-6 shadow-[var(--gio-shadow-sm)] space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-gio-border">
          <Download className="w-5 h-5 text-[#7CA0FF]" />
          <h2 className="font-display font-bold text-lg text-gio-text-primary">Backup e Exportação</h2>
        </div>

        <p className="text-xs text-gio-text-secondary leading-relaxed">
          Seus dados são salvos automaticamente no navegador deste dispositivo. Baixe um arquivo de backup antes do
          sorteio para não correr risco de perder informações se trocar de navegador ou computador.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="min-h-[48px] flex items-center justify-center gap-2 p-3.5 rounded-xl bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border text-gio-text-primary font-bold text-xs transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#7CA0FF]" />
            <span>Baixar Backup Completo (.json)</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="min-h-[48px] flex items-center justify-center gap-2 p-3.5 rounded-xl bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border text-gio-text-primary font-bold text-xs transition cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#7CA0FF]" />
            <span>Exportar Planilha de Bilhetes (.csv)</span>
          </button>
        </div>

        {/* Restore options */}
        <div className="pt-4 border-t border-gio-border space-y-3">
          <div className="text-xs font-semibold text-gio-text-primary">Restaurar de um Backup</div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <input
              ref={restoreFileRef}
              type="file"
              accept=".json"
              aria-label="Selecionar arquivo de backup JSON"
              onChange={handleFileRestore}
              className="text-xs text-gio-text-secondary file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gio-primary file:text-white hover:file:bg-gio-primary-hover cursor-pointer w-full max-w-full min-w-0"
            />

            <button
              type="button"
              onClick={() => setIsJsonDrawerOpen(!isJsonDrawerOpen)}
              className="w-full sm:w-auto min-h-[44px] px-3 py-2 text-xs font-semibold text-[#7CA0FF] hover:bg-gio-surface-elevated rounded-lg whitespace-nowrap cursor-pointer shrink-0"
            >
              {isJsonDrawerOpen ? 'Fechar texto' : 'Colar texto JSON'}
            </button>
          </div>

          {isJsonDrawerOpen && (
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
          )}
        </div>

        {feedback && (
          <div className="p-3 bg-[#018D3E]/20 border border-[#018D3E]/40 rounded-xl text-xs font-medium text-[#2CE07A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#2CE07A] shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      {/* Utility Maintenance Card */}
      <div className="bg-gio-surface border border-gio-border rounded-2xl p-4 sm:p-6 shadow-[var(--gio-shadow-sm)] space-y-3">
        <div className="text-xs font-semibold text-gio-text-primary">Ações Rápidas de Manutenção</div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onResetCoinsOnly}
            className="min-h-[44px] px-4 py-2 text-xs font-semibold bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border text-gio-text-primary rounded-xl transition cursor-pointer"
          >
            Zerar moedas de todos (iniciar nova rodada)
          </button>
          <button
            type="button"
            onClick={onResetToSample}
            className="min-h-[44px] px-4 py-2 text-xs font-semibold bg-[var(--gio-primary-soft)] hover:bg-gio-primary border border-[var(--gio-primary-border)] text-[#93B4FF] hover:text-white rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Carregar Participantes de Exemplo</span>
          </button>
        </div>
      </div>
    </div>
  );
};
