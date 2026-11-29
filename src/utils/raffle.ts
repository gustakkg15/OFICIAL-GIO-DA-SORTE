import { Participant, RaffleSettings, Winner } from '../types';
import {
  DEFAULT_SETTINGS,
  computeRaffle,
  generateSequence,
  getTicketNumbers,
  normalizeSearch,
} from './raffleCore';

export { DEFAULT_SETTINGS, computeRaffle, generateSequence, getTicketNumbers, normalizeSearch };

export const STORAGE_KEY = 'sorteio-moedas-v2';

/**
 * Unbiased cryptographically secure random integer in [0, max) using Web Crypto CSPRNG
 */
export function secureRandomInt(max: number): number {
  const safeMax = Math.floor(max);
  if (!Number.isFinite(safeMax) || safeMax <= 0) {
    throw new Error('secureRandomInt requires a positive integer upper bound.');
  }
  if (safeMax === 1) return 0;

  const UINT32_RANGE = 0x100000000; // 2^32
  if (safeMax > UINT32_RANGE) {
    throw new Error('secureRandomInt upper bound exceeds 32-bit range.');
  }

  const cryptoObj = globalThis.crypto;
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
    throw new Error('Web Crypto CSPRNG is unavailable in this environment.');
  }

  const limit = Math.floor(UINT32_RANGE / safeMax) * safeMax;
  const buf = new Uint32Array(1);
  while (true) {
    cryptoObj.getRandomValues(buf);
    if (buf[0] < limit) {
      return buf[0] % safeMax;
    }
  }
}

/**
 * Fisher-Yates shuffle backed by Web Crypto CSPRNG (returns a new array without mutating input)
 */
export function cryptoShuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export const INITIAL_SAMPLE_PARTICIPANTS: Participant[] = [
  { id: 'p1', name: 'Ana Beatriz', coins: 350, addedAt: Date.now() - 50000 },
  { id: 'p2', name: 'Carlos Eduardo', coins: 500, addedAt: Date.now() - 40000 },
  { id: 'p3', name: 'Mariana Silva', coins: 200, addedAt: Date.now() - 30000 },
  { id: 'p4', name: 'Lucas Gabriel', coins: 150, addedAt: Date.now() - 20000 },
  { id: 'p5', name: 'Juliana Costa', coins: 80, addedAt: Date.now() - 10000 },
];

/**
 * Generates a cryptographically strong unique ID using Web Crypto CSPRNG
 */
export function generateUid(): string {
  const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz';
  let suffix = '';
  for (let i = 0; i < 8; i++) {
    suffix += alphabet.charAt(secureRandomInt(alphabet.length));
  }
  return `${Date.now().toString(36)}${suffix}`;
}

/**
 * Parses raw text or file content into names and coin counts
 * Supports formats: "Nome 200", "Nome, 200", "Nome;200", "Nome - 200", "Nome: 200", tabs,
 * JSON arrays, and plain list of names (assigning defaultCoins)
 */
