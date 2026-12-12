import React from 'react';
import { Copy, CheckCircle2, Tv, QrCode } from 'lucide-react';
import { Modal } from './ui';
import { IconSwap, MaskedRevealImage, useToast } from './ui/motion';
import { useLanguage } from '../i18n/LanguageContext';
import { useCopyFeedback } from '../utils/clipboardFeedback';
import { getStage3Feedback } from '../utils/feedbackI18n';
import { triggerHaptic } from '../utils/haptics';

interface RaffleQrCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  raffleCode: string;
  organizerName: string;
  raffleTitle: string;
}

export const RaffleQrCodeModal: React.FC<RaffleQrCodeModalProps> = ({
  isOpen,
  onClose,
  raffleCode,
  organizerName,
  raffleTitle,
}) => {
  const { locale } = useLanguage();
  const fb = getStage3Feedback(locale);
  const toast = useToast();
  const { isCopied, copy } = useCopyFeedback(2200);

  const currentUrl = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
  const directLink = `${currentUrl}?sorteio=${encodeURIComponent(raffleCode)}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=15&data=${encodeURIComponent(
    directLink
  )}`;

  const handleCopyLink = async () => {
    triggerHaptic('light');
    const result = await copy('qr-link', directLink);
    if (result.skipped) return;
    if (result.ok) {
      toast.success(fb.copyLinkSuccess);
    } else {
      toast.error(fb.copyError);
    }
  };

  const handleCopyCode = async () => {
    triggerHaptic('light');
    const result = await copy('qr-code', raffleCode);
    if (result.skipped) return;
    if (result.ok) {
      toast.success(fb.copyCodeSuccess(raffleCode));
    } else {
      toast.error(fb.copyError);
    }
  };

  const copiedLink = isCopied('qr-link');
  const copiedCode = isCopied('qr-code');

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="QR Code para Participantes"
      subtitle="Para exibir na live, stories ou cartaz"
      icon={<Tv className="w-5 h-5" />}
      maxWidth="md"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] py-2.5 bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border-strong text-gio-text-primary font-bold text-xs rounded-xl transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]"
        >
          Fechar Janela
        </button>
      }
    >
      <div className="text-center space-y-5">
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#7CA0FF]">
            {organizerName || 'GIO DA SORTE'}
          </span>
          <h4 className="font-display font-black text-xl text-gio-text-primary">{raffleTitle || 'Sorteio Oficial'}</h4>
          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={handleCopyCode}
              aria-label={fb.copyCodeAria(raffleCode)}
              className={`min-h-[44px] inline-flex items-center gap-2 font-mono font-black text-sm px-3.5 py-1.5 rounded-full border gio-transition active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF] ${
                copiedCode
                  ? 'bg-[#20C997]/20 text-[#20C997] border-[#20C997]/45'
                  : 'bg-[#0131CD]/20 hover:bg-[#0131CD]/35 text-[#93B4FF] border-[#0131CD]/35'
              }`}
            >
              <span>Código: #{raffleCode}</span>
              <IconSwap iconKey={copiedCode ? 'code-copied' : 'code-copy'}>
                {copiedCode ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#20C997]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </IconSwap>
            </button>
          </div>
        </div>

        {/* QR Code Container (white quiet zone preserved intentionally for reliable camera scanning) */}
        <div className="p-3 sm:p-4 bg-white gio-concentric gio-media-light shadow-md inline-flex items-center justify-center max-w-full mx-auto border border-[#0131CD]/35">
          <MaskedRevealImage
            src={qrUrl}
            alt={`QR Code para sorteio ${raffleCode}`}
            containerClassName="w-[224px] max-w-full aspect-square gio-concentric-inner"
            className="w-full h-full object-contain gio-concentric-inner"
            loading="lazy"
            fallback={
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#050D20] p-4">
                <QrCode className="w-10 h-10 opacity-60" aria-hidden="true" />
                <span className="text-xs font-semibold">QR indisponível offline</span>
              </div>
            }
          />
        </div>

        <p className="text-xs text-gio-text-secondary max-w-xs mx-auto">
          Peça para os participantes apontarem a câmera do celular. O link já abre diretamente na aba de consulta com
          seus bilhetes!
        </p>

        {/* Link Box */}
        <div className="p-3 bg-gio-bg-deep gio-concentric-sm border border-gio-border flex items-center justify-between gap-2 text-left">
          <div className="font-mono text-xs text-gio-text-primary truncate select-all">{directLink}</div>
          <button
            type="button"
            onClick={handleCopyLink}
            className={[
              'min-h-[44px] px-3.5 py-1.5 font-bold text-xs gio-concentric-inner gio-transition shrink-0 flex items-center gap-1.5 active:scale-95 cursor-pointer gio-icon-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A9FF]',
              copiedLink
                ? 'gio-gradient-success text-white border border-[rgb(32_201_151/0.35)]'
                : 'gio-gradient-primary text-white border border-white/15',
            ].join(' ')}
          >
            <IconSwap iconKey={copiedLink ? 'link-copied' : 'link-copy'}>
              {copiedLink ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-white" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-white" aria-hidden="true" />
              )}
            </IconSwap>
            <span>{copiedLink ? 'Copiado!' : 'Copiar'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
