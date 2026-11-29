import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  FlaskConical,
  Users,
  Coins,
  RefreshCw,
  CheckCircle2,
  Download,
  Sparkles,
  AlertTriangle,
  Ticket,
} from 'lucide-react';
import { Participant, RaffleSettings } from '../types';
import { generateUid, secureRandomInt } from '../utils/raffle';
import { Modal } from './ui';

interface TestParticipantGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentParticipantsCount: number;
  settings: RaffleSettings;
  onApplyGenerated: (generated: Participant[], replace: boolean) => void;
}

type NameStyle = 'brazilian' | 'tiktok' | 'numbered';
type CoinProfile = 'realistic' | 'uniform' | 'equal' | 'with_incomplete';

const FIRST_NAMES = [
  'Ana', 'Bruno', 'Carla', 'Diego', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique',
  'Isabela', 'João', 'Kamila', 'Lucas', 'Mariana', 'Natália', 'Otávio', 'Paula',
  'Rafael', 'Sofia', 'Thiago', 'Vitória', 'Wesley', 'Yasmin', 'Zeca', 'Beatriz',
  'Caio', 'Daniela', 'Enzo', 'Fernanda', 'Gustavo', 'Helena', 'Igor', 'Júlia',
  'Larissa', 'Mateus', 'Nicole', 'Pedro', 'Renata', 'Samuel', 'Tatiana', 'Vinícius',
];

const LAST_NAMES = [
  'Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves', 'Pereira',
  'Lima', 'Gomes', 'Costa', 'Ribeiro', 'Martins', 'Carvalho', 'Almeida', 'Lopes',
  'Soares', 'Fernandes', 'Vieira', 'Barbosa', 'Rocha', 'Dias', 'Nascimento', 'Mendes',
  'Nunes', 'Moreira', 'Cardoso', 'Teixeira', 'Moura', 'Cavalcanti',
];

const HANDLE_PREFIXES = [
  'lucas', 'bia', 'gusta', 'mari', 'leo', 'duda', 'rafa', 'juju', 'pedro', 'lari',
  'thiago', 'kaue', 'vivi', 'enzo', 'nathy', 'matheus', 'luana', 'bruno', 'isa', 'caio',
];

const HANDLE_SUFFIXES = [
  'live', 'gamer', 'oficial', 'play', 'top', 'vip', 'sorte', 'stream', 'tk', 'br',
  '99', '2026', 'clips', 'tv', 'ff', 'rp', 'coins', 'pro', 'daily', 'hub',
];

