import { describe, it, expect } from 'vitest';
import { computeCrc16Ccitt, generatePixBrCode } from './pixPayload';

describe('Pix BR Code Generator (BACEN EMVCo)', () => {
  it.each([
    { amount: 2, expectedField54: '54042.00' },
    { amount: 5, expectedField54: '54045.00' },
    { amount: 10, expectedField54: '540510.00' },
    { amount: 25, expectedField54: '540525.00' },
    { amount: 12.5, expectedField54: '540512.50' },
  ])('generates a valid static Pix payload for R$ $amount with giodasorte@gmail.com', ({ amount, expectedField54 }) => {
    const payload = generatePixBrCode({
      pixKey: 'giodasorte@gmail.com',
      merchantName: 'GIO DA SORTE',
      merchantCity: 'BRASIL',
      amount,
    });

    expect(payload).toContain('000201');
    expect(payload).toContain('0014br.gov.bcb.pix');
    expect(payload).toContain('0120giodasorte@gmail.com');
    expect(payload).toContain('5303986');
    expect(payload).toContain(expectedField54);
    expect(payload).toContain('5802BR');
    expect(payload).toContain('5912GIO DA SORTE');
    expect(payload).toContain('6006BRASIL');
    expect(payload).toContain('62070503***');

    const body = payload.slice(0, -4);
    const crc = payload.slice(-4);
    expect(body.endsWith('6304')).toBe(true);
    expect(crc).toBe(computeCrc16Ccitt(body));
  });

  it('omits field 54 when amount is not provided (open amount)', () => {
    const payload = generatePixBrCode({
      pixKey: 'giodasorte@gmail.com',
    });

    expect(payload).not.toContain('540');
    expect(payload).toContain('0120giodasorte@gmail.com');
    const body = payload.slice(0, -4);
    expect(payload.slice(-4)).toBe(computeCrc16Ccitt(body));
  });
});
