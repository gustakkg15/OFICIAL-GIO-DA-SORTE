import { describe, it, expect } from 'vitest';
import {
  buildCertificateCode,
  buildVerificationMatrix,
  buildWinnerCertificatePdf,
  formatDecimalProbability,
  formatOddsRatio,
} from './winnerCertificatePdf';
import { DEFAULT_SETTINGS } from './raffle';
import { sanitizeBackupPayload } from './security';
import type { Winner } from '../types';

const SAMPLE_WINNER: Winner = {
  id: 'win-test-001',
  participantId: 'part-001',
  name: 'Carlos Eduardo',
  number: 4,
  prize: 'iPhone 16 Pro Max',
  drawnAt: 1760000000000,
};

// Valid 1x1 transparent PNG data URL for deterministic headless jsPDF image embedding tests
const SAMPLE_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('Official Winner Certificate PDF Generator', () => {
  it('generates deterministic certificate codes and symmetric 5x5 notary matrices', () => {
    const codeA = buildCertificateCode(SAMPLE_WINNER, 'GIO-7492');
    const codeB = buildCertificateCode(SAMPLE_WINNER, 'GIO-7492');
    expect(codeA).toBe(codeB);
    expect(codeA).toMatch(/^CERT-GIO7492-[A-Z0-9]{6}$/);

    const matrix = buildVerificationMatrix(codeA);
    expect(matrix).toHaveLength(5);
    for (const row of matrix) {
      expect(row).toHaveLength(5);
      // Horizontally symmetric notary stamp
      expect(row[0]).toBe(row[4]);
      expect(row[1]).toBe(row[3]);
    }
    expect(matrix[2][2]).toBe(true);
  });

  it('formats standard and tiny decimal probabilities and odds ratios accurately', () => {
    expect(formatDecimalProbability(4.1666, 'pt-BR')).toBe('4,17%');
    expect(formatDecimalProbability(0.05, 'pt-BR')).toBe('0,050%');
    expect(formatDecimalProbability(0.005, 'pt-BR')).toBe('0,0050%');
    expect(formatDecimalProbability(12.5, 'en-US')).toBe('12.50%');
    expect(formatOddsRatio(24, 'pt-BR')).toBe('1 em 24,0');
    expect(formatOddsRatio(24, 'en-US')).toBe('1 in 24.0');
  });

  it('builds valid landscape A4 PDFs across all 3 themes with org logo placeholder, signature, and 4-column decimal odds', () => {
    const themes = ['dark', 'royal-gold', 'light'] as const;
    for (const theme of themes) {
      const doc = buildWinnerCertificatePdf({
        winner: SAMPLE_WINNER,
        settings: { ...DEFAULT_SETTINGS, raffleTitle: 'Sorteio Oficial Teste' },
        rosterHash: 'abcdef1234567890abcdef1234567890',
        totalEligibleTickets: 120,
        totalParticipants: 18,
        winnerTicketCount: 5,
        winProbability: (5 / 120) * 100,
        oddsRatio: 120 / 5,
        organizerName: 'Giovani Organizador',
        organizerSignatureImage: SAMPLE_PNG_DATA_URL,
        brandLogoDataUrl: SAMPLE_PNG_DATA_URL,
        showOrganizationLogoPlaceholder: true,
        theme,
        locale: 'pt-BR',
      });

      const pdfText = doc.output('datauristring');
      expect(pdfText.startsWith('data:application/pdf')).toBe(true);
      expect(doc.internal.pageSize.getWidth()).toBeCloseTo(297, 0);
      expect(doc.internal.pageSize.getHeight()).toBeCloseTo(210, 0);

      const pageOps = doc.internal.pages[1];
      const pageStream = Array.isArray(pageOps) ? pageOps.join('\n') : '';
      const rawPdf = doc.output();
      // Luxo and Clássico use Times serif; Moderno uses Helvetica sans-serif
      if (theme === 'dark') {
        expect(rawPdf).toContain('Helvetica');
      } else {
        expect(rawPdf).toContain('Times');
      }
      // Decimal probability, odds ratio, ticket share, and organization logo placeholder must appear
      expect(pageStream).toContain('4,17%');
      expect(pageStream).toContain('1 em 24,0');
      expect(pageStream).toContain('5 / 120 bilhetes');
      expect(pageStream).toContain('LOGO DA');
      expect(pageStream).toContain('ORGANIZACAO');
    }
  });

  it('embeds custom organization logo image and hides placeholder text when provided', () => {
    const doc = buildWinnerCertificatePdf({
      winner: SAMPLE_WINNER,
      settings: { ...DEFAULT_SETTINGS, raffleTitle: 'Evento Corporativo' },
      totalEligibleTickets: 250,
      organizationLogoImage: SAMPLE_PNG_DATA_URL,
      brandLogoDataUrl: SAMPLE_PNG_DATA_URL,
      theme: 'dark',
      locale: 'pt-BR',
    });

    const pageOps = doc.internal.pages[1];
    const pageStream = Array.isArray(pageOps) ? pageOps.join('\n') : '';
    expect(pageStream).not.toContain('ORGANIZACAO');
    // Fallback single-ticket decimal probability (1 / 250 = 0,40%)
    expect(pageStream).toContain('0,40%');
    expect(pageStream).toContain('1 em 250,0');
  });

  it('preserves classic, futuristic, and animated sound themes in backup sanitization', () => {
    const soundThemes = ['classic', 'futuristic', 'animated'] as const;
    for (const sound of soundThemes) {
      const payload = JSON.stringify({
        settings: { ...DEFAULT_SETTINGS, winnerSound: sound },
        participants: [],
        winners: [],
      });
      const result = sanitizeBackupPayload(payload, DEFAULT_SETTINGS);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.settings.winnerSound).toBe(sound);
      }
    }
  });
});

