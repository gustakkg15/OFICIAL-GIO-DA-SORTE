import React, { useState, useEffect, useRef } from 'react';
import { OverlayPortal } from './ui/OverlayPortal';
import {
  X,
  Search,
  Hash,
  User,
  Radio,
  Clock,
  Trash2,
  ExternalLink,
  Sparkles,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { PublicRaffle } from '../types';
import {
  fetchPublicRaffle,
  searchPublicRaffles,
  getSavedRafflesHistory,
  removeRaffleFromHistory,
} from '../utils/publicRaffle';

/**
 * Extracts and validates a public raffle code from direct input or full/partial URLs (P2-NEW-01).
 * Supports ?sorteio=, ?code=, ?raffle=, URL-encoded values, additional parameters, and direct codes.
 * Never transforms a full URL lacking a valid raffle parameter into a code.
 */
export function extractRaffleCode(input: string): string {
  if (typeof input !== 'string') return '';
  const raw = input.trim();
  if (!raw) return '';

  const sanitizeCandidate = (val: string): string => {
    let decoded = val;
    try {
      decoded = decodeURIComponent(val);
    } catch {
      // Keep raw if malformed percent encoding
    }
    const withoutLeadingHash = decoded.trim().replace(/^#+/, '').trim();
    const cleaned = withoutLeadingHash.split('#')[0].trim().toUpperCase();
    if (!cleaned || cleaned.length < 2 || cleaned.length > 64) return '';
    if (!/^[A-Z0-9_-]+$/.test(cleaned)) return '';
    return cleaned;
  };

  const looksLikeUrlOrQuery =
    /^(?:https?:\/\/|www\.)/i.test(raw) ||
    raw.includes('://') ||
    raw.includes('?') ||
    raw.includes('&') ||
    raw.includes('=') ||
    raw.includes('/');

  if (looksLikeUrlOrQuery) {
    // 1. Try standard URL + URLSearchParams parsing
    try {
      const normalizedUrlString =
        /^https?:\/\//i.test(raw)
          ? raw
          : raw.startsWith('?')
            ? `https://giodasorte.local/${raw}`
            : raw.includes('=') && !raw.includes('/') && !raw.includes('?')
              ? `https://giodasorte.local/?${raw}`
              : `https://${raw}`;
      const parsedUrl = new URL(normalizedUrlString);
      const paramValue =
        parsedUrl.searchParams.get('sorteio') ||
        parsedUrl.searchParams.get('code') ||
        parsedUrl.searchParams.get('raffle');
      if (paramValue) {
        const clean = sanitizeCandidate(paramValue);
        if (clean) return clean;
      }
    } catch {
      // Fallback to controlled regex below
    }

    // 2. Fallback regex for legacy or partial query strings (including optional leading # on code)
    const match = raw.match(/(?:[?&]|^)(?:sorteio|code|raffle)=#?([^&#\s]+)/i);
    if (match && match[1]) {
      return sanitizeCandidate(match[1]);
    }

    // Reject URLs or queries that do not contain a valid raffle parameter
    return '';
  }

  return sanitizeCandidate(raw);
}

/**
 * Validates that a fetched public raffle document has a valid code and recoverable structure
 * compatible with normalizePublicRaffle before showing success or auto-closing the modal (P3-AUD-03).
 */
export function isValidPublicRafflePayload(raw: unknown, fallbackCode?: string): raw is PublicRaffle {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return false;
  }

  const rec = raw as Record<string, unknown>;
  const hasSettingsProp = rec.settings !== undefined && rec.settings !== null;
  if (hasSettingsProp && (typeof rec.settings !== 'object' || Array.isArray(rec.settings))) {
    return false;
  }
  if (rec.participants !== undefined && rec.participants !== null && !Array.isArray(rec.participants)) {
    return false;
  }
  if (rec.winners !== undefined && rec.winners !== null && !Array.isArray(rec.winners)) {
    return false;
  }

  const rawSettings = hasSettingsProp ? (rec.settings as Record<string, unknown>) : null;

  const hasRecognizableContent =
    (typeof rec.title === 'string' && rec.title.trim().length > 0) ||
    (typeof rec.raffleTitle === 'string' && rec.raffleTitle.trim().length > 0) ||
    (typeof rec.organizerName === 'string' && rec.organizerName.trim().length > 0) ||
    typeof rec.usedCount === 'number' ||
    typeof rec.rate === 'number' ||
    (typeof rec.prizeName === 'string' && rec.prizeName.trim().length > 0) ||
    rawSettings !== null ||
    Array.isArray(rec.participants) ||
    Array.isArray(rec.winners);

  if (!hasRecognizableContent) {
    return false;
  }

  const candidateCode =
    typeof rec.code === 'string' && rec.code.trim()
      ? rec.code.trim()
      : typeof rawSettings?.raffleCode === 'string' && rawSettings.raffleCode.trim()
        ? rawSettings.raffleCode.trim()
        : typeof fallbackCode === 'string' && fallbackCode.trim()
          ? fallbackCode.trim()
          : '';

  const cleanCode = candidateCode.replace(/^#/, '').trim().toUpperCase();
  if (!cleanCode || cleanCode.length < 2 || cleanCode.length > 64 || /[\s/?&=#<>]/.test(cleanCode)) {
    return false;
  }

  return true;
}

/**
 * Pure helper to safely count valid participants without mutating or throwing on malformed arrays (P3-AUD2-02).
 */
export function getSafeParticipantsCount(participants: unknown): number {
  if (!Array.isArray(participants)) return 0;
  return participants.filter(
    (p) =>
      Boolean(
        p &&
          typeof p === 'object' &&
          !Array.isArray(p) &&
          typeof (p as Record<string, unknown>).name === 'string' &&
          String((p as Record<string, unknown>).name).trim().length > 0
      )
  ).length;
}

/**
 * Pure helper to safely extract a valid positive integer coin rate with a 100-coin default fallback (P3-AUD2-02).
 */
export function getSafeDisplayRate(settingsOrSummary: unknown, flatRate?: unknown): number {
  const candidate =
    settingsOrSummary && typeof settingsOrSummary === 'object' && !Array.isArray(settingsOrSummary)
      ? (settingsOrSummary as Record<string, unknown>).rate ?? flatRate
      : flatRate;
  if (typeof candidate === 'number') {
    if (!Number.isFinite(candidate)) return 100;
    const floored = Math.floor(candidate);
    return floored >= 1 && floored <= 1000000000 ? floored : 100;
  }
  if (typeof candidate === 'string') {
    const trimmed = candidate.trim();
    if (!trimmed) return 100;
    const n = Number(trimmed);
    if (!Number.isFinite(n)) return 100;
    const floored = Math.floor(n);
    return floored >= 1 && floored <= 1000000000 ? floored : 100;
  }
  return 100;
}

/**
 * Pure helper to filter a raw list of public raffles using isValidPublicRafflePayload
 * and count discarded invalid entries without mutating the source array (P3-AUD2-02).
 */
export function filterValidPublicRaffles(rawList: unknown): {
  validResults: PublicRaffle[];
  totalReceived: number;
  invalidCount: number;
} {
  if (!Array.isArray(rawList)) {
    return { validResults: [], totalReceived: 0, invalidCount: 0 };
  }
  const validResults = rawList.filter((r): r is PublicRaffle => {
    const fallbackCode =
      r && typeof r === 'object' && !Array.isArray(r) && typeof (r as Record<string, unknown>).code === 'string'
        ? String((r as Record<string, unknown>).code)
        : undefined;
    return isValidPublicRafflePayload(r, fallbackCode);
  });
  return {
    validResults,
    totalReceived: rawList.length,
    invalidCount: rawList.length - validResults.length,
  };
}

interface RaffleFinderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRaffle: (raffle: PublicRaffle) => void;
  currentCode?: string;
  onResetToLocal?: () => void;
  isViewingExternal?: boolean;
}

export const RaffleFinderModal: React.FC<RaffleFinderModalProps> = ({
  isOpen,
  onClose,
  onSelectRaffle,
  currentCode,
  onResetToLocal,
  isViewingExternal,
}) => {
  const [activeTab, setActiveTab] = useState<'code' | 'search' | 'history'>('code');
  const [inputCode, setInputCode] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<PublicRaffle[]>([]);
  const [history, setHistory] = useState<PublicRaffle[]>([]);

  // Concurrency and timer refs (P2-NEW-01 & P2-AUD-02)
  const connectSeqRef = useRef<number>(0);
  const searchSeqRef = useRef<number>(0);
  const selectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedOpenRef = useRef<boolean>(false);
  const dialogContainerRef = useRef<HTMLDivElement>(null);

  const clearSelectTimer = () => {
    if (selectTimerRef.current !== null) {
      clearTimeout(selectTimerRef.current);
      selectTimerRef.current = null;
    }
  };

  const invalidatePendingOperations = () => {
    connectSeqRef.current += 1;
    searchSeqRef.current += 1;
    clearSelectTimer();
  };

  useEffect(() => {
    if (isOpen) {
      isMountedOpenRef.current = true;
      invalidatePendingOperations();
      setLoading(false);
      // Load raw history without overwriting or destroying localStorage entries (Section 4.3)
      setHistory(getSavedRafflesHistory());
      setErrorMsg(null);
      setSuccessMsg(null);
    } else {
      isMountedOpenRef.current = false;
      invalidatePendingOperations();
      setLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      isMountedOpenRef.current = false;
      invalidatePendingOperations();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocused = document.activeElement as HTMLElement | null;
    const timer = setTimeout(() => {
      const container = dialogContainerRef.current;
      if (!container) return;
      const firstInput = container.querySelector<HTMLElement>('input, button');
      firstInput?.focus();
    }, 20);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleModalClose();
      } else if (e.key === 'Tab' && dialogContainerRef.current) {
        const focusables = Array.from(
          dialogContainerRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocused && typeof previousFocused.focus === 'function') {
        previousFocused.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Non-destructive presentation filter for history so malformed legacy items never crash the UI
  // while keeping the original localStorage intact (Section 4.3)
  const displayHistory = filterValidPublicRaffles(history).validResults;

  const handleModalClose = () => {
    isMountedOpenRef.current = false;
    invalidatePendingOperations();
    setLoading(false);
    onClose();
  };

  const handleConnectByCode = async (codeToUse?: string) => {
    invalidatePendingOperations();
    const rawCode = (codeToUse ?? inputCode).trim();
    const cleanCode = extractRaffleCode(rawCode);
    if (!cleanCode) {
      setLoading(false);
      setSuccessMsg(null);
      setErrorMsg('Digite um código de sorteio válido (ex: GIO-7492).');
      return;
    }

    const reqSeq = ++connectSeqRef.current;

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const raffle = await fetchPublicRaffle(cleanCode);
      if (reqSeq !== connectSeqRef.current || !isMountedOpenRef.current) return;

      if (raffle && isValidPublicRafflePayload(raffle, cleanCode)) {
        const displayOrganizer =
          typeof raffle.organizerName === 'string' && raffle.organizerName.trim()
            ? raffle.organizerName.trim()
            : 'Sorteador Oficial';
        setSuccessMsg(`Sorteio de ${displayOrganizer} carregado com sucesso!`);
        setLoading(false);
        selectTimerRef.current = setTimeout(() => {
          if (reqSeq !== connectSeqRef.current || !isMountedOpenRef.current) return;
          selectTimerRef.current = null;
          onSelectRaffle(raffle);
          handleModalClose();
        }, 600);
      } else if (raffle) {
        setLoading(false);
        setErrorMsg(
          `O sorteio encontrado com o código "${cleanCode}" possui dados incompletos ou inválidos e não pôde ser carregado.`
        );
      } else {
        setLoading(false);
        setErrorMsg(
          `Nenhum sorteio encontrado com o código "${cleanCode}". Peça para o seu sorteador verificar se o código está correto ou se foi sincronizado.`
        );
      }
    } catch (err) {
      if (reqSeq !== connectSeqRef.current || !isMountedOpenRef.current) return;
      setLoading(false);
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : 'Não foi possível buscar o sorteio agora. Verifique sua conexão.'
      );
    }
  };

  const handleSearchByName = async () => {
    const trimmed = searchTerm.trim();
    if (!trimmed) return;
    if (trimmed.length < 2) {
      setErrorMsg('Digite pelo menos 2 caracteres para pesquisar por nome do sorteador ou título.');
      return;
    }
    invalidatePendingOperations();
    const reqSeq = ++searchSeqRef.current;
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const results = await searchPublicRaffles(trimmed);
      if (reqSeq !== searchSeqRef.current || !isMountedOpenRef.current) return;

      const { validResults, totalReceived, invalidCount } = filterValidPublicRaffles(results);
      setSearchResults(validResults);

      if (totalReceived === 0) {
        setErrorMsg(`Nenhum sorteador ou sorteio encontrado com o termo "${trimmed}".`);
      } else if (validResults.length === 0 && invalidCount > 0) {
        setErrorMsg(
          `Foram encontrados sorteios para "${trimmed}", mas os dados públicos estão incompletos ou corrompidos e não puderam ser exibidos.`
        );
      }
    } catch (err) {
      if (reqSeq !== searchSeqRef.current || !isMountedOpenRef.current) return;
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : 'Erro ao buscar sorteios públicos.'
      );
    } finally {
      if (reqSeq === searchSeqRef.current && isMountedOpenRef.current) {
        setLoading(false);
      }
    }
  };

  const handleTabChange = (nextTab: 'code' | 'search' | 'history') => {
    invalidatePendingOperations();
    setLoading(false);
    setErrorMsg(null);
    setSuccessMsg(null);
    setActiveTab(nextTab);
    if (nextTab === 'search' && searchResults.length === 0 && searchTerm.trim()) {
      handleSearchByName();
    }
  };

  const handleRemoveHistory = (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    removeRaffleFromHistory(code);
    setHistory((prev) => prev.filter((r) => r.code !== code));
  };

  return (
    <OverlayPortal isOpen={isOpen}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="raffle-finder-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) handleModalClose();
        }}
        className="fixed inset-0 z-[100] gio-min-h-dvh flex items-start justify-center overflow-y-auto p-3 sm:p-4 bg-[#050D20]/82 backdrop-blur-sm"
      >
        <div
          ref={dialogContainerRef}
          className="my-auto gio-surface-modal border gio-border-modal w-full max-w-xl gio-concentric-lg shadow-[var(--gio-shadow-lg)] overflow-hidden flex flex-col gio-modal-max-h animate-gio-modal"
        >
        {/* Header */}
        <div className="p-5 border-b border-gio-border flex items-center justify-between gio-gradient-modal-header">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 gio-concentric-inner bg-[#0131CD]/22 border border-[#0131CD]/45 flex items-center justify-center text-[#7CA0FF] shrink-0 gio-icon-nav">
              <Search className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 id="raffle-finder-title" className="font-display font-black text-base sm:text-lg text-gio-text-primary truncate">
                Encontrar Sorteio do Sorteador
              </h3>
              <p className="text-xs text-gio-text-secondary truncate">
                Conecte-se para ver seus bilhetes no sorteio do seu streamer ou organizador
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleModalClose}
            aria-label="Fechar busca de sorteio"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-gio-text-secondary hover:text-gio-text-primary gio-concentric-inner hover:bg-gio-surface-elevated gio-transition cursor-pointer shrink-0 gio-icon-nav"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="p-3 bg-gio-bg-deep border-b border-gio-border flex items-center justify-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => handleTabChange('code')}
            className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'code'
                ? 'bg-gio-primary text-white shadow-[var(--gio-shadow-primary)]'
                : 'text-gio-text-secondary hover:text-gio-text-primary hover:bg-gio-surface-elevated'
            }`}
          >
            <Hash className="w-3.5 h-3.5" />
            <span>Por Código</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('search')}
            className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'search'
                ? 'bg-gio-primary text-white shadow-[var(--gio-shadow-primary)]'
                : 'text-gio-text-secondary hover:text-gio-text-primary hover:bg-gio-surface-elevated'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Nome do Sorteador</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('history')}
            className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'history'
                ? 'bg-gio-primary text-white shadow-[var(--gio-shadow-primary)]'
                : 'text-gio-text-secondary hover:text-gio-text-primary hover:bg-gio-surface-elevated'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Salvos ({displayHistory.length})</span>
          </button>
        </div>

        {/* Feedback messages */}
        {errorMsg && (
          <div className="mx-5 mt-4 p-3 bg-rose-500/15 border border-rose-500/35 rounded-xl text-rose-300 text-xs flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="mx-5 mt-4 p-3 bg-[#018D3E]/15 border border-[#018D3E]/40 rounded-xl text-[#2CE07A] text-xs flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-[#2CE07A] shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Tab Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {activeTab === 'code' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="finder-code-input" className="text-xs font-bold uppercase tracking-wider text-gio-text-secondary block">
                  Código do Sorteio ou Link Direto
                </label>
                <div className="relative">
                  <input
                    id="finder-code-input"
                    type="text"
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value)}
                    placeholder="Ex: GIO-7492 ou cole o link enviado"
                    className="w-full min-h-[46px] bg-gio-bg-deep border-2 border-gio-border-strong focus:border-[#7CA0FF] rounded-xl px-4 py-3 text-sm text-gio-text-primary placeholder:text-gio-text-muted font-mono uppercase focus:outline-none transition"
                    onKeyDown={(e) => e.key === 'Enter' && handleConnectByCode()}
                  />
                </div>
                <p className="text-[11px] text-gio-text-muted">
                  O organizador do sorteio encontra o código no topo do app ou no botão de compartilhar.
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleConnectByCode()}
                disabled={loading || !inputCode.trim()}
                className="w-full min-h-[46px] py-3 bg-gio-primary hover:bg-gio-primary-hover disabled:opacity-50 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 shadow-[var(--gio-shadow-primary)] transition active:scale-98 cursor-pointer"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Conectando ao Sorteio...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Conectar e Ver Meus Bilhetes</span>
                  </>
                )}
              </button>

              {/* Quick tip */}
              <div className="p-4 bg-gio-bg-deep rounded-2xl border border-gio-border text-xs text-gio-text-secondary space-y-1.5">
                <span className="font-bold text-[#7CA0FF] block">Dica para Participantes:</span>
                <p>
                  Quando seu sorteador envia um link com <code className="text-gio-text-primary font-mono font-bold">?sorteio=GIO-XXXX</code>, o app abre automaticamente no sorteio dele sem você precisar digitar nada!
                </p>
              </div>
            </div>
          )}

          {activeTab === 'search' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    aria-label="Pesquisar sorteio por nome do sorteador ou título"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Nome do canal, streamer ou título..."
                    className="w-full min-h-[44px] bg-gio-bg-deep border border-gio-border-strong focus:border-[#7CA0FF] rounded-xl pl-9 pr-3 py-2.5 text-xs text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none transition"
                    onKeyDown={(e) => e.key === 'Enter' && handleSearchByName()}
                  />
                  <Search className="w-4 h-4 text-gio-text-muted absolute left-3 top-3.5" aria-hidden="true" />
                </div>
                <button
                  type="button"
                  onClick={handleSearchByName}
                  disabled={loading}
                  className="min-h-[44px] px-4 py-2.5 bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-xs rounded-xl transition shrink-0 cursor-pointer"
                >
                  Buscar
                </button>
              </div>

              {/* Results list */}
              <div className="space-y-2">
                {searchResults.length > 0 ? (
                  searchResults.map((r, idx) => {
                    const rec = r as unknown as Record<string, unknown>;
                    const rawSettings =
                      rec.settings && typeof rec.settings === 'object' && !Array.isArray(rec.settings)
                        ? (rec.settings as Record<string, unknown>)
                        : null;
                    const rawCodeCandidate =
                      typeof r.code === 'string' && r.code.trim()
                        ? r.code.trim()
                        : typeof rawSettings?.raffleCode === 'string' && String(rawSettings.raffleCode).trim()
                          ? String(rawSettings.raffleCode).trim()
                          : '';
                    const safeCode = extractRaffleCode(rawCodeCandidate) || `GIO-${idx + 1}`;
                    const safeOrganizer =
                      typeof r.organizerName === 'string' && r.organizerName.trim()
                        ? r.organizerName.trim()
                        : typeof rawSettings?.organizerName === 'string' && String(rawSettings.organizerName).trim()
                          ? String(rawSettings.organizerName).trim()
                          : 'Sorteador Oficial';
                    const safeTitle =
                      typeof r.title === 'string' && r.title.trim()
                        ? r.title.trim()
                        : typeof rec.raffleTitle === 'string' && String(rec.raffleTitle).trim()
                          ? String(rec.raffleTitle).trim()
                          : typeof rawSettings?.raffleTitle === 'string' && String(rawSettings.raffleTitle).trim()
                            ? String(rawSettings.raffleTitle).trim()
                            : 'Sorteio GIO DA SORTE';
                    const safeParticipantsCount = getSafeParticipantsCount(r.participants);
                    const safeRate = getSafeDisplayRate(r.settings, rec.rate);
                    const hasSanitizedCount =
                      typeof r.usedCount === 'number' && safeParticipantsCount === 0;

                    return (
                      <div
                        key={`${safeCode}-${idx}`}
                        role="button"
                        tabIndex={0}
                        aria-label={`Abrir sorteio ${safeTitle} de ${safeOrganizer}, código ${safeCode}`}
                        onClick={() => handleConnectByCode(safeCode)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleConnectByCode(safeCode);
                          }
                        }}
                        className={`p-3.5 bg-gio-bg-deep hover:bg-[#0131CD]/15 border ${
                          currentCode === safeCode ? 'border-[#7CA0FF] ring-1 ring-[#7CA0FF]' : 'border-gio-border hover:border-[#0131CD]/40'
                        } rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition group focus:outline-none focus:ring-2 focus:ring-[#7CA0FF]`}
                      >
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-gio-text-primary group-hover:text-[#93B4FF] transition">
                              {safeOrganizer}
                            </span>
                            <span className="text-[10px] font-mono font-bold bg-[#0131CD]/20 border border-[#0131CD]/35 text-[#93B4FF] px-2 py-0.5 rounded-md">
                              #{safeCode}
                            </span>
                          </div>
                          <p className="text-xs text-gio-text-secondary mt-0.5">{safeTitle}</p>
                          <span className="text-[10px] text-gio-text-muted">
                            {hasSanitizedCount
                              ? `${r.usedCount} bilhetes alocados`
                              : `${safeParticipantsCount} participantes`}{' '}
                            · Taxa: {safeRate} moedas
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-gio-text-muted group-hover:text-[#93B4FF] transition shrink-0" />
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-xs text-gio-text-muted">
                    Digite o nome de quem está realizando o sorteio para pesquisar.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-3">
              {displayHistory.length > 0 ? (
                displayHistory.map((r, idx) => {
                  const rec = r as unknown as Record<string, unknown>;
                  const rawSettings =
                    rec.settings && typeof rec.settings === 'object' && !Array.isArray(rec.settings)
                      ? (rec.settings as Record<string, unknown>)
                      : null;
                  const rawCodeCandidate =
                    typeof r.code === 'string' && r.code.trim()
                      ? r.code.trim()
                      : typeof rawSettings?.raffleCode === 'string' && String(rawSettings.raffleCode).trim()
                        ? String(rawSettings.raffleCode).trim()
                        : '';
                  const safeCode = extractRaffleCode(rawCodeCandidate) || `GIO-${idx + 1}`;
                  const safeOrganizer =
                    typeof r.organizerName === 'string' && r.organizerName.trim()
                      ? r.organizerName.trim()
                      : typeof rawSettings?.organizerName === 'string' && String(rawSettings.organizerName).trim()
                        ? String(rawSettings.organizerName).trim()
                        : 'Sorteador Oficial';
                  const safeTitle =
                    typeof r.title === 'string' && r.title.trim()
                      ? r.title.trim()
                      : typeof rec.raffleTitle === 'string' && String(rec.raffleTitle).trim()
                        ? String(rec.raffleTitle).trim()
                        : typeof rawSettings?.raffleTitle === 'string' && String(rawSettings.raffleTitle).trim()
                          ? String(rawSettings.raffleTitle).trim()
                          : 'Sorteio GIO DA SORTE';

                  return (
                    <div
                      key={`${safeCode}-${idx}`}
                      role="button"
                      tabIndex={0}
                      aria-label={`Abrir sorteio ${safeTitle} de ${safeOrganizer}, código ${safeCode}`}
                      onClick={() => handleConnectByCode(safeCode)}
                      onKeyDown={(e) => {
                        if (e.target !== e.currentTarget && (e.target as HTMLElement).closest('button')) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleConnectByCode(safeCode);
                        }
                      }}
                      className={`p-3.5 bg-gio-bg-deep hover:bg-[#0131CD]/15 border ${
                        currentCode === safeCode ? 'border-[#7CA0FF] ring-1 ring-[#7CA0FF]' : 'border-gio-border hover:border-[#0131CD]/40'
                      } rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition group focus:outline-none focus:ring-2 focus:ring-[#7CA0FF]`}
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-gio-text-primary group-hover:text-[#93B4FF] transition">
                            {safeOrganizer}
                          </span>
                          <span className="text-[10px] font-mono font-bold bg-gio-surface-elevated border border-gio-border text-gio-text-secondary px-2 py-0.5 rounded-md">
                            #{safeCode}
                          </span>
                          {currentCode === safeCode && (
                            <span className="text-[10px] bg-[#018D3E]/20 border border-[#018D3E]/40 text-[#2CE07A] px-2 py-0.5 rounded-md font-bold">
                              Ativo
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gio-text-secondary mt-0.5">{safeTitle}</p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => handleRemoveHistory(r.code || safeCode, e)}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center text-gio-text-muted hover:text-rose-300 rounded-lg hover:bg-rose-500/15 transition cursor-pointer"
                          title="Remover do histórico"
                          aria-label={`Remover sorteio ${safeCode} do histórico`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <ChevronRight className="w-4 h-4 text-gio-text-muted group-hover:text-[#93B4FF] transition" />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-xs text-gio-text-muted space-y-2">
                  <Clock className="w-8 h-8 text-gio-text-muted mx-auto" />
                  <p>Você ainda não acessou nenhum sorteio externo.</p>
                  <p className="text-[11px] text-gio-text-muted">
                    Os sorteios que você consultar ficarão salvos aqui para você voltar em 1 clique.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer with Reset to Local */}
        {isViewingExternal && onResetToLocal && (
          <div className="p-4 border-t border-gio-border bg-gio-bg-deep flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs text-gio-text-secondary">Quer voltar ao seu próprio sorteio?</span>
            <button
              type="button"
              onClick={() => {
                onResetToLocal();
                handleModalClose();
              }}
              className="min-h-[40px] px-3.5 py-1.5 bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border-strong text-gio-text-primary text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Voltar ao Meu Sorteio
            </button>
          </div>
        )}
      </div>
      </div>
    </OverlayPortal>
  );
};
