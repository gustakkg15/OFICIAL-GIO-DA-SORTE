import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

let activeScrollLockCount = 0;
let savedBodyOverflow: string | null = null;

/**
 * Reference-counted body scroll lock so nested modals/drawers never
 * prematurely unlock scrolling when an inner dialog closes.
 */
export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked || typeof document === 'undefined') return;

    if (activeScrollLockCount === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    activeScrollLockCount += 1;

    return () => {
      activeScrollLockCount = Math.max(0, activeScrollLockCount - 1);
      if (activeScrollLockCount === 0) {
        document.body.style.overflow = savedBodyOverflow ?? '';
        savedBodyOverflow = null;
      }
    };
  }, [locked]);
}

export interface OverlayPortalProps {
  isOpen?: boolean;
  lockScroll?: boolean;
  children: React.ReactNode;
}

/**
 * Mounts modals, drawers, and fullscreen overlays directly into document.body
 * so they escape any ancestor stacking context (position: sticky, backdrop-filter,
 * transform, overflow-hidden, or sibling z-index layers).
 */
export const OverlayPortal: React.FC<OverlayPortalProps> = ({
  isOpen = true,
  lockScroll = true,
  children,
}) => {
  useBodyScrollLock(Boolean(isOpen && lockScroll));

  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
};
