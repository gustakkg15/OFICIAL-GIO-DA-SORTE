import React, { useEffect, useRef, useState } from 'react';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { AppLocale } from '../../i18n/translations';

export interface LanguageSelectorProps {
  variant?: 'dropdown' | 'segmented' | 'compact';
  className?: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  variant = 'dropdown',
  className = '',
}) => {
  const { locale, setLocale, options, localeOption, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (variant === 'segmented') {
    return (
      <div
        role="radiogroup"
        aria-label={t.common.language}
        className={`grid grid-cols-1 sm:grid-cols-3 gap-2 ${className}`}
      >
        {options.map((opt) => {
          const isSelected = opt.code === locale;
          return (
            <button
              key={opt.code}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setLocale(opt.code)}
              className={[
                'min-h-[52px] px-3.5 py-2.5 rounded-2xl border text-left flex items-center justify-between gap-2.5 gio-transition active:scale-[0.97] cursor-pointer',
                isSelected
                  ? 'bg-gradient-to-br from-[#0866F5]/30 to-[#0131CD]/45 border-[#5CA4FF]/75 text-white shadow-[0_0_20px_rgba(8,102,245,0.3)]'
                  : 'bg-[#081228]/90 hover:bg-[#0F1E3F] border-[#253D73]/70 hover:border-[#4A7FE0]/60 text-[#C8D8F0]',
              ].join(' ')}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={[
                    'w-8 h-8 rounded-xl font-mono text-[11px] font-black flex items-center justify-center shrink-0 border',
                    isSelected
                      ? 'bg-[#0131CD] border-[#7CA0FF]/60 text-white'
                      : 'bg-[#12213D] border-white/10 text-[#9FB3D1]',
                  ].join(' ')}
                >
                  {opt.shortCode}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold leading-tight truncate">{opt.label}</div>
                  <div className="text-[10.5px] font-mono text-[#8FA7CE]">{opt.code}</div>
                </div>
              </div>
              {isSelected && <Check className="w-4 h-4 text-[#35D07F] shrink-0" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        role="group"
        aria-label={t.common.language}
        className={`inline-flex items-center p-1 rounded-full bg-[#07132B]/90 border border-[#3461B8]/45 ${className}`}
      >
        {options.map((opt) => {
          const isSelected = opt.code === locale;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLocale(opt.code)}
              aria-pressed={isSelected}
              title={opt.label}
              className={[
                'min-h-[34px] px-2.5 rounded-full text-[11px] font-mono font-bold gio-transition active:scale-[0.96] cursor-pointer whitespace-nowrap',
                isSelected
                  ? 'gio-btn-nav-active text-white'
                  : 'text-[#9FB3D1] hover:text-white',
              ].join(' ')}
            >
              {opt.shortCode}
            </button>
          );
        })}
      </div>
    );
  }

  const handleSelect = (code: AppLocale) => {
    setLocale(code);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t.common.language}: ${localeOption.label}`}
        title={localeOption.label}
        className="min-h-[42px] sm:min-h-[44px] h-11 px-2.5 sm:px-3 rounded-full bg-[#0C1B3B]/85 hover:bg-[#142A57] border border-[#3461B8]/45 text-[#D6E4FA] hover:text-white flex items-center gap-1.5 gio-transition active:scale-[0.97] cursor-pointer whitespace-nowrap shrink-0"
      >
        <Globe className="w-4 h-4 text-[#7CA0FF] shrink-0" aria-hidden="true" />
        <span className="font-mono font-bold text-xs tracking-wide">{localeOption.shortCode}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#9FB3D1] transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t.common.language}
          className="absolute right-0 mt-2 w-52 origin-top-right animate-gio-popover rounded-2xl bg-[#0A1632]/98 backdrop-blur-2xl border border-[#3B7CEB]/55 shadow-[0_18px_42px_rgba(2,6,20,0.85)] p-1.5 z-50 space-y-1"
        >
          {options.map((opt) => {
            const isSelected = opt.code === locale;
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(opt.code)}
                className={[
                  'w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-left gio-transition active:scale-[0.97] cursor-pointer',
                  isSelected
                    ? 'bg-[#0131CD]/40 border border-[#5CA4FF]/50 text-white font-bold'
                    : 'text-[#C8D8F0] hover:bg-white/[0.07] hover:text-white border border-transparent',
                ].join(' ')}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 text-center font-mono text-[11px] font-black text-[#7CA0FF]">
                    {opt.shortCode}
                  </span>
                  <span className="text-xs truncate">{opt.label}</span>
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#35D07F] shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
