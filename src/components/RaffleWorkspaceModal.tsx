import React, { useState, useEffect, useRef } from 'react';
import { DrawMode, RaffleWorkspace } from '../types';
import { generateRaffleCode } from '../utils/raffle';
import { validateImageUploadFile, validateImageMagicBytes, isSafeImageUrl } from '../utils/security';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import {
  Sparkles,
  Palette,
  Trophy,
  Ticket,
  Dices,
  Disc,
  Swords,
  Users,
  RefreshCw,
  Upload,
  X,
  Check,
  ShieldCheck,
  Eraser,
} from 'lucide-react';

export const RAFFLE_ACCENT_PRESETS = [
  { id: 'gio-blue', label: 'Azul GIO', hex: '#0131CD' },
  { id: 'emerald', label: 'Esmeralda', hex: '#018D3E' },
  { id: 'amber', label: 'Âmbar', hex: '#D97706' },
  { id: 'ruby', label: 'Rubi', hex: '#E11D48' },
  { id: 'violet', label: 'Violeta', hex: '#7C3AED' },
  { id: 'cyan', label: 'Ciano', hex: '#0891B2' },
  { id: 'slate', label: 'Grafite', hex: '#64748B' },
] as const;

export type InitialParticipantSource = 'empty' | 'copy_active' | 'sample';

export interface RaffleWorkspaceFormValues {
  name: string;
  accentColor: string;
  currentPrize: string;
  prizeImage: string;
  rate: number;
  total: number;
  drawMode: DrawMode;
  spinDuration: number;
  exclude: boolean;
  clearParticipantsOnFinish: boolean;
  raffleCode: string;
  participantSource: InitialParticipantSource;
}

interface RaffleWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  initialRaffle?: RaffleWorkspace | null;
  activeRaffleName?: string;
  activeParticipantCount?: number;
  existingCount: number;
  onSubmit: (values: RaffleWorkspaceFormValues) => void;
}

function generateFreshCode(): string {
  return generateRaffleCode();
}

