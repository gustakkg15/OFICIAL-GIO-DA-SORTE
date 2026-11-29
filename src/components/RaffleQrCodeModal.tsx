import React, { useState } from 'react';
import { Copy, CheckCircle2, Tv } from 'lucide-react';
import { Modal } from './ui';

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
  const [copiedLink, setCopiedLink] = useState(false);

  const currentUrl = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
  const directLink = `${currentUrl}?sorteio=${encodeURIComponent(raffleCode)}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=15&data=${encodeURIComponent(
    directLink
  )}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(directLink).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    });
  };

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
          className="w-full min-h-[44px] py-2.5 bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border-strong text-gio-text-primary font-bold text-xs rounded-xl transition cursor-pointer"
        >
          Fechar Janela
        </button>
      }
    >
      <div className="text-center space-y-5">
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#7CA0FF]">
            {organizerName || 'GIO DA SORTE'}
          </span>
          <h4 className="font-display font-black text-xl text-gio-text-primary">{raffleTitle || 'Sorteio Oficial'}</h4>
          <div className="inline-block mt-1 font-mono font-black text-sm bg-[#0131CD]/20 text-[#93B4FF] border border-[#0131CD]/35 px-3 py-1 rounded-full">
            Código: #{raffleCode}
          </div>
        </div>

        {/* QR Code Container (white quiet zone preserved intentionally for reliable camera scanning) */}
        <div className="p-3 sm:p-4 bg-white gio-concentric gio-media-light shadow-md inline-flex items-center justify-center max-w-full mx-auto border border-[#0131CD]/35">
          <img
            src={qrUrl}
            alt={`QR Code para sorteio ${raffleCode}`}
            className="w-full max-w-[224px] aspect-square object-contain gio-concentric-inner"
            loading="lazy"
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
            onClick={handleCopy}
            className={[
              'min-h-[40px] px-3 py-1.5 font-bold text-xs gio-concentric-inner gio-transition shrink-0 flex items-center gap-1.5 active:scale-95 cursor-pointer gio-icon-bold',
              copiedLink
                ? 'gio-gradient-success text-white border border-[rgb(32_201_151/0.35)]'
                : 'gio-gradient-primary text-white border border-white/15',
            ].join(' ')}
          >
            <span className="gio-icon-swap">
              <CheckCircle2 className="w-3.5 h-3.5 text-white gio-swap-item" aria-hidden={!copiedLink} />
              <Copy className="w-3.5 h-3.5 text-white gio-swap-item" aria-hidden={copiedLink} />
            </span>
            <span>{copiedLink ? 'Copiado!' : 'Copiar'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
