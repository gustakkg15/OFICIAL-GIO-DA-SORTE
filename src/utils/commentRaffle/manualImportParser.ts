import { parseCsvRows } from '../csvImport';
import { isSafeImageUrl, MAX_IMPORT_FILE_BYTES } from '../security';
import type { CommentItem, DataOrigin, SupportedPlatform } from './types';

export const MAX_MANUAL_COMMENTS = 2500;

export interface ManualSkippedLine {
  lineNumber: number;
  raw: string;
  reason: string;
}

export interface ManualImportParseResult {
  comments: CommentItem[];
  totalLinesRead: number;
  duplicateRemovedCount: number;
  skippedLines: ManualSkippedLine[];
  truncated: boolean;
  csvMeta?: {
    delimiter: ',' | ';' | '\t';
    headers: string[];
    hasHeader: boolean;
    handleColIdx: number;
    nameColIdx: number;
    textColIdx: number;
    likesColIdx: number;
  };
}

export interface CsvColumnMappingOverride {
  hasHeader?: boolean;
  handleColIdx?: number;
  nameColIdx?: number;
  textColIdx?: number;
  likesColIdx?: number;
}

const HANDLE_HEADERS = new Set([
  'handle',
  'arroba',
  'usuario',
  'username',
  'user',
  'unique_id',
  'uniqueid',
  'user_handle',
  'author_handle',
  'author',
  'perfil',
  'conta',
  'nick',
  'nickname',
  'ig',
  'tiktok',
]);

const NAME_HEADERS = new Set([
  'name',
  'nome',
  'display_name',
  'displayname',
  'nome_completo',
  'full_name',
  'author_name',
  'participante',
  'participant',
]);

const COMMENT_HEADERS = new Set([
  'comment',
  'comentario',
  'comentarios',
  'comment_text',
  'text',
  'texto',
  'mensagem',
  'message',
  'conteudo',
  'content',
  'body',
]);

const LIKES_HEADERS = new Set([
  'likes',
  'curtidas',
  'like',
  'likes_count',
  'likescount',
  'digg_count',
  'diggcount',
  'curtida',
  'hearts',
  'coracoes',
]);

const AVATAR_HEADERS = new Set(['avatar', 'avatar_url', 'avatarurl', 'foto', 'photo', 'photo_url']);
const DATE_HEADERS = new Set(['date', 'data', 'created_at', 'timestamp', 'horario', 'commented_at']);

function normalizeHeader(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s\-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

function cleanText(raw: string, maxLen: number): string {
  return raw
    .replace(/^\uFEFF/, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Normalizes a participant handle so it always conforms to backend schema bounds:
 * - handle: max 80 chars, always prefixed with '@'
 * - participantKey: max 120 chars, lowercase accent-stripped canonical identifier
 */
export function normalizeHandle(raw: string): { handle: string; participantKey: string } {
  const cleaned = cleanText(raw, 79)
    .replace(/^[@\s]+/, '')
    .replace(/[:;,\-]+$/, '')
    .trim()
    .slice(0, 79);

  if (!cleaned) {
    return { handle: '', participantKey: '' };
  }

  const key = cleaned
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 120);

  if (!key) {
    return { handle: '', participantKey: '' };
  }

  return {
    handle: `@${cleaned}`,
    participantKey: key,
  };
}

/**
 * Parses numeric or abbreviated like counts:
 * - "14", "1.500", "1,500", "14 curtidas", "1.2K", "1,2 mil curtidas", "2.5M likes"
 */
function parseOptionalLikes(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const cleaned = cleanText(raw, 48)
    .replace(/\s*(?:curtidas?|likes?|gostos?|cora[cç][oõ]es|hearts?)\s*$/i, '')
    .trim();
  if (!cleaned) return undefined;

  if (/^\d+$/.test(cleaned)) {
    const num = Number.parseInt(cleaned, 10);
    return Number.isFinite(num) && num >= 0 ? Math.min(1_000_000_000, num) : undefined;
  }

  if (/^\d{1,3}([.,]\d{3})+$/.test(cleaned)) {
    const num = Number.parseInt(cleaned.replace(/[.,]/g, ''), 10);
    return Number.isFinite(num) && num >= 0 ? Math.min(1_000_000_000, num) : undefined;
  }

  const compactMatch = cleaned.match(/^(\d+(?:[.,]\d+)?)\s*(k|m|mil|mi|milh[oõ]es)$/i);
  if (compactMatch) {
    const base = Number.parseFloat(compactMatch[1].replace(',', '.'));
    if (!Number.isFinite(base) || base < 0) return undefined;
    const unit = compactMatch[2].toLowerCase();
    const mult = unit === 'm' || unit === 'mi' || unit.startsWith('milh') ? 1_000_000 : 1_000;
    return Math.min(1_000_000_000, Math.round(base * mult));
  }

  return undefined;
}

export function makeCommentDedupeKey(participantKey: string, text: string): string {
  const normText = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return `${participantKey}::${normText}`;
}

/**
 * Guarantees every CommentItem has unique non-empty IDs and schema-safe field lengths.
 */
export function ensureUniqueCommentIds(comments: readonly CommentItem[]): CommentItem[] {
  const usedIds = new Set<string>();
  return comments.map((item, idx) => {
    const { handle, participantKey } = normalizeHandle(item.handle || item.displayName);
    const safeHandle = handle || `@participante_${idx + 1}`;
    const safeKey = participantKey || `participante_${idx + 1}`;
    const baseId = cleanText(item.id || '', 90) || `cmt_item_${idx + 1}`;
    let uniqueId = baseId;
    let suffix = 2;
    while (usedIds.has(uniqueId)) {
      uniqueId = `${baseId.slice(0, 88)}_${suffix}`;
      suffix += 1;
    }
    usedIds.add(uniqueId);

    const safeLikes =
      typeof item.likesCount === 'number' && Number.isFinite(item.likesCount) && item.likesCount >= 0
        ? Math.min(1_000_000_000, Math.floor(item.likesCount))
        : undefined;

    return {
      ...item,
      id: uniqueId,
      handle: safeHandle,
      participantKey: safeKey,
      displayName: cleanText(item.displayName || '', 140) || safeHandle.replace(/^@/, ''),
      text: cleanText(item.text || '', 600),
      likesCount: safeLikes,
    };
  });
}

/**
 * Deterministically deduplicates comments (same participantKey + normalized text).
 * Preserves first occurrence order and ensures unique IDs.
 */
export function deduplicateComments(
  comments: readonly CommentItem[],
  removeExactDuplicates: boolean
): { comments: CommentItem[]; duplicateRemovedCount: number } {
  const normalized = ensureUniqueCommentIds(comments);
  if (!removeExactDuplicates) {
    return { comments: normalized, duplicateRemovedCount: 0 };
  }

  const seenExact = new Set<string>();
  const deduped: CommentItem[] = [];
  let duplicateRemovedCount = 0;

  for (const item of normalized) {
    const key = makeCommentDedupeKey(item.participantKey, item.text);
    if (seenExact.has(key)) {
      duplicateRemovedCount += 1;
      continue;
    }
    seenExact.add(key);
    deduped.push(item);
  }

  return { comments: deduped, duplicateRemovedCount };
}

export function validateManualImportFile(
  file: { name: string; size: number },
  expectedExt: 'csv' | 'txt' | 'json'
): { ok: true } | { ok: false; error: string } {
  const lower = (file.name || '').toLowerCase().trim();
  if (!lower.endsWith(`.${expectedExt}`)) {
    return {
      ok: false,
      error: `Formato inválido. Selecione um arquivo com extensão .${expectedExt}.`,
    };
  }
  if (file.size <= 0) {
    return { ok: false, error: 'O arquivo selecionado está vazio.' };
  }
  if (file.size > MAX_IMPORT_FILE_BYTES) {
    return { ok: false, error: 'O arquivo ultrapassa o limite seguro de 2 MB.' };
  }
  return { ok: true };
}

function readStringProp(obj: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(obj, key)) continue;
    const val = obj[key];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  return '';
}

function readLikesProp(obj: Record<string, unknown>, keys: readonly string[]): number | undefined {
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(obj, key)) continue;
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      return Math.min(1_000_000_000, Math.floor(val));
    }
    if (typeof val === 'string' && val.trim()) {
      const parsed = parseOptionalLikes(val);
      if (parsed !== undefined) return parsed;
    }
  }
  return undefined;
}

