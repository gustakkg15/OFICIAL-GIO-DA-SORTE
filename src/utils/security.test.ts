import { describe, it, expect } from 'vitest';
import {
  isSafeImageUrl,
  validateExternalImageUrl,
  validateImageUploadFile,
  sanitizeCsvCell,
  sanitizeRaffleCode,
  sanitizeBackupPayload,
} from './security';
import {
  DEFAULT_SETTINGS,
  exportToCsv,
  generateRaffleCode,
  generateSampleExcelBlob,
  generateUid,
  parseExcelBuffer,
} from './raffle';
import writeXlsxFile from 'write-excel-file/universal';

describe('security & input sanitization utilities', () => {
  describe('image URL and upload validation', () => {
    it('accepts valid HTTPS URLs, relative /assets paths, and raster data URLs', () => {
      expect(isSafeImageUrl('')).toBe(true);
      expect(isSafeImageUrl('https://cdn.example.com/prize.png')).toBe(true);
      expect(isSafeImageUrl('/assets/trophy.png')).toBe(true);
      expect(isSafeImageUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
      expect(isSafeImageUrl('data:image/webp;base64,UklGRh4AAABXRUJQ')).toBe(true);
    });

    it('rejects javascript:, data:image/svg+xml, data:text/html, http:, and credentialed URLs', () => {
      expect(isSafeImageUrl('javascript:alert(1)')).toBe(false);
      expect(isSafeImageUrl('data:image/svg+xml;base64,PHN2Zy8+')).toBe(false);
      expect(isSafeImageUrl('data:text/html;base64,PHNjcmlwdD4=')).toBe(false);
      expect(isSafeImageUrl('http://insecure.example.com/pic.png')).toBe(false);
      expect(isSafeImageUrl('https://user:pass@example.com/pic.png')).toBe(false);
      expect(isSafeImageUrl('/assets/../etc/passwd')).toBe(false);

      expect(validateExternalImageUrl('javascript:alert(1)').ok).toBe(false);
      expect(validateExternalImageUrl('http://example.com/a.png').ok).toBe(false);
      expect(validateExternalImageUrl('https://example.com/prize.webp')).toEqual({
        ok: true,
        url: 'https://example.com/prize.webp',
      });
    });

    it('blocks SVG and oversized image uploads while allowing PNG/JPG/WebP/GIF within 5 MB', () => {
      const svgFile = new File(['<svg onload="alert(1)"/>'], 'evil.svg', { type: 'image/svg+xml' });
      expect(validateImageUploadFile(svgFile).ok).toBe(false);

      const pngFile = new File([new Uint8Array(1024)], 'prize.png', { type: 'image/png' });
      expect(validateImageUploadFile(pngFile).ok).toBe(true);

      const hugeFile = new File([new Uint8Array(6 * 1024 * 1024)], 'huge.jpg', { type: 'image/jpeg' });
      expect(validateImageUploadFile(hugeFile).ok).toBe(false);
    });
  });

  describe('JSON backup sanitization & prototype protection', () => {
    it('strips __proto__/constructor keys, drops unsafe prizeImage URLs, and clamps out-of-range settings', () => {
      const maliciousBackup = JSON.stringify({
        __proto__: { polluted: true },
        settings: {
          rate: -50,
          total: 999999999999,
          order: 'invalid_order',
          drawMode: 'hacked',
          prizeImage: 'javascript:alert(document.domain)',
          raffleCode: 'gio_123!@#',
          __proto__: { isAdmin: true },
        },
        participants: [
          { id: 'p1', name: 'Ana', coins: 250 },
          { id: 'bad/id', name: 'Bruno', coins: -100 },
          { id: 'empty', name: '   ', coins: 100 },
        ],
        winners: [
          { id: 'w1', participantId: 'p1', name: 'Ana', number: 1, prize: 'Pix', drawnAt: Date.now() },
          { id: 'w2', participantId: 'p2', name: 'Inválido', number: -5, prize: 'Bad', drawnAt: Date.now() },
        ],
      });

      const res = sanitizeBackupPayload(maliciousBackup, DEFAULT_SETTINGS);
      expect(res.ok).toBe(true);
      if (!res.ok) return;

      // Prototype was not polluted
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
      expect(({} as Record<string, unknown>).isAdmin).toBeUndefined();

      // Unsafe image URL stripped and invalid values clamped
      expect(res.data.settings.prizeImage).toBe('');
      expect(res.data.settings.rate).toBe(1);
      expect(res.data.settings.total).toBe(1_000_000_000);
      expect(res.data.settings.order).toBe(DEFAULT_SETTINGS.order);
      expect(res.data.settings.drawMode).toBe(DEFAULT_SETTINGS.drawMode);
      expect(res.data.settings.raffleCode).toBe('GIO123');

      // Invalid participant dropped & negative coins clamped to 0
      expect(res.data.participants).toHaveLength(2);
      expect(res.data.participants[1].coins).toBe(0);

      // Invalid winner ticket number dropped
      expect(res.data.winners).toHaveLength(1);
      expect(res.data.settings.clearParticipantsOnFinish).toBe(false);
    });

    it('preserves clearParticipantsOnFinish boolean flag in backup restore', () => {
      const payload = JSON.stringify({
        settings: { clearParticipantsOnFinish: true },
        participants: [{ id: 'p1', name: 'Ana', coins: 100 }],
        winners: [],
      });
      const res = sanitizeBackupPayload(payload, DEFAULT_SETTINGS);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.data.settings.clearParticipantsOnFinish).toBe(true);
      }
    });

    it('rejects backups exceeding 2 MB', () => {
      const giant = 'x'.repeat(2 * 1024 * 1024 + 10);
      const res = sanitizeBackupPayload(giant, DEFAULT_SETTINGS);
      expect(res.ok).toBe(false);
    });
  });

  describe('CSV export formula neutralization & Excel bounds', () => {
    it('neutralizes leading =, +, -, @ characters in CSV cells', () => {
      expect(sanitizeCsvCell('=CMD|"/C calc"!A0')).toBe(`"'=CMD|""/C calc""!A0"`);
      expect(sanitizeCsvCell('+2+2')).toBe(`"'+2+2"`);
      expect(sanitizeCsvCell('-100')).toBe(`"'-100"`);
      expect(sanitizeCsvCell('@SUM(A1:A2)')).toBe(`"'@SUM(A1:A2)"`);
      expect(sanitizeCsvCell('Ana Beatriz')).toBe(`"Ana Beatriz"`);

      const csv = exportToCsv(
        [
          {
            participant: { id: 'p1', name: '=HYPERLINK("https://evil.test")', coins: 200, addedAt: 1 },
            assignedTickets: 2,
            tickets: [1, 2],
            winProbability: 100,
          },
        ],
        DEFAULT_SETTINGS
      );
      expect(csv).toContain(`"'=HYPERLINK(""https://evil.test"")"`);
    });

    it('rejects oversized Excel buffers (> 2 MB) and legacy binary .xls headers', async () => {
      const oversized = new ArrayBuffer(2 * 1024 * 1024 + 16);
      await expect(parseExcelBuffer(oversized)).rejects.toThrow();

      const legacyXlsHeader = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]).buffer;
      await expect(parseExcelBuffer(legacyXlsHeader)).rejects.toThrow(/\.xlsx/i);
    });

    it('performs a complete XLSX export and import round-trip with smart header detection', async () => {
      const sampleBlob = await generateSampleExcelBlob();
      const buffer = await sampleBlob.arrayBuffer();
      const parsed = await parseExcelBuffer(buffer, 100);

      expect(parsed).toEqual([
        { name: 'Ana Beatriz', coins: 350 },
        { name: 'Carlos Eduardo', coins: 500 },
        { name: 'Mariana Silva', coins: 200 },
        { name: 'Lucas Gabriel', coins: 150 },
        { name: 'Juliana Costa', coins: 100 },
        { name: 'Pedro Henrique', coins: 100 },
      ]);

      // Verify swapped columns (Moedas first, Nome second)
      const customBlob = await writeXlsxFile(
        [
          [{ value: 'Moedas' }, { value: 'Participante' }],
          [{ type: Number, value: 420 }, { type: String, value: 'Gabriel Rocha' }],
          [{ type: Number, value: 180 }, { type: String, value: 'Fernanda Lima' }],
        ],
        { sheet: 'Lista' }
      ).toBlob();
      const customParsed = await parseExcelBuffer(await customBlob.arrayBuffer(), 100);
      expect(customParsed).toEqual([
        { name: 'Gabriel Rocha', coins: 420 },
        { name: 'Fernanda Lima', coins: 180 },
      ]);
    });
  });

  describe('CSPRNG identifiers and raffle codes', () => {
    it('generates well-formed unique IDs and GIO-XXXX codes', () => {
      const code = generateRaffleCode();
      expect(code).toMatch(/^GIO-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/);
      expect(sanitizeRaffleCode(' gio-7492! ')).toBe('GIO-7492');

      const id1 = generateUid();
      const id2 = generateUid();
      expect(id1.length).toBeGreaterThanOrEqual(10);
      expect(id1).not.toBe(id2);
    });
  });
});
