import React, { useId, useRef } from 'react';
import { X, AlertCircle, CheckCircle2, AlertTriangle, Info, Loader2 } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Button } from './Button';
import { OverlayPortal } from './OverlayPortal';
import { useModalFocusTrap } from './useModalFocusTrap';
import { GIO_EASE, GIO_REDUCED_TRANSITION } from './motion/motionTokens';
import { useLanguage } from '../../i18n/LanguageContext';

/* ==========================================================================
 * 1. MODAL & DIALOG (ANIMATEPRESENCE, FOCUS TRAP, ARIA & ESCAPE STACK)
 * ========================================================================== */

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Optional explicit accessible description ID when subtitle is omitted. */
  ariaDescribedBy?: string;
  icon?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl';
  /** Layer z-index class. Defaults to z-[100] (primary); use z-[110] for authorized submodals. */
  zIndexClass?: string;
  /** Allow closing via Escape key. Defaults to true. */
  closeOnEscape?: boolean;
  /** Allow closing when clicking the backdrop overlay. Defaults to true. */
  closeOnBackdropClick?: boolean;
  children: React.ReactNode;
}

const MAX_WIDTH_CLASSES = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '4xl': 'max-w-4xl',
  '5xl': 'max-w-5xl',
};

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  ariaDescribedBy,
  icon,
  footer,
  maxWidth = 'lg',
  zIndexClass = 'z-[100]',
  closeOnEscape = true,
  closeOnBackdropClick = true,
  children,
}) => {
  const { t } = useLanguage();
  const titleId = useId();
  const subtitleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useModalFocusTrap({
    isOpen,
    onClose,
    containerRef: dialogRef,
    closeOnEscape,
  });

  const describedBy = subtitle ? subtitleId : ariaDescribedBy;

  return (
    <OverlayPortal isOpen={isOpen}>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="gio-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={describedBy}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              prefersReducedMotion
                ? GIO_REDUCED_TRANSITION
                : { duration: 0.2, ease: GIO_EASE.out }
            }
            onClick={(e) => {
              if (closeOnBackdropClick && e.target === e.currentTarget) {
                onClose();
              }
            }}
            className={`fixed inset-0 ${zIndexClass} gio-min-h-dvh bg-[#050D20]/82 backdrop-blur-md flex items-start justify-center p-3 sm:p-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain`}
          >
            <motion.div
              ref={dialogRef}
              tabIndex={-1}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, y: 8 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0, transition: { duration: 0.08 } }
                  : {
                      opacity: 0,
                      scale: 0.97,
                      y: 6,
                      transition: { duration: 0.16, ease: GIO_EASE.out },
                    }
              }
              transition={
                prefersReducedMotion
                  ? GIO_REDUCED_TRANSITION
                  : { duration: 0.2, ease: GIO_EASE.out }
              }
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              className={`bg-gio-surface border border-white/[0.12] w-full ${MAX_WIDTH_CLASSES[maxWidth]} rounded-2xl shadow-[var(--gio-shadow-lg)] overflow-hidden flex flex-col max-h-[calc(100dvh-1.5rem)] sm:max-h-[92dvh] my-auto focus:outline-none will-change-transform`}
            >
              <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/[0.08] flex items-center justify-between gap-3 bg-gio-surface-elevated/60 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  {icon && (
                    <div className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.1] flex items-center justify-center text-[#00A9FF] shrink-0">
                      {icon}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3
                      id={titleId}
                      className="font-display font-bold text-base sm:text-lg text-gio-text-primary truncate"
                    >
                      {title}
                    </h3>
                    {subtitle && (
                      <p
                        id={subtitleId}
                        className="text-xs text-gio-text-secondary truncate mt-0.5"
                      >
                        {subtitle}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.common.close}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-gio-text-secondary hover:text-gio-text-primary hover:bg-white/[0.08] active:scale-[0.96] rounded-xl gio-transition shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="p-4 sm:p-5 overflow-y-auto overscroll-contain flex-1 space-y-4 min-w-0">
                {children}
              </div>

              {footer && (
                <div className="px-4 sm:px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:pb-3.5 border-t border-white/[0.08] bg-gio-bg-deep/70 flex items-center justify-end gap-2.5 flex-wrap shrink-0">
                  {footer}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </OverlayPortal>
  );
};

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger' | 'success';
  loading?: boolean;
  zIndexClass?: string;
}

export const Dialog: React.FC<DialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'primary',
  loading = false,
  zIndexClass,
}) => {
  const descriptionId = useId();
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      ariaDescribedBy={descriptionId}
      maxWidth="sm"
      zIndexClass={zIndexClass}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={variant} size="sm" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p id={descriptionId} className="text-xs sm:text-sm text-gio-text-secondary leading-relaxed">
        {description}
      </p>
    </Modal>
  );
};

/* ==========================================================================
 * 2. ALERT
 * ========================================================================== */

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
}

