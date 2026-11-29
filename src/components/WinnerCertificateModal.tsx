import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileBadge2,
  Download,
  CheckCircle2,
  Copy,
  Moon,
  Sun,
  Crown,
  ShieldCheck,
  RotateCcw,
  Printer,
  Trophy,
  Users,
  Upload,
  Building2,
  Loader2,
} from 'lucide-react';
import { Participant, RaffleSettings, Winner } from '../types';
import {
  WinnerCertificateTheme,
  buildCertificateCode,
  buildVerificationMatrix,
  downloadWinnerCertificatePdf,
  printWinnerCertificatePdf,
  formatCertificateTimestamp,
  formatDecimalProbability,
  formatOddsRatio,
  resolveCertificateRaffleName,
} from '../utils/winnerCertificatePdf';
import { loadBrandLogoDataUrl } from '../utils/pdfBrandLogo';
import { MAX_IMAGE_UPLOAD_BYTES, validateImageMagicBytes } from '../utils/security';
import { triggerHaptic } from '../utils/haptics';
import { Modal, OFFICIAL_LOGO_URL } from './ui';
import { useLanguage } from '../i18n/LanguageContext';

interface WinnerCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  winner: Winner | null;
  winners?: Winner[];
  onSelectWinner?: (winner: Winner) => void;
  settings: RaffleSettings;
  raffleRoomName?: string;
  rosterHash?: string;
  totalEligibleTickets?: number;
  totalParticipants?: number;
  participants?: Participant[];
}

const NOTE_PRESETS = [
  {
    id: 'official',
    label: 'Padrão Oficial',
    text: 'Certificamos que o participante acima foi contemplado em sorteio proporcional com seleção criptográfica auditável.',
  },
  {
    id: 'live',
    label: 'Live / Transmissão',
    text: 'Premiação confirmada ao vivo durante a transmissão oficial, com distribuição proporcional de bilhetes e registro verificável.',
  },
  {
    id: 'event',
    label: 'Evento / Campanha',
    text: 'Documento oficial emitido pela organização confirmando a conquista do prêmio nesta campanha promocional auditada.',
  },
];

/**
 * Validates magic bytes & size and resizes an uploaded image into a compact PNG data URL
 * suitable for both the live preview and jsPDF embedding.
 */
async function readAndResizeImageUpload(
  file: File,
  maxW: number,
  maxH: number,
  tooLargeMessage: string
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return { ok: false, error: tooLargeMessage };
  }

  try {
    const headerSlice = await file.slice(0, 32).arrayBuffer();
    const magicCheck = validateImageMagicBytes(new Uint8Array(headerSlice), file.type);
    if (!magicCheck.ok) {
      return { ok: false, error: magicCheck.error };
    }
  } catch {
    return { ok: false, error: 'Não foi possível validar o arquivo de imagem.' };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > maxW) {
          h = Math.round((h * maxW) / w);
          w = maxW;
        }
        if (h > maxH) {
          w = Math.round((w * maxH) / h);
          h = maxH;
        }
        canvas.width = Math.max(1, w);
        canvas.height = Math.max(1, h);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ ok: false, error: 'Não foi possível processar esta imagem.' });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({ ok: true, dataUrl: canvas.toDataURL('image/png', 0.92) });
      };
      img.onerror = () => {
        resolve({ ok: false, error: 'Não foi possível ler esta imagem. Use PNG, JPG ou WebP.' });
      };
      img.src = String(event.target?.result || '');
    };
    reader.onerror = () => {
      resolve({ ok: false, error: 'Falha ao carregar o arquivo selecionado.' });
    };
    reader.readAsDataURL(file);
  });
}

