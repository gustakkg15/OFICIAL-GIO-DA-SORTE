import { MAX_IMPORT_FILE_BYTES, MAX_IMPORT_PARTICIPANTS } from './security';

const MAX_NAME_LENGTH = 120;
const MAX_COINS = 1_000_000_000;
const MAX_COLUMNS_TO_SCAN = 64;

const NAME_HEADER_ALIASES = new Set([
  'name',
  'nome',
  'nome_completo',
  'full_name',
  'fullname',
  'participante',
  'participant',
  'usuario',
  'username',
  'user',
  'cliente',
  'client',
  'player',
  'jogador',
  'pessoa',
  'person',
  'apelido',
  'nickname',
  'nick',
  'arroba',
  'handle',
]);

const COIN_HEADER_ALIASES = new Set([
  'coin',
  'coins',
  'moeda',
  'moedas',
  'moedas_acumuladas',
  'total_moedas',
  'total_coins',
  'ponto',
  'pontos',
  'point',
  'points',
  'pts',
  'saldo',
  'balance',
  'valor',
  'value',
  'qtd',
  'quantidade',
  'quantity',
  'amount',
  'tickets',
  'bilhetes',
]);

export interface CsvSkippedRow {
  rowNumber: number;
  raw: string;
  reason: string;
}

export interface CsvParseOptions {
  defaultCoins?: number;
  nameColIdx?: number;
  coinsColIdx?: number;
  hasHeader?: boolean;
  delimiter?: ',' | ';' | '\t';
}

export interface CsvColumnDetection {
  hasHeader: boolean;
  headers: string[];
  nameColIdx: number;
  coinsColIdx: number;
  detectedNameByHeader: boolean;
  detectedCoinsByHeader: boolean;
}

export interface CsvImportResult {
  participants: { name: string; coins: number }[];
  headers: string[];
  hasHeader: boolean;
  delimiter: ',' | ';' | '\t';
  nameColIdx: number;
  coinsColIdx: number;
  columnCount: number;
  totalDataRows: number;
  skippedRows: CsvSkippedRow[];
  truncated: boolean;
}

function normalizeHeaderToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s\-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

/**
 * Strips UTF-8 BOM and control characters (preserving tabs/newlines where relevant).
 */
function sanitizeTextField(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Validates basic CSV file constraints before reading.
 */
export function validateCsvFile(file: {
  name: string;
  size: number;
  type?: string;
}): { ok: true } | { ok: false; error: string } {
  const lowerName = (file.name || '').toLowerCase().trim();
  const mime = (file.type || '').toLowerCase().trim();
  const hasCsvExtension = lowerName.endsWith('.csv');
  const hasCsvMime =
    mime === 'text/csv' ||
    mime === 'application/csv' ||
    mime === 'application/vnd.ms-excel' ||
    mime === 'text/plain' ||
    mime === '';

  if (!hasCsvExtension && !hasCsvMime) {
    return {
      ok: false,
      error: 'Formato inválido. Selecione um arquivo CSV (.csv).',
    };
  }
  if (!hasCsvExtension) {
    return {
      ok: false,
      error: 'Selecione um arquivo com extensão .csv contendo colunas de nome e moedas.',
    };
  }
  if (file.size <= 0) {
    return {
      ok: false,
      error: 'O arquivo CSV selecionado está vazio.',
    };
  }
  if (file.size > MAX_IMPORT_FILE_BYTES) {
    return {
      ok: false,
      error: 'O arquivo CSV excede o limite máximo seguro de 2 MB.',
    };
  }
  return { ok: true };
}

/**
 * Parses a coin cell string into a non-negative integer, or null if invalid.
 * Supports: "350", "0", "1.500", "1,500", "350 moedas", "200 coins", "500 pts".
 * Rejects negative values and non-numeric strings.
 */
export function parseCoinsValue(raw: string): number | null {
  const cleaned = sanitizeTextField(raw);
  if (!cleaned) return null;

  // Reject explicit negative numbers
  if (/^-\s*\d/.test(cleaned)) {
    return null;
  }

  // Strip optional unit suffixes like "moedas", "coins", "pts", "pontos"
  const withoutUnit = cleaned
    .replace(/\s*(?:moedas?|coins?|pts?|pontos?|tickets?|bilhetes?)\s*$/i, '')
    .trim();

  if (!withoutUnit) return null;

  // Pure integer digits
  if (/^\d+$/.test(withoutUnit)) {
    const parsed = Number.parseInt(withoutUnit, 10);
    return Number.isFinite(parsed) ? Math.min(MAX_COINS, Math.max(0, parsed)) : null;
  }

  // Thousands-grouped integer like "1.500" or "1,500" or "1.250.000"
  if (/^\d{1,3}([.,]\d{3})+$/.test(withoutUnit)) {
    const digitsOnly = withoutUnit.replace(/[.,]/g, '');
    const parsed = Number.parseInt(digitsOnly, 10);
    return Number.isFinite(parsed) ? Math.min(MAX_COINS, Math.max(0, parsed)) : null;
  }

  return null;
}

/**
 * Counts delimiter occurrences outside double-quoted regions on a single line.
 */
function countDelimiterOutsideQuotes(line: string, delimiter: string): number {
  let inQuotes = false;
  let count = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        i++; // escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes && ch === delimiter) {
      count++;
    }
  }
  return count;
}

