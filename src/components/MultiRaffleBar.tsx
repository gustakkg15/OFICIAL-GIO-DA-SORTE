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
      aria-label="Gerenciador de salas de sorteio"
      className="gio-glass-panel rounded-[22px] p-3.5 sm:p-4 space-y-3 overflow-hidden"
    >
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-[#0866F5]/20 border border-[#3898FF]/45 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(8,102,245,0.28)]">
            <Layers className="w-4 h-4 text-[#7CA0FF]" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-white leading-tight truncate">
              Salas de Sorteio
            </h2>
            <p className="text-xs text-[#9FB3D1] tabular-nums truncate">
              {raffles.length} {raffles.length === 1 ? 'sala configurada' : 'salas simultâneas'} · Controle independente por mesa
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 min-w-0">
          {/* Luminous Pill Mode Switcher — full-width 2-col grid on <640px prevents 320px overflow */}
          <div
            role="tablist"
            aria-label="Modo de visualização da Mesa"
            className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex items-center p-1 rounded-full bg-[#061026]/90 border border-[#3461B8]/45 gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'single'}
              onClick={() => onChangeViewMode('single')}
              className={`min-h-[42px] sm:min-h-[40px] min-w-0 px-2.5 sm:px-3.5 rounded-full text-[11.5px] sm:text-xs font-bold flex items-center justify-center gap-1.5 gio-transition cursor-pointer ${
                viewMode === 'single'
                  ? 'gio-btn-nav-active text-white'
                  : 'text-[#9FB3D1] hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Mesa Única</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'multi'}
              onClick={() => onChangeViewMode('multi')}
              className={`min-h-[42px] sm:min-h-[40px] min-w-0 px-2.5 sm:px-3.5 rounded-full text-[11.5px] sm:text-xs font-bold flex items-center justify-center gap-1.5 gio-transition cursor-pointer ${
                viewMode === 'multi'
                  ? 'gio-btn-nav-active text-white'
                  : 'text-[#9FB3D1] hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate tabular-nums">Múltiplos ({raffles.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCreate}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-4 rounded-full gio-btn-hero-cta text-white text-xs font-bold flex items-center justify-center gap-1.5 gio-transition whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Novo Sorteio</span>
          </button>
        </div>
      </div>

      {/* Horizontal Luminous Room Switcher Strip */}
      <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
        {raffles.map((raffle) => {
          const isActive = raffle.id === activeRaffleId;
          const summary = summariesById?.[raffle.id] ?? computeRaffle(raffle.participants, raffle.settings, raffle.winners);

          return (
            <div
              key={raffle.id}
              className={`group relative flex items-center gap-1.5 rounded-2xl border gio-transition shrink-0 min-w-[236px] max-w-[320px] overflow-hidden ${
                isActive && viewMode === 'single'
                  ? 'bg-[#0F234B]/90 border-[#5CA4FF]/65 shadow-[0_0_20px_rgba(8,102,245,0.28)]'
                  : 'bg-[#07122B]/85 border-[#294A8A]/45 hover:border-[#4980E8]/60'
              }`}
            >
              <div
                className="absolute top-0 inset-x-0 h-[2px]"
                style={{
                  backgroundColor: raffle.accentColor,
                  opacity: isActive && viewMode === 'single' ? 1 : 0.45,
                }}
              />

              <button
                type="button"
                onClick={() => {
                  onSelectRaffle(raffle.id);
                  if (viewMode === 'multi') {
                    onChangeViewMode('single');
                  }
                }}
                className="flex-1 min-w-0 px-3.5 py-2.5 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: raffle.accentColor }}
                  />
                  <span className="text-xs font-bold text-white truncate">
                    {raffle.name}
                  </span>
                </div>
                <p className="text-[11px] text-[#9FB3D1] truncate mt-0.5 tabular-nums">
                  {raffle.settings.currentPrize || 'Prêmio Oficial'} · {summary.eligibleTickets.length.toLocaleString('pt-BR')} bilhetes
                </p>
              </button>

              <div className="flex items-center pr-1.5 gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenEdit(raffle)}
                  title="Personalizar sorteio"
                  aria-label={`Personalizar ${raffle.name}`}
                  className="w-10 h-10 rounded-full text-[#9FB3D1] hover:text-white hover:bg-white/10 flex items-center justify-center gio-transition cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicateRaffle(raffle.id)}
                  title="Duplicar sorteio"
                  aria-label={`Duplicar ${raffle.name}`}
                  className="w-10 h-10 rounded-full text-[#9FB3D1] hover:text-white hover:bg-white/10 flex items-center justify-center gio-transition cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                {raffles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteRaffle(raffle.id)}
                    title="Excluir sorteio"
                    aria-label={`Excluir ${raffle.name}`}
                    className="w-10 h-10 rounded-full text-[#9FB3D1] hover:text-rose-400 hover:bg-rose-500/15 flex items-center justify-center gio-transition cursor-pointer"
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