export function parseRawTextList(text: string, defaultCoins: number = 100): { name: string; coins: number }[] {
  const MAX_ITEMS = 10_000;
  const MAX_COINS = 1_000_000_000;
  const safeDefaultCoins = Math.min(MAX_COINS, Math.max(0, Math.floor(Number(defaultCoins) || 0)));
  const results: { name: string; coins: number }[] = [];
  const clean = text.replace(/^\uFEFF/, '').trim();
  if (!clean) return results;

  // 1. Check if input is valid JSON
  if ((clean.startsWith('[') && clean.endsWith(']')) || (clean.startsWith('{') && clean.endsWith('}'))) {
    try {
      const parsed = JSON.parse(clean, (key, value) =>
        key === '__proto__' || key === 'constructor' || key === 'prototype' ? undefined : value
      );
      const arr = Array.isArray(parsed) ? parsed : parsed?.participants || [];
      if (Array.isArray(arr) && arr.length > 0) {
        for (const item of arr.slice(0, MAX_ITEMS)) {
          if (typeof item === 'object' && item !== null) {
            const name = String(item.name || item.nome || item.user || item.player || '').trim().slice(0, 120);
            const rawCoins = parseInt(String(item.coins ?? item.moedas ?? item.pontos ?? safeDefaultCoins), 10);
            const coins = Math.min(MAX_COINS, Math.max(0, rawCoins));
            if (name && !isNaN(rawCoins) && rawCoins >= 0) {
              results.push({ name, coins });
            }
          } else if (typeof item === 'string' && item.trim()) {
            results.push({ name: item.trim().slice(0, 120), coins: safeDefaultCoins });
          }
        }
        if (results.length > 0) return results;
      }
    } catch {
      // Continue to line-by-line parsing if not JSON
    }
  }

  // 2. Line by line parsing (bounded to MAX_ITEMS lines)
  const lines = clean.split(/\r?\n/).slice(0, MAX_ITEMS);

  for (let i = 0; i < lines.length; i++) {
    let rawLine = lines[i].replace(/^["']|["']$/g, '').trim();
    if (!rawLine) continue;

    // Remove leading numbering like "1. ", "1 - ", "#1 "
    rawLine = rawLine.replace(/^(?:#|\d+[\.\)\-\s])\s*/, '');

    // Pattern A: Name followed by separator and integer at the end (e.g. "Ana 200", "Carlos - 350 moedas")
    const matchWithCoins = rawLine.match(/^(.*?)[,\t;:|\-\s]+(\d+)(?:\s*(?:moedas?|coins?|pts?|pontos?))?\s*$/i);
    if (matchWithCoins && matchWithCoins[1].trim()) {
      const name = matchWithCoins[1].replace(/["']/g, '').trim();
      const coins = parseInt(matchWithCoins[2], 10);
      if (name && !isNaN(coins) && coins >= 0) {
        results.push({ name, coins });
        continue;
      }
    }

    // Pattern B: CSV / TSV with semicolon or comma
    const parts = rawLine.split(/[;\t|]/);
    if (parts.length >= 2) {
      const name = parts[0].replace(/["']/g, '').trim();
      const coins = parseInt(parts[1].replace(/["'\s]/g, ''), 10);
      if (name && !isNaN(coins) && coins >= 0) {
        results.push({ name, coins });
        continue;
      }
    }

    // Pattern Live Chat / Stream / WhatsApp (e.g. "[12:34] Usuario: !sorteio" or "10/10/2026, 14:00 - Usuario: mensagem")
    const chatMatch = rawLine.match(/^(?:\[?\d{1,2}:\d{2}(?::\d{2})?\]?|\d{1,2}\/\d{1,2}\/\d{2,4}[^:]*?[-–])\s*([^:]+?):\s*(.*)$/);
    if (chatMatch) {
      let chatter = chatMatch[1].replace(/^@/, '').trim();
      const message = chatMatch[2].trim();
      const numInMsg = message.match(/(\d+)(?:\s*(?:moedas?|coins?|pts?|pontos?))?/i);
      const coins = numInMsg ? parseInt(numInMsg[1], 10) : defaultCoins;
      if (chatter && chatter.length >= 2) {
        results.push({ name: chatter, coins });
        continue;
      }
    }

    // Pattern C: Plain name line without coins (assigns defaultCoins)
    const plainName = rawLine.replace(/["']/g, '').trim();
    // Skip obvious table headers like "Nome" or "Participante"
    if (i === 0 && (plainName.toLowerCase() === 'nome' || plainName.toLowerCase() === 'name' || plainName.toLowerCase() === 'participante')) {
      continue;
    }
    if (plainName.length >= 2) {
      results.push({ name: plainName, coins: defaultCoins });
    }
  }

  return results;
}

/**
 * Generates sample JSON blob for download
 */
export function generateSampleJsonContent(): string {
  const sample = [
    { name: 'Ana Beatriz', coins: 350 },
    { name: 'Carlos Eduardo', coins: 500 },
    { name: 'Mariana Silva', coins: 200 },
    { name: 'Lucas Gabriel', coins: 150 },
    { name: 'Juliana Costa', coins: 400 },
  ];
  return JSON.stringify(sample, null, 2);
}

/**
 * Parses Excel file buffer (.xlsx) with smart column detection using read-excel-file/universal
 */
export async function parseExcelBuffer(
  buffer: ArrayBuffer,
  defaultCoins: number = 100
): Promise<{ name: string; coins: number }[]> {
  const MAX_BUFFER_BYTES = 2 * 1024 * 1024; // 2 MB cap
  const MAX_ROWS = 10_000;
  const MAX_COINS = 1_000_000_000;
  if (!buffer || buffer.byteLength === 0 || buffer.byteLength > MAX_BUFFER_BYTES) {
    throw new Error('Planilha excede o limite seguro de 2 MB ou está vazia.');
  }

  const bytes = new Uint8Array(buffer);
  // Detect legacy binary BIFF8 .xls (OLE2 compound file) and provide clear migration guidance
  if (
    bytes.length >= 4 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0
  ) {
    throw new Error(
      'Formato legado .xls (Excel 97-2003) não é suportado por razões de segurança. Salve a planilha como .xlsx ou .csv.'
    );
  }

  const { readSheet } = await import('read-excel-file/universal');
  const rows = await readSheet(bytes, 1);
  if (!rows || rows.length === 0) return [];

  const safeDefaultCoins = Math.min(MAX_COINS, Math.max(0, Math.floor(Number(defaultCoins) || 0)));
  const results: { name: string; coins: number }[] = [];

  // Detect column indexes from header row
  let nameColIdx = 0;
  let coinsColIdx = 1;
  let hasHeader = false;

  const headerRow = rows[0];
  if (Array.isArray(headerRow)) {
    headerRow.slice(0, 32).forEach((cell, idx) => {
      const str = String(cell ?? '').toLowerCase().trim();
      if (['nome', 'name', 'participante', 'usuario', 'user', 'cliente', 'player', 'pessoa'].includes(str)) {
        nameColIdx = idx;
        hasHeader = true;
      }
      if (['moedas', 'moeda', 'coins', 'coin', 'pontos', 'saldo', 'valor', 'qtd', 'quantidade', 'tickets'].includes(str)) {
        coinsColIdx = idx;
        hasHeader = true;
      }
    });
  }

  const startRow = hasHeader ? 1 : 0;
  const limitRow = Math.min(rows.length, startRow + MAX_ROWS);

  for (let idx = startRow; idx < limitRow; idx++) {
    const row = rows[idx];
    if (!Array.isArray(row) || row.length === 0) continue;

    const rawName = row[nameColIdx];
    const nameVal = String(rawName ?? '').trim().slice(0, 120);
    if (!nameVal) continue;

    // Skip if header got repeated
    if (nameVal.toLowerCase() === 'nome' || nameVal.toLowerCase() === 'participante') continue;

    let coinsVal = safeDefaultCoins;
    if (row.length > coinsColIdx && row[coinsColIdx] !== undefined && row[coinsColIdx] !== null && String(row[coinsColIdx]).trim() !== '') {
      const parsed = parseInt(String(row[coinsColIdx]).replace(/[^\d]/g, ''), 10);
      if (!isNaN(parsed) && parsed >= 0) {
        coinsVal = Math.min(MAX_COINS, parsed);
      }
    }

    results.push({ name: nameVal, coins: coinsVal });
  }

  return results;
}

/**
 * Generates sample Excel template Blob (.xlsx) for participants using write-excel-file/universal
 */
export async function generateSampleExcelBlob(): Promise<Blob> {
  const sheetData = [
    [{ value: 'Nome', fontWeight: 'bold' as const }, { value: 'Moedas', fontWeight: 'bold' as const }],
    [{ type: String, value: 'Ana Beatriz' }, { type: Number, value: 350 }],
    [{ type: String, value: 'Carlos Eduardo' }, { type: Number, value: 500 }],
    [{ type: String, value: 'Mariana Silva' }, { type: Number, value: 200 }],
    [{ type: String, value: 'Lucas Gabriel' }, { type: Number, value: 150 }],
    [{ type: String, value: 'Juliana Costa' }, { type: Number, value: 100 }],
    [{ type: String, value: 'Pedro Henrique' }, { type: Number, value: 100 }],
  ];
  const { default: writeXlsxFile } = await import('write-excel-file/universal');
  return writeXlsxFile(sheetData, { sheet: 'Participantes' }).toBlob();
}

/**
 * Generates sample CSV template content
 */
export function generateSampleCsvContent(): string {
  return `Nome,Moedas\nAna Beatriz,350\nCarlos Eduardo,500\nMariana Silva,200\nLucas Gabriel,150\nJuliana Costa,100\nPedro Henrique,100\n`;
}

/**
 * Generates sample TXT template content
 */
export function generateSampleTxtContent(): string {
  return `# Modelo de Lista de Participantes - GIO DA SORTE\n# Você pode usar "Nome 100", "Nome, 100" ou apenas o nome de cada pessoa:\nAna Beatriz 350\nCarlos Eduardo 500\nMariana Silva 200\nLucas Gabriel 150\nJuliana Costa 100\nPedro Henrique 100\n`;
}

function escapeCsvSafeCell(value: string | number): string {
  const str = String(value ?? '');
  const trimmedLeading = str.replace(/^[\s]+/, '');
  const needsPrefix = /^[=+\-@\t\r]/.test(str) || /^[=+\-@]/.test(trimmedLeading);
  const safe = needsPrefix ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Exports raffle data to CSV format with spreadsheet formula-injection neutralization
 */
export function exportToCsv(
  allocations: { participant: Participant; assignedTickets: number; tickets: number[]; winProbability: number }[],
  settings: RaffleSettings
): string {
  const header = ['ID', 'Nome', 'Moedas', 'Qtd_Bilhetes', 'Numeros_Bilhetes', 'Probabilidade_Vitoria_Pct'];
  const rows = allocations.map((a) => [
    escapeCsvSafeCell(a.participant.id),
    escapeCsvSafeCell(a.participant.name),
    a.participant.coins,
    a.assignedTickets,
    escapeCsvSafeCell(a.tickets.join(', ')),
    `${a.winProbability}%`,
  ]);

  const metaHeader = [
    `# GIO DA SORTE - Exportado em ${new Date().toLocaleString('pt-BR')}`,
    `# Taxa: ${settings.rate} moedas por bilhete | Total de bilhetes: ${settings.total}`,
    '',
  ];

  return metaHeader.join('\n') + [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
}

/**
 * Formats date/time nicely
 */
export function formatDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(timestamp));
}

/**
 * Generates an easy-to-share raffle code using Web Crypto CSPRNG, e.g. GIO-7492
 */
export function generateRaffleCode(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars.charAt(secureRandomInt(chars.length));
  }
  return `GIO-${rand}`;
}

