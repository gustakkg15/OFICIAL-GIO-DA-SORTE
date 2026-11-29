import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  validateImageMagicBytes,
  validateSpreadsheetMagicBytes,
  validateTextUploadContent,
} from './security';
import { handleFirestoreError, OperationType } from '../firebase';
import {
  PRIVACY_CONSENT_KEY,
  STORAGE_INVENTORY,
  getStoredConsent,
  saveConsent,
  hasOptionalPreferencesConsent,
  hasOptionalHistoryConsent,
  exportUserPrivacyData,
  clearAllAppLocalData,
} from './privacyConsent';
import { saveParticipantName, saveRaffleToHistory } from './publicRaffle';
import { setSoundEnabled, setWinnerSound } from './audio';
import { DEFAULT_SETTINGS } from './raffle';
import type { PublicRaffle } from '../types';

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

const SAMPLE_PUBLIC_RAFFLE: PublicRaffle = {
  code: 'GIO-1234',
  organizerName: 'Org Teste',
  title: 'Sorteio Teste',
  settings: DEFAULT_SETTINGS,
  participants: [],
  winners: [],
  updatedAt: new Date(1700000000000).toISOString(),
};

describe('Fase 6 — File upload magic-byte & content validation', () => {
  it('accepts authentic PNG, JPEG, GIF, and WebP signatures while rejecting spoofed SVG/HTML/EXE payloads', () => {
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    expect(validateImageMagicBytes(pngBytes, 'image/png').ok).toBe(true);

    const jpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    expect(validateImageMagicBytes(jpgBytes, 'image/jpeg').ok).toBe(true);

    const gifBytes = new TextEncoder().encode('GIF89a\x01\x00\x01\x00\x80\x00');
    expect(validateImageMagicBytes(gifBytes, 'image/gif').ok).toBe(true);

    const webpBytes = new TextEncoder().encode('RIFF\x24\x00\x00\x00WEBPVP8 ');
    expect(validateImageMagicBytes(webpBytes, 'image/webp').ok).toBe(true);

    // Spoofed SVG disguised with image/png MIME
    const svgAsPng = new TextEncoder().encode('<svg onload="alert(1)"></svg>');
    expect(validateImageMagicBytes(svgAsPng, 'image/png').ok).toBe(false);

    // Spoofed Windows PE executable disguised as image/jpeg
    const exeAsJpg = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00]);
    expect(validateImageMagicBytes(exeAsJpg, 'image/jpeg').ok).toBe(false);
  });

  it('validates spreadsheet magic bytes (.xlsx ZIP vs .xls OLE2) and rejects fake extensions', () => {
    const zipHeader = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]);
    expect(validateSpreadsheetMagicBytes(zipHeader, 'xlsx').ok).toBe(true);
    expect(validateSpreadsheetMagicBytes(zipHeader, 'xls').ok).toBe(false);

    const oleHeader = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    expect(validateSpreadsheetMagicBytes(oleHeader, 'xls').ok).toBe(true);
    expect(validateSpreadsheetMagicBytes(oleHeader, 'xlsx').ok).toBe(false);

    const plainHtml = new TextEncoder().encode('<html><body>not excel</body></html>');
    expect(validateSpreadsheetMagicBytes(plainHtml, 'xlsx').ok).toBe(false);
    expect(validateSpreadsheetMagicBytes(plainHtml, 'xls').ok).toBe(false);
  });

  it('blocks binary executables, PDFs, ZIPs, and NUL-byte payloads disguised as CSV/TXT/JSON', () => {
    const cleanCsv = new TextEncoder().encode('nome;moedas\nAna;100\n');
    expect(validateTextUploadContent(cleanCsv).ok).toBe(true);

    const nulPayload = new Uint8Array([0x6e, 0x6f, 0x6d, 0x65, 0x00, 0x31]);
    expect(validateTextUploadContent(nulPayload).ok).toBe(false);

    const pdfSpoof = new TextEncoder().encode('%PDF-1.7\n1 0 obj');
    expect(validateTextUploadContent(pdfSpoof).ok).toBe(false);

    const peSpoof = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03]);
    expect(validateTextUploadContent(peSpoof).ok).toBe(false);
  });
});

describe('Fase 6 — PII & log scrubbing in Firestore error handler', () => {
  it('omits userId, email, tenantId, and providerInfo PII from thrown error JSON and console.error output', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      let caughtMessage = '';
      try {
        handleFirestoreError(new Error('Missing or insufficient permissions'), OperationType.GET, 'raffles/sample-doc');
      } catch (err) {
        caughtMessage = err instanceof Error ? err.message : String(err);
      }

      const parsed = JSON.parse(caughtMessage) as { authInfo: Record<string, unknown> };
      expect(parsed.authInfo.hasUser).toBe(false);
      expect('userId' in parsed.authInfo).toBe(false);
      expect('email' in parsed.authInfo).toBe(false);
      expect('tenantId' in parsed.authInfo).toBe(false);
      expect('providerInfo' in parsed.authInfo).toBe(false);
      expect(caughtMessage).not.toContain('@');
      expect(consoleSpy).toHaveBeenCalledTimes(1);
      const loggedArgs = consoleSpy.mock.calls[0].join(' ');
      expect(loggedArgs).not.toContain('providerInfo');
    } finally {
      consoleSpy.mockRestore();
    }
  });
});

