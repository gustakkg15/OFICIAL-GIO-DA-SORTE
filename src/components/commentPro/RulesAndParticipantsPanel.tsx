import React, { useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  Search,
  UserX,
  UserCheck,
  MessageSquareOff,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Heart,
  Pencil,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import { Button, Card } from '../ui';
import { normalizeHandle } from '../../utils/commentRaffle/manualImportParser';
import type {
  CommentRaffleRules,
  EvaluatedComment,
  ParticipantSummary,
} from '../../utils/commentRaffle/types';

export interface RulesAndParticipantsPanelProps {
  rules: CommentRaffleRules;
  onUpdateRules: (patch: Partial<CommentRaffleRules>) => void;
  evaluatedComments: EvaluatedComment[];
  participants: ParticipantSummary[];
  eligibleEntriesCount: number;
  eligibleParticipantsCount: number;
  dataOriginLabel: string;
  onToggleExcludeComment: (commentId: string) => void;
  onToggleExcludeParticipant: (participantKey: string) => void;
  onEditComment: (
    commentId: string,
    patch: {
      handle: string;
      participantKey: string;
      displayName: string;
      text: string;
      likesCount?: number;
    }
  ) => void;
  onDeleteComment: (commentId: string) => void;
}

type ReviewView = 'comments' | 'participants';
type FilterMode = 'all' | 'valid' | 'invalid';

export const RulesAndParticipantsPanel: React.FC<RulesAndParticipantsPanelProps> = ({
  rules,
  onUpdateRules,
  evaluatedComments,
  participants,
  eligibleEntriesCount,
  eligibleParticipantsCount,
  dataOriginLabel,
  onToggleExcludeComment,
  onToggleExcludeParticipant,
  onEditComment,
  onDeleteComment,
}) => {
  const [view, setView] = useState<ReviewView>('comments');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Inline editing state for confirmed comments
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editHandle, setEditHandle] = useState('');
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editText, setEditText] = useState('');
  const [editLikes, setEditLikes] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredComments = useMemo(() => {
    return evaluatedComments.filter((c) => {
      if (filter === 'valid' && !c.eligible) return false;
      if (filter === 'invalid' && c.eligible) return false;
      if (!normalizedQuery) return true;
      return (
        c.handle.toLowerCase().includes(normalizedQuery) ||
        c.displayName.toLowerCase().includes(normalizedQuery) ||
        c.text.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [evaluatedComments, filter, normalizedQuery]);

  const filteredParticipants = useMemo(() => {
    return participants.filter((p) => {
      if (filter === 'valid' && p.entriesCount === 0) return false;
      if (filter === 'invalid' && p.entriesCount > 0) return false;
      if (!normalizedQuery) return true;
      return (
        p.handle.toLowerCase().includes(normalizedQuery) ||
        p.displayName.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [participants, filter, normalizedQuery]);

  const maxWinnersAllowed = Math.max(
    1,
    Math.min(50, rules.allowRepeatWinners ? eligibleEntriesCount : eligibleParticipantsCount)
  );

  const hasManualExclusions =
    rules.excludedCommentIds.length > 0 || rules.excludedParticipantKeys.length > 0;

  const startEdit = (cmt: EvaluatedComment) => {
    setEditingId(cmt.id);
    setEditHandle(cmt.handle);
    setEditDisplayName(cmt.displayName);
    setEditText(cmt.text);
    setEditLikes(typeof cmt.likesCount === 'number' ? String(cmt.likesCount) : '');
  };

  const saveEdit = (commentId: string) => {
    const { handle, participantKey } = normalizeHandle(editHandle);
    if (!handle || !participantKey) return;
    const parsedLikes =
      editLikes.trim() !== '' && /^\d+$/.test(editLikes.trim())
        ? Number.parseInt(editLikes.trim(), 10)
        : undefined;

    onEditComment(commentId, {
      handle,
      participantKey,
      displayName: editDisplayName.trim() || handle.replace(/^@/, ''),
      text: editText.trim().slice(0, 600),
      likesCount: parsedLikes,
    });
    setEditingId(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start min-w-0">
      {/* Stage 3: Interactive Participants & Comments Review (with inline edit & removal) */}
      <Card padding="md" className="lg:col-span-7 space-y-4 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <h3 className="font-display font-bold text-base sm:text-lg text-white">
              Lista de participantes e comentários
            </h3>
            <p className="text-[11px] text-gio-text-muted">
              Edite, remova ou desqualifique itens antes do sorteio · {dataOriginLabel}
            </p>
          </div>

          {/* Comments vs Participants Switch */}
          <div className="inline-flex items-center p-1 rounded-xl bg-[#050D20]/90 border border-white/10 self-start shrink-0">
            <button
              type="button"
              onClick={() => setView('comments')}
              className={[
                'min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold gio-transition cursor-pointer whitespace-nowrap',
                view === 'comments'
                  ? 'bg-[#0131CD] text-white'
                  : 'text-gio-text-secondary hover:text-white',
              ].join(' ')}
            >
              Comentários ({evaluatedComments.length})
            </button>
            <button
              type="button"
              onClick={() => setView('participants')}
              className={[
                'min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold gio-transition cursor-pointer whitespace-nowrap',
                view === 'participants'
                  ? 'bg-[#0131CD] text-white'
                  : 'text-gio-text-secondary hover:text-white',
              ].join(' ')}
            >
              Participantes ({participants.length})
            </button>
          </div>
        </div>

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-gio-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por @usuário, nome ou texto..."
              aria-label="Buscar comentários ou participantes"
              className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl bg-[#050D20]/90 border border-[#3875E0]/35 focus:border-[#00D2FF] focus:outline-none text-xs sm:text-sm text-white placeholder:text-gio-text-muted"
            />
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-[#050D20]/90 border border-white/10 shrink-0 self-start">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'valid', label: 'Válidos' },
                { id: 'invalid', label: 'Descartados' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={[
                  'min-h-[34px] px-3 rounded-lg text-xs font-semibold gio-transition cursor-pointer whitespace-nowrap',
                  filter === f.id
                    ? 'bg-[#172B52] text-white'
                    : 'text-gio-text-secondary hover:text-white',
                ].join(' ')}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Comments List */}
        {view === 'comments' && (
          <div className="max-h-[440px] overflow-y-auto space-y-2 pr-1">
            {filteredComments.length === 0 ? (
              <p className="text-xs text-gio-text-muted py-6 text-center">
                Nenhum comentário corresponde aos filtros atuais.
              </p>
            ) : (
              filteredComments.slice(0, 150).map((cmt) => {
                const isEditing = editingId === cmt.id;
                const isCommentExcluded = rules.excludedCommentIds.includes(cmt.id);
                const isPersonExcluded = rules.excludedParticipantKeys.includes(cmt.participantKey);
                const initial = (cmt.displayName || cmt.handle.replace(/^@/, '') || '?')
                  .charAt(0)
                  .toUpperCase();

                return (
                  <div
                    key={cmt.id}
                    className={[
                      'p-3 rounded-2xl border gio-transition',
                      cmt.eligible
                        ? 'bg-[#050D20]/80 border-white/10'
                        : 'bg-[#050D20]/45 border-white/5 opacity-80',
                    ].join(' ')}
                  >
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={editHandle}
                            onChange={(e) => setEditHandle(e.target.value)}
                            placeholder="@usuario"
                            aria-label="Editar @usuário"
                            className="min-h-[40px] px-3 rounded-xl bg-[#0B1730] border border-[#3875E0]/50 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={editDisplayName}
                            onChange={(e) => setEditDisplayName(e.target.value)}
                            placeholder="Nome de exibição"
                            aria-label="Editar nome"
                            className="min-h-[40px] px-3 rounded-xl bg-[#0B1730] border border-[#3875E0]/50 text-xs text-white"
                          />
                          <input
                            type="number"
                            min={0}
                            value={editLikes}
                            onChange={(e) => setEditLikes(e.target.value)}
                            placeholder="Curtidas (opcional)"
                            aria-label="Editar curtidas"
                            className="min-h-[40px] px-3 rounded-xl bg-[#0B1730] border border-[#3875E0]/50 text-xs text-white"
                          />
                        </div>
                        <input
                          type="text"
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          placeholder="Texto do comentário"
                          aria-label="Editar texto do comentário"
                          className="w-full min-h-[40px] px-3 rounded-xl bg-[#0B1730] border border-[#3875E0]/50 text-xs text-white"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingId(null)}
                            leftIcon={<X className="w-3.5 h-3.5" />}
                          >
                            Cancelar
                          </Button>
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => saveEdit(cmt.id)}
                            leftIcon={<Check className="w-3.5 h-3.5" />}
                          >
                            Salvar edição
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3">
                        {cmt.avatarUrl ? (
                          <img
                            src={cmt.avatarUrl}
                            alt={cmt.displayName}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-full object-cover border border-white/15 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-[#12213D] border border-[#3875E0]/35 flex items-center justify-center text-xs font-bold text-[#7CA0FF] shrink-0">
                            {initial}
                          </div>
                        )}

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                            <span className="font-bold text-white truncate">{cmt.displayName}</span>
                            <span className="text-[#7CA0FF] font-mono">{cmt.handle}</span>
                            {typeof cmt.likesCount === 'number' && (
                              <span className="inline-flex items-center gap-1 text-gio-text-muted tabular-nums">
                                <Heart className="w-3 h-3" aria-hidden="true" />
                                {cmt.likesCount.toLocaleString('pt-BR')}
                              </span>
                            )}
                          </div>

                          <p className="text-xs sm:text-sm text-gio-text-secondary break-words">
                            {cmt.text || <span className="italic text-gio-text-muted">(comentário vazio / sem texto)</span>}
                          </p>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
                            {cmt.eligible ? (
                              <span className="inline-flex items-center gap-1 text-[#35D07F] font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                Válido
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                {cmt.exclusionReason}
                              </span>
                            )}
                            <span className="text-gio-text-muted">·</span>
                            <span className="text-gio-text-muted font-mono">
                              Post {cmt.sourcePostId}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(cmt)}
                            title="Editar comentário"
                            aria-label={`Editar comentário de ${cmt.handle}`}
                            className="min-w-[34px] min-h-[34px] rounded-xl hover:bg-white/10 text-gio-text-secondary hover:text-white inline-flex items-center justify-center gio-transition cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleExcludeComment(cmt.id)}
                            title={isCommentExcluded ? 'Restaurar comentário' : 'Desqualificar este comentário'}
                            aria-label={
                              isCommentExcluded
                                ? `Restaurar comentário de ${cmt.handle}`
                                : `Desqualificar comentário de ${cmt.handle}`
                            }
                            className={[
                              'min-w-[34px] min-h-[34px] rounded-xl inline-flex items-center justify-center gio-transition cursor-pointer',
                              isCommentExcluded
                                ? 'bg-emerald-500/20 text-[#35D07F]'
                                : 'hover:bg-amber-500/20 text-gio-text-secondary hover:text-amber-300',
                            ].join(' ')}
                          >
                            <MessageSquareOff className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleExcludeParticipant(cmt.participantKey)}
                            title={
                              isPersonExcluded
                                ? 'Restaurar participante'
                                : `Desqualificar participante ${cmt.handle}`
                            }
                            aria-label={
                              isPersonExcluded
                                ? `Restaurar participante ${cmt.handle}`
                                : `Desqualificar participante ${cmt.handle}`
                            }
                            className={[
                              'min-w-[34px] min-h-[34px] rounded-xl inline-flex items-center justify-center gio-transition cursor-pointer',
                              isPersonExcluded
                                ? 'bg-rose-500/25 text-rose-300'
                                : 'hover:bg-white/10 text-gio-text-secondary hover:text-white',
                            ].join(' ')}
                          >
                            {isPersonExcluded ? (
                              <UserCheck className="w-3.5 h-3.5" />
                            ) : (
                              <UserX className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (editingId === cmt.id) setEditingId(null);
                              onDeleteComment(cmt.id);
                            }}
                            title="Remover permanentemente da lista"
                            aria-label={`Remover comentário de ${cmt.handle}`}
                            className="min-w-[34px] min-h-[34px] rounded-xl hover:bg-rose-500/20 text-gio-text-secondary hover:text-rose-300 inline-flex items-center justify-center gio-transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
            {filteredComments.length > 150 && (
              <p className="text-xs text-center text-gio-text-muted py-2">
                Mostrando 150 de {filteredComments.length.toLocaleString('pt-BR')} comentários filtrados. Use a busca para localizar qualquer participante.
              </p>
            )}
          </div>
        )}

        {/* Participants List */}
        {view === 'participants' && (
          <div className="max-h-[440px] overflow-y-auto divide-y divide-white/10 pr-1">
            {filteredParticipants.length === 0 ? (
              <p className="text-xs text-gio-text-muted py-6 text-center">
                Nenhum participante corresponde aos filtros atuais.
              </p>
            ) : (
              filteredParticipants.slice(0, 150).map((p) => (
                <div
                  key={p.participantKey}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm min-w-0"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{p.handle}</div>
                    <div className="text-xs text-gio-text-secondary tabular-nums">
                      {p.totalComments} {p.totalComments === 1 ? 'comentário' : 'comentários'} ·{' '}
                      <span className={p.entriesCount > 0 ? 'text-[#35D07F] font-semibold' : 'text-amber-300'}>
                        {p.entriesCount} {p.entriesCount === 1 ? 'participação válida' : 'participações válidas'}
                      </span>
                    </div>
                  </div>

                  <Button
                    variant={p.excludedManually ? 'secondary' : 'ghost'}
                    size="sm"
                    onClick={() => onToggleExcludeParticipant(p.participantKey)}
                    leftIcon={
                      p.excludedManually ? (
                        <UserCheck className="w-3.5 h-3.5" />
                      ) : (
                        <UserX className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {p.excludedManually ? 'Restaurar' : 'Excluir'}
                  </Button>
                </div>
              ))
            )}
          </div>
        )}
      </Card>

      {/* Stage 4: Rules Configuration */}
      <Card padding="md" className="lg:col-span-5 space-y-5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-[#00D2FF] shrink-0" aria-hidden="true" />
            <h2 className="font-display font-bold text-lg text-white">4. Regras do sorteio</h2>
          </div>
          {hasManualExclusions && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                onUpdateRules({ excludedCommentIds: [], excludedParticipantKeys: [] })
              }
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              Limpar exclusões
            </Button>
          )}
        </div>

        {/* Participation Mode */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-gio-text-secondary">
            Critério de participação
          </span>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#050D20]/90 border border-white/10">
            <button
              type="button"
              onClick={() => onUpdateRules({ participationMode: 'one_per_person' })}
              className={[
                'min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold gio-transition cursor-pointer',
                rules.participationMode === 'one_per_person'
                  ? 'bg-[#0131CD] text-white shadow-[0_4px_14px_rgba(8,102,245,0.45)]'
                  : 'text-gio-text-secondary hover:text-white',
              ].join(' ')}
            >
              1 por pessoa
            </button>
            <button
              type="button"
              onClick={() => onUpdateRules({ participationMode: 'one_per_comment' })}
              className={[
                'min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold gio-transition cursor-pointer',
                rules.participationMode === 'one_per_comment'
                  ? 'bg-[#0131CD] text-white shadow-[0_4px_14px_rgba(8,102,245,0.45)]'
                  : 'text-gio-text-secondary hover:text-white',
              ].join(' ')}
            >
              1 por comentário
            </button>
          </div>
        </div>

        {/* Required Keyword / Phrase */}
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-gio-text-secondary">
            Palavra ou frase obrigatória (opcional)
          </span>
          <input
            type="text"
            value={rules.requiredKeyword}
            onChange={(e) => onUpdateRules({ requiredKeyword: e.target.value })}
            placeholder="Ex.: eu quero, #giodasorte"
            maxLength={120}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#050D20]/90 border border-[#3875E0]/35 focus:border-[#00D2FF] focus:outline-none text-sm text-white placeholder:text-gio-text-muted"
          />
        </label>

        {/* Minimum Mentions & Winner Count */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-gio-text-secondary">
              Menções obrigatórias (@)
            </span>
            <input
              type="number"
              min={0}
              max={20}
              value={rules.minMentions}
              onChange={(e) => {
                const val = Number.parseInt(e.target.value || '0', 10);
                onUpdateRules({ minMentions: Number.isFinite(val) ? Math.max(0, Math.min(20, val)) : 0 });
              }}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#050D20]/90 border border-[#3875E0]/35 focus:border-[#00D2FF] focus:outline-none text-sm text-white font-mono tabular-nums"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-gio-text-secondary">
              Quantidade de vencedores
            </span>
            <input
              type="number"
              min={1}
              max={50}
              value={rules.winnerCount}
              onChange={(e) => {
                const val = Number.parseInt(e.target.value || '1', 10);
                onUpdateRules({
                  winnerCount: Number.isFinite(val) ? Math.max(1, Math.min(50, val)) : 1,
                });
              }}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#050D20]/90 border border-[#3875E0]/35 focus:border-[#00D2FF] focus:outline-none text-sm text-white font-mono tabular-nums"
            />
          </label>
        </div>

        {/* Allow Repeat Winners */}
        <label className="flex items-start gap-2.5 text-xs sm:text-sm text-gio-text-secondary cursor-pointer select-none">
          <input
            type="checkbox"
            checked={rules.allowRepeatWinners}
            onChange={(e) => onUpdateRules({ allowRepeatWinners: e.target.checked })}
            className="mt-0.5 w-4 h-4 rounded accent-[#0866F5] cursor-pointer shrink-0"
          />
          <span>
            Permitir que a mesma pessoa vença mais de um prêmio (quando sortear 2 ou mais vencedores)
          </span>
        </label>

        {/* Live Eligibility Preview */}
        <div className="p-4 rounded-2xl bg-[#050D20]/90 border border-[#20C997]/35 space-y-1.5">
          <div className="text-xs font-semibold text-[#35D07F]">Prévia de elegibilidade</div>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-display font-black text-2xl text-white tabular-nums">
              {eligibleEntriesCount.toLocaleString('pt-BR')}
            </span>
            <span className="text-xs sm:text-sm text-gio-text-secondary">
              {eligibleEntriesCount === 1 ? 'participação válida' : 'participações válidas'} de{' '}
              <strong className="text-white tabular-nums">
                {eligibleParticipantsCount.toLocaleString('pt-BR')}
              </strong>{' '}
              {eligibleParticipantsCount === 1 ? 'participante' : 'participantes'}
            </span>
          </div>
          {rules.winnerCount > maxWinnersAllowed && eligibleEntriesCount > 0 && (
            <p className="text-xs text-amber-300">
              Atenção: você pediu {rules.winnerCount} vencedores, mas há {maxWinnersAllowed}{' '}
              elegíveis disponíveis com as regras atuais.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
};
