import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { GIO_DURATION, GIO_EASE, GIO_REDUCED_TRANSITION } from './motionTokens';

export type ExpandableCardVariant = 'default' | 'blue' | 'emerald' | 'violet' | 'subtle';

export interface ExpandableCardProps {
  /** Primary heading or summary displayed in the card header. */
  title?: React.ReactNode;
  /** Optional custom header content rendered instead of default title/subtitle layout. */
  header?: React.ReactNode;
  /** Optional secondary description below the title. */
  subtitle?: React.ReactNode;
  /** Optional leading icon or thumbnail. */
  headerIcon?: React.ReactNode;
  /** Optional right-aligned metadata (badges, counters, quick actions). */
  headerMeta?: React.ReactNode;
  /** Contextual content revealed when expanded. */
  children: React.ReactNode;
  /** Controlled expanded state. */
  expanded?: boolean;
  /** Uncontrolled initial expanded state. Defaults to false. */
  defaultExpanded?: boolean;
  /** Alias for defaultExpanded for ergonomic uncontrolled usage. */
  defaultOpen?: boolean;
  /** Callback invoked whenever the expanded state changes. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Visual surface variant aligned with the GIO DA SORTE palette. */
  variant?: ExpandableCardVariant;
  /** Disable toggling. */
  disabled?: boolean;
  /** Optional custom ID prefix for ARIA linkage. */
  id?: string;
  /** Additional classes on the outer card container. */
  className?: string;
  /** Additional classes on the trigger button. */
  headerClassName?: string;
  /** Additional classes on the expanded content area. */
  contentClassName?: string;
}

const VARIANT_CLASSES: Record<ExpandableCardVariant, string> = {
  default: 'gio-glass-panel rounded-[var(--gio-radius-lg)]',
  blue: 'gio-glass-panel-blue rounded-[var(--gio-radius-lg)]',
  emerald: 'gio-glass-panel-emerald rounded-[var(--gio-radius-lg)]',
  violet: 'gio-glass-panel-violet rounded-[var(--gio-radius-lg)]',
  subtle:
    'bg-gio-bg-deep/85 border border-gio-border hover:border-gio-border-strong rounded-[var(--gio-radius-lg)]',
};

/**
 * ExpandableCard
 * Contextual card disclosure that expands/collapses in-place without triggering
 * unnecessary navigation. Uses CSS Grid row interpolation + GPU opacity/transform
 * for smooth 60/120fps motion, full ARIA semantics, and >=44px mobile touch comfort.
 */
export const ExpandableCard: React.FC<ExpandableCardProps> = ({
  title,
  header,
  subtitle,
  headerIcon,
  headerMeta,
  children,
  expanded: controlledExpanded,
  defaultExpanded,
  defaultOpen,
  onExpandedChange,
  variant = 'default',
  disabled = false,
  id,
  className = '',
  headerClassName = '',
  contentClassName = '',
}) => {
  const autoId = useId();
  const baseId = id ?? `gio-expandable-${autoId}`;
  const triggerId = `${baseId}-trigger`;
  const panelId = `${baseId}-panel`;

  const [uncontrolledExpanded, setUncontrolledExpanded] = useState(
    defaultExpanded ?? defaultOpen ?? false
  );
  const isControlled = controlledExpanded !== undefined;
  const isExpanded = isControlled ? controlledExpanded : uncontrolledExpanded;
  const prefersReducedMotion = useReducedMotion();

  const toggle = () => {
    if (disabled) return;
    const next = !isExpanded;
    if (!isControlled) {
      setUncontrolledExpanded(next);
    }
    onExpandedChange?.(next);
  };

  return (
    <div
      data-expanded={isExpanded ? 'true' : 'false'}
      className={`overflow-hidden gio-transition ${VARIANT_CLASSES[variant]} ${className}`}
    >
      <button
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={toggle}
        className={`w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between gap-3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/[0.03] active:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00A9FF] gio-transition ${headerClassName}`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {header ? (
            <div className="min-w-0 flex-1">{header}</div>
          ) : (
            <>
              {headerIcon && <span className="shrink-0">{headerIcon}</span>}
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-gio-text-primary leading-snug truncate">
                  {title}
                </div>
                {subtitle && (
                  <div className="text-xs text-gio-text-secondary leading-snug mt-0.5 truncate">
                    {subtitle}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {headerMeta}
          <motion.span
            aria-hidden="true"
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={
              prefersReducedMotion
                ? GIO_REDUCED_TRANSITION
                : { duration: GIO_DURATION.expand, ease: GIO_EASE.out }
            }
            className="w-7 h-7 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-gio-text-secondary will-change-transform"
          >
            <ChevronDown className="w-4 h-4" />
          </motion.span>
        </div>
      </button>

      <CollapsibleSection
        id={panelId}
        labelledBy={triggerId}
        isOpen={isExpanded}
        className="border-t border-white/[0.07]"
        contentClassName={`px-4 py-3.5 ${contentClassName}`}
      >
        {children}
      </CollapsibleSection>
    </div>
  );
};

export interface CollapsibleSectionProps {
  /** Controls whether the section is expanded. */
  isOpen: boolean;
  /** Content rendered inside the collapsible container. */
  children: React.ReactNode;
  /** ID linked to the controlling trigger's aria-controls. */
  id?: string;
  /** Optional ID of the controlling trigger for aria-labelledby. */
  labelledBy?: string;
  /** Optional accessible label when no trigger ID is supplied. */
  ariaLabel?: string;
  /** Optional classes applied to the outer region when open. */
  className?: string;
  /** Optional classes applied to the inner content wrapper. */
  contentClassName?: string;
}

/**
 * CollapsibleSection
 * Lightweight disclosure region using CSS Grid 0fr -> 1fr + GPU opacity/translate
 * without layout measurement jitter. Safe for mobile scroll and nested cards.
 */
export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  isOpen,
  children,
  id,
  labelledBy,
  ariaLabel,
  className = '',
  contentClassName = '',
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      id={id}
      role="region"
      aria-labelledby={labelledBy}
      aria-label={ariaLabel}
      aria-hidden={!isOpen}
      className={`grid transition-[grid-template-rows] ${
        prefersReducedMotion ? 'duration-75' : 'duration-[240ms]'
      } ease-[var(--gio-ease-out)] ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
    >
      <div className="overflow-hidden min-h-0">
        <div
          className={`${isOpen ? className : ''} transition-[opacity,transform] ${
            prefersReducedMotion ? 'duration-75' : 'duration-[220ms]'
          } ease-[var(--gio-ease-out)] ${
            isOpen
              ? 'opacity-100 translate-y-0'
              : prefersReducedMotion
                ? 'opacity-0 translate-y-0 pointer-events-none'
                : 'opacity-0 -translate-y-1 pointer-events-none'
          }`}
        >
          <div className={contentClassName}>{children}</div>
        </div>
      </div>
    </div>
  );
};
