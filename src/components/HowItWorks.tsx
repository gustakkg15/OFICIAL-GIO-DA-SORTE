import React, { useState } from 'react';
import {
  HelpCircle,
  Calculator,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Tv,
  Compass,
  RotateCcw,
  Lightbulb,
} from 'lucide-react';
import { RaffleSettings } from '../types';

interface HowItWorksProps {
  settings: RaffleSettings;
  onOpenOnboarding?: () => void;
  onStartTour?: () => void;
  onRestartOnboarding?: () => void;
  onResetContextualTips?: () => void;
  onboardingCompleted?: boolean;
  dismissedTipsCount?: number;
}

export const HowItWorks: React.FC<HowItWorksProps> = ({
  settings,
  onOpenOnboarding,
  onStartTour,
  onRestartOnboarding,
  onResetContextualTips,
  onboardingCompleted = false,
  dismissedTipsCount = 0,
}) => {
  const [testCoins, setTestCoins] = useState('250');

  const parsedCoins = parseInt(testCoins, 10) || 0;
  const calculatedTickets = Math.floor(parsedCoins / settings.rate);
  const remainder = parsedCoins % settings.rate;
  const coinsNeededForNext = settings.rate - remainder;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Onboarding & Interactive Tour Reopen Card */}
      {(onOpenOnboarding || onStartTour || onRestartOnboarding || onResetContextualTips) && (
        <section
          aria-label="Tutorial Interativo e Dicas Guiadas"
          className="gio-glass-panel-blue rounded-[26px] p-4 sm:p-6 border border-[#00D2FF]/35 space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#00D2FF]/20 to-[#0866F5]/30 border border-[#00D2FF]/45 flex items-center justify-center shrink-0 text-[#00D2FF]">
              <Compass className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display font-bold text-base sm:text-lg text-white">
                  Tutorial Interativo &amp; Tour Guiado
                </h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    onboardingCompleted
                      ? 'bg-[#35D07F]/15 border-[#35D07F]/40 text-[#35D07F]'
                      : 'bg-[#00D2FF]/15 border-[#00D2FF]/40 text-[#00D2FF]'
                  }`}
                >
                  {onboardingCompleted ? 'Concluído' : 'Disponível'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#9FB3D1] mt-1 leading-relaxed">
                Reabra a apresentação inicial do GIO DA SORTE, inicie o tour guiado pela interface ou restaure as dicas contextuais das telas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenOnboarding && (
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#0866F5] to-[#0131CD] hover:brightness-110 border border-[#5CA4FF]/55 text-white text-xs font-bold inline-flex items-center gap-2 active:scale-[0.97] gio-transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#00D2FF]" aria-hidden="true" />
                <span>Abrir Guia de Boas-vindas</span>
              </button>
            )}

            {onStartTour && (
              <button
                type="button"
                onClick={onStartTour}
                className="min-h-[44px] px-4 rounded-xl bg-[#00D2FF]/12 hover:bg-[#00D2FF]/20 border border-[#00D2FF]/40 text-[#E2F6FF] text-xs font-bold inline-flex items-center gap-2 active:scale-[0.97] gio-transition cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#00D2FF]" aria-hidden="true" />
                <span>Iniciar Tour Guiado</span>
              </button>
            )}

            {onRestartOnboarding && (
              <button
                type="button"
                onClick={onRestartOnboarding}
                className="min-h-[44px] px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-[#C8D8F0] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 active:scale-[0.97] gio-transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reiniciar do início</span>
              </button>
            )}

            {onResetContextualTips && dismissedTipsCount > 0 && (
              <button
                type="button"
                onClick={onResetContextualTips}
                className="min-h-[44px] px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-[#C8D8F0] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 active:scale-[0.97] gio-transition cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#FCD34D]" aria-hidden="true" />
                <span>Restaurar dicas ({dismissedTipsCount})</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Interactive Coin Calculator */}
      <div className="gio-glass-hero rounded-[26px] p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-[#7CA0FF]" />
          <h2 className="font-display font-bold text-lg text-gio-text-primary">Simulador de Moedas · GIO DA SORTE</h2>
        </div>

        <p className="text-xs sm:text-sm text-gio-text-secondary">
          Atualmente, a taxa configurada é de <b className="text-gio-text-primary">{settings.rate} moedas por bilhete</b>. Teste abaixo quantas moedas
          uma pessoa tem para ver a quantidade exata de bilhetes que ela receberá no <b className="text-gio-text-primary">GIO DA SORTE</b>.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-5">
            <label htmlFor="sim-coins-input" className="block text-xs font-semibold text-gio-text-secondary mb-1">
              Digite uma quantidade de moedas:
            </label>
            <input
              id="sim-coins-input"
              type="number"
              min="0"
              step="10"
              value={testCoins}
              onChange={(e) => setTestCoins(e.target.value)}
              className="w-full min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3.5 py-2.5 text-base text-[#7CA0FF] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]/65 focus:border-gio-primary tabular-nums gio-transition"
            />
          </div>

          <div className="sm:col-span-7 bg-gio-bg-deep border border-gio-border rounded-xl p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
              <span className="text-gio-text-secondary">Resultado da conversão:</span>
              <span className="font-bold text-[#7CA0FF] text-sm tabular-nums">{calculatedTickets} bilhetes</span>
            </div>
            <p className="text-xs text-gio-text-secondary mt-1">
              {calculatedTickets === 0 ? (
                <span className="text-[#93B4FF] font-medium">
                  Ainda sem bilhete. Faltam <b>{coinsNeededForNext} moedas</b> para conquistar o 1º número.
                </span>
              ) : remainder > 0 ? (
                <span>
                  Recebe <b className="text-gio-text-primary">{calculatedTickets} bilhetes</b> e sobram <b className="text-gio-text-primary">{remainder} moedas</b> (faltam{' '}
                  {coinsNeededForNext} para o próximo).
                </span>
              ) : (
                <span>
                  Recebe exatamente <b className="text-gio-text-primary">{calculatedTickets} bilhetes</b> sem sobras!
                </span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Structured Guides */}
      <div className="gio-glass rounded-[26px] p-4 sm:p-6 space-y-6">
        <div className="flex items-center gap-2 pb-3 border-b border-white/[0.08]">
          <HelpCircle className="w-5 h-5 text-[#7CA0FF]" />
          <h2 className="font-display font-bold text-lg text-gio-text-primary">Manual Completo · GIO DA SORTE</h2>
        </div>

        <div className="space-y-5 text-xs sm:text-sm text-gio-text-secondary leading-relaxed">
          <div className="space-y-1.5">
            <h3 className="font-bold text-gio-text-primary text-base flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#35D07F] shrink-0" />
              <span>1. Como funciona a regra proporcional por moedas?</span>
            </h3>
            <p className="text-gio-text-secondary pl-6">
              A cada cota de moedas (definida por padrão em {settings.rate}), o participante recebe 1 bilhete com um
              número da sorte. Quanto mais moedas uma pessoa acumular em sua live, gincana ou comunidade, mais números
              ela terá e proporcionalmente maiores serão suas chances matemáticas no sorteio. Moedas que não completam
              um bilhete são consideradas sobras e não geram números.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-bold text-gio-text-primary text-base flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#7CA0FF] shrink-0" />
              <span>2. Integridade e Aleatoriedade Criptográfica</span>
            </h3>
            <p className="text-gio-text-secondary pl-6">
              O algoritmo de sorteio utiliza a API nativa de segurança do navegador (<code className="text-[#93B4FF] break-words">crypto.getRandomValues</code>
              ), imune a repetições previsíveis de números ou fraudes. A seleção do número premiado é feita
              exclusivamente entre todos os bilhetes emitidos e válidos.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-bold text-gio-text-primary text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#7CA0FF] shrink-0" />
              <span>3. Ordem dos números e Roleta da Fortuna</span>
            </h3>
            <p className="text-gio-text-secondary pl-6">
              Você pode alternar entre o modo de <b className="text-gio-text-primary">Bilhete Azul</b> e a <b className="text-gio-text-primary">Roleta da Fortuna</b>, onde cada fatia é
              desenhada proporcionalmente ao percentual de chances de cada participante.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-bold text-gio-text-primary text-base flex items-center gap-2">
              <Tv className="w-4 h-4 text-[#7CA0FF] shrink-0" />
              <span>4. Transmissão ao vivo, OBS Studio e Modo Telão</span>
            </h3>
            <p className="text-gio-text-secondary pl-6">
              Para apresentar o sorteio em live stream (OBS Studio, Twitch, YouTube), use o botão <b className="text-gio-text-primary">&quot;Modo Telão&quot;</b>{' '}
              ou o <b className="text-gio-text-primary">&quot;OBS Overlay&quot;</b> (com suporte a fundo transparente ou chroma key verde).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