/**
 * Sniffs the most likely delimiter (',', ';', or '\t') from the first non-empty, non-comment lines.
 */
export function detectCsvDelimiter(text: string): ',' | ';' | '\t' {
  const clean = text.replace(/^\uFEFF/, '');
  const sampleLines = clean
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .slice(0, 10);

  if (sampleLines.length === 0) return ',';

  const candidates: Array<',' | ';' | '\t'> = [',', ';', '\t'];
  let bestDelimiter: ',' | ';' | '\t' = ',';
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = sampleLines.map((line) => countDelimiterOutsideQuotes(line, delim));
    const linesWithDelim = counts.filter((c) => c > 0).length;
    if (linesWithDelim === 0) continue;

    // Reward delimiters that appear on every sample line with consistent column counts
    const firstCount = counts[0];
    const consistentLines = counts.filter((c) => c === firstCount && c > 0).length;
    const totalCount = counts.reduce((acc, c) => acc + c, 0);
    const score = consistentLines * 100 + linesWithDelim * 20 + Math.min(totalCount, 50);

    if (score > bestScore) {
      bestScore = score;
      bestDelimiter = delim;
    }
  }

  return bestDelimiter;
}

/**
 * RFC 4180 compliant CSV parser that handles quoted fields, escaped quotes (""),
 * embedded newlines inside quotes, CRLF/LF endings, BOM, and leading '#' comment lines.
 */
export function parseCsvRows(
  text: string,
  explicitDelimiter?: ',' | ';' | '\t'
): { rows: { rowNumber: number; cells: string[] }[]; delimiter: ',' | ';' | '\t'; truncated: boolean } {
  const clean = text.replace(/^\uFEFF/, '');
  const delimiter = explicitDelimiter ?? detectCsvDelimiter(clean);
  const maxRowsToCollect = MAX_IMPORT_PARTICIPANTS + 100;

  const rows: { rowNumber: number; cells: string[] }[] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;
  let lineNumber = 1;
  let rowStartLine = 1;
  let truncated = false;

  const pushRow = () => {
    currentRow.push(currentField);
    currentField = '';

    const isAllEmpty = currentRow.every((cell) => cell.trim() === '');
    const firstTrimmed = (currentRow[0] || '').trim();
    const isCommentLine = currentRow.length === 1 && firstTrimmed.startsWith('#');

    if (!isAllEmpty && !isCommentLine) {
      rows.push({ rowNumber: rowStartLine, cells: currentRow });
    }
    currentRow = [];
  };

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"') {
        if (next === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === '\n') {
          lineNumber++;
        } else if (ch === '\r' && next === '\n') {
          lineNumber++;
          currentField += '\n';
          i++;
          continue;
        }
        currentField += ch;
      }
      continue;
    }

    if (ch === '"' && currentField.trim() === '') {
      currentField = '';
      inQuotes = true;
      continue;
    }

    if (ch === delimiter) {
      currentRow.push(currentField);
      currentField = '';
      continue;
    }

    if (ch === '\r' && next === '\n') {
      pushRow();
      lineNumber++;
      rowStartLine = lineNumber;
      i++;
      if (rows.length >= maxRowsToCollect) {
        truncated = i < clean.length - 1;
        break;
      }
      continue;
    }

    if (ch === '\n' || ch === '\r') {
      pushRow();
      lineNumber++;
      rowStartLine = lineNumber;
      if (rows.length >= maxRowsToCollect) {
        truncated = i < clean.length - 1;
        break;
      }
      continue;
    }

    currentField += ch;
  }

  // Flush final row if there is trailing data without newline
  if (!truncated && (currentField.length > 0 || currentRow.length > 0)) {
    pushRow();
  }

  return { rows, delimiter, truncated };
}

