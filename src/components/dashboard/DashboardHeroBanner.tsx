import React, { useState } from 'react';
import { Plus, CheckCircle2, Trophy, Tv, Video } from 'lucide-react';
import heroTrophyImg from '../../assets/images/gio_hero_trophy_1795196193583.jpg';
import stageCrownImg from '../../assets/images/gio_stage_crown_1795196194294.jpg';
import { useLanguage } from '../../i18n/LanguageContext';

export interface DashboardHeroBannerProps {
  onOpenCreate: () => void;
  showCta?: boolean;
  showCarouselDots?: boolean;
  activeSlide?: number;
  onSelectSlide?: (idx: number) => void;
  totalSlides?: number;
  compact?: boolean;
}

/**
 * Luminous Hero Banner ("Mesa de Sorteio" + 3D Golden Trophy)
 * Reproduces the exact hero banner across Mobile (Image 1), Desktop (Image 2), and Tablet (Image 3).
 */
export const DashboardHeroBanner: React.FC<DashboardHeroBannerProps> = React.memo(({
  onOpenCreate,
  showCta = true,
  showCarouselDots = false,
  activeSlide = 0,
  onSelectSlide,
  totalSlides = 3,
  compact = false,
}) => {
  const { t } = useLanguage();
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      aria-label={`${t.hero.titlePrefix}${t.hero.titleHighlight}`}
      className={[
        'relative overflow-hidden gio-hero-banner rounded-[24px]',
        compact
          ? showCarouselDots
            ? 'px-4 min-[375px]:px-5 pt-4 pb-9 min-h-[154px]'
            : 'px-4 min-[375px]:px-5 py-5 min-h-[146px]'
          : 'px-5 sm:px-7 py-5 sm:py-6 min-h-[178px] xl:min-h-[192px]',
        'flex items-center justify-between gap-4',
      ].join(' ')}
    >
      {/* Seamless 3D Golden Trophy Visual anchored right */}
      {!imgFailed ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[50%] min-[375px]:w-[56%] sm:w-[58%] md:w-[54%] overflow-hidden"
        >
          <img
            src={heroTrophyImg}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center scale-[1.06] mix-blend-lighten opacity-95"
            style={{
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.28) 28%, rgba(0,0,0,1) 58%, rgba(0,0,0,1) 100%)',
              maskImage:
                'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.28) 28%, rgba(0,0,0,1) 58%, rgba(0,0,0,1) 100%)',
            }}
          />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 w-28 h-28 rounded-full bg-[#F5B942]/20 border border-[#F5B942]/45 flex items-center justify-center shadow-[0_0_40px_rgba(245,185,66,0.35)]"
        >
          <Trophy className="w-14 h-14 text-[#FCD34D]" />
        </div>
      )}

      {/* Subtle top-left specular highlight arc */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -left-12 w-56 h-36 rounded-full bg-[#00D2FF]/16 blur-3xl"
      />

      {/* Left Copy & CTA */}
      <div className="relative z-10 max-w-[66%] min-[375px]:max-w-[68%] sm:max-w-[60%] min-w-0 space-y-2">
        <h2
          className={[
            'font-display font-black tracking-tight text-white leading-[1.08] text-balance',
            compact
              ? 'text-[clamp(1.3rem,5.8vw,1.65rem)]'
              : 'text-[26px] sm:text-[32px] xl:text-[36px]',
          ].join(' ')}
        >
          <span>{t.hero.titlePrefix}</span>
          <span className="bg-gradient-to-r from-[#20C997] via-[#35D07F] to-[#4ADE80] bg-clip-text text-transparent drop-shadow-[0_0_16px_rgba(32,201,151,0.35)]">
            {t.hero.titleHighlight}
          </span>
        </h2>

        <p
          className={[
            'text-[#D6E4FA]/92 leading-snug font-medium',
            compact ? 'text-[11.5px] min-[375px]:text-[12.5px] max-w-[240px]' : 'text-[13px] sm:text-sm max-w-[380px]',
          ].join(' ')}
        >
          {t.hero.subtitle}
        </p>

        {showCta && (
          <div className="pt-1.5">
            <button
              type="button"
              onClick={onOpenCreate}
              className="gio-btn-hero-cta min-h-[44px] px-6 py-2.5 rounded-full text-white font-display font-bold text-sm inline-flex items-center gap-2 gio-transition active:scale-[0.97] cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.8]" aria-hidden="true" />
              <span>{t.hero.newRaffle}</span>
            </button>
          </div>
        )}
      </div>

      {/* Mobile Carousel Indicator Dots (Image 1) with expanded accessible touch hit area */}
      {showCarouselDots && (
        <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 z-20 flex items-center">
          {Array.from({ length: Math.max(3, Math.min(totalSlides, 5)) }).map((_, idx) => {
            const isCurrent = idx === activeSlide % Math.max(3, Math.min(totalSlides, 5));
            return (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                aria-current={isCurrent ? 'true' : undefined}
                onClick={() => onSelectSlide?.(idx)}
                className="min-w-[32px] min-h-[32px] flex items-center justify-center cursor-pointer"
              >
                <span
                  className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 ease-[var(--gio-ease-out)] ${
                    isCurrent ? 'w-3.5 bg-[#35D07F] shadow-[0_0_8px_#35D07F]' : 'w-1.5 bg-white/35 hover:bg-white/60'
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
});
DashboardHeroBanner.displayName = 'DashboardHeroBanner';

export interface OfficialStageCompanionCardProps {
  onOpenPresentation: () => void;
  onOpenObs: () => void;
  rosterHash: string;
}

/**
 * Desktop Top-Right Companion Card (Reference Image 2)
 * Displays ONLY real, active GIO DA SORTE stage & security capabilities (no fictional PRO subscription).
 */
export const OfficialStageCompanionCard: React.FC<OfficialStageCompanionCardProps> = React.memo(({
  onOpenPresentation,
  onOpenObs,
}) => {
  const { t } = useLanguage();
  const [crownFailed, setCrownFailed] = useState(false);

  const realCapabilities = [
    t.hero.capCsprng,
    t.hero.capRealtime,
    t.hero.capBroadcast,
    t.hero.capCloud,
  ];

  return (
    <section
      aria-label={t.hero.officialStage}
      className="relative overflow-hidden gio-glass-panel-blue rounded-[24px] p-5 min-h-[192px] flex flex-col justify-between"
    >
      {/* 3D Golden Crown Visual anchored bottom-right */}
      {!crownFailed ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-2 -bottom-2 w-24 h-24 2xl:w-30 2xl:h-30 overflow-hidden"
        >
          <img
            src={stageCrownImg}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setCrownFailed(true)}
            className="w-full h-full object-cover mix-blend-lighten opacity-80"
            style={{
              WebkitMaskImage: 'radial-gradient(circle at 60% 60%, black 44%, transparent 78%)',
              maskImage: 'radial-gradient(circle at 60% 60%, black 44%, transparent 78%)',
            }}
          />
        </div>
      ) : null}

      <div className="relative z-10 space-y-2 min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-[#F5B942]/18 border border-[#F5B942]/45 flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4 text-[#FCD34D]" aria-hidden="true" />
            </div>
            <h3 className="font-display font-bold text-base text-white truncate">{t.hero.officialStage}</h3>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#018D3E]/25 border border-[#20C997]/45 text-[10.5px] font-bold text-[#35D07F] shrink-0">
            {t.common.active}
          </span>
        </div>

        <p className="text-[11.5px] text-[#9FB3D1] leading-snug pr-2">
          {t.hero.officialStageDesc}
        </p>

        <ul className="space-y-1.5 pt-0.5 max-w-[74%] 2xl:max-w-[72%]">
          {realCapabilities.map((item) => (
            <li key={item} className="flex items-center justify-between gap-2 text-[11px] 2xl:text-[11.5px] text-[#E2ECFA] leading-snug">
              <span className="min-w-0 break-words">{item}</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-[#35D07F] shrink-0" aria-hidden="true" />
            </li>
          ))}
        </ul>
      </div>

      {/* Quick real launch actions with clearance from bottom-right crown */}
      <div className="relative z-10 flex flex-wrap items-center gap-2 pt-3 pr-16 2xl:pr-20">
        <button
          type="button"
          onClick={onOpenPresentation}
          className="min-h-[36px] px-3 rounded-full bg-[#0866F5]/25 hover:bg-[#0866F5]/45 border border-[#5CA4FF]/45 text-white text-[11px] font-bold active:scale-[0.97] inline-flex items-center gap-1.5 gio-transition cursor-pointer whitespace-nowrap"
        >
          <Tv className="w-3.5 h-3.5 text-[#7CA0FF] shrink-0" aria-hidden="true" />
          <span>{t.hero.bigScreen}</span>
        </button>
        <button
          type="button"
          onClick={onOpenObs}
          className="min-h-[36px] px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#D6E4FA] hover:text-white text-[11px] font-bold active:scale-[0.97] inline-flex items-center gap-1.5 gio-transition cursor-pointer whitespace-nowrap"
        >
          <Video className="w-3.5 h-3.5 text-[#35D07F] shrink-0" aria-hidden="true" />
          <span>OBS</span>
        </button>
      </div>
    </section>
  );
});
OfficialStageCompanionCard.displayName = 'OfficialStageCompanionCard';
