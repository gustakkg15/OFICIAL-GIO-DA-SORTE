import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Copy,
  CheckCircle2,
  Share2,
  Image as ImageIcon,
  Palette,
  RefreshCw,
  SlidersHorizontal,
  Type,
  ShieldCheck,
  Upload,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { Winner, Participant, RaffleSettings } from '../types';
import {
  CARD_DIMENSIONS,
  CARD_THEMES,
  PRIZE_FONT_OPTIONS,
  VictoryCardAspectRatio,
  VictoryCardConfettiStyle,
  VictoryCardCustomization,
  VictoryCardTemplateId,
  VictoryCardThemeId,
  renderVictoryCardCanvas,
  downloadVictoryCardPng,
  copyVictoryCardToClipboard,
} from '../utils/cardGenerator';
import { validateImageUploadFile } from '../utils/security';
import { Modal } from './ui';

interface VictoryCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  winner: Winner | null;
  participant: Participant | undefined;
  settings: RaffleSettings;
  rosterHash?: string;
}

type StudioSectionTab = 'style' | 'content' | 'media';

const BADGE_PRESETS = [
  'Campeão Oficial',
  '1º Lugar',
  'Sorteio VIP',
  'Grande Vencedor',
  'Destaque da Live',
];

const TEMPLATE_OPTIONS: {
  id: VictoryCardTemplateId;
  name: string;
  desc: string;
}[] = [
  { id: 'gala', name: 'Certificado Gala', desc: 'Moldura clássica e selo oficial' },
  { id: 'ticket', name: 'Bilhete VIP', desc: 'Canhoto picotado com código' },
  { id: 'editorial', name: 'Pôster Live', desc: 'Destaque editorial moderno' },
];

const THEME_ORDER: VictoryCardThemeId[] = [
  'royal',
  'gold',
  'emerald',
  'ruby',
  'amethyst',
  'platinum',
];

function buildDefaultCustomization(
  winner: Winner | null,
  settings: RaffleSettings
): VictoryCardCustomization {
  return {
    template: 'gala',
    title: 'GIO DA SORTE · CERTIFICADO OFICIAL',
    subtitle: settings.raffleTitle?.trim() || 'Sorteio proporcional por moedas · Resultado auditado',
    badgeLabel: 'Campeão Oficial',
    winnerName: winner?.name || '',
    ticketNumber: winner?.number ?? '',
    prize: winner?.prize || settings.prizeName || settings.currentPrize || 'Grande Prêmio',
    prizeFont: 'outfit',
    customMessage: 'Parabéns pela grande vitória neste sorteio oficial!',
    organizerSignature: settings.organizerName?.trim() || 'GIO DA SORTE OFICIAL',
    theme: 'royal',
    customAccent: '',
    customBgStart: '',
    customBgMid: '',
    customBgEnd: '',
    aspectRatio: '16:9',
    confettiStyle: 'festive',
    showHash: true,
    showDate: true,
    showStats: true,
    showSeal: true,
    showPrizeImage: Boolean(settings.prizeImage),
    customImage: null,
  };
}