export const RaffleWorkspaceModal: React.FC<RaffleWorkspaceModalProps> = ({
  isOpen,
  onClose,
  mode,
  initialRaffle,
  activeRaffleName,
  activeParticipantCount = 0,
  existingCount,
  onSubmit,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [accentColor, setAccentColor] = useState('#0131CD');
  const [currentPrize, setCurrentPrize] = useState('');
  const [prizeImage, setPrizeImage] = useState('');
  const [rate, setRate] = useState(100);
  const [total, setTotal] = useState(1000);
  const [drawMode, setDrawMode] = useState<DrawMode>('drum');
  const [spinDuration, setSpinDuration] = useState(3000);
  const [exclude, setExclude] = useState(true);
  const [clearParticipantsOnFinish, setClearParticipantsOnFinish] = useState(false);
  const [raffleCode, setRaffleCode] = useState('');
  const [participantSource, setParticipantSource] = useState<InitialParticipantSource>('copy_active');
  const [imageError, setImageError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (mode === 'edit' && initialRaffle) {
      setName(initialRaffle.name || initialRaffle.settings.raffleTitle || 'Sorteio');
      setAccentColor(initialRaffle.accentColor || '#0131CD');
      setCurrentPrize(initialRaffle.settings.currentPrize || '');
      setPrizeImage(initialRaffle.settings.prizeImage || '');
      setRate(initialRaffle.settings.rate || 100);
      setTotal(initialRaffle.settings.total || 1000);
      setDrawMode(initialRaffle.settings.drawMode || 'drum');
      setSpinDuration(initialRaffle.settings.spinDuration || 3000);
      setExclude(initialRaffle.settings.exclude ?? true);
      setClearParticipantsOnFinish(Boolean(initialRaffle.settings.clearParticipantsOnFinish));
      setRaffleCode(initialRaffle.settings.raffleCode || generateFreshCode());
      setParticipantSource('empty');
    } else {
      const nextIndex = existingCount + 1;
      const preset = RAFFLE_ACCENT_PRESETS[(nextIndex - 1) % RAFFLE_ACCENT_PRESETS.length];
      setName(`Sorteio #${nextIndex}`);
      setAccentColor(preset.hex);
      setCurrentPrize(`Prêmio Especial #${nextIndex}`);
      setPrizeImage('');
      setRate(100);
      setTotal(1000);
      setDrawMode('drum');
      setSpinDuration(3000);
      setExclude(true);
      setClearParticipantsOnFinish(false);
      setRaffleCode(generateFreshCode());
      setParticipantSource(activeParticipantCount > 0 ? 'copy_active' : 'sample');
    }
  }, [isOpen, mode, initialRaffle, existingCount, activeParticipantCount]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateImageUploadFile(file);
    if (!validation.ok || file.size > 2 * 1024 * 1024) {
      setImageError(!validation.ok ? validation.error : 'A imagem excede o limite de 2 MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    try {
      const headerSlice = await file.slice(0, 32).arrayBuffer();
      const magicCheck = validateImageMagicBytes(new Uint8Array(headerSlice), file.type);
      if (!magicCheck.ok) {
        setImageError(magicCheck.error);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
    } catch {
      setImageError('Não foi possível validar o arquivo de imagem.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && isSafeImageUrl(reader.result)) {
        setPrizeImage(reader.result);
      } else {
        setImageError('Formato de imagem inválido.');
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || `Sorteio #${existingCount + 1}`;
    const cleanPrize = currentPrize.trim() || 'Prêmio Oficial';
    const cleanCode = raffleCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') || generateFreshCode();
    const safeRate = Math.max(1, Math.min(1000000000, Math.floor(Number(rate) || 100)));
    const safeTotal = Math.max(1, Math.min(1000000000, Math.floor(Number(total) || 1000)));

    onSubmit({
      name: cleanName,
      accentColor,
      currentPrize: cleanPrize,
      prizeImage,
      rate: safeRate,
      total: safeTotal,
      drawMode,
      spinDuration,
      exclude,
      clearParticipantsOnFinish,
      raffleCode: cleanCode,
      participantSource,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      title={mode === 'create' ? 'Criar Novo Sorteio' : 'Personalizar Sorteio'}
      subtitle={
        mode === 'create'
          ? 'Configure identidade visual, prêmio e regras independentes para operar simultaneamente na Mesa.'
          : 'Ajuste nome, cor de destaque, prêmio, taxa de bilhetes e modo de apresentação deste sorteio.'
      }
      icon={<Sparkles className="w-4 h-4" style={{ color: accentColor }} />}
    >
      <form onSubmit={handleFormSubmit} className="space-y-5">
        {/* Identity Preview Banner */}
        <div className="rounded-xl border border-white/[0.12] bg-[#050D20]/85 overflow-hidden">
          <div className="h-1 w-full" style={{ backgroundColor: accentColor }} />
          <div className="p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-lg border border-white/10 flex items-center justify-center shrink-0 overflow-hidden"
                style={{ backgroundColor: `${accentColor}22` }}
              >
                {prizeImage ? (
                  <img src={prizeImage} alt="" className="w-full h-full object-cover" />
                ) : (
                  <Trophy className="w-4 h-4" style={{ color: accentColor }} />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#F8FAFC] truncate">
                  {name.trim() || 'Nome do Sorteio'}
                </p>
                <p className="text-xs text-[#94A3B8] truncate tabular-nums">
                  {currentPrize.trim() || 'Prêmio Oficial'} · {Math.max(1, Number(rate) || 100).toLocaleString('pt-BR')} moedas/nº · {raffleCode || 'GIO-0000'}
                </p>
              </div>
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] shrink-0">
              {drawMode === 'drum' ? 'Tambor' : drawMode === 'wheel' ? 'Roleta' : 'Eliminatória'}
            </span>
          </div>
        </div>

        {/* Name + Code */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="raffle-ws-name" className="block text-xs font-semibold text-[#94A3B8]">
              Nome do Sorteio
            </label>
            <input
              id="raffle-ws-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder="Ex.: Sorteio Relâmpago, VIP de Sexta..."
              className="w-full h-10 px-3 rounded-lg bg-[#050D20]/85 border border-white/[0.12] text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#0131CD]"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="raffle-ws-code" className="block text-xs font-semibold text-[#94A3B8]">
              Código Público
            </label>
            <div className="flex gap-1.5">
              <input
                id="raffle-ws-code"
                type="text"
                value={raffleCode}
                onChange={(e) => setRaffleCode(e.target.value.toUpperCase())}
                maxLength={20}
                className="w-full h-10 px-2.5 rounded-lg bg-[#050D20]/85 border border-white/[0.12] text-xs font-mono font-bold text-[#F8FAFC] uppercase focus:outline-none focus:border-[#0131CD]"
              />
              <button
                type="button"
                onClick={() => setRaffleCode(generateFreshCode())}
                title="Gerar novo código"
                aria-label="Gerar novo código"
                className="h-10 w-10 shrink-0 rounded-lg bg-[#0D162E] border border-[#172446] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#253A6E] flex items-center justify-center transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Accent Color Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#94A3B8] flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-[#7CA0FF]" />
              Cor de Identificação da Sala
            </span>
            <span className="text-[11px] font-mono text-[#64748B] uppercase">{accentColor}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {RAFFLE_ACCENT_PRESETS.map((preset) => {
              const selected = accentColor.toLowerCase() === preset.hex.toLowerCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAccentColor(preset.hex)}
                  className={`h-10 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                    selected
                      ? 'bg-[#0D162E] border-white/40 text-[#F8FAFC]'
                      : 'bg-[#040711] border-[#172446] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#253A6E]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-sm shrink-0 flex items-center justify-center"
                    style={{ backgroundColor: preset.hex }}
                  >
                    {selected && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                  </span>
                  <span>{preset.label}</span>
                </button>
              );
            })}

            <label
              className="h-10 px-2.5 rounded-lg border border-white/[0.12] bg-[#050D20]/85 hover:border-[#253A6E] text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
              title="Escolher cor personalizada"
            >
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer p-0"
              />
              <span>Personalizada</span>
            </label>
          </div>
        </div>

        {/* Prize & Image */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
          <div className="sm:col-span-8 space-y-1.5">
            <label htmlFor="raffle-ws-prize" className="block text-xs font-semibold text-[#94A3B8]">
              Prêmio Principal
            </label>
            <input
              id="raffle-ws-prize"
              type="text"
              value={currentPrize}
              onChange={(e) => setCurrentPrize(e.target.value)}
              maxLength={80}
              placeholder="Ex.: PIX R$ 500,00 · Gift Card · iPhone..."
              className="w-full h-10 px-3 rounded-lg bg-[#050D20]/85 border border-white/[0.12] text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#0131CD]"
            />
          </div>

          <div className="sm:col-span-4 space-y-1.5">
            <span className="block text-xs font-semibold text-[#94A3B8]">Foto do Prêmio</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleImageUpload}
              className="hidden"
            />
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 h-10 px-3 rounded-lg bg-[#0D162E] border border-[#172446] hover:border-[#253A6E] text-xs font-semibold text-[#F8FAFC] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#7CA0FF]" />
                <span>{prizeImage ? 'Trocar Foto' : 'Enviar Foto'}</span>
              </button>
              {prizeImage && (
                <button
                  type="button"
                  onClick={() => setPrizeImage('')}
                  title="Remover foto"
                  aria-label="Remover foto"
                  className="h-10 w-10 shrink-0 rounded-lg bg-[#050D20]/85 border border-white/[0.12] text-[#94A3B8] hover:text-rose-400 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {imageError && (
              <p role="alert" className="text-[11px] text-rose-400 font-medium mt-1">
                {imageError}
              </p>
            )}
          </div>
        </div>

        {/* Rules: Rate, Total Capacity, Spin Duration */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="space-y-1.5">
            <label htmlFor="raffle-ws-rate" className="block text-xs font-semibold text-[#94A3B8] flex items-center gap-1.5">
              <Ticket className="w-3.5 h-3.5 text-[#7CA0FF]" />
              Moedas por Bilhete
            </label>
            <input
              id="raffle-ws-rate"
              type="number"
              min={1}
              max={1000000000}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg bg-[#050D20]/85 border border-white/[0.12] text-sm font-mono tabular-nums text-[#F8FAFC] focus:outline-none focus:border-[#0131CD]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="raffle-ws-total" className="block text-xs font-semibold text-[#94A3B8]">
              Capacidade da Série
            </label>
            <input
              id="raffle-ws-total"
              type="number"
              min={1}
              max={1000000000}
              value={total}
              onChange={(e) => setTotal(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg bg-[#050D20]/85 border border-white/[0.12] text-sm font-mono tabular-nums text-[#F8FAFC] focus:outline-none focus:border-[#0131CD]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="raffle-ws-spin" className="block text-xs font-semibold text-[#94A3B8]">
              Duração do Giro
            </label>
            <select
              id="raffle-ws-spin"
              value={spinDuration}
              onChange={(e) => setSpinDuration(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg bg-[#050D20]/85 border border-white/[0.12] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#0131CD]"
            >
              <option value={1500}>Rápido (1,5s)</option>
              <option value={3000}>Padrão (3,0s)</option>
              <option value={5000}>Suspense (5,0s)</option>
            </select>
          </div>
        </div>

        {/* Draw Mode + Exclude Repeat Winners */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
          <div className="sm:col-span-7 space-y-1.5">
            <span className="block text-xs font-semibold text-[#94A3B8]">Modo de Sorteio</span>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'drum' as DrawMode, label: 'Tambor', icon: Dices },
                { id: 'wheel' as DrawMode, label: 'Roleta', icon: Disc },
                { id: 'battleroyale' as DrawMode, label: 'Arena', icon: Swords },
              ].map((item) => {
                const Icon = item.icon;
                const active = drawMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDrawMode(item.id)}
                    className={`min-h-[44px] px-1.5 sm:px-2.5 py-1.5 rounded-lg border text-[11px] sm:text-xs font-semibold flex flex-col min-[400px]:flex-row items-center justify-center gap-1 min-[400px]:gap-1.5 min-w-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0131CD] border-[#3366FF] text-white'
                        : 'bg-[#040711] border-[#172446] text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate max-w-full">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-5">
            <button
              type="button"
              onClick={() => setExclude((prev) => !prev)}
              className={`w-full h-10 px-3 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                exclude
                  ? 'bg-[#018D3E]/20 border-[#35D07F]/50 text-[#35D07F]'
                  : 'bg-[#050D20]/85 border-white/[0.12] text-[#94A3B8]'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Excluir repetidos</span>
              </span>
              <span className="text-[11px] font-bold uppercase shrink-0">
                {exclude ? 'Ativo' : 'Livre'}
              </span>
            </button>
          </div>
        </div>

        {/* Auto-clear participants toggle */}
        <button
          type="button"
          onClick={() => setClearParticipantsOnFinish((prev) => !prev)}
          className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold flex items-center justify-between gap-3 transition-colors cursor-pointer ${
            clearParticipantsOnFinish
              ? 'bg-[#0131CD]/20 border-[#7CA0FF]/50 text-[#F8FAFC]'
              : 'bg-[#050D20]/85 border-white/[0.12] text-[#94A3B8] hover:text-[#F8FAFC]'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Eraser className={`w-4 h-4 shrink-0 ${clearParticipantsOnFinish ? 'text-[#7CA0FF]' : 'text-[#64748B]'}`} />
            <span className="truncate">
              Limpar participantes automaticamente após concluir um sorteio
            </span>
          </span>
          <span className="text-[11px] font-bold uppercase shrink-0">
            {clearParticipantsOnFinish ? 'Ativo' : 'Desativado'}
          </span>
        </button>

        {/* Initial Participants Option (Create Mode Only) */}
        {mode === 'create' && (
          <div className="space-y-2 pt-1 border-t border-[#172446]">
            <span className="block text-xs font-semibold text-[#94A3B8] flex items-center gap-1.5 pt-2">
              <Users className="w-3.5 h-3.5 text-[#7CA0FF]" />
              Lista Inicial de Participantes
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setParticipantSource('copy_active')}
                disabled={activeParticipantCount === 0}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  participantSource === 'copy_active'
                    ? 'bg-[#0D162E] border-[#0131CD] text-[#F8FAFC]'
                    : 'bg-[#040711] border-[#172446] text-[#94A3B8] hover:border-[#253A6E]'
                }`}
              >
                <p className="text-xs font-bold text-[#F8FAFC]">Copiar da sala atual</p>
                <p className="text-[11px] text-[#94A3B8] mt-0.5 tabular-nums truncate">
                  {activeParticipantCount} participante(s){activeRaffleName ? ` · ${activeRaffleName}` : ''}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setParticipantSource('empty')}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  participantSource === 'empty'
                    ? 'bg-[#0D162E] border-[#0131CD] text-[#F8FAFC]'
                    : 'bg-[#040711] border-[#172446] text-[#94A3B8] hover:border-[#253A6E]'
                }`}
              >
                <p className="text-xs font-bold text-[#F8FAFC]">Começar zerado</p>
                <p className="text-[11px] text-[#94A3B8] mt-0.5">
                  Lista limpa para novo público
                </p>
              </button>

              <button
                type="button"
                onClick={() => setParticipantSource('sample')}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  participantSource === 'sample'
                    ? 'bg-[#0D162E] border-[#0131CD] text-[#F8FAFC]'
                    : 'bg-[#040711] border-[#172446] text-[#94A3B8] hover:border-[#253A6E]'
                }`}
              >
                <p className="text-xs font-bold text-[#F8FAFC]">Base de exemplo</p>
                <p className="text-[11px] text-[#94A3B8] mt-0.5">
                  Carregar participantes teste
                </p>
              </button>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#172446]">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary">
            {mode === 'create' ? 'Criar Sorteio' : 'Salvar Personalização'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
