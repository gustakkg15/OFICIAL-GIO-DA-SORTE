import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Search,
  Hash,
  User,
  Sparkles,
  Trophy,
  Copy,
  CheckCircle2,
  RefreshCw,
  QrCode,
  Radio,
  Users,
  ShieldCheck,
  Edit2,
  MessageCircle,
  AlertCircle,
} from 'lucide-react';
import {
  ComputedRaffle,
  RaffleSettings,
  Winner,
  Participant,
  PublicRaffle,
  PublicRaffleLookupMatch,
} from '../types';
import { normalizeSearch } from '../utils/raffle';
import { getDynamicTicketFontClass } from '../utils/ticketSizing';
import {
  getSavedParticipantName,
  saveParticipantName,
  fetchPublicRaffle,
  publishPublicRaffle,
  lookupPublicRaffle,
} from '../utils/publicRaffle';
import { RaffleFinderModal } from './RaffleFinderModal';
import { RaffleQrCodeModal } from './RaffleQrCodeModal';

interface TicketSearchProps {
  computed: ComputedRaffle;
  settings: RaffleSettings;
  winners: Winner[];
  participants: Participant[];
  onUpdateSettings?: (patch: Partial<RaffleSettings>) => void;
  onLoadPublicRaffle?: (raffle: PublicRaffle) => void;
  currentUser?: { uid: string; displayName?: string | null; email?: string | null } | null;
  onResetToLocal?: () => void;
  isViewingExternalRaffle?: boolean;
  onOpenFinder?: () => void;
}