/**
 * Inspects parsed CSV rows to detect headers and the best column indexes for name and coins.
 */
export function detectCsvColumns(rows: string[][]): CsvColumnDetection {
  if (rows.length === 0) {
    return {
      hasHeader: false,
      headers: [],
      nameColIdx: 0,
      coinsColIdx: 1,
      detectedNameByHeader: false,
      detectedCoinsByHeader: false,
    };
  }

  const firstRow = rows[0].slice(0, MAX_COLUMNS_TO_SCAN);
  let nameColIdx = -1;
  let coinsColIdx = -1;

  firstRow.forEach((cell, idx) => {
    const token = normalizeHeaderToken(cell);
    if (!token) return;
    if (nameColIdx === -1 && NAME_HEADER_ALIASES.has(token)) {
      nameColIdx = idx;
    } else if (coinsColIdx === -1 && COIN_HEADER_ALIASES.has(token)) {
      coinsColIdx = idx;
    }
  });

  const detectedNameByHeader = nameColIdx !== -1;
  const detectedCoinsByHeader = coinsColIdx !== -1;

  // Also treat row 0 as header if both cells are non-numeric labels and row 1 has a numeric cell
  let inferredHeader = false;
  if (!detectedNameByHeader && !detectedCoinsByHeader && rows.length >= 2 && firstRow.length >= 2) {
    const firstRowHasNumbers = firstRow.some((cell) => parseCoinsValue(cell) !== null);
    const secondRowHasNumbers = rows[1].some((cell) => parseCoinsValue(cell) !== null);
    if (!firstRowHasNumbers && secondRowHasNumbers) {
      inferredHeader = true;
    }
  }

  const hasHeader = detectedNameByHeader || detectedCoinsByHeader || inferredHeader;
  const maxCols = Math.min(
    MAX_COLUMNS_TO_SCAN,
    Math.max(firstRow.length, rows[1]?.length ?? 0, 2)
  );
  const headers = hasHeader
    ? Array.from({ length: maxCols }, (_, idx) => sanitizeTextField(firstRow[idx] || '') || `Coluna ${idx + 1}`)
    : Array.from({ length: maxCols }, (_, idx) => `Coluna ${idx + 1}`);

  // Infer missing column indexes from sample data rows
  const sampleDataRows = rows.slice(hasHeader ? 1 : 0, hasHeader ? 6 : 5);

  if (coinsColIdx === -1 && sampleDataRows.length > 0) {
    // Find first column (other than nameColIdx) that predominantly holds valid coin numbers
    let bestCoinCol = -1;
    let bestCoinHits = 0;
    for (let col = 0; col < maxCols; col++) {
      if (col === nameColIdx) continue;
      let hits = 0;
      for (const r of sampleDataRows) {
        if (r[col] !== undefined && parseCoinsValue(r[col]) !== null) {
          hits++;
        }
      }
      if (hits > bestCoinHits) {
        bestCoinHits = hits;
        bestCoinCol = col;
      }
    }
    if (bestCoinCol !== -1) {
      coinsColIdx = bestCoinCol;
    }
  }

  if (nameColIdx === -1) {
    // Pick first column that isn't coinsColIdx and contains non-empty text
    for (let col = 0; col < maxCols; col++) {
      if (col === coinsColIdx) continue;
      const hasText = sampleDataRows.some((r) => {
        const val = sanitizeTextField(r[col] || '');
        return val.length > 0 && parseCoinsValue(val) === null;
      });
      if (hasText) {
        nameColIdx = col;
        break;
      }
    }
  }

  // Final safe defaults
  if (nameColIdx === -1) {
    nameColIdx = coinsColIdx === 0 ? 1 : 0;
  }
  if (coinsColIdx === -1) {
    coinsColIdx = nameColIdx === 0 ? 1 : 0;
  }

  return {
    hasHeader,
    headers,
    nameColIdx,
    coinsColIdx,
    detectedNameByHeader,
    detectedCoinsByHeader,
  };
}

