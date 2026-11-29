import React, { useId, useState } from 'react';
import { Copy, Check, Plus } from 'lucide-react';

export interface MesaHeroBannerProps {
  raffleTitle: string;
  raffleCode: string;
  eligibleTicketsCount: number;
  participantsCount: number;
  onOpenCreate?: () => void;
  showInlineCreateCta?: boolean;
  showCarouselDots?: boolean;
}

/**
 * Banner Hero "Mesa de Sorteio" — fiel às três referências oficiais
 * (Smartphone, iPad/Tablet e Desktop).
 * - Mobile (< md): Título "Mesa de Sorteio", subtítulo, troféu dourado 3D com trilhas
 *   luminosas azul/esmeralda/violeta e indicadores sutis abaixo.
 * - Tablet & Desktop (>= md): Inclui CTA integrado "+ Novo Sorteio" luminoso dentro do hero.
 */
export const MesaHeroBanner: React.FC<MesaHeroBannerProps> = ({
  raffleCode,
  onOpenCreate,
  showInlineCreateCta = true,
  showCarouselDots = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const [copied, setCopied] = useState(false);

  const cleanCode = raffleCode?.trim();

  const handleCopy = () => {
    if (!cleanCode) return;
    navigator.clipboard.writeText(cleanCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="space-y-2.5">
      <section
        aria-label="Apresentação da Mesa de Sorteio"
        className="gio-glass-hero rounded-[26px] overflow-hidden relative px-5 py-4 sm:px-6 sm:py-5 lg:px-7 lg:py-6 flex items-center justify-between gap-3 sm:gap-6 min-h-[146px] sm:min-h-[176px]"
      >
        {/* Ambient right-side spotlights matching reference trophy aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-10 w-64 h-64 rounded-full bg-[radial-gradient(circle,rgba(124,58,237,0.34)_0%,rgba(8,102,245,0.28)_40%,rgba(32,201,151,0.16)_65%,transparent_78%)] blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-20 bottom-0 w-56 h-24 rounded-full bg-[radial-gradient(ellipse,rgba(53,208,127,0.32)_0%,transparent_72%)] blur-xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#93C5FD]/65 to-transparent"
        />

        {/* Left Column: Headline, Description & Desktop/Tablet CTA */}
        <div className="relative z-10 min-w-0 flex-1 space-y-2 sm:space-y-3">
          <h2 className="font-display font-black text-[1.6rem] sm:text-[2rem] xl:text-[2.35rem] leading-[1.06] tracking-tight text-gio-white">
            Mesa de{' '}
            <span className="text-[#35D07F] drop-shadow-[0_0_20px_rgba(53,208,127,0.42)]">
              Sorteio
            </span>
          </h2>

          <p className="text-[12.5px] sm:text-sm text-[#CBD8EE] max-w-[360px] leading-snug sm:leading-relaxed">
            Crie, gerencie e realize seus sorteios com segurança, transparência e em tempo real.
          </p>

          {/* Desktop & Tablet Integrated "+ Novo Sorteio" CTA + Public Code */}
          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            {showInlineCreateCta && onOpenCreate && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="hidden md:inline-flex items-center justify-center gap-2 min-h-[42px] px-5 rounded-full gio-btn-hero-cta text-white text-sm font-extrabold tracking-tight gio-transition cursor-pointer whitespace-nowrap gio-icon-bold"
              >
                <Plus className="w-4 h-4 stroke-[2.8]" aria-hidden="true" />
                <span>Novo Sorteio</span>
              </button>
            )}

            {cleanCode && (
              <button
                type="button"
                onClick={handleCopy}
                title="Copiar código público do sorteio"
                className={[
                  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#050D20]/65 border text-[11px] font-mono font-bold gio-transition cursor-pointer',
                  copied
                    ? 'border-[#35D07F]/50 text-[#35D07F]'
                    : 'border-white/[0.14] text-[#93B4FF] hover:border-[#0866F5]/65',
                ].join(' ')}
              >
                <span>#{cleanCode}</span>
                {copied ? (
                  <Check className="w-3 h-3 text-[#35D07F]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3 h-3 text-[#7CA0FF]" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Sculpted Golden Trophy with Luminous Orbital Trails & Confetti */}
        <div className="relative z-10 shrink-0 w-[116px] h-[112px] sm:w-[162px] sm:h-[146px] xl:w-[186px] xl:h-[158px] flex items-center justify-center -mr-1 sm:mr-0">
          <svg
            viewBox="0 0 200 170"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full animate-gio-float drop-shadow-[0_14px_30px_rgba(245,185,66,0.34)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`trophy-gold-${uid}`} x1="56" y1="22" x2="146" y2="124" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFF4B8" />
                <stop offset="32%" stopColor="#FCD34D" />
                <stop offset="68%" stopColor="#E69B1E" />
                <stop offset="100%" stopColor="#9E5A07" />
              </linearGradient>
              <linearGradient id={`trophy-highlight-${uid}`} x1="72" y1="26" x2="104" y2="102" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#FCD34D" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`trophy-base-${uid}`} x1="62" y1="128" x2="140" y2="156" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#263B6B" />
                <stop offset="48%" stopColor="#0E1D3D" />
                <stop offset="100%" stopColor="#050D20" />
              </linearGradient>
              <linearGradient id={`ribbon-green-${uid}`} x1="8" y1="124" x2="188" y2="74" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#018D3E" stopOpacity="0.06" />
                <stop offset="38%" stopColor="#35D07F" stopOpacity="0.96" />
                <stop offset="72%" stopColor="#22D3EE" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#0866F5" stopOpacity="0.08" />
              </linearGradient>
              <linearGradient id={`ribbon-blue-${uid}`} x1="18" y1="86" x2="192" y2="138" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#0866F5" stopOpacity="0.12" />
                <stop offset="46%" stopColor="#38BDF8" stopOpacity="0.92" />
                <stop offset="82%" stopColor="#8B5CF6" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.10" />
              </linearGradient>
            </defs>

            {/* Luminous orbital ribbons sweeping around pedestal */}
            <path
              d="M10 124C26 92 72 78 124 88C158 95 182 112 190 128"
              stroke={`url(#ribbon-green-${uid})`}
              strokeWidth="6.5"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d="M18 142C44 114 92 104 140 114C166 120 182 132 188 144"
              stroke={`url(#ribbon-blue-${uid})`}
              strokeWidth="4.5"
              strokeLinecap="round"
              opacity="0.90"
            />

            {/* Floating golden confetti strips */}
            <rect x="26" y="42" width="11" height="4.5" rx="2" transform="rotate(-28 26 42)" fill="#FCD34D" opacity="0.9" />
            <rect x="164" y="34" width="10" height="4.5" rx="2" transform="rotate(24 164 34)" fill="#F5B942" opacity="0.9" />
            <rect x="168" y="88" width="9" height="4" rx="2" transform="rotate(-18 168 88)" fill="#FCD34D" opacity="0.85" />
            <rect x="34" y="92" width="8" height="3.5" rx="1.75" transform="rotate(32 34 92)" fill="#35D07F" opacity="0.85" />

            {/* Trophy Handles */}
            <path
              d="M64 42H48C38 42 33 50 36 60C39 73 49 84 64 87"
              stroke={`url(#trophy-gold-${uid})`}
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M138 42H154C164 42 169 50 166 60C163 73 153 84 138 87"
              stroke={`url(#trophy-gold-${uid})`}
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Trophy Cup Body */}
            <path
              d="M60 28C60 25 62.4 22.5 65.5 22.5H136.5C139.6 22.5 142 25 142 28V54C142 79 124 98 101 102C78 98 60 79 60 54V28Z"
              fill={`url(#trophy-gold-${uid})`}
            />

            {/* Rim & Specular Shine */}
            <rect x="56" y="19" width="90" height="9" rx="4.5" fill="#FFEC9E" />
            <path
              d="M69 31H87L81 90C73 82 69 68 69 53V31Z"
              fill={`url(#trophy-highlight-${uid})`}
            />

            {/* Embossed Center Star */}
            <path
              d="M101 42L105.4 51.6L116 52.8L108 59.8L110.2 70.2L101 64.9L91.8 70.2L94 59.8L86 52.8L96.6 51.6L101 42Z"
              fill="#FFF5C2"
              stroke="#B86F0C"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />

            {/* Stem & Pedestal */}
            <path d="M93 100H109L114 126H88L93 100Z" fill={`url(#trophy-gold-${uid})`} />
            <rect x="78" y="122" width="46" height="10" rx="5" fill="#FCD34D" />
            <path
              d="M68 134C68 131.5 70 129.5 72.5 129.5H129.5C132 129.5 134 131.5 134 134L140 152C140.7 154.3 139 156.5 136.6 156.5H65.4C63 156.5 61.3 154.3 62 152L68 134Z"
              fill={`url(#trophy-base-${uid})`}
              stroke="#93C5FD"
              strokeOpacity="0.45"
              strokeWidth="1.6"
            />
            <rect x="83" y="139" width="36" height="6.5" rx="3.25" fill="#F5B942" opacity="0.92" />

            {/* Light Sparks */}
            <circle cx="42" cy="28" r="2.6" fill="#7CA0FF" />
            <circle cx="154" cy="24" r="2.4" fill="#35D07F" />
            <circle cx="158" cy="108" r="2.5" fill="#C4B5FD" />
            <circle cx="48" cy="116" r="2.2" fill="#22D3EE" />
            <path d="M150 10L151.8 14.8L156.6 16.6L151.8 18.4L150 23.2L148.2 18.4L143.4 16.6L148.2 14.8L150 10Z" fill="#FFF3BA" />
          </svg>
        </div>
      </section>

      {/* Mobile reference subtle indicator dots below hero */}
      {showCarouselDots && (
        <div aria-hidden="true" className="flex md:hidden items-center justify-center gap-1.5 pt-0.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#35D07F] shadow-[0_0_10px_rgba(53,208,127,0.8)]" />
          <span className="w-1.5 h-1.5 rounded-full bg-white/25" />
          <span className="w-1.5 h-1.5 rounded-full bg-white/25" />
        </div>
      )}
    </div>
  );
};