export const TicketSearch: React.FC<TicketSearchProps> = ({
  computed,
  settings,
  winners,
  participants,
  onLoadPublicRaffle,
  currentUser,
  onResetToLocal,
  isViewingExternalRaffle = false,
  onOpenFinder,
}) => {
  const [searchMode, setSearchMode] = useState<'name' | 'number' | 'all' | 'winners'>('name');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isFinderOpen, setIsFinderOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);

  // Participant VIP identity
  const [savedName, setSavedName] = useState<string>(() => getSavedParticipantName());
  const [editingName, setEditingName] = useState(false);
  const [tempNameInput, setTempNameInput] = useState('');

  // Sorteador publish & share status
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishFeedback, setPublishFeedback] = useState<string | null>(null);
  const [isSyncingLive, setIsSyncingLive] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [prizeThumbFailed, setPrizeThumbFailed] = useState(false);

  useEffect(() => {
    setPrizeThumbFailed(false);
  }, [settings.prizeImage]);

  // Controlled backend lookup state for external sanitized public raffles
  const [remoteLookupResults, setRemoteLookupResults] = useState<PublicRaffleLookupMatch[]>([]);
  const [remoteLookupLoading, setRemoteLookupLoading] = useState(false);
  const [remoteLookupError, setRemoteLookupError] = useState<string | null>(null);
  const [remoteLookupTruncated, setRemoteLookupTruncated] = useState(false);
  const [remoteLookupPartialMinNotMet, setRemoteLookupPartialMinNotMet] = useState(false);
  const [hasCompletedRemoteLookup, setHasCompletedRemoteLookup] = useState(false);
  const [lastSearchedQuery, setLastSearchedQuery] = useState('');

  // VIP external participant lookup
  const [vipRemoteMatch, setVipRemoteMatch] = useState<PublicRaffleLookupMatch | null>(null);
  const [vipRemoteLoading, setVipRemoteLoading] = useState(false);
  const [vipRemoteError, setVipRemoteError] = useState<string | null>(null);

  const lookupAbortRef = useRef<AbortController | null>(null);
  const vipAbortRef = useRef<AbortController | null>(null);

  const wonIds = new Set(winners.map((w) => w.participantId).filter(Boolean));
  const normQuery = normalizeSearch(query);

  const raffleCode = settings.raffleCode || 'GIO-7492';
  const organizerName = settings.organizerName || currentUser?.displayName || 'Sorteador Oficial';
  const raffleTitle = settings.raffleTitle || 'Sorteio GIO DA SORTE';

  // Close/avoid "Todos" tab when viewing external public raffle
  useEffect(() => {
    if (isViewingExternalRaffle && searchMode === 'all') {
      setSearchMode('name');
      setQuery('');
    }
    if (!isViewingExternalRaffle) {
      setRemoteLookupResults([]);
      setRemoteLookupError(null);
      setRemoteLookupTruncated(false);
      setRemoteLookupPartialMinNotMet(false);
      setHasCompletedRemoteLookup(false);
      setVipRemoteMatch(null);
      setVipRemoteError(null);
    }
  }, [isViewingExternalRaffle, searchMode]);

  const executeExternalLookup = useCallback(
    async (mode: 'name' | 'number', rawQ: string) => {
      if (!isViewingExternalRaffle) return;
      const trimmed = rawQ.trim();
      if (!trimmed) {
        setRemoteLookupResults([]);
        setRemoteLookupError(null);
        setRemoteLookupTruncated(false);
        setRemoteLookupPartialMinNotMet(false);
        setHasCompletedRemoteLookup(false);
        return;
      }

      if (mode === 'name' && normalizeSearch(trimmed).length < 2) {
        setRemoteLookupResults([]);
        setRemoteLookupError(null);
        setRemoteLookupPartialMinNotMet(false);
        setHasCompletedRemoteLookup(false);
        return;
      }

      if (mode === 'number' && !/^\d+$/.test(trimmed)) {
        setRemoteLookupResults([]);
        setRemoteLookupError('Por favor, digite um número inteiro válido.');
        setRemoteLookupPartialMinNotMet(false);
        setHasCompletedRemoteLookup(false);
        return;
      }

      lookupAbortRef.current?.abort();
      const controller = new AbortController();
      lookupAbortRef.current = controller;

      setRemoteLookupLoading(true);
      setRemoteLookupError(null);
      setLastSearchedQuery(trimmed);

      const outcome = await lookupPublicRaffle(raffleCode, mode, trimmed, controller.signal);
      if (controller.signal.aborted) return;

      setRemoteLookupLoading(false);
      if (outcome.ok) {
        setRemoteLookupResults(outcome.results);
        setRemoteLookupTruncated(outcome.truncated);
        setRemoteLookupPartialMinNotMet(Boolean(outcome.partialMinimumNotMet));
        setHasCompletedRemoteLookup(true);
      } else if (outcome.code !== 'ABORTED') {
        setRemoteLookupResults([]);
        setRemoteLookupTruncated(false);
        setRemoteLookupPartialMinNotMet(false);
        setHasCompletedRemoteLookup(false);
        setRemoteLookupError(outcome.message || 'Não foi possível consultar este bilhete agora.');
      }
    },
    [isViewingExternalRaffle, raffleCode]
  );

  // Debounced lookup while typing in external mode
  useEffect(() => {
    if (!isViewingExternalRaffle || (searchMode !== 'name' && searchMode !== 'number')) {
      return;
    }
    const trimmed = query.trim();
    if (!trimmed) {
      lookupAbortRef.current?.abort();
      setRemoteLookupLoading(false);
      setRemoteLookupResults([]);
      setRemoteLookupError(null);
      setRemoteLookupTruncated(false);
      setRemoteLookupPartialMinNotMet(false);
      setHasCompletedRemoteLookup(false);
      return;
    }
    if (searchMode === 'name' && normalizeSearch(trimmed).length < 4) {
      setRemoteLookupResults([]);
      setRemoteLookupError(null);
      setRemoteLookupTruncated(false);
      setRemoteLookupPartialMinNotMet(false);
      setHasCompletedRemoteLookup(false);
      return;
    }
    if (searchMode === 'number' && !/^\d+$/.test(trimmed)) {
      setRemoteLookupResults([]);
      setRemoteLookupError('Por favor, digite um número inteiro válido.');
      setRemoteLookupPartialMinNotMet(false);
      setHasCompletedRemoteLookup(false);
      return;
    }

    const timer = setTimeout(() => {
      executeExternalLookup(searchMode, trimmed);
    }, 450);

    return () => clearTimeout(timer);
  }, [isViewingExternalRaffle, searchMode, query, executeExternalLookup]);

  // External VIP saved participant name lookup
  useEffect(() => {
    if (!isViewingExternalRaffle) return;
    const normSaved = normalizeSearch(savedName);
    if (normSaved.length < 2) {
      setVipRemoteMatch(null);
      setVipRemoteError(null);
      return;
    }

    vipAbortRef.current?.abort();
    const controller = new AbortController();
    vipAbortRef.current = controller;
    setVipRemoteLoading(true);
    setVipRemoteError(null);

    lookupPublicRaffle(raffleCode, 'name', savedName.trim(), controller.signal).then((outcome) => {
      if (controller.signal.aborted) return;
      setVipRemoteLoading(false);
      if (outcome.ok) {
        const exact =
          outcome.results.find((m) => normalizeSearch(m.name) === normSaved && m.matchType !== 'partial') ||
          null;
        setVipRemoteMatch(exact);
      } else if (outcome.code !== 'ABORTED') {
        setVipRemoteMatch(null);
        if (outcome.status === 429) {
          setVipRemoteError(outcome.message);
        }
      }
    });

    return () => {
      controller.abort();
    };
  }, [isViewingExternalRaffle, savedName, raffleCode]);

  useEffect(() => {
    return () => {
      lookupAbortRef.current?.abort();
      vipAbortRef.current?.abort();
    };
  }, []);

  const handleOpenFinder = () => {
    if (onOpenFinder) {
      onOpenFinder();
    } else {
      setIsFinderOpen(true);
    }
  };

  // Find saved participant allocation if available (local OR sanitized external)
  const normSavedName = normalizeSearch(savedName);
  const localMyAllocation =
    !isViewingExternalRaffle && normSavedName
      ? computed.allocations.find((a) => normalizeSearch(a.participant.name) === normSavedName)
      : null;

  const myAllocationSummary = isViewingExternalRaffle
    ? vipRemoteMatch
      ? {
          name: vipRemoteMatch.name,
          coins: vipRemoteMatch.coins ?? 0,
          assignedTickets: vipRemoteMatch.assignedTickets,
          tickets: vipRemoteMatch.tickets ?? [],
          remainderCoins: vipRemoteMatch.remainderCoins ?? 0,
          winProbability: vipRemoteMatch.winProbability ?? 0,
          hasWon: vipRemoteMatch.hasWon,
        }
      : null
    : localMyAllocation
      ? {
          name: localMyAllocation.participant.name,
          coins: localMyAllocation.participant.coins,
          assignedTickets: localMyAllocation.assignedTickets,
          tickets: localMyAllocation.tickets,
          remainderCoins: localMyAllocation.remainderCoins,
          winProbability: localMyAllocation.winProbability,
          hasWon: wonIds.has(localMyAllocation.participant.id),
        }
      : null;

  // Filtered lists for organizer local workspace
  const nameResults =
    !isViewingExternalRaffle && normQuery
      ? computed.allocations.filter((a) => normalizeSearch(a.participant.name).includes(normQuery))
      : [];

  const parsedNumber = parseInt(query, 10);
  const numberResult =
    !isViewingExternalRaffle && !isNaN(parsedNumber) && searchMode === 'number'
      ? computed.allocations.find((a) => a.tickets.includes(parsedNumber))
      : null;

  const currentUrl = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
  const directLink = `${currentUrl}?sorteio=${encodeURIComponent(raffleCode)}`;

  const handleSaveName = (name: string) => {
    const clean = name.trim();
    saveParticipantName(clean);
    setSavedName(clean);
    setEditingName(false);
    setTempNameInput('');
  };

  const handleCopyUserSummary = (name: string, tickets: number[]) => {
    const text = `GIO DA SORTE - ${name}: possui ${tickets.length} bilhetes (${tickets.map((n) => `#${n}`).join(', ')})`;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(name);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleCopyMyTickets = () => {
    if (!myAllocationSummary) return;
    const text = `🎯 Meus bilhetes no GIO DA SORTE do sorteador ${organizerName}:\n👤 Participante: ${myAllocationSummary.name}\n💰 Moedas: ${myAllocationSummary.coins}\n🎟️ Bilhetes (${myAllocationSummary.assignedTickets}): ${myAllocationSummary.tickets.map((t) => `#${t}`).join(', ')}\n🍀 Chance de Vitória: ${myAllocationSummary.winProbability}%`;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId('my-tickets');
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleCopyRaffleCode = () => {
    navigator.clipboard.writeText(raffleCode).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    });
  };

  const handleCopyDirectLink = () => {
    navigator.clipboard.writeText(directLink).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    });
  };

  const handleShareWhatsApp = () => {
    const message = `🎉 Participe e consulte seus bilhetes no GIO DA SORTE!\n\n👑 Sorteador: ${organizerName}\n🏆 Sorteio: ${raffleTitle}\n🔑 Código do Sorteio: ${raffleCode}\n\n👉 Acesse o link para ver seus números da sorte:\n${directLink}`;
    navigator.clipboard.writeText(message).then(() => {
      setCopiedId('whatsapp-share');
      setPublishFeedback('Convite formatado copiado! Cole diretamente no WhatsApp, Telegram ou Discord.');
      setTimeout(() => {
        setCopiedId((prev) => (prev === 'whatsapp-share' ? null : prev));
        setPublishFeedback(null);
      }, 3000);
    });
  };

  const handlePublishToCloud = async () => {
    if (isViewingExternalRaffle) return;
    setIsPublishing(true);
    setPublishFeedback(null);
    try {
      const result = await publishPublicRaffle(
        raffleCode,
        organizerName,
        raffleTitle,
        settings,
        participants,
        winners,
        currentUser?.uid || 'organizer'
      );
      if (result.success) {
        setPublishFeedback('Sorteio publicado com sucesso na nuvem! Seus participantes já podem consultar.');
      } else {
        setPublishFeedback(`Aviso: ${result.error || 'Não foi possível publicar na nuvem.'}`);
      }
    } catch {
      setPublishFeedback('Erro ao sincronizar na nuvem.');
    } finally {
      setIsPublishing(false);
      setTimeout(() => setPublishFeedback(null), 4000);
    }
  };

  const handleSyncLive = async () => {
    if (!isViewingExternalRaffle) {
      await handlePublishToCloud();
      return;
    }

    setIsSyncingLive(true);
    try {
      const refreshed = await fetchPublicRaffle(raffleCode);
      if (refreshed && onLoadPublicRaffle) {
        onLoadPublicRaffle(refreshed);
      }
      if ((searchMode === 'name' || searchMode === 'number') && query.trim()) {
        await executeExternalLookup(searchMode, query);
      }
    } catch (err) {
      console.warn('Sync live failed:', err);
    } finally {
      setIsSyncingLive(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Standalone Fallback Finder Modal (only rendered if parent doesn't supply onOpenFinder) */}
      {!onOpenFinder && (
        <RaffleFinderModal
          isOpen={isFinderOpen}
          onClose={() => setIsFinderOpen(false)}
          currentCode={raffleCode}
          onSelectRaffle={(raffle) => {
            if (onLoadPublicRaffle) onLoadPublicRaffle(raffle);
          }}
          onResetToLocal={onResetToLocal}
          isViewingExternal={isViewingExternalRaffle}
        />
      )}

      <RaffleQrCodeModal
        isOpen={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        raffleCode={raffleCode}
        organizerName={organizerName}
        raffleTitle={raffleTitle}
      />

      {/* External Raffle Consultation Banner */}
      {isViewingExternalRaffle && (
        <div
          role="status"
          aria-live="polite"
          className="bg-amber-500/10 border border-amber-500/35 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 bg-amber-500/20 border border-amber-500/35 px-2.5 py-0.5 rounded-md">
                <Radio className="w-3 h-3 text-amber-400" />
                <span>Visualizando Sorteio Público Externo</span>
              </span>
              <span className="text-xs font-mono font-bold text-[#93B4FF] bg-gio-bg-deep border border-amber-500/35 px-2 py-0.5 rounded-md">
                #{raffleCode}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-amber-100 truncate">
              Você está consultando <b>{raffleTitle}</b> de <b>{organizerName}</b>. Seus dados particulares continuam protegidos.
            </p>
          </div>

          {onResetToLocal && (
            <button
              type="button"
              onClick={onResetToLocal}
              className="min-h-[44px] px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-[#050D20] font-bold text-xs rounded-full transition shrink-0 cursor-pointer shadow-xs active:scale-95"
            >
              Voltar ao Meu Sorteio
            </button>
          )}
        </div>
      )}

      {/* TOP BAR: Current Connected Sorteador & Raffle */}
      <div className="gio-glass-panel rounded-[22px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-gio-primary flex items-center justify-center font-display font-black text-xl text-white shadow-[var(--gio-shadow-primary)] shrink-0">
              {organizerName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7CA0FF]">
                  {isViewingExternalRaffle ? 'Sorteio Público Consultado' : 'Sorteador Verificado'}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#018D3E]/20 text-[#2CE07A] border border-[#018D3E]/40 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2CE07A]" />
                  <span>Ao Vivo</span>
                </span>
              </div>
              <h2 className="font-display font-black text-xl sm:text-2xl text-gio-text-primary flex items-center gap-2 truncate">
                <span className="truncate">{organizerName}</span>
                <ShieldCheck className="w-4 h-4 text-[#7CA0FF] shrink-0" />
              </h2>
              <p className="text-xs text-gio-text-secondary mt-0.5">
                {raffleTitle} ·{' '}
                <span className="text-[#7CA0FF] font-semibold tabular-nums">
                  {computed.usedCount} de {settings.total} bilhetes alocados
                </span>
              </p>
              {(settings.prizeName || settings.currentPrize || settings.prizeImage) && (
                <div className="flex items-center gap-2 mt-2 px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-500/35 w-fit max-w-full">
                  {settings.prizeImage && !prizeThumbFailed ? (
                    <img
                      src={settings.prizeImage}
                      alt={settings.prizeName || settings.currentPrize || 'Prêmio'}
                      referrerPolicy="no-referrer"
                      onError={() => setPrizeThumbFailed(true)}
                      className="w-5 h-5 rounded-full object-cover border border-amber-400 shrink-0"
                    />
                  ) : (
                    <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  )}
                  <span className="text-xs text-gio-text-secondary min-w-0 break-words">
                    Prêmio:{' '}
                    <b className="text-amber-300">
                      {settings.prizeName || settings.currentPrize || 'Prêmio Principal'}
                    </b>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <button
              type="button"
              onClick={handleCopyRaffleCode}
              title="Copiar código do sorteio"
              className="min-h-[42px] flex items-center gap-1.5 px-3 py-2 bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border rounded-xl text-xs font-mono font-bold text-[#93B4FF] transition active:scale-95 cursor-pointer"
            >
              <Hash className="w-3.5 h-3.5 text-[#7CA0FF]" />
              <span>#{raffleCode}</span>
              {copiedCode ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2CE07A] ml-1" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-gio-text-muted ml-1" />
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenFinder}
              className="min-h-[42px] flex items-center gap-1.5 px-3.5 py-2 bg-gio-primary hover:bg-gio-primary-hover text-white rounded-xl text-xs font-bold transition shadow-[var(--gio-shadow-primary)] active:scale-95 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Trocar Sorteio</span>
            </button>

            <button
              type="button"
              onClick={handleSyncLive}
              disabled={isSyncingLive || isPublishing}
              aria-label={
                isViewingExternalRaffle
                  ? 'Atualizar bilhetes deste sorteio externo'
                  : 'Sincronizar seu sorteio na nuvem'
              }
              title={
                isViewingExternalRaffle
                  ? 'Atualizar bilhetes deste sorteio externo'
                  : 'Sincronizar seu sorteio na nuvem'
              }
              className="min-w-[42px] min-h-[42px] flex items-center justify-center p-2 bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border text-gio-text-secondary hover:text-gio-text-primary rounded-xl text-xs transition cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${isSyncingLive || isPublishing ? 'animate-spin text-[#7CA0FF]' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* ORGANIZER TOOLKIT BANNER */}
        {!isViewingExternalRaffle && (
          <div className="pt-3 border-t border-gio-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <span className="text-gio-text-secondary">
              É o sorteador? Compartilhe este sorteio para os participantes consultarem gratuitamente:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyDirectLink}
                className="min-h-[40px] px-3 py-1.5 bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border text-gio-text-primary rounded-xl font-semibold flex items-center gap-1.5 gio-transition active:scale-[0.97] cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2CE07A]" />
                    <span className="text-[#2CE07A]">Link Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#7CA0FF]" />
                    <span>Copiar Link Direto</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsQrOpen(true)}
                className="min-h-[40px] px-3 py-1.5 bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border text-gio-text-primary rounded-xl font-semibold flex items-center gap-1.5 gio-transition active:scale-[0.97] cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-amber-400" />
                <span>Ver QR Code</span>
              </button>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="min-h-[40px] px-3 py-1.5 bg-[#018D3E]/20 hover:bg-[#018D3E]/30 border border-[#018D3E]/40 text-[#2CE07A] rounded-xl font-semibold flex items-center gap-1.5 gio-transition active:scale-[0.97] cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#2CE07A]" />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handlePublishToCloud}
                disabled={isPublishing}
                className="min-h-[40px] px-3 py-1.5 bg-[var(--gio-primary-soft)] hover:bg-gio-primary border border-[var(--gio-primary-border)] text-[#93B4FF] hover:text-white rounded-xl font-semibold flex items-center gap-1.5 gio-transition active:scale-[0.97] cursor-pointer"
              >
                {isPublishing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Sincronizar Nuvem</span>
              </button>
            </div>
          </div>
        )}

        {!isViewingExternalRaffle && publishFeedback && (
          <div className="p-2.5 bg-[var(--gio-primary-soft)] border border-[var(--gio-primary-border)] rounded-xl text-[#93B4FF] text-xs font-medium flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-[#2CE07A] shrink-0" />
            <span>{publishFeedback}</span>
          </div>
        )}
      </div>

      {/* PARTICIPANT VIP CARD ("Lembrar Meu Nome") */}
      {savedName ? (
        <div className="bg-gradient-to-br from-[#0D1A3D] via-gio-surface to-gio-surface border-2 border-[var(--gio-primary-border)] rounded-3xl p-5 sm:p-6 shadow-[var(--gio-shadow-sm)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[var(--gio-primary-soft)] border border-[var(--gio-primary-border)] flex items-center justify-center text-[#93B4FF]">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7CA0FF] block">
                  Meu Acesso Rápido de Participante
                </span>
                <h3 className="font-display font-black text-xl text-gio-text-primary flex items-center gap-2 flex-wrap">
                  <span>Olá, {savedName}!</span>
                  {myAllocationSummary && myAllocationSummary.hasWon && (
                    <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/35 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                      <Trophy className="w-3 h-3 text-amber-400" />
                      <span>Você Ganhou!</span>
                    </span>
                  )}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditingName(true)}
                className="min-h-[38px] text-xs font-semibold text-gio-text-secondary hover:text-gio-text-primary flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-gio-surface-interactive border border-gio-border transition cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Trocar Nome</span>
              </button>
            </div>
          </div>

          {editingName ? (
            <div className="flex flex-wrap gap-2 pt-2">
              <input
                type="text"
                autoFocus
                defaultValue={savedName}
                placeholder="Seu nome ou apelido..."
                className="flex-1 min-w-[180px] min-h-[42px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3 py-2 text-xs text-gio-text-primary focus:outline-none focus:border-gio-primary"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveName((e.target as HTMLInputElement).value);
                }}
                id="edit-name-input"
              />
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('edit-name-input') as HTMLInputElement;
                  if (el) handleSaveName(el.value);
                }}
                className="min-h-[42px] px-4 py-2 bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Salvar
              </button>
              <button
                type="button"
                onClick={() => setEditingName(false)}
                className="min-h-[42px] px-3 py-2 bg-gio-surface-elevated hover:bg-gio-surface-interactive text-gio-text-secondary text-xs font-semibold rounded-xl cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          ) : isViewingExternalRaffle && vipRemoteLoading ? (
            <div className="p-4 bg-gio-bg-deep rounded-2xl border border-gio-border text-xs text-gio-text-secondary flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-[#7CA0FF]" />
              <span>Consultando seus bilhetes com segurança...</span>
            </div>
          ) : isViewingExternalRaffle && vipRemoteError ? (
            <div className="p-4 bg-rose-500/10 rounded-2xl border border-rose-500/30 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{vipRemoteError}</span>
            </div>
          ) : myAllocationSummary ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                <div className="min-w-0 bg-gio-bg-deep p-3 rounded-2xl border border-gio-border">
                  <span className="text-[11px] text-gio-text-secondary block truncate">Seus Bilhetes:</span>
                  <span className="text-lg sm:text-xl font-mono font-black text-[#7CA0FF] tabular-nums block truncate">
                    {myAllocationSummary.assignedTickets.toLocaleString('pt-BR')}
                  </span>
                </div>
                <div className="min-w-0 bg-gio-bg-deep p-3 rounded-2xl border border-gio-border">
                  <span className="text-[11px] text-gio-text-secondary block truncate">Suas Moedas:</span>
                  <span className="text-lg sm:text-xl font-mono font-black text-gio-text-primary tabular-nums block truncate">
                    {myAllocationSummary.coins.toLocaleString('pt-BR')}
                  </span>
                </div>
                <div className="min-w-0 bg-gio-bg-deep p-3 rounded-2xl border border-gio-border">
                  <span className="text-[11px] text-gio-text-secondary block truncate">Chance de Ganhar:</span>
                  <span className="text-lg sm:text-xl font-mono font-black text-[#35D07F] tabular-nums block truncate">
                    {myAllocationSummary.winProbability}%
                  </span>
                </div>
                <div className="min-w-0 bg-gio-bg-deep p-3 rounded-2xl border border-gio-border">
                  <span className="text-[11px] text-gio-text-secondary block truncate">Para +1 Bilhete:</span>
                  <span className="text-xs font-semibold text-amber-300 block mt-1 break-words">
                    {myAllocationSummary.remainderCoins === 0
                      ? 'Nenhuma sobra'
                      : `Faltam ${(settings.rate - myAllocationSummary.remainderCoins).toLocaleString('pt-BR')} moedas`}
                  </span>
                </div>
              </div>

              {myAllocationSummary.tickets.length > 0 && (
                <div className="pt-2">
                  <div className="flex items-center justify-between text-xs text-gio-text-secondary mb-2">
                    <span className="font-bold text-gio-text-primary">Seus Números da Sorte Concorrendo:</span>
                    <button
                      type="button"
                      onClick={handleCopyMyTickets}
                      className="flex items-center gap-1.5 text-[#7CA0FF] hover:underline font-semibold cursor-pointer"
                    >
                      <span className="gio-icon-swap">
                        <Copy
                          className="w-3.5 h-3.5 gio-swap-item gio-icon-nav"
                          aria-hidden={copiedId === 'my-tickets'}
                        />
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-[#35D07F] gio-swap-item gio-icon-bold"
                          aria-hidden={copiedId !== 'my-tickets'}
                        />
                      </span>
                      <span className={copiedId === 'my-tickets' ? 'text-[#35D07F]' : undefined}>
                        {copiedId === 'my-tickets' ? 'Cartela Copiada!' : 'Copiar Minha Cartela'}
                      </span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {myAllocationSummary.tickets.map((num) => (
                      <span
                        key={num}
                        className="bg-gio-primary text-white font-mono font-black text-sm px-3 py-1.5 rounded-xl shadow-xs tabular-nums"
                      >
                        #{num}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 bg-gio-bg-deep rounded-2xl border border-gio-border text-xs text-gio-text-secondary">
              {normSavedName.length < 2
                ? 'Digite pelo menos 2 caracteres no seu nome para consultar automaticamente.'
                : (
                  <>
                    Não encontramos o nome <b className="text-gio-text-primary">&quot;{savedName}&quot;</b> na lista de participantes
                    deste sorteio. Você pode trocar o nome no botão acima ou procurar na busca abaixo.
                  </>
                )}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-gio-surface border border-dashed border-gio-border-strong rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-0.5">
            <h4 className="font-bold text-sm text-gio-text-primary flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#7CA0FF]" />
              <span>Participa deste sorteio?</span>
            </h4>
            <p className="text-xs text-gio-text-secondary">
              Digite seu nome para salvar seu acesso rápido e ver seus bilhetes destacados em 1 toque neste aparelho.
            </p>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
            <input
              type="text"
              value={tempNameInput}
              onChange={(e) => setTempNameInput(e.target.value)}
              placeholder="Digite seu nome..."
              className="flex-1 min-w-0 min-h-[44px] bg-gio-bg-deep border border-gio-border hover:border-gio-border-strong rounded-xl px-3 py-2 text-xs text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-gio-primary"
              onKeyDown={(e) => e.key === 'Enter' && tempNameInput.trim() && handleSaveName(tempNameInput)}
            />
            <button
              type="button"
              disabled={!tempNameInput.trim()}
              onClick={() => handleSaveName(tempNameInput)}
              className="min-h-[44px] px-4 py-2 bg-gio-primary hover:bg-gio-primary-hover disabled:opacity-50 text-white font-bold text-xs rounded-xl transition shrink-0 cursor-pointer"
            >
              Salvar
            </button>
          </div>
        </div>
      )}

      {/* SEARCH SECTION */}
      <div className="gio-glass-panel rounded-[22px] p-5 sm:p-6 space-y-5">
        <div className="text-center space-y-1">
          <h3 className="font-display font-black text-2xl text-gio-text-primary">Consultar Bilhetes da Sorte</h3>
          <p className="text-xs sm:text-sm text-gio-text-secondary">
            {isViewingExternalRaffle
              ? 'Consulte seus bilhetes pelo nome, confira um número específico ou veja os ganhadores.'
              : 'Encontre participantes pelo nome, confira números de bilhetes sorteados ou veja a lista completa.'}
          </p>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex items-center justify-center">
          <div className="inline-flex p-1 bg-gio-bg-deep border border-gio-border rounded-2xl flex-wrap justify-center gap-1">
            <button
              type="button"
              onClick={() => {
                setSearchMode('name');
                setQuery('');
              }}
              className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold gio-transition cursor-pointer ${
                searchMode === 'name'
                  ? 'gio-gradient-primary text-white shadow-[var(--gio-shadow-primary)] font-bold'
                  : 'text-gio-text-secondary hover:text-gio-text-primary'
              }`}
            >
              <User className={`w-4 h-4 ${searchMode === 'name' ? 'gio-icon-nav-active' : 'gio-icon-nav'}`} />
              <span>Por Nome</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSearchMode('number');
                setQuery('');
              }}
              className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold gio-transition cursor-pointer ${
                searchMode === 'number'
                  ? 'gio-gradient-primary text-white shadow-[var(--gio-shadow-primary)] font-bold'
                  : 'text-gio-text-secondary hover:text-gio-text-primary'
              }`}
            >
              <Hash className={`w-4 h-4 ${searchMode === 'number' ? 'gio-icon-nav-active' : 'gio-icon-nav'}`} />
              <span>Por Número</span>
            </button>

            {!isViewingExternalRaffle && (
              <button
                type="button"
                onClick={() => {
                  setSearchMode('all');
                  setQuery('');
                }}
                className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold gio-transition cursor-pointer ${
                  searchMode === 'all'
                    ? 'gio-gradient-primary text-white shadow-[var(--gio-shadow-primary)] font-bold'
                    : 'text-gio-text-secondary hover:text-gio-text-primary'
                }`}
              >
                <Users className={`w-4 h-4 ${searchMode === 'all' ? 'gio-icon-nav-active' : 'gio-icon-nav'}`} />
                <span>Todos ({computed.allocations.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setSearchMode('winners');
                setQuery('');
              }}
              className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold gio-transition cursor-pointer ${
                searchMode === 'winners'
                  ? 'gio-gradient-primary text-white shadow-[var(--gio-shadow-primary)] font-bold'
                  : 'text-gio-text-secondary hover:text-gio-text-primary'
              }`}
            >
              <Trophy className={`w-4 h-4 ${searchMode === 'winners' ? 'text-amber-300 gio-icon-nav-active' : 'text-amber-400 gio-icon-nav'}`} />
              <span>Ganhadores ({winners.length})</span>
            </button>
          </div>
        </div>

        {/* Input box for Name / Number */}
        {(searchMode === 'name' || searchMode === 'number') && (
          <div className="relative max-w-xl mx-auto flex gap-2">
            <div className="relative flex-1">
              <input
                type={searchMode === 'number' ? 'number' : 'text'}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && isViewingExternalRaffle) {
                    executeExternalLookup(searchMode, query);
                  }
                }}
                placeholder={
                  searchMode === 'name'
                    ? 'Digite seu nome ou apelido (ex: Ana, Carlos...)'
                    : `Digite o número do bilhete (${settings.start} a ${settings.start + settings.total - 1})...`
                }
                className="w-full min-h-[48px] bg-gio-bg-deep border-2 border-gio-border hover:border-gio-border-strong focus:border-gio-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]/60 rounded-2xl pl-11 pr-4 py-3 text-base text-gio-text-primary placeholder:text-gio-text-muted gio-transition"
              />
              <div className="absolute left-3.5 top-3.5 text-[#7CA0FF] pointer-events-none">
                {searchMode === 'name' ? <Search className="w-5 h-5" /> : <Hash className="w-5 h-5" />}
              </div>
            </div>
            {isViewingExternalRaffle && (
              <button
                type="button"
                onClick={() => executeExternalLookup(searchMode, query)}
                disabled={remoteLookupLoading || !query.trim()}
                className="min-h-[48px] px-4 py-2.5 bg-gio-primary hover:bg-gio-primary-hover disabled:opacity-50 text-white font-bold text-xs sm:text-sm rounded-2xl transition shrink-0 cursor-pointer"
              >
                {remoteLookupLoading ? 'Buscando...' : 'Consultar'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* RESULTS SECTION */}
      <div className="space-y-4">
        {searchMode === 'name' && isViewingExternalRaffle && (
          <>
            {!query.trim() ? (
              <div className="bg-gio-surface border border-dashed border-gio-border-strong rounded-3xl p-8 text-center space-y-2">
                <Sparkles className="w-8 h-8 text-[#7CA0FF]/60 mx-auto" />
                <p className="text-sm font-semibold text-gio-text-primary">Digite seu nome acima para ver seus bilhetes</p>
                <p className="text-xs text-gio-text-muted">
                  Consulta individual protegida: digite pelo menos 4 caracteres para busca parcial automática (ou use Enter/Consultar para nomes exatos com 2-3 letras).
                </p>
              </div>
            ) : normQuery.length < 2 ? (
              <div className="bg-gio-surface border border-gio-border rounded-3xl p-6 text-center text-xs text-gio-text-secondary">
                Digite pelo menos 2 caracteres para busca exata ou 4 caracteres para busca parcial automática.
              </div>
            ) : remoteLookupLoading ? (
              <div className="bg-gio-surface border border-gio-border rounded-3xl p-8 text-center space-y-2">
                <RefreshCw className="w-6 h-6 text-[#7CA0FF] animate-spin mx-auto" />
                <p className="text-xs text-gio-text-secondary">Consultando bilhetes no servidor...</p>
              </div>
            ) : remoteLookupError ? (
              <div className="bg-rose-500/10 border border-rose-500/35 rounded-3xl p-6 text-center space-y-2">
                <AlertCircle className="w-6 h-6 text-rose-400 mx-auto" />
                <p className="text-sm font-bold text-rose-200">{remoteLookupError}</p>
              </div>
            ) : normQuery.length < 4 && !hasCompletedRemoteLookup ? (
              <div className="bg-gio-surface border border-gio-border rounded-3xl p-6 text-center text-xs text-gio-text-secondary">
                Pressione <b>Enter</b> ou clique em <b>Consultar</b> para buscar exatamente &quot;{query.trim()}&quot;, ou digite pelo menos 4 caracteres para busca parcial automática.
              </div>
            ) : hasCompletedRemoteLookup && remoteLookupResults.length === 0 ? (
              <div className="bg-gio-surface border border-gio-border rounded-3xl p-8 text-center space-y-2">
                <p className="text-sm font-bold text-gio-text-primary">Nenhum participante encontrado</p>
                <p className="text-xs text-gio-text-secondary">
                  {remoteLookupPartialMinNotMet
                    ? `Nenhuma correspondência exata encontrada para "${lastSearchedQuery || query}". Digite pelo menos 4 caracteres para habilitar busca parcial por trecho do nome.`
                    : `Não encontramos ninguém cadastrado com "${lastSearchedQuery || query}" no sorteio de ${organizerName}.`}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {remoteLookupResults.length > 0 && (
                  <div className="text-xs font-semibold text-gio-text-secondary px-1 flex items-center justify-between flex-wrap gap-2">
                    <span>Encontrado(s) {remoteLookupResults.length} participante(s):</span>
                    {remoteLookupTruncated && (
                      <span className="text-[11px] text-amber-300">
                        Exibindo até 3 resultados mais próximos. Digite o nome completo para refinar.
                      </span>
                    )}
                  </div>
                )}

                {remoteLookupResults.map((match, idx) => {
                  const isPartial = match.matchType === 'partial';
                  const matchTickets = match.tickets ?? [];
                  const matchCoins = match.coins ?? 0;
                  const matchRemainder = match.remainderCoins ?? 0;
                  const matchProbability = match.winProbability ?? 0;

                  return (
                    <div
                      key={`${match.name}-${idx}`}
                      className="bg-gio-surface border border-gio-border hover:border-[var(--gio-primary-border)] rounded-3xl p-5 shadow-xs space-y-3 transition"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-display font-black text-xl text-gio-text-primary break-words max-w-full">{match.name}</h3>
                            {match.hasWon && (
                              <span className="flex items-center gap-1 text-[11px] font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/35">
                                <Trophy className="w-3 h-3 text-amber-400" />
                                <span>Ganhador</span>
                              </span>
                            )}
                          </div>
                          {isPartial ? (
                            <p className="text-xs text-gio-text-secondary mt-1">
                              Correspondência parcial protegida — selecione abaixo para consultar os bilhetes completos.
                            </p>
                          ) : (
                            <p className="text-xs text-gio-text-secondary mt-1">
                              Saldo: <b className="text-[#7CA0FF] font-semibold">{matchCoins} moedas</b>
                              {match.assignedTickets === 0 ? (
                                <span> · Faltam {settings.rate - matchRemainder} moedas para o 1º bilhete</span>
                              ) : (
                                <span> · {matchProbability}% de chance no sorteio atual</span>
                              )}
                            </p>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-display font-black text-2xl text-[#7CA0FF] tabular-nums">
                            {match.assignedTickets}
                          </div>
                          <div className="text-[11px] font-semibold text-gio-text-muted uppercase tracking-wider">
                            {match.assignedTickets === 1 ? 'Bilhete' : 'Bilhetes'}
                          </div>
                        </div>
                      </div>

                      {isPartial ? (
                        <div className="pt-2 border-t border-gio-border flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setQuery(match.name);
                              executeExternalLookup('name', match.name);
                            }}
                            className="min-h-[38px] px-3.5 py-1.5 bg-[var(--gio-primary-soft)] hover:bg-gio-primary border border-[var(--gio-primary-border)] text-[#93B4FF] hover:text-white rounded-xl text-xs font-bold transition cursor-pointer"
                          >
                            Ver bilhetes completos
                          </button>
                        </div>
                      ) : matchTickets.length > 0 ? (
                        <div className="pt-3 border-t border-gio-border">
                          <div className="flex items-center justify-between text-xs text-gio-text-secondary mb-2">
                            <span className="font-semibold text-gio-text-primary">Números Concorrendo:</span>
                            <button
                              type="button"
                              onClick={() => handleCopyUserSummary(match.name, matchTickets)}
                              className="flex items-center gap-1.5 text-gio-text-secondary hover:text-[#7CA0FF] font-medium gio-transition cursor-pointer"
                            >
                              <span className="gio-icon-swap">
                                <Copy
                                  className="w-3.5 h-3.5 gio-swap-item gio-icon-nav"
                                  aria-hidden={copiedId === match.name}
                                />
                                <CheckCircle2
                                  className="w-3.5 h-3.5 text-[#35D07F] gio-swap-item gio-icon-bold"
                                  aria-hidden={copiedId !== match.name}
                                />
                              </span>
                              <span className={copiedId === match.name ? 'text-[#35D07F]' : undefined}>
                                {copiedId === match.name ? 'Copiado' : 'Copiar bilhetes'}
                              </span>
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {matchTickets.map((num) => (
                              <span
                                key={num}
                                className="bg-gio-primary text-white font-mono font-extrabold text-sm px-2.5 py-1 rounded-lg tabular-nums shadow-xs"
                              >
                                #{num}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="pt-2 border-t border-gio-border text-xs text-gio-text-secondary bg-gio-bg-deep p-2.5 rounded-xl">
                          Esta pessoa precisa de pelo menos <b className="text-gio-text-primary">{settings.rate} moedas</b> para receber seu primeiro bilhete.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {searchMode === 'name' && !isViewingExternalRaffle && (
          <>
            {!query.trim() ? (
              <div className="bg-gio-surface border border-dashed border-gio-border-strong rounded-3xl p-8 text-center space-y-2">
                <Sparkles className="w-8 h-8 text-[#7CA0FF]/60 mx-auto" />
                <p className="text-sm font-semibold text-gio-text-primary">Digite seu nome acima para ver seus bilhetes</p>
                <p className="text-xs text-gio-text-muted">
                  A busca aceita apelidos, primeiro nome ou sobrenome sem se preocupar com maiúsculas ou acentos.
                </p>
              </div>
            ) : nameResults.length === 0 ? (
              <div className="bg-gio-surface border border-gio-border rounded-3xl p-8 text-center space-y-2">
                <p className="text-sm font-bold text-gio-text-primary">Nenhum participante encontrado</p>
                <p className="text-xs text-gio-text-secondary">
                  Não encontramos ninguém cadastrado com &quot;{query}&quot; no sorteio de {organizerName}.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-gio-text-secondary px-1">
                  Encontrado(s) {nameResults.length} participante(s):
                </div>

                {nameResults.map((alloc) => {
                  const p = alloc.participant;
                  const hasWon = wonIds.has(p.id);

                  return (
                    <div
                      key={p.id}
                      className="bg-gio-surface border border-gio-border hover:border-[var(--gio-primary-border)] rounded-3xl p-5 shadow-xs space-y-3 transition"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-display font-black text-xl text-gio-text-primary break-words max-w-full">{p.name}</h3>
                            {hasWon && (
                              <span className="flex items-center gap-1 text-[11px] font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/35">
                                <Trophy className="w-3 h-3 text-amber-400" />
                                <span>Ganhador</span>
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gio-text-secondary mt-1">
                            Saldo: <b className="text-[#7CA0FF] font-semibold">{p.coins} moedas</b>
                            {alloc.assignedTickets === 0 ? (
                              <span> · Faltam {settings.rate - alloc.remainderCoins} moedas para o 1º bilhete</span>
                            ) : (
                              <span> · {alloc.winProbability}% de chance no sorteio atual</span>
                            )}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-display font-black text-2xl text-[#7CA0FF] tabular-nums">
                            {alloc.assignedTickets}
                          </div>
                          <div className="text-[11px] font-semibold text-gio-text-muted uppercase tracking-wider">
                            {alloc.assignedTickets === 1 ? 'Bilhete' : 'Bilhetes'}
                          </div>
                        </div>
                      </div>

                      {alloc.tickets.length > 0 ? (
                        <div className="pt-3 border-t border-gio-border">
                          <div className="flex items-center justify-between text-xs text-gio-text-secondary mb-2">
                            <span className="font-semibold text-gio-text-primary">Números Concorrendo:</span>
                            <button
                              type="button"
                              onClick={() => handleCopyUserSummary(p.name, alloc.tickets)}
                              className="flex items-center gap-1.5 text-gio-text-secondary hover:text-[#7CA0FF] font-medium gio-transition cursor-pointer"
                            >
                              <span className="gio-icon-swap">
                                <Copy
                                  className="w-3.5 h-3.5 gio-swap-item gio-icon-nav"
                                  aria-hidden={copiedId === p.name}
                                />
                                <CheckCircle2
                                  className="w-3.5 h-3.5 text-[#35D07F] gio-swap-item gio-icon-bold"
                                  aria-hidden={copiedId !== p.name}
                                />
                              </span>
                              <span className={copiedId === p.name ? 'text-[#35D07F]' : undefined}>
                                {copiedId === p.name ? 'Copiado' : 'Copiar bilhetes'}
                              </span>
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {alloc.tickets.map((num) => (
                              <span
                                key={num}
                                className="bg-gio-primary text-white font-mono font-extrabold text-sm px-2.5 py-1 rounded-lg tabular-nums shadow-xs"
                              >
                                #{num}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="pt-2 border-t border-gio-border text-xs text-gio-text-secondary bg-gio-bg-deep p-2.5 rounded-xl">
                          Esta pessoa precisa de pelo menos <b className="text-gio-text-primary">{settings.rate} moedas</b> para receber seu primeiro bilhete.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {searchMode === 'number' && isViewingExternalRaffle && (
          <>
            {!query.trim() ? (
              <div className="bg-gio-surface border border-dashed border-gio-border-strong rounded-3xl p-8 text-center space-y-2">
                <Hash className="w-8 h-8 text-[#7CA0FF]/60 mx-auto" />
                <p className="text-sm font-semibold text-gio-text-primary">Digite um número de bilhete acima</p>
                <p className="text-xs text-gio-text-muted">
                  Ideal para confirmar imediatamente o titular de um bilhete sorteado com segurança.
                </p>
              </div>
            ) : remoteLookupLoading ? (
              <div className="bg-gio-surface border border-gio-border rounded-3xl p-8 text-center space-y-2">
                <RefreshCw className="w-6 h-6 text-[#7CA0FF] animate-spin mx-auto" />
                <p className="text-xs text-gio-text-secondary">Consultando número no servidor...</p>
              </div>
            ) : remoteLookupError ? (
              <div className="bg-rose-500/10 border border-rose-500/35 rounded-3xl p-6 text-center space-y-2">
                <AlertCircle className="w-6 h-6 text-rose-400 mx-auto" />
                <p className="text-sm font-bold text-rose-200">{remoteLookupError}</p>
              </div>
            ) : remoteLookupResults[0] ? (
              <div className="bg-gio-surface border-2 border-gio-primary rounded-3xl p-6 shadow-[var(--gio-shadow-md)] space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`min-w-[3.5rem] h-14 px-3 rounded-2xl bg-gio-primary text-white font-mono font-black tabular-nums flex items-center justify-center shrink-0 whitespace-nowrap shadow-[var(--gio-shadow-primary)] ${getDynamicTicketFontClass(
                        parsedNumber,
                        'search-badge',
                        true
                      )}`}
                    >
                      #{parsedNumber.toLocaleString('pt-BR')}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs text-[#7CA0FF] font-bold uppercase tracking-wider block">
                        Dono do Bilhete Encontrado
                      </span>
                      <h3 className="font-display font-black text-xl sm:text-2xl text-gio-text-primary break-words">
                        {remoteLookupResults[0].name}
                      </h3>
                    </div>
                  </div>

                  {remoteLookupResults[0].hasWon && (
                    <span className="bg-amber-500/20 text-amber-300 border border-amber-500/35 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Já Premiado</span>
                    </span>
                  )}
                </div>

                <div className="pt-3 border-t border-gio-border grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-gio-bg-deep p-3 rounded-2xl border border-gio-border">
                    <span className="text-gio-text-secondary block">Total de moedas:</span>
                    <span className="text-base font-bold text-gio-text-primary tabular-nums">
                      {remoteLookupResults[0].coins ?? 0}
                    </span>
                  </div>
                  <div className="bg-gio-bg-deep p-3 rounded-2xl border border-gio-border">
                    <span className="text-gio-text-secondary block">Total de bilhetes:</span>
                    <span className="text-base font-bold text-[#7CA0FF] tabular-nums">
                      {remoteLookupResults[0].assignedTickets} bilhetes
                    </span>
                  </div>
                  <div className="bg-gio-bg-deep p-3 rounded-2xl border border-gio-border col-span-2 sm:col-span-1">
                    <span className="text-gio-text-secondary block">Chance de vitória:</span>
                    <span className="text-base font-bold text-[#35D07F] tabular-nums">
                      {remoteLookupResults[0].winProbability ?? 0}%
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <span className="text-xs font-semibold text-gio-text-secondary block mb-2">
                    Todos os bilhetes de {remoteLookupResults[0].name}:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(remoteLookupResults[0].tickets ?? []).map((num) => (
                      <span
                        key={num}
                        className={`font-mono font-bold text-xs px-2.5 py-1 rounded-lg ${
                          num === parsedNumber
                            ? 'bg-gio-primary text-white ring-2 ring-[#7CA0FF]'
                            : 'bg-gio-surface-elevated text-gio-text-primary border border-gio-border'
                        }`}
                      >
                        #{num}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : hasCompletedRemoteLookup ? (
              <div className="bg-gio-surface border border-gio-border rounded-3xl p-8 text-center space-y-2">
                <p className="text-sm font-bold text-gio-text-primary">
                  Bilhete #{lastSearchedQuery || parsedNumber} não foi distribuído
                </p>
                <p className="text-xs text-gio-text-muted">
                  Esse número ainda não pertence a ninguém ou está fora da faixa configurada do sorteio de {organizerName}.
                </p>
              </div>
            ) : null}
          </>
        )}

        {searchMode === 'number' && !isViewingExternalRaffle && (
          <>
            {!query.trim() ? (
              <div className="bg-gio-surface border border-dashed border-gio-border-strong rounded-3xl p-8 text-center space-y-2">
                <Hash className="w-8 h-8 text-[#7CA0FF]/60 mx-auto" />
                <p className="text-sm font-semibold text-gio-text-primary">Digite um número de bilhete acima</p>
                <p className="text-xs text-gio-text-muted">
                  Ideal para quando um número for sorteado e você quiser confirmar imediatamente o participante.
                </p>
              </div>
            ) : isNaN(parsedNumber) ? (
              <div className="bg-gio-surface border border-gio-border rounded-3xl p-6 text-center text-xs text-gio-text-secondary">
                Por favor, digite um número inteiro válido.
              </div>
            ) : numberResult ? (
              <div className="bg-gio-surface border-2 border-gio-primary rounded-3xl p-6 shadow-[var(--gio-shadow-md)] space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`min-w-[3.5rem] h-14 px-3 rounded-2xl bg-gio-primary text-white font-mono font-black tabular-nums flex items-center justify-center shrink-0 whitespace-nowrap shadow-[var(--gio-shadow-primary)] ${getDynamicTicketFontClass(
                        parsedNumber,
                        'search-badge',
                        true
                      )}`}
                    >
                      #{parsedNumber.toLocaleString('pt-BR')}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs text-[#7CA0FF] font-bold uppercase tracking-wider block">
                        Dono do Bilhete Encontrado
                      </span>
                      <h3 className="font-display font-black text-xl sm:text-2xl text-gio-text-primary break-words">
                        {numberResult.participant.name}
                      </h3>
                    </div>
                  </div>

                  {wonIds.has(numberResult.participant.id) && (
                    <span className="bg-amber-500/20 text-amber-300 border border-amber-500/35 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5 text-amber-400" />
                      <span>Já Premiado</span>
                    </span>
                  )}
                </div>

                <div className="pt-3 border-t border-gio-border grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-gio-bg-deep p-3 rounded-2xl border border-gio-border">
                    <span className="text-gio-text-secondary block">Total de moedas:</span>
                    <span className="text-base font-bold text-gio-text-primary tabular-nums">
                      {numberResult.participant.coins}
                    </span>
                  </div>
                  <div className="bg-gio-bg-deep p-3 rounded-2xl border border-gio-border">
                    <span className="text-gio-text-secondary block">Total de bilhetes:</span>
                    <span className="text-base font-bold text-[#7CA0FF] tabular-nums">
                      {numberResult.assignedTickets} bilhetes
                    </span>
                  </div>
                  <div className="bg-gio-bg-deep p-3 rounded-2xl border border-gio-border col-span-2 sm:col-span-1">
                    <span className="text-gio-text-secondary block">Chance de vitória:</span>
                    <span className="text-base font-bold text-[#35D07F] tabular-nums">
                      {numberResult.winProbability}%
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <span className="text-xs font-semibold text-gio-text-secondary block mb-2">
                    Todos os bilhetes de {numberResult.participant.name}:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {numberResult.tickets.map((num) => (
                      <span
                        key={num}
                        className={`font-mono font-bold text-xs px-2.5 py-1 rounded-lg ${
                          num === parsedNumber
                            ? 'bg-gio-primary text-white ring-2 ring-[#7CA0FF]'
                            : 'bg-gio-surface-elevated text-gio-text-primary border border-gio-border'
                        }`}
                      >
                        #{num}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-gio-surface border border-gio-border rounded-3xl p-8 text-center space-y-2">
                <p className="text-sm font-bold text-gio-text-primary">Bilhete #{parsedNumber} não foi distribuído</p>
                <p className="text-xs text-gio-text-muted">
                  Esse número ainda não pertence a ninguém ou está fora da faixa configurada do sorteio de {organizerName}.
                </p>
              </div>
            )}
          </>
        )}

        {searchMode === 'all' && !isViewingExternalRaffle && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-gio-text-secondary px-1">
              Todos os {computed.allocations.length} participantes deste sorteio:
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {computed.allocations.map((alloc) => (
                <div
                  key={alloc.participant.id}
                  className="bg-gio-surface border border-gio-border rounded-2xl p-4 flex items-center justify-between gap-3 hover:border-gio-border-strong transition shadow-2xs"
                >
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-gio-text-primary truncate">{alloc.participant.name}</h4>
                    <span className="text-xs text-gio-text-secondary">
                      {alloc.participant.coins} moedas · {alloc.winProbability}% chance
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono font-black text-base text-[#7CA0FF] tabular-nums">
                      {alloc.assignedTickets}
                    </span>
                    <span className="block text-[10px] text-gio-text-muted uppercase">bilhetes</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {searchMode === 'winners' && (
          <div className="space-y-3">
            {winners.length > 0 ? (
              winners.map((w, index) => (
                <div
                  key={w.id}
                  className="bg-gradient-to-r from-amber-500/15 via-gio-surface to-gio-surface border border-amber-500/35 rounded-3xl p-5 flex items-center justify-between gap-4 shadow-xs"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/35 flex items-center justify-center text-amber-300 font-mono font-black text-lg shrink-0">
                      #{index + 1}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 block truncate">
                        {w.prize}
                      </span>
                      <h4 className="font-display font-black text-lg text-gio-text-primary truncate">{w.name}</h4>
                      <span className="text-xs text-gio-text-secondary">
                        Bilhete sorteado: <b className="text-gio-text-primary font-mono">#{w.number}</b>
                      </span>
                    </div>
                  </div>
                  <Trophy className="w-6 h-6 text-amber-400 shrink-0" />
                </div>
              ))
            ) : (
              <div className="bg-gio-surface border border-dashed border-gio-border-strong rounded-3xl p-8 text-center space-y-2">
                <Trophy className="w-8 h-8 text-amber-400/70 mx-auto" />
                <p className="text-sm font-bold text-gio-text-primary">Nenhum ganhador sorteado ainda</p>
                <p className="text-xs text-gio-text-muted">
                  Os vencedores aparecerão aqui assim que o sorteador realizar a rodada!
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
