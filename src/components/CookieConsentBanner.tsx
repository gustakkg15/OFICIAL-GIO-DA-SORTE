import React, { useState, useEffect } from 'react';
import { Cookie, SlidersHorizontal, X } from 'lucide-react';
import { LegalTabId } from './LegalDocsModal';

export interface CookieConsentBannerProps {
  isOpen: boolean;
  initialCustomize?: boolean;
  initialPreferences?: { preferences: boolean; historyCache: boolean };
  onAcceptAll: () => void;
  onRejectOptional: () => void;
  onSaveCustom: (prefs: { preferences: boolean; historyCache: boolean }) => void;
  onOpenLegalTab: (tab: LegalTabId) => void;
  onDismissWithoutSaving?: () => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  isOpen,
  initialCustomize = false,
  initialPreferences = { preferences: false, historyCache: false },
  onAcceptAll,
  onRejectOptional,
  onSaveCustom,
  onOpenLegalTab,
  onDismissWithoutSaving,
}) => {
  const [showCustomize, setShowCustomize] = useState(initialCustomize);
  const [preferencesOpt, setPreferencesOpt] = useState(initialPreferences.preferences);
  const [historyOpt, setHistoryOpt] = useState(initialPreferences.historyCache);

  useEffect(() => {
    if (isOpen) {
      setShowCustomize(initialCustomize);
      setPreferencesOpt(initialPreferences.preferences);
      setHistoryOpt(initialPreferences.historyCache);
    }
  }, [isOpen, initialCustomize, initialPreferences.preferences, initialPreferences.historyCache]);

  if (!isOpen) return null;

  return (
    <aside
      role="region"
      aria-label="Preferências de Privacidade e Armazenamento Local"
      className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-xl z-[95] rounded-2xl border border-[#3875E0]/55 bg-[#071128]/96 backdrop-blur-xl shadow-[0_20px_50px_rgba(2,6,20,0.88)] p-4 sm:p-5 text-xs text-gio-text-secondary animate-gio-modal"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#0131CD]/25 border border-[#7CA0FF]/40 text-[#7CA0FF] flex items-center justify-center shrink-0 mt-0.5">
            <Cookie className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="space-y-1 min-w-0">
            <h2 className="font-display font-bold text-sm text-white">
              Privacidade e Armazenamento no Navegador
            </h2>
            <p className="leading-relaxed">
              Usamos armazenamento essencial para manter suas salas e sessão funcionando. Não usamos cookies de
              publicidade ou rastreamento. Você decide se deseja ativar preferências opcionais e histórico de sorteios
              consultados.{' '}
              <button
                type="button"
                onClick={() => onOpenLegalTab('cookies')}
                className="text-[#7CA0FF] hover:text-white underline underline-offset-2 font-semibold cursor-pointer"
              >
                Ver detalhes e inventário completo
              </button>
              .
            </p>
          </div>
        </div>

        {onDismissWithoutSaving && (
          <button
            type="button"
            onClick={onDismissWithoutSaving}
            aria-label="Fechar preferências de privacidade"
            className="min-w-[36px] min-h-[36px] rounded-xl text-gio-text-muted hover:text-white hover:bg-white/[0.06] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {showCustomize && (
        <div className="mt-3.5 pt-3.5 border-t border-white/10 space-y-2.5">
          <div className="p-2.5 rounded-xl bg-[#050D20]/80 border border-white/10 flex items-center justify-between gap-3">
            <div>
              <span className="font-bold text-white block">Armazenamento Essencial (Sempre ativo)</span>
              <span className="text-[11px] text-gio-text-muted">
                Salas locais, sessão Firebase Auth, idioma e proteção contra força bruta.
              </span>
            </div>
            <span className="text-[11px] font-bold text-[#35D07F] uppercase shrink-0">Obrigatório</span>
          </div>

          <label className="p-2.5 rounded-xl bg-[#050D20]/80 border border-white/10 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <span className="font-bold text-white block">Preferências de Experiência (Opcional)</span>
              <span className="text-[11px] text-gio-text-muted">
                Memoriza estado do áudio e timbre da fanfarra entre visitas.
              </span>
            </div>
            <input
              type="checkbox"
              checked={preferencesOpt}
              onChange={(e) => setPreferencesOpt(e.target.checked)}
              className="w-4 h-4 accent-[#0866F5] cursor-pointer shrink-0"
            />
          </label>

          <label className="p-2.5 rounded-xl bg-[#050D20]/80 border border-white/10 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <span className="font-bold text-white block">Histórico de Consulta Pública (Opcional)</span>
              <span className="text-[11px] text-gio-text-muted">
                Salva os últimos códigos consultados e o atalho &quot;Lembrar Meu Nome&quot;.
              </span>
            </div>
            <input
              type="checkbox"
              checked={historyOpt}
              onChange={(e) => setHistoryOpt(e.target.checked)}
              className="w-4 h-4 accent-[#0866F5] cursor-pointer shrink-0"
            />
          </label>
        </div>
      )}

      <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onRejectOptional}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-gio-text-primary font-bold text-xs cursor-pointer gio-transition"
        >
          Apenas essenciais
        </button>

        {!showCustomize ? (
          <button
            type="button"
            onClick={() => setShowCustomize(true)}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#93B4FF] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer gio-transition"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Personalizar</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSaveCustom({ preferences: preferencesOpt, historyCache: historyOpt })}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0131CD] hover:bg-[#0866F5] text-white font-bold text-xs cursor-pointer gio-transition"
          >
            Salvar escolha
          </button>
        )}

        <button
          type="button"
          onClick={onAcceptAll}
          className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#018D3E] hover:bg-[#02A649] text-white font-bold text-xs cursor-pointer gio-transition"
        >
          Aceitar tudo
        </button>
      </div>
    </aside>
  );
};