/**
 * Parses TikTok / Instagram comment exports in JSON format (root array or `{ comments / data / items: [...] }`).
 * Recognizes common TikTok exporter schemas (`unique_id`, `user.unique_id`, `nickname`, `text`, `digg_count`)
 * without requiring any API key or platform homologação.
 */
export function parseManualCommentsJson(
  rawJson: string,
  context: {
    platform: SupportedPlatform;
    postId: string;
    removeExactDuplicates?: boolean;
  }
): ManualImportParseResult {
  const clean = rawJson.replace(/^\uFEFF/, '').trim();
  if (!clean) {
    return {
      comments: [],
      totalLinesRead: 0,
      duplicateRemovedCount: 0,
      skippedLines: [],
      truncated: false,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(clean);
  } catch {
    return {
      comments: [],
      totalLinesRead: 1,
      duplicateRemovedCount: 0,
      skippedLines: [
        {
          lineNumber: 1,
          raw: clean.slice(0, 120),
          reason: 'Arquivo JSON inválido ou malformado.',
        },
      ],
      truncated: false,
    };
  }

  let items: unknown[] = [];
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const record = parsed as Record<string, unknown>;
    const listCandidate =
      (Array.isArray(record.comments) && record.comments) ||
      (Array.isArray(record.data) && record.data) ||
      (Array.isArray(record.items) && record.items) ||
      (Array.isArray(record.list) && record.list);
    if (listCandidate) {
      items = listCandidate;
    }
  }

  if (items.length === 0) {
    return {
      comments: [],
      totalLinesRead: 1,
      duplicateRemovedCount: 0,
      skippedLines: [
        {
          lineNumber: 1,
          raw: clean.slice(0, 120),
          reason: 'Nenhuma lista de comentários encontrada no JSON (esperado um array ou objeto com "comments").',
        },
      ],
      truncated: false,
    };
  }

  const rawComments: CommentItem[] = [];
  const skippedLines: ManualSkippedLine[] = [];
  let truncated = false;
  const removeDuplicates = context.removeExactDuplicates ?? true;

  for (let i = 0; i < items.length; i++) {
    if (rawComments.length >= MAX_MANUAL_COMMENTS) {
      truncated = true;
      break;
    }

    const entry = items[i];
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      skippedLines.push({
        lineNumber: i + 1,
        raw: String(entry ?? '').slice(0, 120),
        reason: 'Item JSON não é um objeto de comentário válido.',
      });
      continue;
    }

    const obj = entry as Record<string, unknown>;
    const nestedUser =
      obj.user && typeof obj.user === 'object' && !Array.isArray(obj.user)
        ? (obj.user as Record<string, unknown>)
        : obj.author && typeof obj.author === 'object' && !Array.isArray(obj.author)
        ? (obj.author as Record<string, unknown>)
        : null;

    const rawHandle =
      readStringProp(obj, ['unique_id', 'uniqueId', 'handle', 'username', 'user', 'author_handle', 'author', 'arroba']) ||
      (nestedUser ? readStringProp(nestedUser, ['unique_id', 'uniqueId', 'username', 'handle', 'sec_uid']) : '');

    const rawName =
      readStringProp(obj, ['nickname', 'displayName', 'display_name', 'name', 'nome', 'author_name']) ||
      (nestedUser ? readStringProp(nestedUser, ['nickname', 'displayName', 'display_name', 'name']) : '');

    const rawText = cleanText(
      readStringProp(obj, ['text', 'comment', 'comment_text', 'comentario', 'content', 'message', 'body']),
      600
    );

    const likesCount = readLikesProp(obj, ['digg_count', 'diggCount', 'likes', 'likesCount', 'likes_count', 'curtidas']);
    const rawAvatar =
      readStringProp(obj, ['avatar', 'avatar_url', 'avatarUrl', 'photo_url']) ||
      (nestedUser ? readStringProp(nestedUser, ['avatar_url', 'avatarUrl', 'avatar']) : '');
    const safeAvatar =
      rawAvatar && rawAvatar.startsWith('https://') && isSafeImageUrl(rawAvatar)
        ? rawAvatar
        : undefined;

    const handleSource = rawHandle || rawName;
    const { handle, participantKey } = normalizeHandle(handleSource);
    if (!handle || !participantKey) {
      skippedLines.push({
        lineNumber: i + 1,
        raw: JSON.stringify(obj).slice(0, 120),
        reason: 'Item JSON sem identificador de usuário (@unique_id / username).',
      });
      continue;
    }

    rawComments.push({
      id: `cmt_json_${i + 1}`,
      participantKey,
      handle,
      displayName: cleanText(rawName, 140) || handle.replace(/^@/, ''),
      text: rawText,
      likesCount,
      avatarUrl: safeAvatar,
      sourcePostId: context.postId,
      sourcePlatform: context.platform,
      dataOrigin: 'manual_txt',
    });
  }

  const { comments, duplicateRemovedCount } = deduplicateComments(rawComments, removeDuplicates);

  return {
    comments,
    totalLinesRead: items.length,
    duplicateRemovedCount,
    skippedLines,
    truncated,
  };
}