export const WinnerCertificateModal: React.FC<WinnerCertificateModalProps> = ({
  isOpen,
  onClose,
  winner,
  winners = [],
  onSelectWinner,
  settings,
  raffleRoomName,
  rosterHash,
  totalEligibleTickets,
  totalParticipants,
  participants,
}) => {
  const { locale, t } = useLanguage();
  const c = t.certificate;

  const defaultRaffleName = useMemo(
    () => resolveCertificateRaffleName(settings, raffleRoomName, locale),
    [settings, raffleRoomName, locale]
  );
  const defaultOrganizer = useMemo(
    () => settings.organizerName?.trim() || 'GIO DA SORTE OFICIAL',
    [settings.organizerName]
  );

  const [theme, setTheme] = useState<WinnerCertificateTheme>('dark');
  const [raffleName, setRaffleName] = useState<string>(defaultRaffleName);
  const [organizerName, setOrganizerName] = useState<string>(defaultOrganizer);
  const [customNote, setCustomNote] = useState<string>(c.docDefaultNote);
  const [downloaded, setDownloaded] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [prizeImgFailed, setPrizeImgFailed] = useState(false);

  // Organization Logo & Placeholder State
  const [organizationLogoImage, setOrganizationLogoImage] = useState<string>('');
  const [showOrganizationLogoPlaceholder, setShowOrganizationLogoPlaceholder] = useState<boolean>(true);
  const [orgLogoUploadError, setOrgLogoUploadError] = useState<string | null>(null);

  // Organizer Signature State
  const [organizerSignatureImage, setOrganizerSignatureImage] = useState<string>('');
  const [signatureUploadError, setSignatureUploadError] = useState<string | null>(null);

  // Cached Official GIO DA SORTE Brand Logo for jsPDF
  const [brandLogoDataUrl, setBrandLogoDataUrl] = useState<string | null>(null);

  const signatureFileRef = useRef<HTMLInputElement | null>(null);
  const orgLogoFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    loadBrandLogoDataUrl().then((url) => {
      if (active && url) setBrandLogoDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  // Sync defaults when opening for a new winner, room, or language
  useEffect(() => {
    if (!isOpen || !winner) return;
    setRaffleName(defaultRaffleName);
    setOrganizerName(defaultOrganizer);
    setCustomNote(c.docDefaultNote);
    setDownloaded(false);
    setCopiedSummary(false);
    setPrizeImgFailed(false);
    setSignatureUploadError(null);
    setOrgLogoUploadError(null);
  }, [isOpen, winner?.id, defaultRaffleName, defaultOrganizer, c.docDefaultNote]);

  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSignatureUploadError(null);

    const result = await readAndResizeImageUpload(
      file,
      360,
      140,
      'A imagem da assinatura deve ter no máximo 5 MB.'
    );
    if (signatureFileRef.current) signatureFileRef.current.value = '';

    if (result.ok) {
      setOrganizerSignatureImage(result.dataUrl);
    } else {
      setSignatureUploadError(result.error);
    }
  };

  const handleOrgLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOrgLogoUploadError(null);

    const result = await readAndResizeImageUpload(
      file,
      360,
      150,
      'A logo da organização deve ter no máximo 5 MB.'
    );
    if (orgLogoFileRef.current) orgLogoFileRef.current.value = '';

    if (result.ok) {
      setOrganizationLogoImage(result.dataUrl);
    } else {
      setOrgLogoUploadError(result.error);
    }
  };

  const winnerStats = useMemo(() => {
    if (!winner) return null;

    const rate = settings.rate > 0 ? settings.rate : 100;
    const participant = participants?.find((p) => p.id === winner.participantId);
    const coins = participant?.coins ?? 0;
    const assignedTickets = participant ? Math.max(0, Math.floor(coins / rate)) : 0;

    if (assignedTickets > 0 && participants && participants.length > 0) {
      const totalPoolFromParticipants = participants.reduce((acc, p) => {
        const safeCoins = Number.isFinite(p.coins) ? Math.max(0, p.coins) : 0;
        return acc + Math.floor(safeCoins / rate);
      }, 0);
      const cappedPool = Math.min(
        totalPoolFromParticipants,
        Math.max(1, settings.total || totalPoolFromParticipants)
      );
      const rawEligible =
        typeof totalEligibleTickets === 'number' && totalEligibleTickets > 0
          ? settings.exclude
            ? totalEligibleTickets + assignedTickets
            : totalEligibleTickets
          : cappedPool;
      const denominator = Math.max(assignedTickets, rawEligible, 1);
      const winProbability = Math.min(100, (assignedTickets / denominator) * 100);
      const oddsRatio = denominator / assignedTickets;

      return {
        coins,
        assignedTickets,
        poolTickets: denominator,
        winProbability,
        oddsRatio,
      };
    }

    // Fallback baseline probability for a single winning ticket when pool size is known
    if (typeof totalEligibleTickets === 'number' && totalEligibleTickets > 0) {
      const denominator = Math.max(1, settings.exclude ? totalEligibleTickets + 1 : totalEligibleTickets);
      return {
        coins: 0,
        assignedTickets: 1,
        poolTickets: denominator,
        winProbability: Math.min(100, (1 / denominator) * 100),
        oddsRatio: denominator,
      };
    }

    return null;
  }, [winner, participants, settings, totalEligibleTickets]);

  if (!winner) return null;

  const isDark = theme === 'dark';
  const isGold = theme === 'royal-gold';
  const isLight = theme === 'light';

  const raffleCode = (settings.raffleCode || 'GIO-7492').trim().toUpperCase();
  const prizeName = winner.prize || settings.prizeName || settings.currentPrize || c.docDefaultPrize;
  const { localLabel, isoUtc } = formatCertificateTimestamp(winner.drawnAt, locale);
  const [datePart, timePart] = localLabel.split(',').map((s) => s.trim());
  const certificateCode = buildCertificateCode(winner, raffleCode);
  const verificationMatrix = buildVerificationMatrix(certificateCode);
  const ticketDisplay = `#${Number(winner.number).toLocaleString(locale)}`;

  const formattedProbability = winnerStats
    ? formatDecimalProbability(winnerStats.winProbability, locale)
    : '100,00%';
  const formattedOdds = winnerStats ? formatOddsRatio(winnerStats.oddsRatio, locale) : '1 em 1,0';
  const ticketShareDisplay = winnerStats
    ? `${winnerStats.assignedTickets.toLocaleString(locale)} / ${winnerStats.poolTickets.toLocaleString(locale)} ${
        locale === 'en-US' ? 'tickets' : locale === 'es-ES' ? 'boletos' : 'bilhetes'
      }`
    : c.docAuditSeal;

  const pdfPayload = {
    winner,
    settings,
    raffleName: raffleName.trim() || defaultRaffleName,
    organizerName: organizerName.trim() || defaultOrganizer,
    organizerSignatureImage,
    organizationLogoImage,
    showOrganizationLogoPlaceholder,
    brandLogoDataUrl,
    customNote: customNote.trim() || c.docDefaultNote,
    rosterHash,
    totalEligibleTickets: winnerStats?.poolTickets ?? totalEligibleTickets,
    totalParticipants,
    winnerTicketCount: winnerStats?.assignedTickets,
    winProbability: winnerStats?.winProbability,
    oddsRatio: winnerStats?.oddsRatio,
    theme,
    locale,
  };

  const handleDownloadPdf = async () => {
    if (isGeneratingPdf) return;
    triggerHaptic('light');
    setIsGeneratingPdf(true);
    try {
      await downloadWinnerCertificatePdf(pdfPayload);
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2600);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handlePrintPdf = async () => {
    if (isGeneratingPdf) return;
    triggerHaptic('light');
    setIsGeneratingPdf(true);
    try {
      await printWinnerCertificatePdf(pdfPayload);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleCopySummary = () => {
    triggerHaptic('light');
    const summary = [
      `${c.docTitle} · GIO DA SORTE`,
      `${c.raffleNameField}: ${raffleName.trim() || defaultRaffleName}`,
      `${c.winnerLabel}: ${winner.name}`,
      `${c.drawnTicketLabel}: ${ticketDisplay}`,
      `${c.prizeLabel}: ${prizeName}`,
      ...(winnerStats
        ? [`Probabilidade: ${formattedProbability} (${formattedOdds} · ${ticketShareDisplay})`]
        : []),
      `${c.timestampLabel}: ${localLabel}`,
      `${c.docVerificationCode}: ${certificateCode}`,
    ].join('\n');

    navigator.clipboard.writeText(summary).then(() => {
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2400);
    });
  };

  const handleReset = () => {
    setTheme('dark');
    setRaffleName(defaultRaffleName);
    setOrganizerName(defaultOrganizer);
    setOrganizerSignatureImage('');
    setOrganizationLogoImage('');
    setShowOrganizationLogoPlaceholder(true);
    setSignatureUploadError(null);
    setOrgLogoUploadError(null);
    setCustomNote(c.docDefaultNote);
  };

  const sheetClasses = isGold
    ? 'bg-gradient-to-br from-[#0D152B] via-[#0B1224] to-[#131A2D] text-white border border-[#B8862A]/85 shadow-[0_24px_56px_rgba(0,0,0,0.65),0_0_28px_rgba(245,185,66,0.16)]'
    : isDark
    ? 'bg-[#0B1730] text-white border border-[#24448A]/85 shadow-[0_20px_50px_rgba(0,0,0,0.55)]'
    : 'bg-[#FFFFFF] text-[#050D20] border border-slate-300 shadow-[0_18px_42px_rgba(0,0,0,0.35)]';

  const frameBorderClass = isGold
    ? 'border-[#B8862A]/55'
    : isDark
    ? 'border-[#2D4B8C]/75'
    : 'border-[#BFD2F5]';

  const cornerClass = isGold
    ? 'border-[#F5B942]'
    : isDark
    ? 'border-[#20C997]'
    : 'border-[#0131CD]';

  const cardSurfaceClass = isGold
    ? 'bg-[#121C36] border-[#946E2C]/65'
    : isDark
    ? 'bg-[#12213D] border-[#2A4478]'
    : 'bg-slate-50 border-slate-300';

  const cardRadiusClass = isLight ? 'rounded-none' : 'rounded-lg';
  const hasValidPrizeImg = Boolean(settings.prizeImage && !prizeImgFailed);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={c.modalTitle}
      subtitle={c.modalSubtitle}
      icon={<FileBadge2 className="w-5 h-5 gio-icon-bold" />}
      maxWidth="5xl"
    >
      <div className="space-y-4">
        {/* Quick Winner Switcher when there are multiple winners in the active room */}
        {winners.length > 1 && onSelectWinner && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#07122B]/90 border border-[#2A4C90]/55 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#9FB3D1]">
              <Users className="w-4 h-4 text-[#00D2FF] shrink-0" aria-hidden="true" />
              <span>Alternar vencedor ({winners.length}):</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5">
              {winners.map((item, idx) => {
                const isSelected = item.id === winner.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectWinner(item)}
                    className={[
                      'min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap active:scale-[0.97] gio-transition cursor-pointer',
                      isSelected
                        ? 'bg-gradient-to-r from-[#0866F5] to-[#0131CD] text-white border border-[#5CA4FF]/55 shadow-[0_4px_14px_rgba(8,102,245,0.35)]'
                        : 'bg-[#0D1E42]/80 hover:bg-[#142A57] text-[#C8D8F0] border border-white/10',
                    ].join(' ')}
                  >
                    {idx + 1}º · {item.name} (#{item.number})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ================================================================
           * LEFT: LIVE A4 LANDSCAPE CERTIFICATE PREVIEW (1:1 WITH jsPDF)
           * ================================================================ */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* 3-Theme Segmented Control */}
              <div
                role="group"
                aria-label={c.modalTitle}
                className="inline-flex flex-wrap items-center p-1 bg-gio-bg border border-gio-border rounded-xl gap-1"
              >
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer ${
                    isDark
                      ? 'gio-gradient-primary text-white shadow-[var(--gio-shadow-primary)]'
                      : 'text-gio-text-secondary hover:text-gio-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5 shrink-0" />
                  <span>{c.themeDark}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme('royal-gold')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer ${
                    isGold
                      ? 'bg-gradient-to-r from-[#B8862A] via-[#D4A02C] to-[#A6741C] text-[#050D20] font-extrabold shadow-[0_6px_18px_rgba(245,185,66,0.35)]'
                      : 'text-gio-text-secondary hover:text-[#FCD34D]'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5 shrink-0" />
                  <span>{c.themeRoyalGold}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap gio-transition cursor-pointer ${
                    isLight
                      ? 'gio-gradient-primary text-white shadow-[var(--gio-shadow-primary)]'
                      : 'text-gio-text-secondary hover:text-gio-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5 shrink-0" />
                  <span>{c.themeLight}</span>
                </button>
              </div>

              <div className="text-xs font-mono tabular-nums text-gio-text-muted">
                {c.formatMeta}
              </div>
            </div>

            {/* Live Stylized Certificate Sheet Preview */}
            <div className="bg-gio-bg border border-gio-border gio-concentric [--spacing:12px] p-3 sm:p-4 overflow-hidden">
              <div
                className={`relative w-full sm:aspect-[297/210] min-h-fit gio-concentric-inner overflow-hidden select-none flex flex-col justify-between gap-2.5 sm:gap-1 p-4 sm:p-6 md:p-7 transition-colors duration-200 ${sheetClasses}`}
              >
                {/* Subtle Background Orbital Security Watermark (matches vector PDF) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-25"
                >
                  <div
                    className={`w-44 h-44 sm:w-56 sm:h-56 rounded-full border ${
                      isGold ? 'border-[#B8862A]/40' : isLight ? 'border-[#0131CD]/20' : 'border-[#3B7CEB]/35'
                    } flex items-center justify-center`}
                  >
                    <div
                      className={`w-32 h-32 sm:w-40 sm:h-40 rounded-full border border-dashed ${
                        isGold ? 'border-[#F5B942]/35' : isLight ? 'border-[#0131CD]/15' : 'border-[#00D2FF]/25'
                      }`}
                    />
                  </div>
                </div>

                {/* Top & Bottom Tri-Tone Brand Ribbons */}
                <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 flex">
                  <span className={`w-[62%] ${isGold ? 'bg-[#D4A02C]' : 'bg-[#0131CD]'}`} />
                  <span className={`w-[24%] ${isGold ? 'bg-[#FCD34D]' : isDark ? 'bg-[#018D3E]' : 'bg-[#F5B942]'}`} />
                  <span className={`w-[14%] ${isGold ? 'bg-[#018D3E]' : isDark ? 'bg-[#F5B942]' : 'bg-[#018D3E]'}`} />
                </div>
                <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 flex">
                  <span className={`w-[62%] ${isGold ? 'bg-[#D4A02C]' : 'bg-[#0131CD]'}`} />
                  <span className={`w-[24%] ${isGold ? 'bg-[#FCD34D]' : isDark ? 'bg-[#018D3E]' : 'bg-[#F5B942]'}`} />
                  <span className={`w-[14%] ${isGold ? 'bg-[#018D3E]' : isDark ? 'bg-[#F5B942]' : 'bg-[#018D3E]'}`} />
                </div>

                {/* Double Architectural Hairline Frame (Theme-matched geometry) */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-2 sm:inset-3 ${
                    isLight ? 'rounded-none border-2' : isGold ? 'rounded-lg border-[1.5px]' : 'rounded-lg border'
                  } ${frameBorderClass}`}
                />
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-[11px] sm:inset-[15px] ${
                    isLight ? 'rounded-none' : 'rounded-md'
                  } border opacity-65 ${isGold ? 'border-[#F5B942]/70' : frameBorderClass}`}
                />

                {/* Corner Filigree Brackets */}
                <span aria-hidden="true" className={`pointer-events-none absolute top-3.5 left-3.5 sm:top-4.5 sm:left-4.5 w-3.5 h-3.5 border-t-2 border-l-2 ${cornerClass}`} />
                <span aria-hidden="true" className={`pointer-events-none absolute top-3.5 right-3.5 sm:top-4.5 sm:right-4.5 w-3.5 h-3.5 border-t-2 border-r-2 ${cornerClass}`} />
                <span aria-hidden="true" className={`pointer-events-none absolute bottom-3.5 left-3.5 sm:bottom-4.5 sm:left-4.5 w-3.5 h-3.5 border-b-2 border-l-2 ${cornerClass}`} />
                <span aria-hidden="true" className={`pointer-events-none absolute bottom-3.5 right-3.5 sm:bottom-4.5 sm:right-4.5 w-3.5 h-3.5 border-b-2 border-r-2 ${cornerClass}`} />

                {/* Top-Right Dedicated Organization Logo Slot (Uploaded Logo or Clickable Placeholder) */}
                {(organizationLogoImage || showOrganizationLogoPlaceholder) && (
                  <button
                    type="button"
                    onClick={() => orgLogoFileRef.current?.click()}
                    title="Clique para enviar ou alterar a logo da organização"
                    className={`hidden sm:flex absolute top-5 right-5 z-10 w-[86px] md:w-[98px] h-[34px] md:h-[38px] items-center justify-center gap-1.5 px-1.5 overflow-hidden cursor-pointer gio-transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gio-primary ${
                      organizationLogoImage
                        ? `${cardRadiusClass} bg-white border ${isLight ? 'border-slate-300' : 'border-white/25'} shadow-sm`
                        : `${cardRadiusClass} border border-dashed ${
                            isGold
                              ? 'border-[#F5B942]/65 bg-[#121C36]/90 text-[#FCD34D]'
                              : isLight
                              ? 'border-slate-400 bg-slate-50/90 text-[#0131CD]'
                              : 'border-[#5CA4FF]/55 bg-[#12213D]/90 text-[#7CA0FF]'
                          }`
                    }`}
                  >
                    {organizationLogoImage ? (
                      <img
                        src={organizationLogoImage}
                        alt="Logo da organização"
                        className="max-h-full max-w-full object-contain p-0.5"
                        draggable={false}
                      />
                    ) : (
                      <>
                        <Building2 className="w-3.5 h-3.5 shrink-0 opacity-90" aria-hidden="true" />
                        <span className="text-[6.5px] md:text-[7px] font-bold leading-[1.15] tracking-wider uppercase text-left">
                          <span className={`block ${isLight ? 'text-slate-500' : 'text-slate-300'}`}>
                            {locale === 'en-US' ? 'ORG LOGO' : locale === 'es-ES' ? 'LOGO DE LA' : 'LOGO DA'}
                          </span>
                          <span className="block">
                            {locale === 'en-US' ? 'PLACEHOLDER' : locale === 'es-ES' ? 'ORGANIZACIÓN' : 'ORGANIZAÇÃO'}
                          </span>
                        </span>
                      </>
                    )}
                  </button>
                )}

                {/* Header + Brand Crest with Golden Laurel Dots */}
                <div className="relative text-center space-y-1 sm:space-y-1.5 pt-0.5">
                  <div className="flex items-center justify-center gap-2">
                    <span className="flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-[#F5B942]/80" />
                      <span className="w-1 h-1 rounded-full bg-[#F5B942]/80" />
                      <span className={`h-px w-8 sm:w-12 ${isGold ? 'bg-[#F5B942]/70' : isDark ? 'bg-[#20C997]/65' : 'bg-[#0131CD]/50'}`} />
                    </span>
                    <div
                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg overflow-hidden border flex items-center justify-center shrink-0 ${
                        isGold
                          ? 'border-[#FCD34D] bg-[#050D20]'
                          : isDark
                          ? 'border-[#4E89F7] bg-[#050D20]'
                          : 'border-[#0131CD] bg-[#050D20]'
                      } shadow-sm`}
                    >
                      <img
                        src={OFFICIAL_LOGO_URL}
                        alt="GIO DA SORTE"
                        className="w-full h-full object-cover scale-105"
                        draggable={false}
                      />
                    </div>
                    <span className="flex items-center gap-1">
                      <span className={`h-px w-8 sm:w-12 ${isGold ? 'bg-[#F5B942]/70' : isDark ? 'bg-[#20C997]/65' : 'bg-[#0131CD]/50'}`} />
                      <span className="w-1 h-1 rounded-full bg-[#F5B942]/80" />
                      <span className="w-1 h-1 rounded-full bg-[#F5B942]/80" />
                    </span>
                  </div>

                  <p
                    className={`text-[7.5px] sm:text-[9.5px] font-bold tracking-[0.18em] ${
                      isGold ? 'text-[#FCD34D]' : isDark ? 'text-[#7CA0FF]' : 'text-[#0131CD]'
                    }`}
                  >
                    {c.docEyebrow}
                  </p>
                  <h3
                    className={`${isDark ? 'font-display' : 'font-serif'} font-black text-sm sm:text-xl md:text-2xl tracking-tight leading-tight ${
                      isLight ? 'text-[#050D20]' : 'text-white'
                    }`}
                  >
                    {c.docTitle}
                  </h3>
                  <div className="mx-auto w-24 sm:w-36 h-[2px] flex">
                    <span className={`w-[60%] ${isGold ? 'bg-[#D4A02C]' : 'bg-[#0131CD]'}`} />
                    <span className={`w-[40%] ${isGold ? 'bg-[#20C997]' : 'bg-[#F5B942]'}`} />
                  </div>

                  {/* Mobile Compact Organization Logo Slot */}
                  {(organizationLogoImage || showOrganizationLogoPlaceholder) && (
                    <div className="sm:hidden flex justify-center pt-1">
                      <button
                        type="button"
                        onClick={() => orgLogoFileRef.current?.click()}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[9px] font-bold cursor-pointer ${
                          organizationLogoImage
                            ? `${cardRadiusClass} bg-white border border-slate-300`
                            : `${cardRadiusClass} border border-dashed ${
                                isLight ? 'border-slate-400 text-[#0131CD]' : 'border-[#5CA4FF]/55 text-[#7CA0FF]'
                              }`
                        }`}
                      >
                        {organizationLogoImage ? (
                          <img src={organizationLogoImage} alt="Logo da organização" className="h-5 max-w-[90px] object-contain" />
                        ) : (
                          <>
                            <Building2 className="w-3 h-3" aria-hidden="true" />
                            <span>LOGO DA ORGANIZAÇÃO</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {/* Raffle Name Banner */}
                  <div className={`mx-auto max-w-[84%] mt-1 sm:mt-1.5 px-3 py-1 sm:py-1.5 ${cardRadiusClass} border ${cardSurfaceClass}`}>
                    <div className={`text-[6.5px] sm:text-[8px] font-bold tracking-wider uppercase ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {c.docRaffleHeld}
                    </div>
                    <div className={`${isDark ? 'font-display' : 'font-serif'} font-bold text-[10px] sm:text-xs md:text-sm truncate ${isLight ? 'text-[#0B1730]' : 'text-white'}`}>
                      {raffleName.trim() || defaultRaffleName}
                    </div>
                  </div>
                </div>

                {/* Centerpiece Winner Name */}
                <div className="relative text-center space-y-1 sm:space-y-1.5 my-0.5">
                  <p className={`text-[8px] sm:text-[10px] ${isLight ? 'font-serif italic text-slate-600' : 'text-slate-400'}`}>
                    {c.docCertifiesIntro}
                  </p>
                  <div
                    className={`${isDark ? 'font-display' : 'font-serif'} font-black text-lg sm:text-3xl md:text-4xl tracking-tight truncate px-3 ${
                      isLight ? 'text-[#050D20]' : 'text-white'
                    }`}
                  >
                    {winner.name}
                  </div>
                  <div className="flex items-center justify-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F5B942]" />
                    <span className={`w-32 sm:w-48 h-[1.5px] ${isGold ? 'bg-[#FCD34D]' : isDark ? 'bg-[#35D07F]' : 'bg-[#018D3E]'}`} />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F5B942]" />
                  </div>
                  <p
                    className={`text-[7.5px] sm:text-[10px] max-w-[84%] mx-auto line-clamp-2 leading-snug ${
                      isLight ? 'font-serif text-slate-600' : 'text-slate-300'
                    }`}
                  >
                    {customNote.trim() || c.docDefaultNote}
                  </p>
                </div>

                {/* Refined 4-Column Winner Details Grid: Ticket · Prize · Decimal Probability · Timestamp */}
                <div className="relative grid grid-cols-2 sm:grid-cols-12 gap-1.5 sm:gap-2 max-w-[94%] mx-auto w-full">
                  {/* Card 1: Ticket */}
                  <div
                    className={`sm:col-span-3 min-w-0 ${cardRadiusClass} border p-1.5 sm:p-2 text-center flex flex-col justify-center ${
                      isGold
                        ? 'bg-gradient-to-br from-[#B8862A] to-[#8C6115] border-[#FCD34D]/75'
                        : 'bg-[#0131CD] border-[#5CA4FF]/65'
                    }`}
                  >
                    <span className={`text-[6.5px] sm:text-[7.5px] font-bold uppercase tracking-wider truncate ${isGold ? 'text-amber-100' : 'text-blue-100'}`}>
                      {c.docWinningTicket}
                    </span>
                    <span className="font-mono font-black tabular-nums text-xs sm:text-base md:text-lg text-white leading-tight mt-0.5 truncate">
                      {ticketDisplay}
                    </span>
                    <span className={`text-[6px] sm:text-[7px] font-mono truncate ${isGold ? 'text-amber-200' : 'text-blue-200'}`}>
                      {c.docRoomPrefix} #{raffleCode}
                    </span>
                  </div>

                  {/* Card 2: Prize */}
                  <div className={`sm:col-span-3 min-w-0 ${cardRadiusClass} border p-1.5 sm:p-2 flex items-center justify-center gap-1.5 relative overflow-hidden ${cardSurfaceClass}`}>
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-1 top-0 h-[2px] ${isGold ? 'bg-[#FCD34D]' : 'bg-[#018D3E]'}`}
                    />
                    {hasValidPrizeImg ? (
                      <img
                        src={settings.prizeImage}
                        alt={prizeName}
                        referrerPolicy="no-referrer"
                        onError={() => setPrizeImgFailed(true)}
                        className="hidden md:block w-8 h-8 rounded-md object-cover border border-[#F5B942]/50 shrink-0"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className={`hidden md:flex w-7 h-7 rounded-md border items-center justify-center shrink-0 ${
                          isGold
                            ? 'bg-[#221A0C] border-[#F5B942]/60 text-[#FCD34D]'
                            : isLight
                            ? 'bg-amber-50 border-amber-300 text-amber-600'
                            : 'bg-[#0C242D] border-[#F5B942]/55 text-[#FCD34D]'
                        }`}
                      >
                        <Trophy className="w-3.5 h-3.5" />
                      </div>
                    )}
                    <div className="min-w-0 text-center flex-1">
                      <span
                        className={`block text-[6.5px] sm:text-[7.5px] font-bold uppercase tracking-wider truncate ${
                          isGold ? 'text-[#FCD34D]' : isDark ? 'text-[#35D07F]' : 'text-[#018D3E]'
                        }`}
                      >
                        {c.prizeLabel}
                      </span>
                      <span
                        className={`block ${isDark ? 'font-display' : 'font-serif'} font-bold text-[9px] sm:text-[11px] leading-tight mt-0.5 line-clamp-2 ${
                          isLight ? 'text-[#0B1730]' : 'text-white'
                        }`}
                      >
                        {prizeName}
                      </span>
                    </div>
                  </div>

                  {/* Card 3: Formatted Decimal Probability & Odds */}
                  <div className={`sm:col-span-3 min-w-0 ${cardRadiusClass} border p-1.5 sm:p-2 text-center flex flex-col justify-center relative overflow-hidden ${cardSurfaceClass}`}>
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-1 top-0 h-[2px] ${
                        isGold ? 'bg-[#FCD34D]' : isDark ? 'bg-[#7CA0FF]' : 'bg-[#0131CD]'
                      }`}
                    />
                    <span
                      className={`text-[6.5px] sm:text-[7.5px] font-bold uppercase tracking-wider truncate ${
                        isGold ? 'text-[#FCD34D]' : isDark ? 'text-[#7CA0FF]' : 'text-[#0131CD]'
                      }`}
                    >
                      {locale === 'en-US' ? 'Probability' : locale === 'es-ES' ? 'Probabilidad' : 'Probabilidade'}
                    </span>
                    <span
                      className={`font-mono font-black tabular-nums text-xs sm:text-sm md:text-base leading-tight mt-0.5 truncate ${
                        isLight ? 'text-[#0B1730]' : 'text-white'
                      }`}
                    >
                      {formattedProbability}
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums text-[6.5px] sm:text-[7.5px] leading-tight truncate ${
                        isGold ? 'text-[#FCD34D]' : isDark ? 'text-[#35D07F]' : 'text-[#018D3E]'
                      }`}
                    >
                      {formattedOdds}
                    </span>
                    <span className={`text-[5.5px] sm:text-[6.5px] font-mono tabular-nums truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {ticketShareDisplay}
                    </span>
                  </div>

                  {/* Card 4: Timestamp */}
                  <div className={`sm:col-span-3 min-w-0 ${cardRadiusClass} border p-1.5 sm:p-2 text-center flex flex-col justify-center ${cardSurfaceClass}`}>
                    <span className={`text-[6.5px] sm:text-[7.5px] font-bold uppercase tracking-wider truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {c.timestampLabel}
                    </span>
                    <span className={`font-mono font-bold tabular-nums text-[8px] sm:text-[10px] leading-tight mt-0.5 truncate ${isLight ? 'text-[#0B1730]' : 'text-white'}`}>
                      {datePart || localLabel}
                    </span>
                    {timePart && (
                      <span
                        className={`font-mono font-bold tabular-nums text-[8.5px] sm:text-[11px] leading-tight truncate ${
                          isGold ? 'text-[#FCD34D]' : isDark ? 'text-[#7CA0FF]' : 'text-[#0131CD]'
                        }`}
                      >
                        {timePart}
                      </span>
                    )}
                  </div>
                </div>

                {/* Footer: Organizer · Official Seal · Verification Code + 5x5 Notary Matrix */}
                <div className="relative grid grid-cols-3 items-end gap-2 pt-1.5 sm:pt-2 max-w-[94%] mx-auto w-full">
                  <div className="text-center min-w-0 flex flex-col items-center justify-end">
                    {organizerSignatureImage && (
                      <img
                        src={organizerSignatureImage}
                        alt="Assinatura do organizador"
                        className="h-5 sm:h-7 max-w-[96px] sm:max-w-[124px] object-contain mb-0.5"
                      />
                    )}
                    <div
                      className={`${isDark ? 'font-sans' : 'font-serif'} text-[8px] sm:text-[11px] font-bold truncate max-w-full ${
                        isLight ? 'text-[#0B1730]' : 'text-white'
                      }`}
                    >
                      {organizerName.trim() || defaultOrganizer}
                    </div>
                    <div className={`w-full h-px my-0.5 sm:my-1 ${isGold ? 'bg-[#946E2C]' : isLight ? 'bg-slate-300' : 'bg-slate-600'}`} />
                    <div className={`text-[6.5px] sm:text-[8px] uppercase tracking-wider truncate max-w-full ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {c.docOrganizerSign}
                    </div>
                  </div>

                  <div className="flex flex-col items-center justify-center min-w-0">
                    <div
                      className={`w-8 h-8 sm:w-11 sm:h-11 rounded-full border-2 border-dashed flex items-center justify-center shrink-0 ${
                        isGold
                          ? 'border-[#FCD34D] bg-[#221A0C]'
                          : isDark
                          ? 'border-[#20C997] bg-[#0C242D]'
                          : 'border-[#018D3E] bg-emerald-50'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 sm:w-7 sm:h-7 rounded-full flex items-center justify-center ${
                          isGold ? 'bg-[#B47D1A]' : 'bg-[#0131CD]'
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                      </div>
                    </div>
                    <span
                      className={`text-[5.5px] sm:text-[7px] font-bold tracking-wider uppercase mt-0.5 text-center truncate max-w-full ${
                        isGold ? 'text-[#FCD34D]' : isDark ? 'text-[#35D07F]' : 'text-[#018D3E]'
                      }`}
                    >
                      {c.docAuditSeal}
                    </span>
                  </div>

                  <div className="flex items-end justify-end gap-1.5 min-w-0">
                    <div className="text-center min-w-0 flex-1">
                      <div
                        className={`font-mono font-bold text-[7.5px] sm:text-[10.5px] truncate ${
                          isGold ? 'text-[#FCD34D]' : isDark ? 'text-[#7CA0FF]' : 'text-[#0131CD]'
                        }`}
                      >
                        {certificateCode}
                      </div>
                      <div className={`h-px my-0.5 sm:my-1 ${isGold ? 'bg-[#946E2C]' : isLight ? 'bg-slate-300' : 'bg-slate-600'}`} />
                      <div className={`text-[6px] sm:text-[7.5px] uppercase tracking-wider truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                        {c.docVerificationCode}
                      </div>
                    </div>

                    {/* Deterministic 5x5 Notary Fingerprint Matrix */}
                    <div
                      aria-hidden="true"
                      className={`hidden sm:grid grid-cols-5 gap-[1.5px] p-1 rounded border shrink-0 ${cardSurfaceClass}`}
                    >
                      {verificationMatrix.flatMap((row, rIdx) =>
                        row.map((on, cIdx) => (
                          <span
                            key={`${rIdx}-${cIdx}`}
                            className={`w-1.5 h-1.5 rounded-[1px] ${
                              on
                                ? isGold
                                  ? 'bg-[#FCD34D]'
                                  : isLight
                                  ? 'bg-[#0131CD]'
                                  : 'bg-[#7CA0FF]'
                                : 'bg-transparent'
                            }`}
                          />
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Primary & Secondary Export Actions: Download PDF · Print PDF · Copy Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <button
                type="button"
                disabled={isGeneratingPdf}
                onClick={handleDownloadPdf}
                className="sm:col-span-5 min-h-[46px] flex items-center justify-center gap-2 py-2.5 px-4 text-center gio-concentric-inner gio-gradient-success border border-[#35D07F]/50 text-white font-bold text-sm gio-transition shadow-[0_8px_24px_rgba(1,141,62,0.34)] active:scale-[0.98] disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35D07F]"
              >
                {isGeneratingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <span className="gio-icon-swap shrink-0">
                    <Download className="w-4 h-4 gio-swap-item gio-icon-bold" aria-hidden={downloaded} />
                    <CheckCircle2 className="w-4 h-4 text-white gio-swap-item gio-icon-bold" aria-hidden={!downloaded} />
                  </span>
                )}
                <span>{isGeneratingPdf ? 'Gerando PDF...' : downloaded ? c.downloadedPdf : c.downloadPdf}</span>
              </button>

              <button
                type="button"
                disabled={isGeneratingPdf}
                onClick={handlePrintPdf}
                className="sm:col-span-3 min-h-[46px] flex items-center justify-center gap-2 py-2.5 px-3 text-center gio-concentric-inner bg-gio-primary hover:bg-gio-primary-hover border border-[#5CA4FF]/45 text-white font-bold text-sm gio-transition active:scale-[0.98] disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gio-primary"
              >
                <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Imprimir</span>
              </button>

              <button
                type="button"
                onClick={handleCopySummary}
                className="sm:col-span-4 min-h-[46px] flex items-center justify-center gap-2 py-2.5 px-3 text-center gio-concentric-inner bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border hover:border-gio-border-strong text-gio-white font-semibold text-sm gio-transition active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gio-primary"
              >
                <span className="gio-icon-swap shrink-0">
                  <Copy className="w-4 h-4 text-[#7CA0FF] gio-swap-item gio-icon-nav" aria-hidden={copiedSummary} />
                  <CheckCircle2 className="w-4 h-4 text-[#35D07F] gio-swap-item gio-icon-bold" aria-hidden={!copiedSummary} />
                </span>
                <span className={copiedSummary ? 'text-[#35D07F]' : undefined}>
                  {copiedSummary ? c.copiedData : c.copyData}
                </span>
              </button>
            </div>
          </div>

          {/* ================================================================
           * RIGHT: CERTIFICATE METADATA, ORG LOGO & PERSONALIZATION PANEL
           * ================================================================ */}
          <div className="lg:col-span-4 lg:border-l lg:border-gio-border lg:pl-6 space-y-5">
            <div className="space-y-1">
              <h4 className="font-display font-bold text-sm text-gio-white">{c.registeredDataTitle}</h4>
              <p className="text-xs text-gio-text-secondary">{c.registeredDataDesc}</p>
            </div>

            <dl className="divide-y divide-gio-border rounded-xl bg-gio-bg border border-gio-border px-3.5 py-1 text-xs">
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-gio-text-secondary">{c.winnerLabel}</dt>
                <dd className="font-bold text-gio-white truncate text-right">{winner.name}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-gio-text-secondary">{c.drawnTicketLabel}</dt>
                <dd className="font-mono font-bold tabular-nums text-[#7CA0FF]">{ticketDisplay}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-gio-text-secondary">{c.prizeLabel}</dt>
                <dd className="font-semibold text-[#35D07F] truncate text-right">{prizeName}</dd>
              </div>
              {typeof totalEligibleTickets === 'number' && totalEligibleTickets > 0 && (
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-gio-text-secondary">Base auditada</dt>
                  <dd className="font-mono tabular-nums text-gio-text-primary text-right">
                    {(winnerStats?.poolTickets ?? totalEligibleTickets).toLocaleString(locale)} bilhetes
                    {typeof totalParticipants === 'number' && totalParticipants > 0
                      ? ` · ${totalParticipants.toLocaleString(locale)} part.`
                      : ''}
                  </dd>
                </div>
              )}
              {winnerStats && (
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-gio-text-secondary">Probabilidade (Decimal)</dt>
                  <dd className="font-mono font-bold tabular-nums text-[#35D07F] text-right">
                    {formattedProbability}
                    <span className="text-[11px] font-normal text-gio-text-muted ml-1">
                      ({formattedOdds})
                    </span>
                  </dd>
                </div>
              )}
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-gio-text-secondary">{c.timestampLabel}</dt>
                <dd className="font-mono tabular-nums text-gio-text-primary text-right">{localLabel}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-gio-text-secondary">{c.utcRefLabel}</dt>
                <dd className="font-mono tabular-nums text-[11px] text-gio-text-muted text-right">{isoUtc}</dd>
              </div>
            </dl>

            <div className="space-y-3.5 text-xs">
              {/* Organization Logo Upload & Placeholder Toggle */}
              <div className="space-y-2">
                <span className="block font-semibold text-gio-text-secondary">
                  Logo da Organização (Cabeçalho do PDF)
                </span>
                <input
                  ref={orgLogoFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleOrgLogoUpload}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => orgLogoFileRef.current?.click()}
                    className="flex-1 min-h-[38px] px-3 py-1.5 bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border rounded-xl text-xs font-semibold text-gio-white inline-flex items-center justify-center gap-2 gio-transition cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5 text-[#00D2FF]" />
                    <span>{organizationLogoImage ? 'Alterar Logo da Organização' : 'Carregar Logo da Organização'}</span>
                  </button>
                  {organizationLogoImage && (
                    <button
                      type="button"
                      onClick={() => setOrganizationLogoImage('')}
                      className="min-h-[38px] px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-xl text-xs font-semibold text-red-400 gio-transition cursor-pointer"
                    >
                      Remover
                    </button>
                  )}
                </div>
                {orgLogoUploadError && (
                  <p className="text-[11px] font-medium text-red-400">{orgLogoUploadError}</p>
                )}
                {organizationLogoImage ? (
                  <div className="p-2 rounded-xl bg-gio-bg border border-gio-border flex items-center justify-between gap-2">
                    <span className="text-[11px] text-gio-text-muted">Logo personalizada ativa</span>
                    <div className="px-2 py-1 rounded-lg bg-white border border-slate-200 flex items-center justify-center">
                      <img
                        src={organizationLogoImage}
                        alt="Logo da organização"
                        className="h-6 max-w-[110px] object-contain"
                      />
                    </div>
                  </div>
                ) : (
                  <label className="flex items-center gap-2 text-[11px] text-gio-text-secondary cursor-pointer select-none pt-0.5">
                    <input
                      type="checkbox"
                      checked={showOrganizationLogoPlaceholder}
                      onChange={(e) => setShowOrganizationLogoPlaceholder(e.target.checked)}
                      className="w-3.5 h-3.5 rounded accent-[#0866F5]"
                    />
                    <span>Exibir espaço reservado da logo no certificado PDF</span>
                  </label>
                )}
              </div>

              <div>
                <label htmlFor="cert-raffle-name" className="block font-semibold text-gio-text-secondary mb-1.5">
                  {c.raffleNameField}
                </label>
                <input
                  id="cert-raffle-name"
                  type="text"
                  value={raffleName}
                  onChange={(e) => setRaffleName(e.target.value)}
                  placeholder={c.raffleNamePlaceholder}
                  className="w-full min-h-[42px] bg-gio-bg border border-[var(--gio-border-input)] hover:border-gio-border-strong focus:border-[#0131CD] rounded-xl px-3 py-2 text-gio-white placeholder:text-gio-text-muted focus:outline-none gio-transition"
                />
              </div>

              <div>
                <label htmlFor="cert-organizer" className="block font-semibold text-gio-text-secondary mb-1.5">
                  {c.organizerField}
                </label>
                <input
                  id="cert-organizer"
                  type="text"
                  value={organizerName}
                  onChange={(e) => setOrganizerName(e.target.value)}
                  placeholder={c.organizerPlaceholder}
                  className="w-full min-h-[42px] bg-gio-bg border border-[var(--gio-border-input)] hover:border-gio-border-strong focus:border-[#0131CD] rounded-xl px-3 py-2 text-gio-white placeholder:text-gio-text-muted focus:outline-none gio-transition"
                />
                {/* Organizer Signature Image Upload */}
                <div className="mt-2.5 space-y-2">
                  <input
                    ref={signatureFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleSignatureUpload}
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => signatureFileRef.current?.click()}
                      className="flex-1 min-h-[38px] px-3 py-1.5 bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border rounded-xl text-xs font-semibold text-gio-white inline-flex items-center justify-center gap-2 gio-transition cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#00D2FF]" />
                      <span>{organizerSignatureImage ? 'Alterar Imagem da Assinatura' : 'Carregar Imagem de Assinatura'}</span>
                    </button>
                    {organizerSignatureImage && (
                      <button
                        type="button"
                        onClick={() => setOrganizerSignatureImage('')}
                        className="min-h-[38px] px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-xl text-xs font-semibold text-red-400 gio-transition cursor-pointer"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                  {signatureUploadError && (
                    <p className="text-[11px] font-medium text-red-400">{signatureUploadError}</p>
                  )}
                  {organizerSignatureImage && (
                    <div className="p-2 rounded-xl bg-gio-bg border border-gio-border flex items-center justify-between gap-2">
                      <span className="text-[11px] text-gio-text-muted">Assinatura carregada</span>
                      <div className="px-2 py-1 rounded-lg bg-white/95 border border-slate-200 flex items-center justify-center">
                        <img
                          src={organizerSignatureImage}
                          alt="Assinatura"
                          className="h-6 max-w-[120px] object-contain"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="cert-note" className="block font-semibold text-gio-text-secondary mb-1.5">
                  {c.noteField}
                </label>
                <textarea
                  id="cert-note"
                  rows={3}
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  className="w-full bg-gio-bg border border-[var(--gio-border-input)] hover:border-gio-border-strong focus:border-[#0131CD] rounded-xl px-3 py-2 text-gio-white placeholder:text-gio-text-muted focus:outline-none gio-transition resize-none"
                />
                {/* 1-Tap Quick Certification Presets */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {NOTE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setCustomNote(preset.text)}
                      className="min-h-[30px] px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-[#0866F5]/20 border border-white/10 hover:border-[#5CA4FF]/45 text-[11px] font-semibold text-[#9FB3D1] hover:text-white active:scale-[0.97] gio-transition cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] font-mono text-gio-text-muted">{certificateCode}</span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="min-h-[36px] px-2.5 rounded-lg text-gio-text-secondary hover:text-gio-white hover:bg-gio-surface-elevated inline-flex items-center gap-1.5 font-medium gio-transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 gio-icon-nav" />
                  <span>{c.restoreDefaults}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
