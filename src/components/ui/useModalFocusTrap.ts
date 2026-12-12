import { useEffect, useId, useRef } from 'react';
import {
  isTopModalInStack,
  pushModalToStack,
  removeModalFromStack,
} from './modalStack';

export const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export interface UseModalFocusTrapOptions {
  isOpen: boolean;
  onClose: () => void;
  containerRef: React.RefObject<HTMLElement | null>;
  closeOnEscape?: boolean;
  /** Optional additional keydown handler invoked only while this dialog is the topmost layer. */
  onTopKeyDown?: (e: KeyboardEvent) => void;
}

/**
 * Shared accessibility hook for GIO DA SORTE dialogs and fullscreen stage modals:
 * - Registers the dialog in the LIFO modal stack
 * - Captures focus on open & traps Tab / Shift+Tab inside the dialog
 * - Restores focus to the triggering element on close
 * - Handles Escape strictly for the topmost dialog so submodals never dismiss parents
 */
export function useModalFocusTrap({
  isOpen,
  onClose,
  containerRef,
  closeOnEscape = true,
  onTopKeyDown,
}: UseModalFocusTrapOptions): string {
  const modalId = useId();
  const onCloseRef = useRef(onClose);
  const onTopKeyDownRef = useRef(onTopKeyDown);

  onCloseRef.current = onClose;
  onTopKeyDownRef.current = onTopKeyDown;

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    pushModalToStack(modalId);
    const previousFocused = document.activeElement as HTMLElement | null;

    const getVisibleFocusables = (): HTMLElement[] => {
      const container = containerRef.current;
      if (!container) return [];
      return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true'
      );
    };

    const focusTimer = window.setTimeout(() => {
      const container = containerRef.current;
      if (!container || !isTopModalInStack(modalId)) return;
      if (container.contains(document.activeElement)) return;
      const focusables = getVisibleFocusables();
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true });
      } else {
        container.focus({ preventScroll: true });
      }
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isTopModalInStack(modalId)) return;

      if (e.key === 'Escape' && closeOnEscape) {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab') {
        const container = containerRef.current;
        if (!container) return;
        const focusables = getVisibleFocusables();
        if (focusables.length === 0) {
          e.preventDefault();
          container.focus({ preventScroll: true });
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!active || !container.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus({ preventScroll: true });
          return;
        }

        if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus({ preventScroll: true });
        }
        return;
      }

      onTopKeyDownRef.current?.(e);
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (!isTopModalInStack(modalId)) return;
      const container = containerRef.current;
      const target = e.target as Node | null;
      if (!container || !target || container.contains(target)) return;
      const focusables = getVisibleFocusables();
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true });
      } else {
        container.focus({ preventScroll: true });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('focusin', handleFocusIn);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('focusin', handleFocusIn);
      removeModalFromStack(modalId);

      if (
        previousFocused &&
        typeof previousFocused.focus === 'function' &&
        document.contains(previousFocused)
      ) {
        previousFocused.focus({ preventScroll: true });
      }
    };
  }, [isOpen, modalId, containerRef, closeOnEscape]);

  return modalId;
}