/**
 * Quote-aware CSV delimiter detector that handles multiline quoted comment fields accurately
 * without miscounting delimiters inside embedded quoted lines.
 */
function detectCommentCsvDelimiter(rawCsv: string): ',' | ';' | '\t' {
  const clean = rawCsv.replace(/^\uFEFF/, '');
  const candidates: Array<',' | ';' | '\t'> = [',', ';', '\t'];

  // Extract up to 12 logical records preserving quote state across newlines
  const sampleRecords: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length && sampleRecords.length < 12; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        current += '""';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
        current += ch;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      current += ch;
      continue;
    }

    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && next === '\n') i += 1;
      if (current.trim().length > 0) {
        sampleRecords.push(current);
      }
      current = '';
      continue;
    }

    current += ch;
  }
  if (current.trim().length > 0 && sampleRecords.length < 12) {
    sampleRecords.push(current);
  }

  if (sampleRecords.length === 0) return ',';

  const countOutsideQuotes = (record: string, delim: string): number => {
    let quoted = false;
    let count = 0;
    for (let i = 0; i < record.length; i++) {
      const c = record[i];
      if (c === '"') {
        if (quoted && record[i + 1] === '"') i += 1;
        else quoted = !quoted;
      } else if (!quoted && c === delim) {
        count += 1;
      }
    }
    return count;
  };

  let bestDelim: ',' | ';' | '\t' = ',';
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = sampleRecords.map((rec) => countOutsideQuotes(rec, delim));
    const recordsWithDelim = counts.filter((c) => c > 0).length;
    if (recordsWithDelim === 0) continue;

    const firstCount = counts[0];
    const consistent = counts.filter((c) => c === firstCount && c > 0).length;
    const total = counts.reduce((acc, c) => acc + c, 0);
    const score = consistent * 120 + recordsWithDelim * 25 + Math.min(total, 50);

    if (score > bestScore) {
      bestScore = score;
      bestDelim = delim;
    }
  }

  return bestDelim;
}

/**
 * Parses CSV comment exports with quote-aware delimiter detection (`,`, `;`, `\t`),
 * multiline quoted cell support, auto column detection, repeated-header filtering, and exact deduplication.
 */
export function parseManualCommentsCsv(
  rawCsv: string,
  context: {
    platform: SupportedPlatform;
    postId: string;
    removeExactDuplicates?: boolean;
    mapping?: CsvColumnMappingOverride;
  }
): ManualImportParseResult {
  const delimiter = detectCommentCsvDelimiter(rawCsv);
  const { rows, truncated: rowsTruncated } = parseCsvRows(rawCsv, delimiter);

  if (rows.length === 0) {
    return {
      comments: [],
      totalLinesRead: 0,
      duplicateRemovedCount: 0,
      skippedLines: [],
      truncated: false,
    };
  }

  const firstRow = rows[0].cells;
  let handleColIdx = -1;
  let nameColIdx = -1;
  let textColIdx = -1;
  let likesColIdx = -1;
  let avatarColIdx = -1;
  let dateColIdx = -1;

  firstRow.forEach((cell, idx) => {
    const token = normalizeHeader(cell);
    if (!token) return;
    if (handleColIdx === -1 && HANDLE_HEADERS.has(token)) handleColIdx = idx;
    else if (nameColIdx === -1 && NAME_HEADERS.has(token)) nameColIdx = idx;
    else if (textColIdx === -1 && COMMENT_HEADERS.has(token)) textColIdx = idx;
    else if (likesColIdx === -1 && LIKES_HEADERS.has(token)) likesColIdx = idx;
    else if (avatarColIdx === -1 && AVATAR_HEADERS.has(token)) avatarColIdx = idx;
    else if (dateColIdx === -1 && DATE_HEADERS.has(token)) dateColIdx = idx;
  });

  const detectedHeader =
    handleColIdx !== -1 || nameColIdx !== -1 || textColIdx !== -1 || likesColIdx !== -1;
  const hasHeader = context.mapping?.hasHeader ?? detectedHeader;

  const maxCols = rows.reduce((max, r) => Math.max(max, r.cells.length), 1);
  const headers = hasHeader
    ? Array.from({ length: maxCols }, (_, i) => cleanText(firstRow[i] || '', 60) || `Coluna ${i + 1}`)
    : Array.from({ length: maxCols }, (_, i) => `Coluna ${i + 1}`);

  // Sensible fallback indexes when CSV has no recognized header
  if (handleColIdx === -1 && nameColIdx === -1) {
    handleColIdx = 0;
  } else if (handleColIdx === -1 && nameColIdx !== -1) {
    handleColIdx = nameColIdx;
  }
  if (textColIdx === -1 && maxCols >= 2) {
    textColIdx = handleColIdx === 0 ? 1 : 0;
  }
  // Auto-detect likes column in headerless 3+ column CSVs if col 2 holds numeric likes
  if (!hasHeader && likesColIdx === -1 && maxCols >= 3) {
    const sampleRows = rows.slice(0, 6);
    const col2LikesHits = sampleRows.filter((r) => parseOptionalLikes(r.cells[2]) !== undefined).length;
    if (col2LikesHits >= Math.ceil(sampleRows.length * 0.6)) {
      likesColIdx = 2;
    }
  }

  if (typeof context.mapping?.handleColIdx === 'number') handleColIdx = context.mapping.handleColIdx;
  if (typeof context.mapping?.nameColIdx === 'number') nameColIdx = context.mapping.nameColIdx;
  if (typeof context.mapping?.textColIdx === 'number') textColIdx = context.mapping.textColIdx;
  if (typeof context.mapping?.likesColIdx === 'number') likesColIdx = context.mapping.likesColIdx;

  const dataRows = rows.slice(hasHeader ? 1 : 0);
  const rawComments: CommentItem[] = [];
  const skippedLines: ManualSkippedLine[] = [];
  let truncated = rowsTruncated;
  const removeDuplicates = context.removeExactDuplicates ?? true;

  for (let i = 0; i < dataRows.length; i++) {
    if (rawComments.length >= MAX_MANUAL_COMMENTS) {
      truncated = true;
      break;
    }

    const { rowNumber, cells } = dataRows[i];
    const rawHandle = cleanText(cells[handleColIdx] ?? '', 79);
    const rawName = nameColIdx >= 0 ? cleanText(cells[nameColIdx] ?? '', 140) : '';
    const rawText = textColIdx >= 0 ? cleanText(cells[textColIdx] ?? '', 600) : '';
    const rawLikes = likesColIdx >= 0 ? cells[likesColIdx] : undefined;
    const rawAvatar = avatarColIdx >= 0 ? cleanText(cells[avatarColIdx] ?? '', 1024) : '';
    const rawDate = dateColIdx >= 0 ? cleanText(cells[dateColIdx] ?? '', 64) : '';

    // Skip repeated header rows inside concatenated CSV exports
    if (
      hasHeader &&
      (HANDLE_HEADERS.has(normalizeHeader(rawHandle)) || NAME_HEADERS.has(normalizeHeader(rawHandle))) &&
      (!rawText || COMMENT_HEADERS.has(normalizeHeader(rawText)))
    ) {
      continue;
    }

    const handleSource = rawHandle || rawName;
    const { handle, participantKey } = normalizeHandle(handleSource);

    if (!handle || !participantKey) {
      skippedLines.push({
        lineNumber: rowNumber,
        raw: cells.join(delimiter).slice(0, 120),
        reason: 'Usuário/@arroba ausente nesta linha.',
      });
      continue;
    }

    const displayName = rawName || handle.replace(/^@/, '');
    const likesCount = parseOptionalLikes(rawLikes);
    const safeAvatar =
      rawAvatar && rawAvatar.startsWith('https://') && isSafeImageUrl(rawAvatar)
        ? rawAvatar
        : undefined;

    rawComments.push({
      id: `cmt_csv_${rowNumber}_${i + 1}`,
      participantKey,
      handle,
      displayName,
      text: rawText,
      likesCount,
      avatarUrl: safeAvatar,
      commentedAt: rawDate || undefined,
      sourcePostId: context.postId,
      sourcePlatform: context.platform,
      dataOrigin: 'manual_csv',
    });
  }

  const { comments, duplicateRemovedCount } = deduplicateComments(rawComments, removeDuplicates);

  return {
    comments,
    totalLinesRead: dataRows.length,
    duplicateRemovedCount,
    skippedLines,
    truncated,
    csvMeta: {
      delimiter,
      headers,
      hasHeader,
      handleColIdx,
      nameColIdx,
      textColIdx,
      likesColIdx,
    },
  };
}

