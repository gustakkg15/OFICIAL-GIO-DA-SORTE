import React, { useState, useEffect } from 'react';
import { ShieldCheck, Play, CheckCircle2, Copy, BarChart2, Sparkles } from 'lucide-react';
import { ComputedRaffle, RaffleSettings, Participant, MonteCarloResult } from '../types';
import { generateRosterHash, runMonteCarloSimulation } from '../utils/hash';
import { Modal } from './ui';

interface MonteCarloModalProps {
  isOpen: boolean;
  onClose: () => void;
  computed: ComputedRaffle;
  settings: RaffleSettings;
  participants: Participant[];
}

export const MonteCarloModal: React.FC<MonteCarloModalProps> = ({
  isOpen,
  onClose,
  computed,
  settings,
  participants,
}) => {
  const [hash, setHash] = useState<string>('');
  const [copiedHash, setCopiedHash] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationResults, setSimulationResults] = useState<MonteCarloResult[]>([]);

  useEffect(() => {
    if (isOpen) {
      generateRosterHash(participants, settings).then(setHash);
    }
  }, [isOpen, participants, settings]);

  const handleCopyHash = () => {
    navigator.clipboard.writeText(hash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  const handleRunSimulation = () => {
    setIsSimulating(true);
    setTimeout(() => {
      const results = runMonteCarloSimulation(computed, 10000);
      setSimulationResults(results);
      setIsSimulating(false);
    }, 250);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Auditoria de Honestidade & Simulação de Monte Carlo"
      subtitle="Prova criptográfica SHA-256 e verificação estatística de imparcialidade"
      icon={<ShieldCheck className="w-5 h-5" />}
      maxWidth="2xl"
    >
      <div className="space-y-6 text-xs sm:text-sm text-gio-text-secondary">
        {/* Cryptographic SHA-256 Seal */}
        <div className="bg-[#018D3E]/15 border border-[#018D3E]/40 rounded-xl p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[#35D07F] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#35D07F]" />
              <span>Hash Criptográfico de Integridade (SHA-256)</span>
            </span>
            <button
              type="button"
              onClick={handleCopyHash}
              className="min-h-[44px] flex items-center gap-1.5 text-xs font-semibold text-gio-text-primary bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border-strong px-3 py-2 rounded-lg transition cursor-pointer"
            >
              {copiedHash ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#35D07F]" />
                  <span className="text-[#35D07F]">Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#7CA0FF]" />
                  <span>Copiar Hash</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-gio-text-secondary">
            Publique este hash no chat da live ou no grupo antes do sorteio. Qualquer mudança de nome, participante ou
            quantidade de moedas alterará completamente este hash, provando que o sorteio é 100% autêntico e imparcial.
          </p>

          <div className="p-2.5 bg-gio-bg-deep rounded-lg border border-[#018D3E]/35 font-mono text-[11px] text-gio-text-primary break-all select-all">
            {hash || 'Gerando assinatura...'}
          </div>
        </div>

        {/* Monte Carlo Simulator */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="font-display font-bold text-base text-gio-text-primary flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-[#7CA0FF]" />
                <span>Simulador Estatístico de 10.000 Sorteios</span>
              </h4>
              <p className="text-xs text-gio-text-secondary mt-0.5">
                Roda 10.000 sorteios matemáticos virtuais e compara a vitória simulada com a probabilidade teórica.
              </p>
            </div>

            <button
              type="button"
              disabled={isSimulating || computed.eligibleTickets.length === 0}
              onClick={handleRunSimulation}
              className="w-full sm:w-auto min-h-[44px] py-2.5 px-5 rounded-full gio-btn-luminous disabled:opacity-50 text-white font-bold text-xs gio-transition active:scale-95 flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              {isSimulating ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>Simulando 10k...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  <span>Executar Simulação (10k)</span>
                </>
              )}
            </button>
          </div>

          {/* Results table */}
          {simulationResults.length > 0 && (
            <div className="border border-gio-border rounded-xl overflow-x-auto bg-gio-bg-deep">
              <table className="w-full min-w-[480px] text-left text-xs border-collapse">
                <thead className="bg-gio-surface border-b border-gio-border text-gio-text-secondary font-semibold">
                  <tr>
                    <th className="py-2.5 px-3 whitespace-nowrap">Participante</th>
                    <th className="py-2.5 px-2 text-center whitespace-nowrap">Bilhetes</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">Chance Teórica</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">Vitórias (10k)</th>
                    <th className="py-2.5 px-2 text-right whitespace-nowrap">Simulado (%)</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Desvio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gio-border font-mono tabular-nums">
                  {simulationResults.slice(0, 15).map((res) => (
                    <tr key={res.participantId} className="hover:bg-gio-surface-elevated/60">
                      <td className="py-2 px-3 font-sans font-bold text-gio-text-primary truncate max-w-[140px]">
                        {res.name}
                      </td>
                      <td className="py-2 px-2 text-center text-gio-text-secondary whitespace-nowrap">{res.tickets}</td>
                      <td className="py-2 px-2 text-right text-gio-text-secondary whitespace-nowrap">{res.theoreticalPct}%</td>
                      <td className="py-2 px-2 text-right text-[#7CA0FF] font-bold whitespace-nowrap">{res.simulatedWins}</td>
                      <td className="py-2 px-2 text-right text-[#7CA0FF] font-bold whitespace-nowrap">{res.simulatedPct}%</td>
                      <td
                        className={`py-2 px-3 text-right font-bold whitespace-nowrap ${
                          Math.abs(res.difference) <= 1.0 ? 'text-[#35D07F]' : 'text-gio-text-secondary'
                        }`}
                      >
                        {res.difference > 0 ? `+${res.difference}` : res.difference}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