/**
 * Parses CSV content into validated { name, coins } participants with detailed diagnostics.
 */
export function parseParticipantCsv(
  text: string,
  options: CsvParseOptions = {}
): CsvImportResult {
  const { rows: parsedRows, delimiter, truncated: rowsTruncated } = parseCsvRows(
    text,
    options.delimiter
  );

  if (parsedRows.length === 0) {
    return {
      participants: [],
      headers: [],
      hasHeader: false,
      delimiter,
      nameColIdx: 0,
      coinsColIdx: 1,
      columnCount: 0,
      totalDataRows: 0,
      skippedRows: [],
      truncated: false,
    };
  }

  const rawMatrix = parsedRows.map((r) => r.cells);
  const detection = detectCsvColumns(rawMatrix);

  const hasHeader = options.hasHeader ?? detection.hasHeader;
  const maxCols = Math.min(
    MAX_COLUMNS_TO_SCAN,
    parsedRows.reduce((max, r) => Math.max(max, r.cells.length), 0)
  );
  const headers = hasHeader
    ? Array.from(
        { length: Math.max(maxCols, 2) },
        (_, idx) => sanitizeTextField(parsedRows[0].cells[idx] || '') || `Coluna ${idx + 1}`
      )
    : Array.from({ length: Math.max(maxCols, 2) }, (_, idx) => `Coluna ${idx + 1}`);

  const nameColIdx =
    typeof options.nameColIdx === 'number' && options.nameColIdx >= 0
      ? options.nameColIdx
      : detection.nameColIdx;
  const coinsColIdx =
    typeof options.coinsColIdx === 'number' && options.coinsColIdx >= 0
      ? options.coinsColIdx
      : detection.coinsColIdx;

  const hasDefaultCoins =
    typeof options.defaultCoins === 'number' &&
    Number.isFinite(options.defaultCoins) &&
    options.defaultCoins >= 0;
  const safeDefaultCoins = hasDefaultCoins
    ? Math.min(MAX_COINS, Math.floor(options.defaultCoins!))
    : null;

  const startIndex = hasHeader ? 1 : 0;
  const dataRows = parsedRows.slice(startIndex);
  const participants: { name: string; coins: number }[] = [];
  const skippedRows: CsvSkippedRow[] = [];
  let truncated = rowsTruncated;

  for (let i = 0; i < dataRows.length; i++) {
    if (participants.length >= MAX_IMPORT_PARTICIPANTS) {
      truncated = true;
      break;
    }

    const { rowNumber, cells } = dataRows[i];
    const rawPreview = cells.join(delimiter).slice(0, 120);

    const rawName = sanitizeTextField(cells[nameColIdx] ?? '').slice(0, MAX_NAME_LENGTH);
    const rawCoinsCell = sanitizeTextField(cells[coinsColIdx] ?? '');

    if (!rawName) {
      skippedRows.push({
        rowNumber,
        raw: rawPreview,
        reason: 'Nome do participante ausente.',
      });
      continue;
    }

    // Skip repeated header lines embedded inside concatenated CSVs
    if (
      hasHeader &&
      NAME_HEADER_ALIASES.has(normalizeHeaderToken(rawName)) &&
      COIN_HEADER_ALIASES.has(normalizeHeaderToken(rawCoinsCell))
    ) {
      continue;
    }

    if (!rawCoinsCell) {
      if (safeDefaultCoins !== null) {
        participants.push({ name: rawName, coins: safeDefaultCoins });
      } else {
        skippedRows.push({
          rowNumber,
          raw: rawPreview,
          reason: 'Quantidade de moedas ausente.',
        });
      }
      continue;
    }

    const parsedCoins = parseCoinsValue(rawCoinsCell);
    if (parsedCoins === null) {
      skippedRows.push({
        rowNumber,
        raw: rawPreview,
        reason: `Valor de moedas inválido ("${rawCoinsCell.slice(0, 30)}").`,
      });
      continue;
    }

    participants.push({ name: rawName, coins: parsedCoins });
  }

  return {
    participants,
    headers,
    hasHeader,
    delimiter,
    nameColIdx,
    coinsColIdx,
    columnCount: maxCols,
    totalDataRows: dataRows.length,
    skippedRows,
    truncated,
  };
}