/**
 * Unambiguous Instagram/TikTok UI chrome that is NEVER user comment text on its own.
 */
const UNAMBIGUOUS_UI_CHROME = new Set([
  'ver traducao',
  'see translation',
  'ocultar traducao',
  'hide translation',
  'ver respostas',
  'ocultar respostas',
  'hide replies',
  'view replies',
  'view more replies',
  'ver mais respostas',
  'ver todas as respostas',
  'ver todos os comentarios',
  'view all comments',
  'curtido pelo criador',
  'liked by creator',
  'curtido pelo autor',
  'liked by author',
  'ver original',
  'see original',
  'adicionar um comentario',
  'add a comment',
  'adicione um comentario',
  'escreva um comentario',
  'write a comment',
  'comentar',
]);

/**
 * Author-adjacent badges/buttons copied directly next to or beneath a username.
 */
const AUTHOR_BADGE_TOKENS = new Set([
  'verificado',
  'verified',
  'criador',
  'creator',
  'autor',
  'author',
  'fixado',
  'pinned',
  'editado',
  'edited',
  'seguindo',
  'following',
  'seguir',
  'follow',
]);

/**
 * Footer action buttons that may appear after a comment on Instagram/TikTok Web,
 * but could ALSO be legitimate 1-word comments if no other comment text exists in the block.
 */
const CONTEXTUAL_FOOTER_ACTIONS = new Set([
  'traduzir',
  'translate',
  'curtir',
  'like',
  'denunciar',
  'report',
  'compartilhar',
  'share',
  'ver mais',
  'more',
  'mais',
  'original',
  'comentarios',
  'comments',
  'publicar',
  'post',
]);

