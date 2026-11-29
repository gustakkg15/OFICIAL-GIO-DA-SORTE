/**
 * Standard Brazilian Central Bank (BACEN) EMVCo Static Pix BR Code generator.
 * Produces a bank-compatible Pix Copia e Cola / QR Code payload with CRC16-CCITT checksum.
 */

export interface PixPayloadOptions {
  pixKey: string;
  merchantName?: string;
  merchantCity?: string;
  amount?: number;
  txid?: string;
}

function normalizeAsciiField(value: string, maxLength: number, fallback: string): string {
  const cleaned = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()
    .slice(0, maxLength);
  return cleaned || fallback;
}

function formatTlv(id: string, value: string): string {
  const byteLength = new TextEncoder().encode(value).length;
  return `${id}${String(byteLength).padStart(2, '0')}${value}`;
}

/**
 * Computes CRC16-CCITT (polynomial 0x1021, initial value 0xFFFF) as required by EMVCo / BACEN BR Code.
 */
export function computeCrc16Ccitt(payload: string): string {
  const bytes = new TextEncoder().encode(payload);
  let crc = 0xffff;

  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function generatePixBrCode({
  pixKey,
  merchantName = 'GIO DA SORTE',
  merchantCity = 'BRASIL',
  amount,
  txid = '***',
}: PixPayloadOptions): string {
  const cleanKey = pixKey.trim();
  const safeName = normalizeAsciiField(merchantName, 25, 'GIO DA SORTE');
  const safeCity = normalizeAsciiField(merchantCity, 15, 'BRASIL');
  const safeTxid = txid === '***'
    ? '***'
    : txid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || '***';

  const merchantAccountInfo = formatTlv(
    '26',
    formatTlv('00', 'br.gov.bcb.pix') + formatTlv('01', cleanKey)
  );

  const parts: string[] = [
    formatTlv('00', '01'), // Payload Format Indicator
    merchantAccountInfo,
    formatTlv('52', '0000'), // Merchant Category Code
    formatTlv('53', '986'), // Transaction Currency (BRL)
  ];

  if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0) {
    parts.push(formatTlv('54', amount.toFixed(2)));
  }

  parts.push(
    formatTlv('58', 'BR'), // Country Code
    formatTlv('59', safeName),
    formatTlv('60', safeCity),
    formatTlv('62', formatTlv('05', safeTxid))
  );

  const payloadWithoutCrc = `${parts.join('')}6304`;
  const crc = computeCrc16Ccitt(payloadWithoutCrc);
  return `${payloadWithoutCrc}${crc}`;
}
