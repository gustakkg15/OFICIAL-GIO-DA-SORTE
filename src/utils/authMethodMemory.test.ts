import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LAST_AUTH_METHOD_STORAGE_KEY,
  clearLastAuthMethod,
  getLastAuthMethod,
  saveLastAuthMethod,
} from './authMethodMemory';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe('authMethodMemory & Redesigned Login Safeguards', () => {
  beforeEach(() => {
    const mockStorage = createMemoryStorage();
    vi.stubGlobal('window', { localStorage: mockStorage });
  });

  it('persists and retrieves only valid non-PII auth methods ("google" | "email")', () => {
    expect(getLastAuthMethod()).toBeNull();

    saveLastAuthMethod('google');
    expect(window.localStorage.getItem(LAST_AUTH_METHOD_STORAGE_KEY)).toBe('google');
    expect(getLastAuthMethod()).toBe('google');

    saveLastAuthMethod('email');
    expect(getLastAuthMethod()).toBe('email');

    // Rejects arbitrary or PII-like values if manually tampered with
    window.localStorage.setItem(LAST_AUTH_METHOD_STORAGE_KEY, 'user@example.com');
    expect(getLastAuthMethod()).toBeNull();

    clearLastAuthMethod();
    expect(getLastAuthMethod()).toBeNull();
  });

  it('handles storage failures gracefully without throwing', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => {
          throw new Error('SecurityError');
        },
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
        removeItem: () => {
          throw new Error('SecurityError');
        },
      },
    });

    expect(() => saveLastAuthMethod('google')).not.toThrow();
    expect(getLastAuthMethod()).toBeNull();
    expect(() => clearLastAuthMethod()).not.toThrow();
  });

  it('preserves all Firebase Auth mechanisms, legal links, and excludes unimplemented social providers', () => {
    const root = process.cwd();
    const modalSource = fs.readFileSync(
      path.join(root, 'src', 'components', 'AccountModal.tsx'),
      'utf8'
    );
    const panelSource = fs.readFileSync(
      path.join(root, 'src', 'components', 'auth', 'GioAuthPanel.tsx'),
      'utf8'
    );

    // Real Firebase Auth methods remain wired
    expect(modalSource).toContain('signInWithPopup(auth, googleProvider)');
    expect(modalSource).toContain('signInWithEmailAndPassword(auth, cleanEmail, password)');
    expect(modalSource).toContain('createUserWithEmailAndPassword(auth, cleanEmail, password)');
    expect(modalSource).toContain('sendPasswordResetEmail(auth, cleanEmail)');
    expect(modalSource).toContain("saveLastAuthMethod('google')");
    expect(modalSource).toContain("saveLastAuthMethod('email')");

    // Redesigned panel has legal links, last-used indicators, and zero fake social providers
    expect(panelSource).toContain("onOpenLegalTab?.('terms')");
    expect(panelSource).toContain("onOpenLegalTab?.('privacy')");
    expect(panelSource).toContain('data-testid="last-used-google"');
    expect(panelSource).toContain('data-testid="last-used-email"');
    expect(panelSource).not.toMatch(/Facebook|Apple|GitHub|Twitter|Discord/i);
  });
});