function normalizeUiToken(line: string): string {
  return line
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function isProfilePictureBoundary(line: string): boolean {
  const norm = normalizeUiToken(line);
  return /^foto do perfil de\s+/i.test(norm) || /^.+?'s profile picture$/i.test(norm);
}

function isUnambiguousUiChromeLine(line: string): boolean {
  const norm = normalizeUiToken(line);
  if (!norm) return true;
  if (UNAMBIGUOUS_UI_CHROME.has(norm)) return true;
  if (
    /^(?:ver|view|hide|ocultar)\s+(?:mais\s+|more\s+|all\s+|todas?\s+as\s+|todos?\s+os\s+)?\d*\s*(?:respostas?|replies?|comentarios?|comments?)(?:\s*\(\d+\))?$/i.test(
      norm
    )
  ) {
    return true;
  }
  if (isProfilePictureBoundary(line)) return true;
  if (/^entrar para curtir|^log in to like|^iniciar sessao para/i.test(norm)) return true;
  if (/^[·•|—\-]+$/.test(norm)) return true;
  return false;
}

function isAuthorBadgeLine(line: string): boolean {
  const norm = normalizeUiToken(line);
  return AUTHOR_BADGE_TOKENS.has(norm);
}

function isContextualFooterActionLine(line: string): boolean {
  const norm = normalizeUiToken(line);
  return CONTEXTUAL_FOOTER_ACTIONS.has(norm);
}

function isSocialTimestampLine(line: string): boolean {
  const norm = normalizeUiToken(line);
  if (/^(?:agora|just now|ontem|yesterday)$/i.test(norm)) return true;
  if (
    /^(?:ha\s+)?\d+\s*(?:s|seg|segundos?|m|min|minutos?|h|hr|hrs|horas?|d|dias?|sem|semanas?|w|wk|wks|mes|meses|mo|ano|anos|y|yr)(?:\s+atras|\s+ago)?$/i.test(
      norm
    )
  ) {
    return true;
  }
  if (
    /^\d{4}-\d{1,2}-\d{1,2}$/.test(norm) ||
    /^\d{1,2}-\d{1,2}$/.test(norm) ||
    /^\d{1,2}\/\d{1,2}(?:\/\d{2,4})?$/.test(norm)
  ) {
    return true;
  }
  return false;
}

function parseLikesOnlyLine(line: string): number | undefined {
  const norm = normalizeUiToken(line);
  const explicitMatch = norm.match(
    /^(\d+(?:[.,]\d+)?(?:\s*(?:k|m|mil|mi|milhoes))?|\d{1,3}(?:[.,]\d{3})+)\s*(?:curtidas?|likes?|gostos?|coracoes|hearts?)$/i
  );
  if (explicitMatch) {
    return parseOptionalLikes(explicitMatch[1]);
  }
  return undefined;
}

function isPureNumericLikes(line: string): number | undefined {
  const trimmed = line.trim();
  if (/^\d{1,7}$/.test(trimmed)) {
    return Number.parseInt(trimmed, 10);
  }
  const kMatch = trimmed.match(/^(\d+(?:[.,]\d+)?)\s*(k|m|mil|mi)$/i);
  if (kMatch) {
    return parseOptionalLikes(`${kMatch[1]}${kMatch[2]}`);
  }
  return undefined;
}

/**
 * Iteratively strips inline trailing timestamp/badge metadata copied on the same line as an author:
 * e.g. "joao.silva 2 h", "ana_costa · Verificado · 3 d · Editado", "criador_ok 3 d Verificado"
 */
function stripAuthorInlineMeta(line: string): string {
  let current = line.trim();
  for (let pass = 0; pass < 6; pass++) {
    const next = current
      .replace(
        /\s*(?:[·•|]\s*)?(?:verificado|verified|criador|creator|autor|author|fixado|pinned|editado|edited|seguir|seguindo|follow|following)\s*$/i,
        ''
      )
      .replace(
        /\s*(?:[·•|]\s*)?(?:(?:h[aá]\s+)?\d+\s*(?:s|seg|segundos?|m|min|minutos?|h|hr|hrs|horas?|d|dias?|sem|semanas?|w|wk|wks|m[eê]s|meses|mo|ano|anos|y|yr)(?:\s+atr[aá]s|\s+ago)?|\d{4}-\d{1,2}-\d{1,2}|\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|agora|ontem|just now|yesterday)\s*$/i,
        ''
      )
      .replace(/\s*[·•|]+\s*$/, '')
      .trim();
    if (next === current) break;
    current = next;
  }
  return current;
}

function hasAuthorInlineMeta(line: string): boolean {
  const trimmed = line.trim();
  const stripped = stripAuthorInlineMeta(trimmed);
  if (!stripped || stripped === trimmed) return false;
  return isLikelySocialAuthorLine(stripped);
}

/**
 * Recognizes composite footer lines copied from Instagram/TikTok Web, e.g.:
 * - "Responder" / "Reply"
 * - "3d atrás Responder"
 * - "2026-10-12 Responder 15"
 * - "2 h · 14 curtidas · Responder"
 * - "2 h · 1,2 mil curtidas · Responder · Ver tradução"
 */
function parseCompositeFooterLine(line: string): { isFooter: boolean; likes?: number } {
  const norm = normalizeUiToken(line);
  if (norm === 'responder' || norm === 'reply') {
    return { isFooter: true };
  }
  if (!/\b(?:responder|reply)\b/.test(norm)) {
    return { isFooter: false };
  }

  let likes: number | undefined;
  const likesExplicit = norm.match(
    /(\d+(?:[.,]\d+)?(?:\s*(?:k|m|mil|mi))?|\d{1,3}(?:[.,]\d{3})+)\s*(?:curtidas?|likes?|gostos?)/
  );
  if (likesExplicit) {
    likes = parseOptionalLikes(likesExplicit[1]);
  } else {
    const trailingNum = norm.match(/(?:responder|reply)\s+(\d+(?:[.,]\d+)?\s*(?:k|m|mil|mi)?)\s*$/);
    if (trailingNum) {
      likes = isPureNumericLikes(trailingNum[1]);
    }
  }

  // Only treat as footer if all remaining tokens are metadata (never a comment like "vou responder")
  const stripped = norm
    .replace(/\b(?:responder|reply|ver traducao|see translation|editado|edited|ver original|see original|curtir|like)\b/g, ' ')
    .replace(
      /(\d+(?:[.,]\d+)?(?:\s*(?:k|m|mil|mi))?|\d{1,3}(?:[.,]\d{3})+)\s*(?:curtidas?|likes?|gostos?)/g,
      ' '
    )
    .replace(
      /(?:ha\s+)?\d+\s*(?:s|seg|segundos?|m|min|minutos?|h|hr|hrs|horas?|d|dias?|sem|semanas?|w|wk|wks|mes|meses|mo|ano|anos|y|yr)(?:\s+atras|\s+ago)?/g,
      ' '
    )
    .replace(/\d{4}-\d{1,2}-\d{1,2}|\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?/g, ' ')
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:k|m|mil|mi)?\b/g, ' ')
    .replace(/[·•|,\-()]+/g, ' ')
    .trim();

  if (!stripped) {
    return { isFooter: true, likes };
  }
  return { isFooter: false };
}