const ALERT_STYLES: Record<AlertVariant, { box: string; icon: React.ReactNode }> = {
  info: {
    box: 'bg-[#0131CD]/15 border-[#0131CD]/40 text-gio-text-primary',
    icon: <Info className="w-4 h-4 text-[#7CA0FF] shrink-0 mt-0.5" />,
  },
  success: {
    box: 'bg-[#018D3E]/15 border-[#018D3E]/40 text-gio-text-primary',
    icon: <CheckCircle2 className="w-4 h-4 text-[#2CE07A] shrink-0 mt-0.5" />,
  },
  warning: {
    box: 'bg-amber-500/15 border-amber-500/35 text-gio-text-primary',
    icon: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />,
  },
  danger: {
    box: 'bg-rose-500/15 border-rose-500/35 text-gio-text-primary',
    icon: <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />,
  },
};

export const Alert: React.FC<AlertProps> = ({
  variant = 'info',
  title,
  className = '',
  children,
  ...rest
}) => {
  const cfg = ALERT_STYLES[variant];
  return (
    <div
      role={variant === 'danger' ? 'alert' : 'status'}
      className={`p-3.5 rounded-[var(--gio-radius-lg)] border text-xs flex items-start gap-2.5 ${cfg.box} ${className}`}
      {...rest}
    >
      {cfg.icon}
      <div className="space-y-0.5 min-w-0 flex-1">
        {title && <div className="font-bold text-gio-white">{title}</div>}
        <div className="leading-relaxed text-gio-text-secondary">{children}</div>
      </div>
    </div>
  );
};

/* ==========================================================================
 * 3. EMPTY STATE & LOADING STATE
 * ========================================================================== */

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  className = '',
}) => {
  return (
    <div
      className={`py-10 px-6 text-center border border-dashed border-gio-border-strong rounded-[var(--gio-radius-xl)] bg-gio-bg-deep/80 space-y-2.5 ${className}`}
    >
      {icon && (
        <div className="w-11 h-11 rounded-[var(--gio-radius-md)] bg-gio-surface-elevated border border-gio-border text-[#7CA0FF] flex items-center justify-center mx-auto shadow-[var(--gio-shadow-sm)]">
          {icon}
        </div>
      )}
      <p className="text-sm font-bold text-gio-white">{title}</p>
      {description && <p className="text-xs text-gio-text-secondary max-w-md mx-auto">{description}</p>}
      {action && <div className="pt-2 flex justify-center">{action}</div>}
    </div>
  );
};

export interface LoadingStateProps {
  label?: string;
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  label = 'Carregando dados...',
  className = '',
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`py-8 px-4 flex flex-col items-center justify-center gap-2.5 text-gio-text-secondary ${className}`}
    >
      <Loader2
        data-functional-spinner="true"
        className="w-6 h-6 text-[#00A9FF] animate-spin"
        aria-hidden="true"
      />
      <span className="text-xs font-semibold">{label}</span>
    </div>
  );
};

/* ==========================================================================
 * 4. DIVIDER, TOOLTIP & TABLE
 * ========================================================================== */

export const Divider: React.FC<{ label?: string; className?: string }> = ({ label, className = '' }) => {
  if (!label) {
    return <hr className={`border-t border-gio-border ${className}`} />;
  }
  return (
    <div className={`relative flex items-center py-1 ${className}`}>
      <div className="flex-grow border-t border-gio-border" />
      <span className="shrink-0 px-3 text-[11px] font-semibold text-gio-text-muted">{label}</span>
      <div className="flex-grow border-t border-gio-border" />
    </div>
  );
};

export interface TooltipProps {
  content: string;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ content, children }) => {
  return (
    <span className="relative group inline-flex items-center">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 scale-[0.96] translate-y-1 origin-bottom group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:scale-100 group-focus-within:translate-y-0 transition-[opacity,transform] duration-[125ms] ease-[var(--gio-ease-out)] absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-[var(--gio-radius-sm)] bg-gio-surface-elevated border border-gio-border-strong text-[11px] font-medium text-gio-white whitespace-nowrap shadow-[var(--gio-shadow-md)] z-50"
      >
        {content}
      </span>
    </span>
  );
};

export interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  headers: React.ReactNode[];
  children: React.ReactNode;
}

export const Table: React.FC<TableProps> = ({ headers, children, className = '', ...rest }) => {
  return (
    <div className="w-full overflow-x-auto rounded-[var(--gio-radius-lg)] border border-gio-border bg-gio-surface">
      <table className={`w-full text-left border-collapse text-xs sm:text-sm ${className}`} {...rest}>
        <thead>
          <tr className="border-b border-gio-border bg-gio-surface-elevated text-gio-text-secondary text-[11px] font-bold">
            {headers.map((h, i) => (
              <th key={i} className="py-2.5 px-3.5 whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gio-border text-gio-text-primary">{children}</tbody>
      </table>
    </div>
  );
};