describe('Fase 6 — LGPD/GDPR Consent Enforcement & Portability Export', () => {
  const originalLocal = globalThis.localStorage;
  const originalSession = globalThis.sessionStorage;
  const originalWindow = globalThis.window;

  beforeEach(() => {
    const ls = createMemoryStorage();
    const ss = createMemoryStorage();
    Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true });
    Object.defineProperty(globalThis, 'sessionStorage', { value: ss, configurable: true });
    if (typeof globalThis.window === 'undefined') {
      Object.defineProperty(globalThis, 'window', {
        value: { dispatchEvent: () => true },
        configurable: true,
      });
    }
  });

  afterEach(() => {
    if (originalLocal) {
      Object.defineProperty(globalThis, 'localStorage', { value: originalLocal, configurable: true });
    }
    if (originalSession) {
      Object.defineProperty(globalThis, 'sessionStorage', { value: originalSession, configurable: true });
    }
    if (originalWindow !== undefined) {
      Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true });
    }
  });

  it('documents complete storage inventory and defaults to rejected optional categories until explicit consent', () => {
    expect(STORAGE_INVENTORY.length).toBeGreaterThanOrEqual(7);
    expect(getStoredConsent()).toBeNull();
    expect(hasOptionalPreferencesConsent()).toBe(false);
    expect(hasOptionalHistoryConsent()).toBe(false);

    // Optional writers must NOT persist anything when consent has not been granted
    saveParticipantName('Maria Teste');
    saveRaffleToHistory(SAMPLE_PUBLIC_RAFFLE);
    setSoundEnabled(false);
    setWinnerSound('jackpot');

    expect(localStorage.getItem('giodasorte_my_name_v1')).toBeNull();
    expect(localStorage.getItem('giodasorte_raffle_history_v1')).toBeNull();
    expect(localStorage.getItem('sorteio_sound_enabled')).toBeNull();
    expect(localStorage.getItem('sorteio_winner_sound')).toBeNull();
  });

  it('allows optional writes only when opted in and purges optional keys upon revocation', () => {
    const granted = saveConsent({ preferences: true, historyCache: true });
    expect(granted.essential).toBe(true);
    expect(hasOptionalPreferencesConsent()).toBe(true);
    expect(hasOptionalHistoryConsent()).toBe(true);
    expect(localStorage.getItem(PRIVACY_CONSENT_KEY)).toBeTruthy();

    saveParticipantName('Maria Teste');
    saveRaffleToHistory(SAMPLE_PUBLIC_RAFFLE);
    setSoundEnabled(false);
    setWinnerSound('bell');

    expect(localStorage.getItem('giodasorte_my_name_v1')).toBe('Maria Teste');
    expect(localStorage.getItem('giodasorte_raffle_history_v1')).toContain('GIO-1234');
    expect(localStorage.getItem('sorteio_sound_enabled')).toBe('false');
    expect(localStorage.getItem('sorteio_winner_sound')).toBe('bell');

    // Revoke optional consent ("Apenas essenciais")
    saveConsent({ preferences: false, historyCache: false });
    expect(hasOptionalPreferencesConsent()).toBe(false);
    expect(hasOptionalHistoryConsent()).toBe(false);
    expect(localStorage.getItem('giodasorte_my_name_v1')).toBeNull();
    expect(localStorage.getItem('giodasorte_raffle_history_v1')).toBeNull();
    expect(localStorage.getItem('sorteio_sound_enabled')).toBeNull();
    expect(localStorage.getItem('sorteio_winner_sound')).toBeNull();
  });

  it('produces a valid structured JSON portability export and clears all app local storage keys', async () => {
    saveConsent({ preferences: true, historyCache: true });
    saveParticipantName('Joao Export');

    const bundle = await exportUserPrivacyData(null);
    expect(bundle.application).toBe('GIO DA SORTE');
    expect(bundle.account).toBeNull();
    expect(bundle.localData.savedParticipantName).toBe('Joao Export');
    expect(bundle.consentPreferences?.historyCache).toBe(true);

    clearAllAppLocalData();
    expect(localStorage.getItem(PRIVACY_CONSENT_KEY)).toBeNull();
    expect(localStorage.getItem('giodasorte_my_name_v1')).toBeNull();
  });
});