function isLikelySocialAuthorLine(line: string): boolean {
  const trimmed = stripAuthorInlineMeta(line);
  if (!trimmed || trimmed.length < 2 || trimmed.length > 64) return false;
  if (trimmed.startsWith('#')) return false;
  if (isUnambiguousUiChromeLine(trimmed) || isSocialTimestampLine(trimmed)) return false;
  if (isAuthorBadgeLine(trimmed) || isContextualFooterActionLine(trimmed)) return false;
  if (parseLikesOnlyLine(trimmed) !== undefined || isPureNumericLikes(trimmed) !== undefined) return false;
  // Must contain at least one letter or digit (prevents emoji-only comments like "🍀🔥" from being authors)
  if (!/[A-Za-z0-9\u00C0-\u024F]/.test(trimmed)) return false;
  // Reject lines containing @mentions after index 0 (e.g. "vem @maria")
  if (trimmed.indexOf('@', 1) !== -1) return false;
  // Instagram/TikTok handles ("joao.silva", "@joao_silva")
  if (/^@?[A-Za-z0-9._]{2,40}$/.test(trimmed)) return true;
  // Display names (up to 4 words, may include emojis like "Maria Silva ✨", no sentence punctuation)
  if (trimmed.length <= 48 && !/[!?.,:;|]/.test(trimmed)) {
    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length >= 1 && words.length <= 4) {
      return true;
    }
  }
  return false;
}

/**
 * Checks whether a single line matches an explicit structured comment format (`@user: texto`, `Nome (@user): texto`, `@user | texto`).
 */
function matchExplicitDelimitedLine(
  line: string
): { rawUser: string; displayName: string; commentText: string; likesCount?: number } | null {
  const unnumbered = line.replace(/^\d{1,5}[\.\)]\s+/, '');

  // Pipe or Tab separated ("@user | comment | 12 curtidas")
  if (unnumbered.includes('|') || unnumbered.includes('\t')) {
    const parts = unnumbered.split(/\s*[|\t]\s*/);
    const candidateUser = (parts[0] || '').trim();
    if (
      candidateUser.length >= 2 &&
      candidateUser.length <= 64 &&
      !/[!?]/.test(candidateUser) &&
      /[A-Za-z0-9\u00C0-\u024F]/.test(candidateUser)
    ) {
      return {
        rawUser: candidateUser,
        displayName: '',
        commentText: cleanText(parts[1] || '', 600),
        likesCount: parts[2] ? parseOptionalLikes(parts[2]) : undefined,
      };
    }
  }

  // "Nome (@handle): comentário" or "Nome (@handle) - comentário"
  const namedMatch = unnumbered.match(/^(.+?)\s*\((@?[A-Za-z0-9._]{2,64})\)\s*[:\-–—]\s*(.*)$/);
  if (namedMatch) {
    return {
      displayName: cleanText(namedMatch[1], 140),
      rawUser: namedMatch[2],
      commentText: cleanText(namedMatch[3], 600),
    };
  }

  // "@handle: comentário" or "usuario: comentário" or "@handle - comentário"
  const colonOrDashMatch = unnumbered.match(/^(@?[A-Za-z0-9._]{2,64})\s*(?::|\s[-–—]\s)\s*(.*)$/);
  if (colonOrDashMatch) {
    return {
      rawUser: colonOrDashMatch[1],
      displayName: '',
      commentText: cleanText(colonOrDashMatch[2], 600),
    };
  }

  return null;
}

function looksLikeRawSocialCopyPaste(lines: string[]): boolean {
  let socialSignalCount = 0;
  let explicitDelimitedCount = 0;

  for (const raw of lines) {
    const line = cleanText(raw, 400);
    if (!line) continue;
    if (matchExplicitDelimitedLine(line)) {
      explicitDelimitedCount += 1;
      continue;
    }
    if (
      parseCompositeFooterLine(line).isFooter ||
      isSocialTimestampLine(line) ||
      parseLikesOnlyLine(line) !== undefined ||
      isProfilePictureBoundary(line) ||
      hasAuthorInlineMeta(line)
    ) {
      socialSignalCount += 1;
    }
  }

  if (socialSignalCount >= 2) return true;
  if (socialSignalCount >= 1 && explicitDelimitedCount === 0) return true;
  return false;
}

/**
 * Determines if the current block in raw social copy-paste already has an author and at least one comment text line.
 */
function blockHasAuthorAndText(block: readonly string[]): boolean {
  let hasAuthor = false;
  let hasText = false;
  for (const line of block) {
    if (parseLikesOnlyLine(line) !== undefined) continue;
    if (isSocialTimestampLine(line)) continue;
    if (isUnambiguousUiChromeLine(line)) continue;
    if (!hasAuthor) {
      if (isLikelySocialAuthorLine(line) || matchExplicitDelimitedLine(line)) {
        hasAuthor = true;
        if (matchExplicitDelimitedLine(line)?.commentText) {
          hasText = true;
        }
      }
      continue;
    }
    if (isAuthorBadgeLine(line)) continue;
    if (isPureNumericLikes(line) !== undefined && hasText) continue;
    hasText = true;
  }
  return hasAuthor && hasText;
}

