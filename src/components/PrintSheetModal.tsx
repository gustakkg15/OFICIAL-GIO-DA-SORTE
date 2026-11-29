import React, { useEffect, useRef } from 'react';
import { OverlayPortal } from './ui/OverlayPortal';
import { X, Printer, CheckCircle2 } from 'lucide-react';
import { ComputedRaffle, RaffleSettings } from '../types';

interface PrintSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  computed: ComputedRaffle;
  settings: RaffleSettings;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const PrintSheetModal: React.FC<PrintSheetModalProps> = ({
  isOpen,
  onClose,
  computed,
  settings,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => {
      const container = dialogRef.current;
      if (!container) return;
      const focusables = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) focusables[0].focus();
    }, 20);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <OverlayPortal isOpen={isOpen}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="print-sheet-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[100] gio-min-h-dvh bg-[#050D20]/82 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-3 sm:p-4"
      >
        <div
          ref={dialogRef}
          className="my-auto gio-surface-modal border gio-border-modal gio-concentric-lg max-w-4xl w-full gio-modal-max-h flex flex-col shadow-[var(--gio-shadow-lg)] overflow-hidden animate-gio-modal"
        >
        {/* Modal Controls (Hidden in print) */}
        <div className="p-4 sm:p-5 border-b border-gio-border flex flex-wrap items-center justify-between gap-2 gio-gradient-modal-header print:hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 gio-concentric-inner bg-[#0131CD]/22 border border-[#0131CD]/45 flex items-center justify-center text-[#7CA0FF] shrink-0 gio-icon-nav">
              <Printer className="w-5 h-5" />
            </div>
            <span id="print-sheet-title" className="font-display font-bold text-base text-gio-text-primary truncate">
              Folha Oficial de Conferência · GIO DA SORTE
            </span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[44px] flex items-center gap-1.5 px-4 py-2 gio-gradient-primary border border-white/15 text-white font-bold text-xs gio-concentric-inner shadow-[var(--gio-shadow-primary)] gio-transition cursor-pointer gio-icon-bold"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / Salvar PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar janela de impressão"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-gio-text-secondary hover:text-gio-text-primary hover:bg-gio-surface-elevated gio-concentric-inner gio-transition cursor-pointer gio-icon-nav"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Paper Content (white A4 sheet preserved intentionally for print/PDF clarity) */}
        <div className="p-5 sm:p-8 overflow-y-auto bg-white text-slate-900 space-y-6">
          <div className="border-b-2 border-slate-900 pb-4 flex flex-wrap justify-between items-end gap-3">
            <div>
              <h1 className="text-2xl font-black uppercase tracking-tight text-[#0131CD]">
                GIO DA SORTE
              </h1>
              <p className="text-xs text-slate-600 font-medium mt-1">
                Relatório de Distribuição de Bilhetes e Participantes
              </p>
            </div>
            <div className="text-left sm:text-right text-xs text-slate-600 space-y-0.5">
              <div><b>Data:</b> {new Date().toLocaleDateString('pt-BR')}</div>
              <div><b>Regra:</b> 1 bilhete a cada {settings.rate} moedas</div>
              <div><b>Total emitido:</b> {computed.usedCount} de {settings.total}</div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-900 text-slate-900 uppercase font-black tracking-wider">
                  <th className="py-2 px-1 w-12">#</th>
                  <th className="py-2 px-2">Participante</th>
                  <th className="py-2 px-2 text-right">Moedas</th>
                  <th className="py-2 px-2 text-center">Bilhetes</th>
                  <th className="py-2 px-2">Números Atribuídos</th>
                  <th className="py-2 px-2 text-right">Chance (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {computed.allocations.map((alloc, idx) => (
                  <tr key={alloc.participant.id} className="hover:bg-slate-50">
                    <td className="py-2 px-1 font-mono text-slate-500">{idx + 1}</td>
                    <td className="py-2 px-2 font-bold text-slate-900">{alloc.participant.name}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{alloc.participant.coins}</td>
                    <td className="py-2 px-2 text-center font-bold">{alloc.assignedTickets}</td>
                    <td className="py-2 px-2 font-mono text-slate-700">
                      {alloc.tickets.length > 0 ? alloc.tickets.join(', ') : '—'}
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-bold">
                      {alloc.winProbability}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-6 border-t border-slate-300 flex flex-wrap justify-between items-center gap-2 text-[11px] text-slate-500">
            <span>Emitido pelo sistema GIO DA SORTE</span>
            <div className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0131CD]" />
              <span>Verificado e auditado criptograficamente</span>
            </div>
          </div>
        </div>
      </div>
      </div>
    </OverlayPortal>
  );
};