const TemplateWireframe: React.FC<{ id: VictoryCardTemplateId; active: boolean }> = ({ id, active }) => {
  const stroke = active ? '#93B4FF' : '#64748B';
  const fill = active ? 'rgba(79, 131, 255, 0.24)' : 'rgba(148, 163, 184, 0.14)';

  if (id === 'gala') {
    return (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <rect x="2" y="2" width="60" height="36" rx="4" fill="none" stroke={stroke} strokeWidth="1.5" />
        <rect x="5" y="5" width="54" height="30" rx="2.5" fill="none" stroke={stroke} strokeWidth="0.8" strokeOpacity="0.6" />
        <circle cx="32" cy="13" r="3.5" fill={fill} stroke={stroke} strokeWidth="1" />
        <rect x="16" y="20" width="32" height="3.5" rx="1.5" fill={stroke} />
        <rect x="14" y="26" width="36" height="6" rx="2" fill={fill} stroke={stroke} strokeWidth="0.9" />
      </svg>
    );
  }

  if (id === 'ticket') {
    return (
      <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
        <path
          d="M6 4 H40 A4 4 0 0 0 48 4 H58 A2 2 0 0 1 60 6 V34 A2 2 0 0 1 58 36 H48 A4 4 0 0 0 40 36 H6 A2 2 0 0 1 4 34 V6 A2 2 0 0 1 6 4 Z"
          fill="none"
          stroke={stroke}
          strokeWidth="1.5"
        />
        <line x1="44" y1="8" x2="44" y2="32" stroke={stroke} strokeWidth="1" strokeDasharray="2 2" />
        <rect x="46" y="6" width="12" height="28" rx="1" fill={fill} />
        <rect x="9" y="12" width="24" height="3.5" rx="1.5" fill={stroke} />
        <rect x="9" y="19" width="28" height="2.5" rx="1" fill={stroke} fillOpacity="0.6" />
        <rect x="9" y="26" width="18" height="2" rx="1" fill={stroke} fillOpacity="0.4" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 40" className="w-12 h-8 shrink-0" aria-hidden="true">
      <rect x="2" y="2" width="60" height="36" rx="3" fill="none" stroke={stroke} strokeWidth="1.5" />
      <rect x="2" y="2" width="60" height="3" fill={stroke} />
      <rect x="7" y="12" width="24" height="4" rx="1.5" fill={stroke} />
      <rect x="7" y="19" width="20" height="2.5" rx="1" fill={stroke} fillOpacity="0.65" />
      <rect x="7" y="25" width="22" height="2" rx="1" fill={stroke} fillOpacity="0.4" />
      <rect x="37" y="9" width="20" height="24" rx="3" fill={fill} stroke={stroke} strokeWidth="1" />
    </svg>
  );
};

export const VictoryCardModal: React.FC<VictoryCardModalProps> = ({
  isOpen,
  onClose,
  winner,
  participant,
  settings,
  rosterHash,
}) => {
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [studioTab, setStudioTab] = useState<StudioSectionTab>('style');
  const [copiedImage, setCopiedImage] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [customization, setCustomization] = useState<VictoryCardCustomization>(() =>
    buildDefaultCustomization(winner, settings)
  );

  // Sync winner & prize defaults when opening for a new winner
  useEffect(() => {
    if (!winner) return;
    setCustomization((prev) => ({
      ...prev,
      winnerName: winner.name,
      ticketNumber: winner.number,
      prize: winner.prize || settings.prizeName || settings.currentPrize || 'Grande Prêmio',
      organizerSignature: prev.organizerSignature || settings.organizerName?.trim() || 'GIO DA SORTE OFICIAL',
      subtitle: prev.subtitle || settings.raffleTitle?.trim() || 'Sorteio proporcional por moedas · Resultado auditado',
      showPrizeImage: prev.customImage ? true : Boolean(settings.prizeImage),
    }));
  }, [winner?.id, winner?.name, winner?.number, winner?.prize, settings.prizeName, settings.currentPrize, settings.prizeImage, settings.organizerName, settings.raffleTitle]);

  // Live Canvas render with smooth debounce for typing responsiveness
  useEffect(() => {
    if (!isOpen || !winner) return;

    let cancelled = false;
    setIsRendering(true);

    const timer = setTimeout(() => {
      renderVictoryCardCanvas(winner, participant, settings, rosterHash, customization)
        .then((canvas) => {
          if (cancelled || !canvasContainerRef.current) return;
          const isVertical = customization.aspectRatio === '9:16';
          canvas.className = isVertical
            ? 'h-full max-h-[440px] w-auto object-contain rounded-lg shadow-[0_18px_50px_rgba(0,0,0,0.65)]'
            : 'w-full h-auto max-h-[420px] object-contain rounded-lg shadow-[0_18px_50px_rgba(0,0,0,0.65)]';
          canvasContainerRef.current.replaceChildren(canvas);
          setIsRendering(false);
        })
        .catch(() => {
          if (!cancelled) setIsRendering(false);
        });
    }, 50);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, winner, participant, settings, rosterHash, customization]);

  if (!winner) return null;

  const activeRatio: VictoryCardAspectRatio = customization.aspectRatio || '16:9';
  const dimInfo = CARD_DIMENSIONS[activeRatio];
  const activePhotoSrc = customization.customImage ?? settings.prizeImage ?? null;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadVictoryCardPng(winner, participant, settings, rosterHash, customization);
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyImage = async () => {
    const ok = await copyVictoryCardToClipboard(winner, participant, settings, rosterHash, customization);
    if (ok) {
      setCopiedImage(true);
      setTimeout(() => setCopiedImage(false), 2500);
    } else {
      handleDownload();
    }
  };

  const handleCopyText = () => {
    const winName = customization.winnerName?.trim() || winner.name;
    const ticket = customization.ticketNumber ?? winner.number;
    const prizeText = customization.prize?.trim() || winner.prize || 'Prêmio Oficial';
    const org = customization.organizerSignature?.trim() || 'GIO DA SORTE';
    const msg = customization.customMessage?.trim();

    const shareText = [
      `🏆 RESULTADO OFICIAL · ${org}`,
      `Vencedor: ${winName}`,
      `Bilhete Premiado: #${ticket}`,
      `Prêmio: ${prizeText}`,
      msg ? `"${msg}"` : '',
    ]
      .filter(Boolean)
      .join('\n');

    navigator.clipboard.writeText(shareText).then(() => {
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2500);
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageUploadFile(file);
    if (!validation.ok) {
      setUploadError(validation.error);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setCustomization((c) => ({
        ...c,
        customImage: String(reader.result),
        showPrizeImage: true,
      }));
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.onerror = () => {
      setUploadError('Não foi possível ler o arquivo selecionado.');
    };
    reader.readAsDataURL(file);
  };

  const handleResetDefaults = () => {
    setUploadError(null);
    setCustomization(buildDefaultCustomization(winner, settings));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Estúdio do Card Comemorativo"
      subtitle="Personalize o layout, as cores, a imagem e os selos de auditoria antes de exportar"
      icon={<ImageIcon className="w-5 h-5" />}
      maxWidth="5xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ================================================================
         * LEFT COLUMN: LIVE PREVIEW STAGE & EXPORT ACTIONS
         * ================================================================ */}
        <div className="lg:col-span-7 space-y-4">
          {/* Format Switcher & Unboxed Resolution Readout */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Formato da imagem"
              className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-gio-bg-deep border border-gio-border rounded-xl"
            >
              {(
                [
                  { id: '16:9', label: '16:9 Paisagem' },
                  { id: '1:1', label: '1:1 Quadrado' },
                  { id: '9:16', label: '9:16 Story' },
                ] as { id: VictoryCardAspectRatio; label: string }[]
              ).map((fmt) => {
                const active = activeRatio === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setCustomization((c) => ({ ...c, aspectRatio: fmt.id }))}
                    className={`min-h-[42px] px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-center leading-tight sm:whitespace-nowrap min-w-0 gio-transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-gio-primary ${
                      active
                        ? 'bg-gio-primary text-white shadow-[var(--gio-shadow-primary)]'
                        : 'text-gio-text-secondary hover:text-gio-white'
                    }`}
                  >
                    {fmt.label}
                  </button>
                );
              })}
            </div>

            <div className="text-xs font-mono tabular-nums text-gio-text-muted">
              <span>{dimInfo.label} px</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>PNG Alta Resolução</span>
            </div>
          </div>

          {/* Live Canvas Stage */}
          <div className="relative flex items-center justify-center min-h-[290px] sm:min-h-[360px] lg:min-h-[430px] bg-[#050D20] border border-white/[0.1] rounded-2xl p-4 sm:p-5 overflow-hidden">
            <div
              ref={canvasContainerRef}
              className={`w-full flex items-center justify-center transition-opacity duration-150 ${
                isRendering ? 'opacity-75' : 'opacity-100'
              }`}
            />
          </div>

          {/* Primary & Secondary Export Controls */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleDownload}
                disabled={downloading}
                className="min-h-[46px] flex items-center justify-center gap-2 py-2.5 px-5 rounded-full gio-btn-luminous active:scale-[0.99] text-white font-bold text-sm gio-transition whitespace-nowrap cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gio-primary"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{downloading ? 'Exportando PNG...' : 'Baixar Imagem PNG'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyImage}
                className="min-h-[46px] flex items-center justify-center gap-2 py-2.5 px-5 rounded-[var(--gio-radius-md)] bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border-strong text-gio-white font-semibold text-sm gio-transition active:scale-[0.99] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gio-primary"
              >
                {copiedImage ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#35D07F] shrink-0" />
                    <span className="text-[#35D07F]">Imagem Copiada</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#7CA0FF] shrink-0" />
                    <span>Copiar Imagem</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <button
                type="button"
                onClick={handleCopyText}
                className="min-h-[42px] px-2.5 py-1.5 rounded-lg text-gio-text-secondary hover:text-[#93B4FF] hover:bg-gio-surface-elevated inline-flex items-center gap-1.5 text-left leading-snug font-medium gio-transition cursor-pointer max-w-full"
              >
                {copiedText ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#35D07F] shrink-0" />
                    <span className="text-[#35D07F]">Texto copiado para colar no WhatsApp ou Discord</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Copiar texto comemorativo (WhatsApp / Discord)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResetDefaults}
                className="min-h-[40px] px-2.5 rounded-lg text-gio-text-muted hover:text-gio-white hover:bg-gio-surface-elevated inline-flex items-center gap-1.5 font-medium gio-transition cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span>Restaurar padrão</span>
              </button>
            </div>
          </div>
        </div>

        {/* ================================================================
         * RIGHT COLUMN: ORGANIZED 3-TAB CUSTOMIZATION STUDIO
         * ================================================================ */}
        <div className="lg:col-span-5 lg:border-l lg:border-gio-border lg:pl-6 space-y-5">
          {/* Section Switcher */}
          <div
            role="tablist"
            aria-label="Seções de personalização"
            className="grid grid-cols-3 gap-1 p-1 bg-gio-bg-deep border border-gio-border rounded-xl"
          >
            {(
              [
                { id: 'style', label: 'Estilo', icon: Palette },
                { id: 'content', label: 'Conteúdo', icon: Type },
                { id: 'media', label: 'Mídia & Selos', icon: ShieldCheck },
              ] as { id: StudioSectionTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map((tab) => {
              const Icon = tab.icon;
              const active = studioTab === tab.id;
              return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setStudioTab(tab.id)}
                    className={`min-h-[44px] px-1.5 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold flex flex-col min-[420px]:flex-row items-center justify-center gap-1 min-[420px]:gap-1.5 min-w-0 gio-transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-gio-primary ${
                      active
                        ? 'bg-gio-primary text-white shadow-[var(--gio-shadow-primary)]'
                        : 'text-gio-text-secondary hover:text-gio-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate max-w-full">{tab.label}</span>
                  </button>
              );
            })}
          </div>

          {/* ------------------------------------------------------------
           * TAB 1: ESTILO (TEMPLATES, PALETTES, CUSTOM ACCENT, CONFETTI)
           * ------------------------------------------------------------ */}
          {studioTab === 'style' && (
            <div className="space-y-5">
              {/* Layout Templates */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-gio-white">Modelo Visual</h4>
                  <span className="text-[11px] text-gio-text-muted">3 composições</span>
                </div>
                <div className="space-y-2">
                  {TEMPLATE_OPTIONS.map((tpl) => {
                    const active = (customization.template || 'gala') === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setCustomization((c) => ({ ...c, template: tpl.id }))}
                        className={`w-full min-h-[56px] p-2.5 rounded-xl border flex items-center gap-3 text-left gio-transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-gio-primary ${
                          active
                            ? 'bg-[#0131CD]/18 border-[#4F83FF] text-gio-white'
                            : 'bg-gio-bg-deep border-gio-border text-gio-text-secondary hover:border-gio-border-strong hover:text-gio-white'
                        }`}
                      >
                        <TemplateWireframe id={tpl.id} active={active} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-gio-white truncate">{tpl.name}</div>
                          <div className="text-[11px] text-gio-text-secondary truncate">{tpl.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <hr className="border-t border-gio-border" />

              {/* Curated Color Palettes + Custom Accent */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-gio-white">Paleta de Cores</h4>
                  {customization.customAccent && (
                    <button
                      type="button"
                      onClick={() => setCustomization((c) => ({ ...c, customAccent: '' }))}
                      className="text-[11px] font-semibold text-[#7CA0FF] hover:text-white cursor-pointer"
                    >
                      Limpar cor personalizada
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {THEME_ORDER.map((key) => {
                    const palette = CARD_THEMES[key];
                    const active = !customization.customAccent && (customization.theme || 'royal') === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setCustomization((c) => ({
                            ...c,
                            theme: key,
                            customAccent: '',
                            customBgStart: '',
                            customBgMid: '',
                            customBgEnd: '',
                          }))
                        }
                        className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 gio-transition cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-gio-primary ${
                          active
                            ? 'bg-gio-surface-elevated border-[#7CA0FF] text-gio-white'
                            : 'bg-gio-bg-deep border-gio-border text-gio-text-secondary hover:border-gio-border-strong hover:text-gio-white'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/25"
                          style={{ backgroundColor: palette.swatch }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{palette.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Hex Color Accent Picker */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <label htmlFor="vc-custom-accent" className="text-xs font-medium text-gio-text-secondary">
                    Cor de destaque personalizada
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-gio-text-muted uppercase">
                      {customization.customAccent || 'Tema ativo'}
                    </span>
                    <input
                      id="vc-custom-accent"
                      type="color"
                      value={customization.customAccent || CARD_THEMES[customization.theme || 'royal']?.swatch || '#0131CD'}
                      onChange={(e) => setCustomization((c) => ({ ...c, customAccent: e.target.value }))}
                      aria-label="Selecionar cor de destaque personalizada"
                      className="w-9 h-9 rounded-lg border border-gio-border-strong bg-gio-bg-deep cursor-pointer p-0.5"
                    />
                  </div>
                </div>
              </div>

              <hr className="border-t border-gio-border" />

              {/* Custom Background Gradient Colors */}
              {(() => {
                const basePalette =
                  CARD_THEMES[
                    customization.theme === 'sapphire'
                      ? 'royal'
                      : customization.theme === 'midnight'
                        ? 'amethyst'
                        : customization.theme || 'royal'
                  ] || CARD_THEMES.royal;
                const bgStartVal = customization.customBgStart || basePalette.bgStart;
                const bgMidVal = customization.customBgMid || basePalette.bgMid;
                const bgEndVal = customization.customBgEnd || basePalette.bgEnd;
                const hasCustomBg = Boolean(
                  customization.customBgStart || customization.customBgMid || customization.customBgEnd
                );

                return (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-gio-white">Gradiente de Fundo</h4>
                      {hasCustomBg && (
                        <button
                          type="button"
                          onClick={() =>
                            setCustomization((c) => ({
                              ...c,
                              customBgStart: '',
                              customBgMid: '',
                              customBgEnd: '',
                            }))
                          }
                          className="text-[11px] font-semibold text-[#7CA0FF] hover:text-white cursor-pointer"
                        >
                          Resetar fundo
                        </button>
                      )}
                    </div>

                    {/* Live Gradient Swatch Preview */}
                    <div
                      className="h-3 w-full rounded-md border border-gio-border-strong"
                      style={{
                        background: `linear-gradient(90deg, ${bgStartVal} 0%, ${bgMidVal} 50%, ${bgEndVal} 100%)`,
                      }}
                      aria-hidden="true"
                    />

                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'vc-bg-start', label: 'Início', field: 'customBgStart', value: bgStartVal },
                          { id: 'vc-bg-mid', label: 'Centro', field: 'customBgMid', value: bgMidVal },
                          { id: 'vc-bg-end', label: 'Fim', field: 'customBgEnd', value: bgEndVal },
                        ] as {
                          id: string;
                          label: string;
                          field: 'customBgStart' | 'customBgMid' | 'customBgEnd';
                          value: string;
                        }[]
                      ).map((stop) => (
                        <label
                          key={stop.id}
                          htmlFor={stop.id}
                          className="min-h-[48px] px-2.5 py-2 rounded-xl bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong flex items-center gap-2 cursor-pointer gio-transition"
                        >
                          <input
                            id={stop.id}
                            type="color"
                            value={stop.value}
                            onChange={(e) =>
                              setCustomization((c) => ({
                                ...c,
                                [stop.field]: e.target.value,
                              }))
                            }
                            aria-label={`Cor de ${stop.label.toLowerCase()} do gradiente de fundo`}
                            className="w-7 h-7 rounded-md border border-white/20 bg-transparent cursor-pointer p-0 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-gio-white leading-tight">{stop.label}</div>
                            <div className="text-[10px] font-mono text-gio-text-muted uppercase truncate">
                              {stop.value}
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })()}

              <hr className="border-t border-gio-border" />

              {/* Prize Title Font Family Selector */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-gio-white">Fonte do Título do Prêmio</h4>
                  <span className="text-[11px] text-gio-text-muted">
                    {PRIZE_FONT_OPTIONS.find((f) => f.id === (customization.prizeFont || 'outfit'))?.label}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {PRIZE_FONT_OPTIONS.map((font) => {
                    const active = (customization.prizeFont || 'outfit') === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => setCustomization((c) => ({ ...c, prizeFont: font.id }))}
                        className={`min-h-[46px] px-3 py-2 rounded-xl border text-left gio-transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-gio-primary ${
                          active
                            ? 'bg-[#0131CD]/18 border-[#4F83FF] text-gio-white'
                            : 'bg-gio-bg-deep border-gio-border text-gio-text-secondary hover:border-gio-border-strong hover:text-gio-white'
                        }`}
                      >
                        <div
                          className="text-xs font-bold text-gio-white truncate"
                          style={{ fontFamily: font.fontFamily }}
                        >
                          {font.label}
                        </div>
                        <div className="text-[10px] text-gio-text-muted">{font.styleDesc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <hr className="border-t border-gio-border" />

              {/* Celebration Atmosphere */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-gio-white">Atmosfera Comemorativa</h4>
                <div className="grid grid-cols-3 gap-1 p-1 bg-gio-bg-deep border border-gio-border rounded-xl">
                  {(
                    [
                      { id: 'festive', label: 'Confetes' },
                      { id: 'minimal', label: 'Brilho Sutil' },
                      { id: 'none', label: 'Limpo' },
                    ] as { id: VictoryCardConfettiStyle; label: string }[]
                  ).map((opt) => {
                    const active = (customization.confettiStyle || 'festive') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCustomization((c) => ({ ...c, confettiStyle: opt.id }))}
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap gio-transition cursor-pointer ${
                          active
                            ? 'bg-gio-surface-interactive text-gio-white'
                            : 'text-gio-text-secondary hover:text-gio-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------
           * TAB 2: CONTEÚDO (TEXTS, PRESET BADGES, WINNER, PRIZE)
           * ------------------------------------------------------------ */}
          {studioTab === 'content' && (
            <div className="space-y-4 text-xs">
              {/* Badge Highlight Presets + Custom Input */}
              <div className="space-y-2">
                <label htmlFor="vc-badge-label" className="block font-bold text-gio-white">
                  Selo de Destaque
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {BADGE_PRESETS.map((preset) => {
                    const active = customization.badgeLabel === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCustomization((c) => ({ ...c, badgeLabel: preset }))}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg font-semibold border whitespace-nowrap gio-transition cursor-pointer ${
                          active
                            ? 'bg-gio-primary border-gio-primary text-white'
                            : 'bg-gio-bg-deep border-gio-border text-gio-text-secondary hover:text-gio-white hover:border-gio-border-strong'
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
                <input
                  id="vc-badge-label"
                  type="text"
                  value={customization.badgeLabel || ''}
                  onChange={(e) => setCustomization((c) => ({ ...c, badgeLabel: e.target.value }))}
                  placeholder="Ou digite um selo personalizado..."
                  className="w-full min-h-[42px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3 py-2 text-gio-white placeholder:text-gio-text-muted focus:outline-none focus:border-[#4F83FF]"
                />
              </div>

              <hr className="border-t border-gio-border" />

              {/* Winner Name & Ticket Number */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="vc-winner-name" className="block font-semibold text-gio-text-secondary mb-1.5">
                    Nome do Vencedor
                  </label>
                  <input
                    id="vc-winner-name"
                    type="text"
                    value={customization.winnerName || ''}
                    onChange={(e) => setCustomization((c) => ({ ...c, winnerName: e.target.value }))}
                    placeholder="Nome ou @ do ganhador"
                    className="w-full min-h-[42px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3 py-2 text-gio-white font-bold placeholder:text-gio-text-muted focus:outline-none focus:border-[#4F83FF]"
                  />
                </div>

                <div>
                  <label htmlFor="vc-ticket-num" className="block font-semibold text-gio-text-secondary mb-1.5">
                    Bilhete
                  </label>
                  <input
                    id="vc-ticket-num"
                    type="text"
                    value={customization.ticketNumber ?? ''}
                    onChange={(e) => setCustomization((c) => ({ ...c, ticketNumber: e.target.value }))}
                    placeholder="Ex: 42"
                    className="w-full min-h-[42px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3 py-2 text-[#93B4FF] font-mono font-bold tabular-nums placeholder:text-gio-text-muted focus:outline-none focus:border-[#4F83FF]"
                  />
                </div>
              </div>

              {/* Prize & Congratulatory Message */}
              <div>
                <label htmlFor="vc-prize" className="block font-semibold text-gio-text-secondary mb-1.5">
                  Prêmio Conquistado
                </label>
                <input
                  id="vc-prize"
                  type="text"
                  value={customization.prize || ''}
                  onChange={(e) => setCustomization((c) => ({ ...c, prize: e.target.value }))}
                  placeholder="Ex: Smartphone, Pix R$ 500..."
                  className="w-full min-h-[42px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3 py-2 text-gio-white font-semibold placeholder:text-gio-text-muted focus:outline-none focus:border-[#4F83FF]"
                />
              </div>

              <div>
                <label htmlFor="vc-message" className="block font-semibold text-gio-text-secondary mb-1.5">
                  Mensagem Comemorativa
                </label>
                <textarea
                  id="vc-message"
                  rows={2}
                  value={customization.customMessage || ''}
                  onChange={(e) => setCustomization((c) => ({ ...c, customMessage: e.target.value }))}
                  placeholder="Escreva uma frase especial para o vencedor..."
                  className="w-full bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3 py-2 text-gio-white placeholder:text-gio-text-muted focus:outline-none focus:border-[#4F83FF] resize-none"
                />
              </div>

              <hr className="border-t border-gio-border" />

              {/* Header & Signature */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="vc-title" className="block font-semibold text-gio-text-secondary mb-1.5">
                    Título Superior
                  </label>
                  <input
                    id="vc-title"
                    type="text"
                    value={customization.title || ''}
                    onChange={(e) => setCustomization((c) => ({ ...c, title: e.target.value }))}
                    className="w-full min-h-[42px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3 py-2 text-gio-white focus:outline-none focus:border-[#4F83FF]"
                  />
                </div>

                <div>
                  <label htmlFor="vc-signature" className="block font-semibold text-gio-text-secondary mb-1.5">
                    Assinatura / Canal
                  </label>
                  <input
                    id="vc-signature"
                    type="text"
                    value={customization.organizerSignature || ''}
                    onChange={(e) => setCustomization((c) => ({ ...c, organizerSignature: e.target.value }))}
                    placeholder="Nome do canal ou organizador"
                    className="w-full min-h-[42px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3 py-2 text-gio-white focus:outline-none focus:border-[#4F83FF]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------
           * TAB 3: MÍDIA & SELOS (PHOTO UPLOAD + AUDIT TOGGLES)
           * ------------------------------------------------------------ */}
          {studioTab === 'media' && (
            <div className="space-y-5 text-xs">
              {/* Featured Image Block */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-gio-white">Foto do Prêmio ou Vencedor</h4>
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none text-gio-text-secondary">
                    <input
                      type="checkbox"
                      checked={Boolean(customization.showPrizeImage)}
                      onChange={(e) => setCustomization((c) => ({ ...c, showPrizeImage: e.target.checked }))}
                      className="w-4 h-4 rounded accent-[#0131CD]"
                    />
                    <span>Exibir no card</span>
                  </label>
                </div>

                <div className="flex items-center gap-3.5 p-3 rounded-xl bg-gio-bg-deep border border-gio-border">
                  <div className="w-16 h-16 rounded-xl bg-gio-surface border border-gio-border overflow-hidden flex items-center justify-center shrink-0">
                    {activePhotoSrc && customization.showPrizeImage ? (
                      <img
                        src={activePhotoSrc}
                        alt="Imagem destacada no card"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-gio-text-muted" aria-hidden="true" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <p className="text-[11px] text-gio-text-secondary leading-snug">
                      {activePhotoSrc
                        ? 'Imagem integrada automaticamente com moldura no layout escolhido.'
                        : 'Envie uma foto do prêmio, avatar do vencedor ou logotipo do canal.'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border-strong text-gio-white font-semibold inline-flex items-center gap-1.5 gio-transition cursor-pointer whitespace-nowrap"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#7CA0FF]" />
                        <span>{activePhotoSrc ? 'Trocar Foto' : 'Enviar Foto'}</span>
                      </button>

                      {customization.customImage && settings.prizeImage && (
                        <button
                          type="button"
                          onClick={() => setCustomization((c) => ({ ...c, customImage: null, showPrizeImage: true }))}
                          className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-[#93B4FF] hover:bg-gio-surface-elevated font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Foto do prêmio</span>
                        </button>
                      )}

                      {activePhotoSrc && customization.showPrizeImage && (
                        <button
                          type="button"
                          onClick={() => setCustomization((c) => ({ ...c, showPrizeImage: false, customImage: null }))}
                          className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-gio-text-muted hover:text-rose-400 hover:bg-rose-500/10 font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Ocultar</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {uploadError && (
                  <p role="alert" className="text-[11px] font-medium text-rose-400">
                    {uploadError}
                  </p>
                )}
              </div>

              <hr className="border-t border-gio-border" />

              {/* Audit & Proof Toggles */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-gio-white mb-1">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#7CA0FF]" />
                  <span>Selos e Dados de Auditoria</span>
                </div>

                {(
                  [
                    {
                      key: 'showSeal',
                      label: 'Selo Oficial Verificado',
                      desc: 'Insígnia vetorial de autenticidade no certificado',
                    },
                    {
                      key: 'showDate',
                      label: 'Data e Hora do Sorteio',
                      desc: 'Registra o momento exato da apuração',
                    },
                    {
                      key: 'showStats',
                      label: 'Moedas e Código da Série',
                      desc: 'Mostra participação proporcional e identificador público',
                    },
                    {
                      key: 'showHash',
                      label: 'Hash Criptográfico SHA-256',
                      desc: 'Assinatura de integridade da lista de participantes',
                    },
                  ] as {
                    key: 'showSeal' | 'showDate' | 'showStats' | 'showHash';
                    label: string;
                    desc: string;
                  }[]
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 py-2.5 px-3 rounded-xl bg-gio-bg-deep/70 hover:bg-gio-bg-deep border border-gio-border cursor-pointer select-none min-h-[48px] gio-transition"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-gio-white">{item.label}</div>
                      <div className="text-[11px] text-gio-text-muted">{item.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(customization[item.key])}
                      onChange={(e) =>
                        setCustomization((c) => ({ ...c, [item.key]: e.target.checked }))
                      }
                      className="w-4 h-4 rounded accent-[#0131CD] shrink-0"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
