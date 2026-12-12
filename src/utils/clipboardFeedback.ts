import { useCallback, useEffect, useRef, useState } from 'react';

export interface ClipboardCopyResult {
  ok: boolean;
  error?: string;
}

/**
 * Copies text safely to the system clipboard.
 * Never reports success before the clipboard operation genuinely resolves.
 */
export async function copyTextSafely(text: string): Promise<ClipboardCopyResult> {
  const value = typeof text === 'string' ? text : '';
  if (!value) {
    return { ok: false, error: 'empty_text' };
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(value);
      return { ok: true };
    } catch (err) {
      // If navigator.clipboard rejects (e.g. permission denied or non-secure context),
      // try legacy execCommand fallback only when a DOM document is available.
      const fallbackOk = tryLegacyExecCommandCopy(value);
      if (fallbackOk) {
        return { ok: true };
      }
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'clipboard_write_failed',
      };
    }
  }

  if (tryLegacyExecCommandCopy(value)) {
    return { ok: true };
  }

  return { ok: false, error: 'clipboard_unavailable' };
}

function tryLegacyExecCommandCopy(text: string): boolean {
  if (typeof document === 'undefined' || !document.body || typeof document.execCommand !== 'function') {
    return false;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';

  try {
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    return Boolean(ok);
  } catch {
    return false;
  } finally {
    if (textarea.parentNode) {
      textarea.parentNode.removeChild(textarea);
    }
  }
}

export interface ActionGuard {
  /** Returns true if a given action key is currently locked / in-flight. */
  isLocked: (key: string) => boolean;
  /** Runs an action exclusively per key, blocking concurrent double-clicks. */
  run: <T>(key: string, action: () => T | Promise<T>, cooldownMs?: number) => Promise<{ executed: boolean; value?: T; error?: unknown }>;
  /** Clears all pending timers and locks. */
  dispose: () => void;
}

/**
 * Pure double-click / re-entrancy guard suitable for both React hooks and unit tests.
 */
export function createActionGuard(defaultCooldownMs = 0): ActionGuard {
  const activeKeys = new Set<string>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  const releaseKey = (key: string, cooldownMs: number) => {
    const existing = timers.get(key);
    if (existing !== undefined) {
      clearTimeout(existing);
      timers.delete(key);
    }
    if (cooldownMs > 0) {
      const timer = setTimeout(() => {
        activeKeys.delete(key);
        timers.delete(key);
      }, cooldownMs);
      timers.set(key, timer);
    } else {
      activeKeys.delete(key);
    }
  };

  return {
    isLocked: (key: string) => activeKeys.has(key),
    run: async <T,>(key: string, action: () => T | Promise<T>, cooldownMs = defaultCooldownMs) => {
      if (activeKeys.has(key)) {
        return { executed: false };
      }
      activeKeys.add(key);
      try {
        const value = await action();
        releaseKey(key, cooldownMs);
        return { executed: true, value };
      } catch (error) {
        releaseKey(key, 0);
        return { executed: true, error };
      }
    },
    dispose: () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
      activeKeys.clear();
    },
  };
}

/**
 * React hook wrapping `copyTextSafely` + double-click lock + temporary copied key state
 * for clean IconSwap feedback transitions.
 */
export function useCopyFeedback(resetDelayMs = 2000) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyingKey, setCopyingKey] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const guardRef = useRef<ActionGuard | null>(null);

  if (!guardRef.current) {
    guardRef.current = createActionGuard(180);
  }

  useEffect(() => {
    const guard = guardRef.current;
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
      guard?.dispose();
    };
  }, []);

  const copy = useCallback(
    async (key: string, text: string): Promise<ClipboardCopyResult & { skipped?: boolean }> => {
      const guard = guardRef.current!;
      if (guard.isLocked(key)) {
        return { ok: false, skipped: true };
      }

      setCopyingKey(key);
      const runResult = await guard.run(key, () => copyTextSafely(text), 180);
      setCopyingKey((prev) => (prev === key ? null : prev));

      if (!runResult.executed) {
        return { ok: false, skipped: true };
      }

      const result = runResult.value ?? { ok: false, error: 'clipboard_write_failed' };
      if (result.ok) {
        setCopiedKey(key);
        if (timerRef.current !== null) {
          clearTimeout(timerRef.current);
        }
        timerRef.current = setTimeout(() => {
          setCopiedKey((prev) => (prev === key ? null : prev));
          timerRef.current = null;
        }, resetDelayMs);
      }
      return result;
    },
    [resetDelayMs]
  );

  return {
    copiedKey,
    copyingKey,
    isCopied: (key: string) => copiedKey === key,
    copy,
  };
}

/**
 * React hook for guarded async/sync operations (exports, saves, simulations)
 * with double-click protection and clean pending state.
 */
export function useGuardedAction(defaultCooldownMs = 300) {
  const [busyKeys, setBusyKeys] = useState<Record<string, boolean>>({});
  const guardRef = useRef<ActionGuard | null>(null);

  if (!guardRef.current) {
    guardRef.current = createActionGuard(defaultCooldownMs);
  }

  useEffect(() => {
    const guard = guardRef.current;
    return () => {
      guard?.dispose();
    };
  }, []);

  const runGuarded = useCallback(
    async <T,>(key: string, action: () => T | Promise<T>, cooldownMs = defaultCooldownMs) => {
      const guard = guardRef.current!;
      if (guard.isLocked(key)) {
        return { executed: false as const };
      }
      setBusyKeys((prev) => ({ ...prev, [key]: true }));
      const result = await guard.run(key, action, cooldownMs);
      setBusyKeys((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return result;
    },
    [defaultCooldownMs]
  );

  const isBusy = useCallback((key: string) => Boolean(busyKeys[key]), [busyKeys]);

  return { runGuarded, isBusy };
}
