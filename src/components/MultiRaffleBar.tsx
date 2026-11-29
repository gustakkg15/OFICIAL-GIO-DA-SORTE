import React from 'react';
import { ComputedRaffle, MesaViewMode, RaffleWorkspace } from '../types';
import { computeRaffle } from '../utils/raffle';
import {
  Plus,
  LayoutGrid,
  Layers,
  SlidersHorizontal,
  Copy,
  Trash2,
} from 'lucide-react';

interface MultiRaffleBarProps {
  raffles: RaffleWorkspace[];
  summariesById?: Record<string, ComputedRaffle>;
  activeRaffleId: string;
  viewMode: MesaViewMode;
  onSelectRaffle: (id: string) => void;
  onChangeViewMode: (mode: MesaViewMode) => void;
  onOpenCreate: () => void;
  onOpenEdit: (raffle: RaffleWorkspace) => void;
  onDuplicateRaffle: (id: string) => void;
  onDeleteRaffle: (id: string) => void;
}

export const MultiRaffleBar: React.FC<MultiRaffleBarProps> = React.memo(({
  raffles,
  summariesById,
  activeRaffleId,
  viewMode,
  onSelectRaffle,
  onChangeViewMode,
  onOpenCreate,
  onOpenEdit,
  onDuplicateRaffle,
  onDeleteRaffle,
}) => {
  return (
    <section
      aria-label="Salas de sorteio"
      className="gio-glass-panel rounded-[20px] px-3.5 py-3 sm:px-4 sm:py-3.5 space-y-2.5 overflow-hidden"
    >
      {/* Top Toolbar: Title + Mode Toggle + New Raffle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="font-display text-sm font-bold text-white leading-tight whitespace-nowrap">
            Salas de Sorteio
          </h2>
          <span aria-hidden="true" className="text-[#4B6B9E] text-xs">·</span>
          <span className="text-xs text-[#9FB3D1] tabular-nums truncate">
            {raffles.length} {raffles.length === 1 ? 'sala ativa' : 'salas ativas'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {/* Segmented View Mode Switcher */}
          <div
            role="tablist"
            aria-label="Modo de visualização"
            className="flex-1 sm:flex-none grid grid-cols-2 sm:inline-flex items-center p-0.5 rounded-[var(--gio-radius-md)] bg-[#061026]/90 border border-[#3461B8]/40 gap-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'single'}
              onClick={() => onChangeViewMode('single')}
              className={`min-h-[38px] min-w-0 px-3 rounded-[calc(var(--gio-radius-md)-2px)] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer ${
                viewMode === 'single'
                  ? 'bg-[#0866F5] text-white shadow-sm'
                  : 'text-[#9FB3D1] hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Mesa Única</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'multi'}
              onClick={() => onChangeViewMode('multi')}
              className={`min-h-[38px] min-w-0 px-3 rounded-[calc(var(--gio-radius-md)-2px)] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer ${
                viewMode === 'multi'
                  ? 'bg-[#0866F5] text-white shadow-sm'
                  : 'text-[#9FB3D1] hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate tabular-nums">Múltiplos ({raffles.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCreate}
            className="min-h-[40px] px-4 rounded-[var(--gio-radius-md)] gio-btn-hero-cta text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 gio-transition whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97]"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Novo Sorteio</span>
          </button>
        </div>
      </div>

      {/* Horizontal Room Tabs Strip */}
      <div className="flex items-stretch gap-2 overflow-x-auto pb-0.5">
        {raffles.map((raffle) => {
          const isActive = raffle.id === activeRaffleId && viewMode === 'single';
          const summary =
            summariesById?.[raffle.id] ?? computeRaffle(raffle.participants, raffle.settings, raffle.winners);

          return (
            <div
              key={raffle.id}
              className={`group relative flex items-center gap-1 rounded-[14px] border gio-transition shrink-0 min-w-[215px] max-w-[300px] overflow-hidden ${
                isActive
                  ? 'bg-[#0F234B]/90 border-[#5CA4FF]/65 shadow-[0_0_16px_rgba(8,102,245,0.22)]'
                  : 'bg-[#07122B]/75 border-[#294A8A]/40 hover:border-[#4980E8]/60'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelectRaffle(raffle.id);
                  if (viewMode === 'multi') {
                    onChangeViewMode('single');
                  }
                }}
                className="flex-1 min-w-0 px-3 py-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: raffle.accentColor }}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold text-white truncate">
                    {raffle.name}
                  </span>
                </div>
                <p className="text-[11px] text-[#9FB3D1] truncate mt-0.5 tabular-nums">
                  {summary.eligibleTickets.length.toLocaleString('pt-BR')} bilhetes · {raffle.participants.length}{' '}
                  {raffle.participants.length === 1 ? 'pessoa' : 'pessoas'}
                </p>
              </button>

              <div className="flex items-center pr-1 gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenEdit(raffle)}
                  title="Personalizar sorteio"
                  aria-label={`Personalizar ${raffle.name}`}
                  className="w-8 h-8 rounded-lg text-[#9FB3D1] hover:text-white hover:bg-white/10 flex items-center justify-center gio-transition cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicateRaffle(raffle.id)}
                  title="Duplicar sorteio"
                  aria-label={`Duplicar ${raffle.name}`}
                  className="w-8 h-8 rounded-lg text-[#9FB3D1] hover:text-white hover:bg-white/10 flex items-center justify-center gio-transition cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                {raffles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteRaffle(raffle.id)}
                    title="Excluir sorteio"
                    aria-label={`Excluir ${raffle.name}`}
                    className="w-8 h-8 rounded-lg text-[#9FB3D1] hover:text-rose-400 hover:bg-rose-500/15 flex items-center justify-center gio-transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
});
MultiRaffleBar.displayName = 'MultiRaffleBar';