function parseRawSocialCopyPasteBlocks(
  rawLines: string[],
  context: {
    platform: SupportedPlatform;
    postId: string;
    origin: Extract<DataOrigin, 'manual_paste' | 'manual_txt'>;
    removeExactDuplicates?: boolean;
  }
): ManualImportParseResult {
  const cleanedLines = rawLines
    .map((l) => cleanText(l, 800))
    .filter((l) => Boolean(l));

  // Split stream into comment blocks using:
  // 1) Profile picture headers ("Foto do perfil de ...")
  // 2) Composite/explicit footers ("Responder", "Reply", "2 h · 14 curtidas · Responder", "3d atrás Responder 45")
  // 3) Implicit new-author boundaries (handles copy-paste WITHOUT "Responder"!)
  const blocks: string[][] = [];
  let current: string[] = [];

  for (let i = 0; i < cleanedLines.length; i++) {
    const line = cleanedLines[i];

    if (isProfilePictureBoundary(line)) {
      if (current.length > 0) {
        blocks.push(current);
        current = [];
      }
      continue;
    }

    const footerCheck = parseCompositeFooterLine(line);
    if (footerCheck.isFooter) {
      if (typeof footerCheck.likes === 'number') {
        current.push(`${footerCheck.likes} curtidas`);
      } else {
        // TikTok often puts a standalone numeric like count right AFTER "Responder"/"Reply"
        const nextLine = cleanedLines[i + 1];
        if (nextLine && isPureNumericLikes(nextLine) !== undefined) {
          current.push(`${isPureNumericLikes(nextLine)} curtidas`);
          i += 1;
        }
      }
      if (current.length > 0) {
        blocks.push(current);
        current = [];
      }
      continue;
    }

    if (isUnambiguousUiChromeLine(line)) {
      continue;
    }

    // Detect implicit start of a NEW comment block when "Responder" was not copied
    if (current.length > 0 && blockHasAuthorAndText(current)) {
      const prevLine = current[current.length - 1];
      const nextLine = cleanedLines[i + 1];
      const prevWasMetaEnding =
        isSocialTimestampLine(prevLine) ||
        parseLikesOnlyLine(prevLine) !== undefined ||
        isPureNumericLikes(prevLine) !== undefined;
      const nextIsAuthorFollower =
        Boolean(nextLine) && (isSocialTimestampLine(nextLine) || isAuthorBadgeLine(nextLine));

      if (
        hasAuthorInlineMeta(line) ||
        (isLikelySocialAuthorLine(line) && (nextIsAuthorFollower || prevWasMetaEnding))
      ) {
        blocks.push(current);
        current = [line];
        continue;
      }
    }

    current.push(line);
  }
  if (current.length > 0) {
    blocks.push(current);
  }

  const rawComments: CommentItem[] = [];
  const skippedLines: ManualSkippedLine[] = [];
  let truncated = false;
  const removeDuplicates = context.removeExactDuplicates ?? true;

  for (let b = 0; b < blocks.length; b++) {
    if (rawComments.length >= MAX_MANUAL_COMMENTS) {
      truncated = true;
      break;
    }

    const block = blocks[b];
    let authorRaw = '';
    let displayNameExplicit = '';
    let likesCount: number | undefined;
    const textParts: string[] = [];

    for (let idx = 0; idx < block.length; idx++) {
      const line = block[idx];

      const explicitLikes = parseLikesOnlyLine(line);
      if (explicitLikes !== undefined) {
        likesCount = explicitLikes;
        continue;
      }
      if (isSocialTimestampLine(line)) {
        continue;
      }
      if (isUnambiguousUiChromeLine(line)) {
        continue;
      }

      // Check remaining non-metadata lines in block to decide safely on contextual UI tokens
      const hasLaterNonMetaLine = block.slice(idx + 1).some((later) => {
        return (
          !isSocialTimestampLine(later) &&
          !isUnambiguousUiChromeLine(later) &&
          !isAuthorBadgeLine(later) &&
          !isContextualFooterActionLine(later) &&
          parseLikesOnlyLine(later) === undefined &&
          isPureNumericLikes(later) === undefined
        );
      });

      // Pure author badges right next to author (e.g. "Verificado", "Criador", "Seguir")
      if (authorRaw && textParts.length === 0 && isAuthorBadgeLine(line)) {
        const normToken = normalizeUiToken(line);
        const isAlwaysBadge =
          normToken === 'verificado' ||
          normToken === 'verified' ||
          normToken === 'criador' ||
          normToken === 'creator' ||
          normToken === 'autor' ||
          normToken === 'author' ||
          normToken === 'fixado' ||
          normToken === 'pinned' ||
          normToken === 'editado' ||
          normToken === 'edited';
        if (isAlwaysBadge || hasLaterNonMetaLine) {
          continue;
        }
      }

      // Trailing contextual action buttons AFTER comment text (e.g. "Curtir", "Compartilhar", "Original")
      if (authorRaw && textParts.length > 0 && isContextualFooterActionLine(line) && !hasLaterNonMetaLine) {
        continue;
      }

      // Standalone number after comment text is TikTok like count
      if (authorRaw && textParts.length > 0 && isPureNumericLikes(line) !== undefined) {
        likesCount = isPureNumericLikes(line);
        continue;
      }

      // Fallback: structured line mixed inside a raw copy-paste
      if (!authorRaw) {
        const structured = matchExplicitDelimitedLine(line);
        if (structured) {
          authorRaw = structured.rawUser;
          displayNameExplicit = structured.displayName;
          if (structured.commentText) textParts.push(structured.commentText);
          if (structured.likesCount !== undefined) likesCount = structured.likesCount;
          continue;
        }
        if (isLikelySocialAuthorLine(line)) {
          authorRaw = stripAuthorInlineMeta(line);
          continue;
        }
      }

      textParts.push(line);
    }

    if (!authorRaw) {
      // Only report as skipped if the block had non-noise content (not stray header chrome like "Comentários")
      const meaningful = block.filter(
        (l) => !isUnambiguousUiChromeLine(l) && !isContextualFooterActionLine(l) && !isSocialTimestampLine(l)
      );
      if (meaningful.length > 0) {
        skippedLines.push({
          lineNumber: b + 1,
          raw: meaningful.join(' | ').slice(0, 120),
          reason: 'Bloco sem identificador de usuário reconhecido.',
        });
      }
      continue;
    }

    const { handle, participantKey } = normalizeHandle(authorRaw);
    if (!handle || !participantKey) {
      skippedLines.push({
        lineNumber: b + 1,
        raw: block.join(' | ').slice(0, 120),
        reason: 'Bloco sem identificador de usuário.',
      });
      continue;
    }

    const commentText = cleanText(textParts.join(' '), 600);
    rawComments.push({
      id: `cmt_${context.origin === 'manual_txt' ? 'txt' : 'paste'}_blk_${b + 1}_${rawComments.length + 1}`,
      participantKey,
      handle,
      displayName: displayNameExplicit || authorRaw.replace(/^@/, '').trim() || handle.replace(/^@/, ''),
      text: commentText,
      likesCount,
      sourcePostId: context.postId,
      sourcePlatform: context.platform,
      dataOrigin: context.origin,
    });
  }

  const { comments, duplicateRemovedCount } = deduplicateComments(rawComments, removeDuplicates);

  return {
    comments,
    totalLinesRead: cleanedLines.length,
    duplicateRemovedCount,
    skippedLines,
    truncated,
  };
}

function extractTrailingLikesSuffix(text: string): { text: string; likesCount?: number } {
  const likesSuffix = text.match(
    /[\[(]\s*(\d+(?:[.,]\d+)?(?:\s*(?:k|m|mil|mi))?|\d{1,3}(?:[.,]\d{3})+)\s*(?:curtidas?|likes?)\s*[\])]\s*$/i
  );
  if (likesSuffix) {
    return {
      text: text.slice(0, likesSuffix.index).trim(),
      likesCount: parseOptionalLikes(likesSuffix[1]),
    };
  }
  return { text };
}

