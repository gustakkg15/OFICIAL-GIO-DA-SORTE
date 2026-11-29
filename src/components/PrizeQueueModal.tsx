import React, { useState } from 'react';
import { Plus, Trash2, Trophy, ArrowUp, ArrowDown } from 'lucide-react';
import { RaffleSettings, PrizeTier, Winner } from '../types';
import { generateUid } from '../utils/raffle';
import { Modal } from './ui';

interface PrizeQueueModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: RaffleSettings;
  winners: Winner[];
  onUpdateSettings: (patch: Partial<RaffleSettings>) => void;
  onSetCurrentPrize: (prizeName: string) => void;
}

export const PrizeQueueModal: React.FC<PrizeQueueModalProps> = ({
  isOpen,
  onClose,
  settings,
  winners,
  onUpdateSettings,
  onSetCurrentPrize,
}) => {
  const [newPrizeName, setNewPrizeName] = useState('');

  const prizes = settings.prizes || [];

  const handleAddPrize = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrizeName.trim()) return;

    const newTier: PrizeTier = {
      id: generateUid(),
      name: newPrizeName.trim(),
      rank: prizes.length + 1,
    };

    const updated = [...prizes, newTier];
    onUpdateSettings({ prizes: updated });
    setNewPrizeName('');
  };

  const handleRemovePrize = (id: string) => {
    const updated = prizes.filter((p) => p.id !== id).map((p, idx) => ({ ...p, rank: idx + 1 }));
    onUpdateSettings({ prizes: updated });
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= prizes.length) return;

    const copy = [...prizes];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;

    const reordered = copy.map((p, idx) => ({ ...p, rank: idx + 1 }));
    onUpdateSettings({ prizes: reordered });
  };

  const firstPlace = winners[0];
  const secondPlace = winners[1];
  const thirdPlace = winners[2];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Fila de Prêmios & Pódio · GIO DA SORTE"
      subtitle="Organize os prêmios em sequência e acompanhe o pódio oficial"
      icon={<Trophy className="w-5 h-5" />}
      maxWidth="2xl"
    >
      {/* Visual Podium if winners exist */}
      {winners.length > 0 && (
        <div className="bg-gio-bg-deep border border-gio-border rounded-2xl p-5 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#7CA0FF] block text-center">
            Pódio Oficial dos Ganhadores
          </span>

          <div className="grid grid-cols-3 gap-2 items-end pt-4 min-h-[160px]">
            {/* 2nd Place */}
            <div className="flex flex-col items-center min-w-0">
              {secondPlace ? (
                <div className="text-center mb-2 w-full min-w-0 px-1">
                  <div className="text-xs font-bold text-gio-text-primary truncate">{secondPlace.name}</div>
                  <div className="text-[10px] font-mono text-gio-text-secondary truncate">#{secondPlace.number}</div>
                </div>
              ) : (
                <div className="text-[11px] text-gio-text-muted mb-2 truncate max-w-full">Aguardando</div>
              )}
              <div className="w-full bg-gio-surface-elevated h-20 rounded-t-xl flex flex-col items-center justify-center border-t-4 border-slate-400">
                <span className="font-display font-black text-xl text-gio-text-primary">2º</span>
                <span className="text-[10px] text-gio-text-secondary font-semibold">Prata</span>
              </div>
            </div>

            {/* 1st Place */}
            <div className="flex flex-col items-center min-w-0">
              {firstPlace ? (
                <div className="text-center mb-2 w-full min-w-0 px-1">
                  <div className="text-xs font-black text-[#93B4FF] truncate">{firstPlace.name}</div>
                  <div className="text-[10px] font-mono text-gio-text-secondary font-bold truncate">#{firstPlace.number}</div>
                </div>
              ) : (
                <div className="text-[11px] text-gio-text-muted mb-2 truncate max-w-full">Aguardando</div>
              )}
              <div className="w-full bg-gio-primary h-28 rounded-t-xl flex flex-col items-center justify-center shadow-[var(--gio-shadow-primary)] text-white border-t-4 border-amber-400">
                <Trophy className="w-5 h-5 text-amber-300 mb-0.5" />
                <span className="font-display font-black text-2xl leading-none">1º</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Ouro</span>
              </div>
            </div>

            {/* 3rd Place */}
            <div className="flex flex-col items-center min-w-0">
              {thirdPlace ? (
                <div className="text-center mb-2 w-full min-w-0 px-1">
                  <div className="text-xs font-bold text-gio-text-primary truncate">{thirdPlace.name}</div>
                  <div className="text-[10px] font-mono text-gio-text-secondary truncate">#{thirdPlace.number}</div>
                </div>
              ) : (
                <div className="text-[11px] text-gio-text-muted mb-2 truncate max-w-full">Aguardando</div>
              )}
              <div className="w-full bg-amber-500/20 h-14 rounded-t-xl flex flex-col items-center justify-center border-t-4 border-amber-500">
                <span className="font-display font-black text-lg text-amber-300">3º</span>
                <span className="text-[10px] text-amber-200 font-semibold">Bronze</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Prize Form */}
      <form onSubmit={handleAddPrize} className="space-y-2">
        <label htmlFor="prize-queue-input" className="block text-xs font-semibold text-gio-text-secondary">
          Cadastrar Prêmios para Rodadas Sequenciais
        </label>
        <div className="flex flex-wrap sm:flex-nowrap gap-2">
          <input
            id="prize-queue-input"
            type="text"
            value={newPrizeName}
            onChange={(e) => setNewPrizeName(e.target.value)}
            placeholder="Ex.: 1º Lugar - Smartphone, 2º Lugar - Fone de Ouvido..."
            className="flex-1 min-w-[180px] min-h-[44px] bg-gio-bg-deep border border-gio-border-strong rounded-xl px-3.5 py-2.5 text-sm text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-[#7CA0FF]"
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 py-2.5 bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-xs sm:text-sm rounded-xl transition flex items-center gap-1.5 shrink-0 shadow-[var(--gio-shadow-primary)] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar Prêmio</span>
          </button>
        </div>
      </form>

      {/* Auto-Sequential Draw Mode Settings */}
      <div className="bg-gio-bg-deep border border-gio-border rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-gio-text-primary block">Sorteio Sequencial Automático (Modo Drum)</span>
            <span className="text-[11px] text-gio-text-secondary block">
              Sortear automaticamente o próximo prêmio da fila após cada conclusão.
            </span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settings.autoSequentialPrizes)}
              onChange={(e) => onUpdateSettings({ autoSequentialPrizes: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gio-surface-elevated peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gio-primary"></div>
          </label>
        </div>

        {settings.autoSequentialPrizes && (
          <div className="pt-2 border-t border-gio-border flex items-center justify-between gap-3">
            <span className="text-xs text-gio-text-secondary">Atraso entre prêmios:</span>
            <select
              value={settings.sequentialPrizeDelayMs || 2500}
              onChange={(e) => onUpdateSettings({ sequentialPrizeDelayMs: Number(e.target.value) })}
              className="min-h-[36px] bg-gio-surface-elevated border border-gio-border-strong rounded-lg px-3 text-xs text-gio-text-primary focus:outline-none focus:border-[#7CA0FF]"
            >
              <option value={1500}>1.5 segundos (Rápido)</option>
              <option value={2500}>2.5 segundos (Recomendado)</option>
              <option value={4000}>4.0 segundos (Com suspense)</option>
              <option value={6000}>6.0 segundos (Pausa longa)</option>
            </select>
          </div>
        )}
      </div>

      {/* Prize Queue List */}
      <div className="space-y-2">
        <span className="text-xs font-semibold text-gio-text-secondary block">Fila de Prêmios Cadastrados:</span>
        {prizes.length === 0 ? (
          <div className="p-4 bg-gio-bg-deep border border-dashed border-gio-border-strong rounded-xl text-center text-xs text-gio-text-muted">
            Nenhum prêmio cadastrado na fila ainda.
          </div>
        ) : (
          <div className="space-y-2">
            {prizes.map((prize, idx) => (
              <div
                key={prize.id}
                className="p-3 bg-gio-bg-deep border border-gio-border rounded-xl flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-[#0131CD]/20 border border-[#0131CD]/35 text-[#93B4FF] font-bold text-xs flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-bold text-gio-text-primary truncate">{prize.name}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onSetCurrentPrize(prize.name);
                      onClose();
                    }}
                    className="min-h-[38px] px-3 py-1 text-xs font-bold bg-[#0131CD]/20 text-[#93B4FF] hover:bg-gio-primary hover:text-white border border-[#0131CD]/35 rounded-lg transition cursor-pointer"
                  >
                    Usar Agora
                  </button>

                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, 'up')}
                    aria-label="Mover para cima"
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center text-gio-text-secondary hover:text-gio-text-primary disabled:opacity-30 rounded-lg hover:bg-gio-surface-elevated cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled={idx === prizes.length - 1}
                    onClick={() => handleMove(idx, 'down')}
                    aria-label="Mover para baixo"
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center text-gio-text-secondary hover:text-gio-text-primary disabled:opacity-30 rounded-lg hover:bg-gio-surface-elevated cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRemovePrize(prize.id)}
                    aria-label={`Remover ${prize.name}`}
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center text-gio-text-muted hover:text-rose-300 hover:bg-rose-500/15 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
};