export const TestParticipantGeneratorModal: React.FC<TestParticipantGeneratorModalProps> = ({
  isOpen,
  onClose,
  currentParticipantsCount,
  settings,
  onApplyGenerated,
}) => {
  const rate = Math.max(1, settings.rate || 100);

  const [count, setCount] = useState<number>(20);
  const [nameStyle, setNameStyle] = useState<NameStyle>('brazilian');
  const [coinProfile, setCoinProfile] = useState<CoinProfile>('realistic');
  const [minCoins, setMinCoins] = useState<number>(rate);
  const [maxCoins, setMaxCoins] = useState<number>(rate * 8);
  const [replaceExisting, setReplaceExisting] = useState<boolean>(true);
  const [rollVersion, setRollVersion] = useState<number>(0);

  useEffect(() => {
    if (isOpen) {
      setMinCoins((prev) => (prev <= 0 ? rate : prev));
      setMaxCoins((prev) => (prev <= rate ? rate * 8 : prev));
    }
  }, [isOpen, rate]);

  const buildParticipants = useCallback((): Participant[] => {
    const safeCount = Math.max(1, Math.min(1000, count || 1));
    const safeMin = Math.max(0, Math.min(minCoins, maxCoins));
    const safeMax = Math.max(safeMin, maxCoins);
    const usedNames = new Set<string>();
    const list: Participant[] = [];
    const baseTime = Date.now();

    for (let i = 0; i < safeCount; i++) {
      let name = '';

      if (nameStyle === 'numbered') {
        const pad = safeCount >= 100 ? 3 : 2;
        name = `Teste #${String(i + 1).padStart(pad, '0')}`;
      } else if (nameStyle === 'tiktok') {
        let attempts = 0;
        do {
          const p = HANDLE_PREFIXES[secureRandomInt(HANDLE_PREFIXES.length)];
          const s = HANDLE_SUFFIXES[secureRandomInt(HANDLE_SUFFIXES.length)];
          const sep = secureRandomInt(2) === 0 ? '_' : '.';
          const num = attempts > 2 ? String(secureRandomInt(900) + 100) : '';
          name = `@${p}${sep}${s}${num}`;
          attempts++;
        } while (usedNames.has(name.toLowerCase()) && attempts < 25);
        if (usedNames.has(name.toLowerCase())) {
          name = `@user_teste_${i + 1}`;
        }
      } else {
        let attempts = 0;
        do {
          const first = FIRST_NAMES[secureRandomInt(FIRST_NAMES.length)];
          const last = LAST_NAMES[secureRandomInt(LAST_NAMES.length)];
          const suffix = attempts > 3 ? ` ${i + 1}` : '';
          name = `${first} ${last}${suffix}`;
          attempts++;
        } while (usedNames.has(name.toLowerCase()) && attempts < 25);
        if (usedNames.has(name.toLowerCase())) {
          name = `Participante ${i + 1}`;
        }
      }

      usedNames.add(name.toLowerCase());

      let coins = safeMin;
      const span = safeMax - safeMin + 1;

      if (coinProfile === 'equal') {
        coins = safeMin;
      } else if (coinProfile === 'uniform') {
        coins = safeMin + secureRandomInt(span);
      } else if (coinProfile === 'with_incomplete') {
        if (secureRandomInt(10) < 3 && rate > 1) {
          coins = Math.max(1, secureRandomInt(rate));
        } else {
          coins = safeMin + secureRandomInt(span);
        }
      } else {
        const tierRoll = secureRandomInt(100);
        if (tierRoll < 55) {
          const lowSpan = Math.max(1, Math.floor(span * 0.25));
          coins = safeMin + secureRandomInt(lowSpan);
        } else if (tierRoll < 88) {
          const midStart = safeMin + Math.floor(span * 0.2);
          const midSpan = Math.max(1, Math.floor(span * 0.45));
          coins = midStart + secureRandomInt(midSpan);
        } else {
          const highStart = safeMin + Math.floor(span * 0.65);
          const highSpan = Math.max(1, safeMax - highStart + 1);
          coins = highStart + secureRandomInt(highSpan);
        }
      }

      if (coins >= 20 && coinProfile !== 'equal' && coinProfile !== 'with_incomplete') {
        coins = Math.round(coins / 5) * 5;
      }

      list.push({
        id: generateUid() + '_' + i,
        name,
        coins: Math.max(0, coins),
        addedAt: baseTime - (safeCount - i) * 100,
      });
    }

    return list;
  }, [count, nameStyle, coinProfile, minCoins, maxCoins, rate, rollVersion]);

  const previewList = useMemo(() => {
    if (!isOpen) return [];
    return buildParticipants();
  }, [isOpen, buildParticipants]);

  const totalCoins = previewList.reduce((sum, p) => sum + p.coins, 0);
  const totalEstimatedTickets = previewList.reduce((sum, p) => sum + Math.floor(p.coins / rate), 0);
  const withoutTicketsCount = previewList.filter((p) => p.coins < rate).length;
  const exceedsCapacity = totalEstimatedTickets > settings.total;

  const applyPreset = (presetCount: number, style: NameStyle, profile: CoinProfile) => {
    setCount(presetCount);
    setNameStyle(style);
    setCoinProfile(profile);
    setMinCoins(rate);
    setMaxCoins(rate * (presetCount >= 50 ? 12 : 8));
    setRollVersion((v) => v + 1);
  };

  const handleDownloadCsv = () => {
    const header = 'Nome;Moedas\n';
    const rows = previewList.map((p) => `${p.name};${p.coins}`).join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `teste_${previewList.length}_participantes_gio_da_sorte.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirm = () => {
    onApplyGenerated(previewList, replaceExisting);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Gerador de Participantes para Teste"
      subtitle="Crie listas simuladas em segundos para testar globo, roleta, bilhetes e probabilidades"
      icon={<FlaskConical className="w-5 h-5" />}
      maxWidth="2xl"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border-strong text-gio-text-primary text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              title="Baixar lista gerada em CSV para testar importação de planilhas"
              className="min-h-[44px] px-3.5 py-2 bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border-strong text-[#93B4FF] text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Baixar .CSV</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="min-h-[44px] px-5 py-2.5 bg-gio-primary hover:bg-gio-primary-hover text-white text-xs font-bold rounded-xl transition shadow-[var(--gio-shadow-primary)] flex items-center gap-1.5 active:scale-95 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-[#2CE07A]" />
            <span>
              <Sparkles className="w-3.5 h-3.5 inline mr-1" />
              Aplicar {previewList.length} Participantes de Teste
            </span>
          </button>
        </div>
      }
    >
      {/* Quick Presets */}
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-gio-text-secondary block mb-2">
          Cenários Rápidos de Teste
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => applyPreset(10, 'brazilian', 'realistic')}
            className="min-h-[56px] px-3 py-2 rounded-xl bg-gio-bg-deep hover:bg-[#0131CD]/15 border border-gio-border hover:border-[#7CA0FF]/50 text-left transition cursor-pointer"
          >
            <span className="block text-xs font-bold text-gio-text-primary">Live Pequena</span>
            <span className="text-[11px] text-gio-text-secondary">10 pessoas · Realista</span>
          </button>
          <button
            type="button"
            onClick={() => applyPreset(30, 'tiktok', 'realistic')}
            className="min-h-[56px] px-3 py-2 rounded-xl bg-gio-bg-deep hover:bg-[#0131CD]/15 border border-gio-border hover:border-[#7CA0FF]/50 text-left transition cursor-pointer"
          >
            <span className="block text-xs font-bold text-gio-text-primary">Live Média</span>
            <span className="text-[11px] text-gio-text-secondary">30 @handles · TikTok</span>
          </button>
          <button
            type="button"
            onClick={() => applyPreset(100, 'brazilian', 'with_incomplete')}
            className="min-h-[56px] px-3 py-2 rounded-xl bg-gio-bg-deep hover:bg-[#0131CD]/15 border border-gio-border hover:border-[#7CA0FF]/50 text-left transition cursor-pointer"
          >
            <span className="block text-xs font-bold text-gio-text-primary">Grande Sorteio</span>
            <span className="text-[11px] text-gio-text-secondary">100 pessoas · Misto</span>
          </button>
          <button
            type="button"
            onClick={() => applyPreset(300, 'numbered', 'uniform')}
            className="min-h-[56px] px-3 py-2 rounded-xl bg-gio-bg-deep hover:bg-[#0131CD]/15 border border-gio-border hover:border-[#7CA0FF]/50 text-left transition cursor-pointer"
          >
            <span className="block text-xs font-bold text-gio-text-primary">Teste de Carga</span>
            <span className="text-[11px] text-gio-text-secondary">300 numerados</span>
          </button>
        </div>
      </div>

      {/* Configuration Controls */}
      <div className="bg-gio-bg-deep border border-gio-border rounded-2xl p-4 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="gen-count" className="text-xs font-bold text-gio-text-primary flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#7CA0FF]" />
              Quantidade de Participantes
            </label>
            <input
              id="gen-count"
              type="number"
              min={1}
              max={1000}
              value={count}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                setCount(isNaN(v) ? 1 : Math.min(1000, Math.max(1, v)));
              }}
              className="w-20 min-h-[38px] bg-gio-surface border border-gio-border-strong rounded-lg px-2.5 py-1 text-xs text-right font-mono font-bold text-gio-text-primary focus:outline-none focus:border-[#7CA0FF]"
            />
          </div>
          <input
            type="range"
            min={1}
            max={300}
            value={Math.min(300, count)}
            onChange={(e) => setCount(parseInt(e.target.value, 10))}
            aria-label="Controle deslizante de quantidade de participantes"
            className="w-full accent-[#0131CD] cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gio-border">
          <div>
            <label htmlFor="gen-name-style" className="block text-xs font-bold text-gio-text-secondary mb-1.5">
              Formato dos Nomes
            </label>
            <select
              id="gen-name-style"
              value={nameStyle}
              onChange={(e) => setNameStyle(e.target.value as NameStyle)}
              className="w-full min-h-[42px] bg-gio-surface border border-gio-border-strong rounded-xl px-3 py-2 text-xs text-gio-text-primary focus:outline-none focus:border-[#7CA0FF]"
            >
              <option value="brazilian">Nomes Brasileiros (Ana Beatriz...)</option>
              <option value="tiktok">@Handles estilo Live (@lucas.play...)</option>
              <option value="numbered">Sequencial (Teste #01, Teste #02...)</option>
            </select>
          </div>

          <div>
            <label htmlFor="gen-coin-profile" className="block text-xs font-bold text-gio-text-secondary mb-1.5">
              Distribuição de Moedas
            </label>
            <select
              id="gen-coin-profile"
              value={coinProfile}
              onChange={(e) => setCoinProfile(e.target.value as CoinProfile)}
              className="w-full min-h-[42px] bg-gio-surface border border-gio-border-strong rounded-xl px-3 py-2 text-xs text-gio-text-primary focus:outline-none focus:border-[#7CA0FF]"
            >
              <option value="realistic">Realista de Live (Muitos médios, poucos VIPs)</option>
              <option value="uniform">Aleatória Uniforme (Mesma chance na faixa)</option>
              <option value="with_incomplete">Incluir sem bilhete (&lt; {rate} moedas)</option>
              <option value="equal">Chances Iguais (Todos com o valor mínimo)</option>
            </select>
          </div>

          <div>
            <label htmlFor="gen-min-coins" className="block text-xs font-bold text-gio-text-secondary mb-1">
              {coinProfile === 'equal' ? 'Moedas Fixas por Pessoa' : 'Mínimo de Moedas'}
            </label>
            <div className="relative">
              <input
                id="gen-min-coins"
                type="number"
                min={0}
                step={10}
                value={minCoins}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  setMinCoins(isNaN(v) || v < 0 ? 0 : v);
                }}
                className="w-full min-h-[42px] bg-gio-surface border border-gio-border-strong rounded-xl pl-3 pr-8 py-2 text-xs text-gio-text-primary font-mono font-bold focus:outline-none focus:border-[#7CA0FF]"
              />
              <Coins className="w-3.5 h-3.5 text-[#7CA0FF] absolute right-3 top-3 pointer-events-none" />
            </div>
          </div>

          {coinProfile !== 'equal' && (
            <div>
              <label htmlFor="gen-max-coins" className="block text-xs font-bold text-gio-text-secondary mb-1">
                Máximo de Moedas
              </label>
              <div className="relative">
                <input
                  id="gen-max-coins"
                  type="number"
                  min={minCoins}
                  step={50}
                  value={maxCoins}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    setMaxCoins(isNaN(v) || v < 0 ? 0 : v);
                  }}
                  className="w-full min-h-[42px] bg-gio-surface border border-gio-border-strong rounded-xl pl-3 pr-8 py-2 text-xs text-gio-text-primary font-mono font-bold focus:outline-none focus:border-[#7CA0FF]"
                />
                <Coins className="w-3.5 h-3.5 text-amber-400 absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-gio-border flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-gio-text-secondary cursor-pointer">
              <input
                type="radio"
                name="test_gen_mode"
                checked={replaceExisting}
                onChange={() => setReplaceExisting(true)}
                className="accent-[#0131CD]"
              />
              <span>Substituir lista atual ({currentParticipantsCount})</span>
            </label>
            <label className="flex items-center gap-2 text-gio-text-secondary cursor-pointer">
              <input
                type="radio"
                name="test_gen_mode"
                checked={!replaceExisting}
                onChange={() => setReplaceExisting(false)}
                className="accent-[#0131CD]"
              />
              <span>Somar aos participantes atuais</span>
            </label>
          </div>

          <button
            type="button"
            onClick={() => setRollVersion((v) => v + 1)}
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-gio-surface-elevated hover:bg-[#0131CD]/20 border border-gio-border-strong text-[#93B4FF] font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sortear Novos Valores</span>
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        <div className="bg-gio-bg-deep p-2.5 sm:p-3 rounded-xl border border-gio-border text-center min-w-0">
          <span className="text-[10px] text-gio-text-secondary uppercase tracking-wider block truncate">Participantes</span>
          <span className="text-sm sm:text-lg font-mono font-black tabular-nums text-gio-text-primary truncate block">
            {previewList.length.toLocaleString('pt-BR')}
          </span>
        </div>
        <div className="bg-[#0131CD]/15 p-2.5 sm:p-3 rounded-xl border border-[#0131CD]/35 text-center min-w-0">
          <span className="text-[10px] text-gio-text-secondary uppercase tracking-wider block truncate">Total de Moedas</span>
          <span className="text-sm sm:text-lg font-mono font-black tabular-nums text-[#7CA0FF] truncate block">
            {totalCoins.toLocaleString('pt-BR')}
          </span>
        </div>
        <div className="bg-[#018D3E]/15 p-2.5 sm:p-3 rounded-xl border border-[#018D3E]/40 text-center min-w-0">
          <span className="text-[10px] text-gio-text-secondary uppercase tracking-wider block truncate">Bilhetes Gerados</span>
          <span
            className={`text-sm sm:text-lg font-mono font-black tabular-nums truncate block ${
              exceedsCapacity ? 'text-amber-300' : 'text-[#2CE07A]'
            }`}
          >
            {totalEstimatedTickets.toLocaleString('pt-BR')}
          </span>
        </div>
      </div>

      {exceedsCapacity && (
        <div className="p-3 bg-amber-500/15 border border-amber-500/35 rounded-xl text-xs text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>
            Os bilhetes gerados (<b>{totalEstimatedTickets}</b>) ultrapassam o limite atual do sorteio (
            <b>{settings.total}</b>). Isso é ótimo para testar o aviso de limite ou você pode aumentar a quantidade
            de números nas Configurações do Sorteio.
          </span>
        </div>
      )}

      {/* Live Preview */}
      <div className="bg-gio-bg-deep border border-gio-border rounded-2xl p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-gio-text-primary flex items-center gap-1.5">
            <Ticket className="w-3.5 h-3.5 text-[#7CA0FF]" />
            Prévia da Amostra ({Math.min(6, previewList.length)} de {previewList.length})
          </span>
          {withoutTicketsCount > 0 && (
            <span className="text-[11px] text-gio-text-secondary">
              {withoutTicketsCount} sem bilhete (&lt; {rate} moedas)
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto">
          {previewList.slice(0, 6).map((p) => {
            const tickets = Math.floor(p.coins / rate);
            return (
              <div
                key={p.id}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-gio-surface border border-gio-border text-xs"
              >
                <span className="font-bold text-gio-text-primary truncate pr-2">{p.name}</span>
                <div className="flex items-center gap-2 shrink-0 font-mono">
                  <span className="text-[#7CA0FF] font-bold">{p.coins}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#0131CD]/20 text-[#93B4FF] border border-[#0131CD]/35 font-bold">
                    {tickets} {tickets === 1 ? 'bilhete' : 'bilhetes'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
};
