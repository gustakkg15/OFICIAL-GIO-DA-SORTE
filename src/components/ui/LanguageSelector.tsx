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
                'min-h-[50px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2.5 gio-transition active:scale-[0.98] cursor-pointer',
                isSelected
                  ? 'bg-[#2563EB]/14 border-[#3B82F6]/50 text-gio-text-primary'
                  : 'bg-gio-bg-deep hover:bg-gio-surface-elevated border-white/[0.08] hover:border-white/[0.16] text-gio-text-secondary',
              ].join(' ')}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={[
                    'w-8 h-8 rounded-lg font-mono text-[11px] font-bold flex items-center justify-center shrink-0 border',
                    isSelected
                      ? 'bg-[#2563EB] border-[#3B82F6]/60 text-white'
                      : 'bg-gio-surface border-white/[0.08] text-gio-text-secondary',
                  ].join(' ')}
                >
                  {opt.shortCode}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold leading-tight truncate">{opt.label}</div>
                  <div className="text-[10.5px] font-mono text-gio-text-muted">{opt.code}</div>
                </div>
              </div>
              {isSelected && <Check className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />}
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
        className={`inline-flex items-center p-0.5 rounded-lg bg-gio-bg-deep border border-white/[0.1] ${className}`}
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
                'min-h-[32px] px-2.5 rounded-md text-[11px] font-mono font-semibold gio-transition active:scale-[0.97] cursor-pointer whitespace-nowrap',
                isSelected
                  ? 'bg-white/[0.12] text-white'
                  : 'text-gio-text-secondary hover:text-gio-text-primary',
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
        className="min-h-[38px] sm:min-h-[40px] h-10 px-2.5 sm:px-3 rounded-lg bg-gio-surface hover:bg-gio-surface-elevated border border-white/[0.1] hover:border-white/[0.18] text-gio-text-secondary hover:text-gio-text-primary flex items-center gap-1.5 gio-transition active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
      >
        <Globe className="w-4 h-4 text-gio-text-muted shrink-0" aria-hidden="true" />
        <span className="font-mono font-semibold text-xs tracking-wide text-gio-text-primary">{localeOption.shortCode}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-gio-text-muted transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t.common.language}
          className="absolute right-0 mt-1.5 w-48 origin-top-right animate-gio-popover rounded-xl bg-gio-surface border border-white/[0.12] shadow-[var(--gio-shadow-lg)] p-1 z-50 space-y-0.5"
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
                  'w-full min-h-[38px] px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 text-left gio-transition cursor-pointer',
                  isSelected
                    ? 'bg-white/[0.08] text-white font-semibold'
                    : 'text-gio-text-secondary hover:bg-white/[0.05] hover:text-gio-text-primary',
                ].join(' ')}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 text-center font-mono text-[11px] font-bold text-[#60A5FA]">
                    {opt.shortCode}
                  </span>
                  <span className="text-xs truncate">{opt.label}</span>
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