/**
 * Parses pasted comment lists or TXT files in BOTH structured formats (including multiline comments!)
 * AND raw multi-line copy-paste directly from TikTok Web or Instagram Web.
 */
export function parseManualCommentsText(
  rawText: string,
  context: {
    platform: SupportedPlatform;
    postId: string;
    origin: Extract<DataOrigin, 'manual_paste' | 'manual_txt'>;
    removeExactDuplicates?: boolean;
  }
): ManualImportParseResult {
  const clean = rawText.replace(/^\uFEFF/, '');
  const rawLines = clean.split(/\r?\n/);

  // Auto-detect raw copy-pasted comments straight from TikTok/Instagram pages
  if (looksLikeRawSocialCopyPaste(rawLines)) {
    const blockResult = parseRawSocialCopyPasteBlocks(rawLines, context);
    if (blockResult.comments.length > 0) {
      return blockResult;
    }
  }

  // Detect whether the text uses explicit delimited format (`@user: ...`, `@user - ...`, `@user | ...`, `Nome (@user): ...`)
  const nonEmptyLines = rawLines.map((l) => cleanText(l, 800)).filter(Boolean);
  const delimitedLinesCount = nonEmptyLines.filter((l) => Boolean(matchExplicitDelimitedLine(l))).length;
  const documentUsesDelimitedStyle = delimitedLinesCount > 0;

  const rawComments: CommentItem[] = [];
  const skippedLines: ManualSkippedLine[] = [];
  let truncated = false;
  const removeDuplicates = context.removeExactDuplicates ?? true;
  let totalLinesRead = 0;

  let lastComment: CommentItem | null = null;
  let lastCommentWasStructured = false;

  for (let i = 0; i < rawLines.length; i++) {
    const lineNumber = i + 1;
    const line = cleanText(rawLines[i], 800);
    if (!line) continue;

    // Only ignore comment-file separator headers (e.g. "### ..." or "// ..."), NEVER hashtags like "#giodasorte"
    if (/^(?:###|\/\/)/.test(line)) continue;
    if (isUnambiguousUiChromeLine(line) || isSocialTimestampLine(line)) continue;

    totalLinesRead += 1;

    // Strip leading numbering like "1. ", "1) "
    const unnumbered = line.replace(/^\d{1,5}[\.\)]\s+/, '');

    let rawUser = '';
    let displayName = '';
    let commentText = '';
    let likesCount: number | undefined;
    let isExplicitStructured = false;

    // Patterns 1–3: Explicit delimited formats (`|`, `\t`, `Nome (@user):`, `@user:`, `@user -`)
    const delimited = matchExplicitDelimitedLine(line);
    if (delimited) {
      rawUser = delimited.rawUser;
      displayName = delimited.displayName;
      commentText = delimited.commentText;
      likesCount = delimited.likesCount;
      isExplicitStructured = true;
    }
    // Check multiline continuation of the previous structured comment BEFORE falling back to Pattern 4/5
    else if (
      lastComment &&
      lastCommentWasStructured &&
      !(
        // A standalone "@handle" on its own line when there are no other words is a new handle-only entry
        /^@[A-Za-z0-9._]{2,64}$/.test(unnumbered)
      ) &&
      (
        // In delimited documents (`@user: ...`), any non-delimited line (including "#hashtag", emojis, "@amigo1 @amigo2", plain sentences) continues the previous comment
        documentUsesDelimitedStyle ||
        // Even in non-delimited docs, lines not starting with @handle continue the previous comment
        !/^@[A-Za-z0-9._]{2,64}\s+/.test(unnumbered)
      )
    ) {
      const merged = cleanText(`${lastComment.text} ${line}`, 600);
      const { text: withoutSuffix, likesCount: suffixLikes } = extractTrailingLikesSuffix(merged);
      lastComment.text = withoutSuffix;
      if (lastComment.likesCount === undefined && suffixLikes !== undefined) {
        lastComment.likesCount = suffixLikes;
      }
      continue;
    }
    // Pattern 4: "@handle comentário livre na mesma linha"
    else if (/^(@[A-Za-z0-9._]{2,64})\s+(.+)$/.test(unnumbered)) {
      const m = unnumbered.match(/^(@[A-Za-z0-9._]{2,64})\s+(.+)$/);
      if (m) {
        rawUser = m[1];
        commentText = cleanText(m[2], 600);
        isExplicitStructured = true;
      }
    }
    // Pattern 5: Single handle or participant name per line (e.g. "@lucas.play")
    else if (
      /^@?[A-Za-z0-9._\u00C0-\u024F ]{2,64}$/.test(unnumbered) &&
      /[A-Za-z0-9\u00C0-\u024F]/.test(unnumbered)
    ) {
      rawUser = unnumbered;
      commentText = '';
    } else {
      skippedLines.push({
        lineNumber,
        raw: line.slice(0, 120),
        reason: 'Formato não reconhecido. Use "@usuario: comentário" ou copie o bloco de comentários da publicação.',
      });
      continue;
    }

    if (rawComments.length >= MAX_MANUAL_COMMENTS) {
      truncated = true;
      break;
    }

    // Optional trailing likes suffix inside text like "[15 curtidas]" or "(1,2K likes)"
    if (likesCount === undefined && commentText) {
      const extracted = extractTrailingLikesSuffix(commentText);
      commentText = extracted.text;
      likesCount = extracted.likesCount;
    }

    const { handle, participantKey } = normalizeHandle(rawUser);
    if (!handle || !participantKey) {
      skippedLines.push({
        lineNumber,
        raw: line.slice(0, 120),
        reason: 'Não foi possível identificar o @usuário.',
      });
      continue;
    }

    const nextComment: CommentItem = {
      id: `cmt_${context.origin === 'manual_txt' ? 'txt' : 'paste'}_${lineNumber}_${rawComments.length + 1}`,
      participantKey,
      handle,
      displayName: displayName || handle.replace(/^@/, ''),
      text: commentText,
      likesCount,
      sourcePostId: context.postId,
      sourcePlatform: context.platform,
      dataOrigin: context.origin,
    };

    rawComments.push(nextComment);
    lastComment = nextComment;
    lastCommentWasStructured = isExplicitStructured;
  }

  const { comments, duplicateRemovedCount } = deduplicateComments(rawComments, removeDuplicates);

  return {
    comments,
    totalLinesRead,
    duplicateRemovedCount,
    skippedLines,
    truncated,
  };
}
