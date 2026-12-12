import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { GIO_DURATION, GIO_EASE, GIO_REDUCED_TRANSITION } from './motionTokens';

export type ToastVariant = 'success' | 'info' | 'warning' | 'error';

export interface ToastInput {
  /** Short confirmation headline. */
  title: string;
  /** Optional supporting detail. */
  description?: string;
  /** Semantic color variant aligned with the GIO DA SORTE palette. */
  variant?: ToastVariant;
  /** Auto-dismiss timeout in milliseconds. Defaults to 3200ms (0 disables auto-dismiss). */
  durationMs?: number;
  /** Optional custom leading icon. */
  icon?: React.ReactNode;
}

export interface ToastItem extends Required<Pick<ToastInput, 'title' | 'variant' | 'durationMs'>> {
  id: string;
  description?: string;
  icon?: React.ReactNode;
}

export interface ToastApi {
  show: (input: ToastInput) => string;
  success: (title: string, description?: string, durationMs?: number) => string;
  info: (title: string, description?: string, durationMs?: number) => string;
  warning: (title: string, description?: string, durationMs?: number) => string;
  error: (title: string, description?: string, durationMs?: number) => string;
  dismiss: (id: string) => void;
  clear: () => void;
}

const NOOP_TOAST_API: ToastApi = {
  show: () => '',
  success: () => '',
  info: () => '',
  warning: () => '',
  error: () => '',
  dismiss: () => {},
  clear: () => {},
};

const ToastContext = createContext<ToastApi>(NOOP_TOAST_API);

const MAX_VISIBLE_TOASTS = 3;
const DEFAULT_DURATION_MS = 3200;

const VARIANT_STYLES: Record<
  ToastVariant,
  { container: string; iconColor: string; DefaultIcon: React.FC<{ className?: string }> }
> = {
  success: {
    container:
      'bg-[#07192E]/95 border-[#20C997]/45 shadow-[0_14px_34px_-10px_rgba(2,6,20,0.85),0_0_20px_-6px_rgba(32,201,151,0.35)]',
    iconColor: 'text-[#20C997]',
    DefaultIcon: CheckCircle2,
  },
  info: {
    container:
      'bg-[#081632]/95 border-[#00A9FF]/45 shadow-[0_14px_34px_-10px_rgba(2,6,20,0.85),0_0_20px_-6px_rgba(0,169,255,0.32)]',
    iconColor: 'text-[#00A9FF]',
    DefaultIcon: Info,
  },
  warning: {
    container:
      'bg-[#1B1928]/95 border-[#F5B942]/45 shadow-[0_14px_34px_-10px_rgba(2,6,20,0.85),0_0_20px_-6px_rgba(245,185,66,0.28)]',
    iconColor: 'text-[#F5B942]',
    DefaultIcon: AlertTriangle,
  },
  error: {
    container:
      'bg-[#1E1022]/95 border-[#F05262]/45 shadow-[0_14px_34px_-10px_rgba(2,6,20,0.85),0_0_20px_-6px_rgba(240,82,98,0.3)]',
    iconColor: 'text-[#F05262]',
    DefaultIcon: XCircle,
  },
};

export interface ToastProviderProps {
  children: React.ReactNode;
}

/**
 * ToastProvider
 * Non-blocking, accessible confirmation feedback region (`aria-live="polite"`).
 * Positioned safely above the mobile bottom navigation bar and never intercepts
 * clicks outside the toast cards themselves.
 */
export const ToastProvider: React.FC<ToastProviderProps> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const counterRef = useRef(0);
  const prefersReducedMotion = useReducedMotion();

  const clearTimer = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
  }, []);

  const dismiss = useCallback(
    (id: string) => {
      clearTimer(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    },
    [clearTimer]
  );

  const scheduleDismiss = useCallback(
    (id: string, durationMs: number) => {
      if (durationMs <= 0) return;
      clearTimer(id);
      const timer = setTimeout(() => {
        dismiss(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [clearTimer, dismiss]
  );

  const show = useCallback(
    (input: ToastInput): string => {
      counterRef.current += 1;
      const id = `gio-toast-${Date.now()}-${counterRef.current}`;
      const durationMs = input.durationMs ?? DEFAULT_DURATION_MS;
      const nextItem: ToastItem = {
        id,
        title: input.title,
        description: input.description,
        variant: input.variant ?? 'info',
        durationMs,
        icon: input.icon,
      };

      setToasts((prev) => {
        const next = [...prev, nextItem];
        if (next.length > MAX_VISIBLE_TOASTS) {
          const evicted = next.slice(0, next.length - MAX_VISIBLE_TOASTS);
          evicted.forEach((ev) => clearTimer(ev.id));
          return next.slice(next.length - MAX_VISIBLE_TOASTS);
        }
        return next;
      });

      scheduleDismiss(id, durationMs);
      return id;
    },
    [clearTimer, scheduleDismiss]
  );

  const clear = useCallback(() => {
    timersRef.current.forEach((timer) => clearTimeout(timer));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => clearTimeout(timer));
      timersRef.current.clear();
    };
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (title, description, durationMs) =>
        show({ title, description, variant: 'success', durationMs }),
      info: (title, description, durationMs) =>
        show({ title, description, variant: 'info', durationMs }),
      warning: (title, description, durationMs) =>
        show({ title, description, variant: 'warning', durationMs }),
      error: (title, description, durationMs) =>
        show({ title, description, variant: 'error', durationMs }),
      dismiss,
      clear,
    }),
    [show, dismiss, clear]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}

      {/* Non-blocking live region safely offset above mobile BottomNavigation */}
      <div
        aria-live="polite"
        aria-relevant="additions text"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:inset-x-auto md:right-5 md:bottom-5 z-[115] flex flex-col items-end gap-2.5 max-w-full md:w-[360px]"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => {
            const style = VARIANT_STYLES[item.variant];
            const DefaultIcon = style.DefaultIcon;

            return (
              <motion.div
                key={item.id}
                role={item.variant === 'error' ? 'alert' : 'status'}
                aria-atomic="true"
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 12, scale: 0.96 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 1, y: 0, scale: 1 }
                }
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 8, scale: 0.96 }
                }
                transition={
                  prefersReducedMotion
                    ? GIO_REDUCED_TRANSITION
                    : { duration: GIO_DURATION.toast, ease: GIO_EASE.out }
                }
                onMouseEnter={() => clearTimer(item.id)}
                onMouseLeave={() => scheduleDismiss(item.id, item.durationMs)}
                onFocus={() => clearTimer(item.id)}
                onBlur={() => scheduleDismiss(item.id, item.durationMs)}
                className={`pointer-events-auto w-full rounded-[var(--gio-radius-md)] border backdrop-blur-md px-3.5 py-2.5 flex items-start gap-2.5 will-change-transform ${style.container}`}
              >
                <span className={`mt-0.5 shrink-0 ${style.iconColor}`} aria-hidden="true">
                  {item.icon ?? <DefaultIcon className="w-4 h-4" />}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-[13px] font-semibold text-gio-text-primary leading-snug">
                    {item.title}
                  </p>
                  {item.description && (
                    <p className="text-[11px] sm:text-xs text-gio-text-secondary leading-snug mt-0.5">
                      {item.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Fechar notificação"
                  className="shrink-0 -mr-1 -mt-1 min-w-[36px] min-h-[36px] rounded-lg text-gio-text-muted hover:text-gio-text-primary hover:bg-white/[0.08] flex items-center justify-center gio-transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastApi {
  return useContext(ToastContext);
}
