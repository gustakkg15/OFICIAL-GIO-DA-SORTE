import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Sparkles,
  Gift,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { PRIZE_PRESETS } from '../utils/prizePresets';
import {
  validateExternalImageUrl,
  validateImageUploadFile,
  validateImageMagicBytes,
  isSafeImageUrl,
} from '../utils/security';
import { Modal } from './ui';

interface PrizeConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPrizeName: string;
  currentPrizeImage?: string;
  onSavePrize: (name: string, image: string) => void;
}

export const PrizeConfigModal: React.FC<PrizeConfigModalProps> = ({
  isOpen,
  onClose,
  currentPrizeName,
  currentPrizeImage = '',
  onSavePrize,
}) => {
  const [prizeName, setPrizeName] = useState(currentPrizeName || 'Prêmio Principal');
  const [prizeImage, setPrizeImage] = useState(currentPrizeImage || '');
  const [urlInput, setUrlInput] = useState('');
  const [activeTab, setActiveTab] = useState<'presets' | 'upload' | 'url'>('presets');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync local state whenever modal opens or room changes
  useEffect(() => {
    if (!isOpen) return;
    setPrizeName(currentPrizeName || 'Prêmio Principal');
    setPrizeImage(isSafeImageUrl(currentPrizeImage) ? currentPrizeImage || '' : '');
    setUrlInput('');
    setUploadError(null);
    setUrlError(null);
  }, [isOpen, currentPrizeName, currentPrizeImage]);

  // Handle local image file upload & compression (raster formats only, max 5 MB + magic bytes check)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageUploadFile(file);
    if (!validation.ok) {
      setUploadError(validation.error);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    try {
      const headerSlice = await file.slice(0, 32).arrayBuffer();
      const magicCheck = validateImageMagicBytes(new Uint8Array(headerSlice), file.type);
      if (!magicCheck.ok) {
        setUploadError(magicCheck.error);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
    } catch {
      setUploadError('Não foi possível validar o conteúdo do arquivo.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const img = new Image();
      img.onload = () => {
        // Resize canvas to max 400x400 to keep localStorage & sync ultra-fast
        const canvas = document.createElement('canvas');
        const maxDim = 400;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/webp', 0.85);
          setPrizeImage(compressedDataUrl);
        } else {
          setUploadError('Não foi possível processar a imagem neste navegador.');
        }
        if (fileInputRef.current) fileInputRef.current.value = '';
      };
      img.onerror = () => {
        setUploadError('Arquivo de imagem inválido ou corrompido.');
        if (fileInputRef.current) fileInputRef.current.value = '';
      };
      img.src = String(readerEvent.target?.result || '');
    };
    reader.onerror = () => {
      setUploadError('Erro ao ler o arquivo selecionado.');
    };
    reader.readAsDataURL(file);
  };

  const handleApplyUrl = () => {
    setUrlError(null);
    const check = validateExternalImageUrl(urlInput);
    if (!check.ok) {
      setUrlError(check.error);
      return;
    }
    setPrizeImage(check.url);
    setUrlInput('');
  };

  const handleSave = () => {
    const finalName = prizeName.trim().slice(0, 120) || 'Prêmio Principal';
    const finalImage = isSafeImageUrl(prizeImage) ? prizeImage : '';
    onSavePrize(finalName, finalImage);
    onClose();
  };

  const quickNameSuggestions = [
    'Pix de R$ 100',
    'Pix de R$ 500',
    'Smartphone Top',
    'PlayStation 5',
    'Fone Bluetooth',
    'Cesta de Prêmios VIP',
    'Gift Card R$ 50',
    'Kit Gamer Completo',
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Prêmio do Sorteio"
      subtitle="Configure o nome e a foto do prêmio que será exibido aos participantes"
      icon={<Gift className="w-5 h-5" />}
      maxWidth="xl"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          {prizeImage ? (
            <button
              type="button"
              onClick={() => setPrizeImage('')}
              className="min-h-[40px] px-2 text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1.5 transition font-semibold cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Remover Imagem</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-gio-surface-elevated hover:bg-gio-surface-interactive border border-gio-border-strong text-gio-text-primary font-bold text-xs transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-xs flex items-center gap-2 shadow-[var(--gio-shadow-primary)] transition cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#2CE07A]" />
              <span>Salvar Prêmio</span>
            </button>
          </div>
        </div>
      }
    >
      {/* Live Preview Card */}
      <div className="bg-[#0131CD]/15 border border-[#0131CD]/35 rounded-2xl p-4 flex items-center gap-4">
        <div className="w-20 h-20 rounded-2xl bg-gio-bg-deep border-2 border-amber-400/70 flex items-center justify-center overflow-hidden shrink-0 shadow-sm relative group">
          {prizeImage ? (
            <img
              src={prizeImage}
              alt={prizeName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <Gift className="w-9 h-9 text-amber-400" />
          )}
          {prizeImage && (
            <button
              type="button"
              onClick={() => setPrizeImage('')}
              title="Remover foto"
              aria-label="Remover foto do prêmio"
              className="absolute inset-0 bg-[#040711]/80 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 flex items-center justify-center transition text-rose-300 cursor-pointer"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-amber-500/15 border border-amber-500/35 px-2 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3 text-amber-400" />
            <span>Em disputa nesta rodada</span>
          </div>
          <div className="font-display font-black text-lg sm:text-xl text-gio-text-primary truncate">
            {prizeName || 'Prêmio Principal'}
          </div>
          <p className="text-xs text-gio-text-secondary">
            {prizeImage ? 'Foto personalizada definida com sucesso!' : 'Nenhuma imagem selecionada (usando ícone padrão).'}
          </p>
        </div>
      </div>

      {/* Section 1: Nome do Prêmio */}
      <div className="space-y-2">
        <label
          htmlFor="prize-config-name-input"
          className="block text-xs font-bold text-gio-text-secondary uppercase tracking-wider"
        >
          1. Nome do Prêmio do Sorteio
        </label>
        <input
          id="prize-config-name-input"
          type="text"
          value={prizeName}
          onChange={(e) => setPrizeName(e.target.value)}
          placeholder="Ex: Smartphone Galaxy, Pix R$ 100, Kit Gamer..."
          className="w-full min-h-[46px] bg-gio-bg-deep border border-gio-border-strong rounded-xl px-4 py-3 text-base text-gio-text-primary font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]/65 focus:border-[#7CA0FF] placeholder:text-gio-text-muted gio-transition"
        />

        {/* Quick Suggestions */}
        <div className="flex items-center gap-1.5 flex-wrap pt-1">
          <span className="text-[11px] text-gio-text-secondary font-semibold mr-1">Sugestões rápidas:</span>
          {quickNameSuggestions.map((sug) => (
            <button
              key={sug}
              type="button"
              onClick={() => setPrizeName(sug)}
              className="min-h-[38px] text-xs px-3 py-1.5 rounded-lg bg-gio-surface-elevated hover:bg-[#0131CD]/20 text-gio-text-secondary hover:text-[#93B4FF] border border-gio-border hover:border-[#0131CD]/40 gio-transition active:scale-[0.97] cursor-pointer font-medium"
            >
              {sug}
            </button>
          ))}
        </div>
      </div>

      {/* Section 2: Imagem do Prêmio */}
      <div className="space-y-3">
        <div className="block text-xs font-bold text-gio-text-secondary uppercase tracking-wider">
          2. Imagem / Foto do Prêmio
        </div>

        {/* Source Tabs */}
        <div className="grid grid-cols-1 min-[420px]:grid-cols-3 p-1 bg-gio-bg-deep border border-gio-border rounded-xl text-xs font-semibold gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('presets')}
            className={`min-h-[42px] py-1.5 px-2.5 rounded-lg text-center leading-tight transition cursor-pointer ${
              activeTab === 'presets'
                ? 'bg-gio-primary text-white shadow-xs font-bold'
                : 'text-gio-text-secondary hover:text-gio-text-primary'
            }`}
          >
            Modelos Prontos
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`min-h-[42px] py-1.5 px-2.5 rounded-lg text-center leading-tight transition cursor-pointer ${
              activeTab === 'upload'
                ? 'bg-gio-primary text-white shadow-xs font-bold'
                : 'text-gio-text-secondary hover:text-gio-text-primary'
            }`}
          >
            Fazer Upload de Foto
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('url')}
            className={`min-h-[42px] py-1.5 px-2.5 rounded-lg text-center leading-tight transition cursor-pointer ${
              activeTab === 'url'
                ? 'bg-gio-primary text-white shadow-xs font-bold'
                : 'text-gio-text-secondary hover:text-gio-text-primary'
            }`}
          >
            Link da Web (URL)
          </button>
        </div>

        {/* Tab 1: Presets Gallery */}
        {activeTab === 'presets' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            {PRIZE_PRESETS.map((p) => {
              const isSelected = prizeImage === p.imageUrl;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPrizeImage(p.imageUrl);
                    if (!prizeName || prizeName === 'Prêmio Principal') {
                      setPrizeName(p.name);
                    }
                  }}
                  className={`p-2.5 rounded-2xl border flex flex-col items-center gap-2 transition text-center group cursor-pointer ${
                    isSelected
                      ? 'bg-[#0131CD]/20 border-[#7CA0FF] ring-2 ring-[#7CA0FF]/30'
                      : 'bg-gio-bg-deep border-gio-border hover:border-gio-border-strong hover:bg-gio-surface-elevated'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 flex items-center justify-center bg-gio-surface border border-gio-border">
                    <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                  </div>
                  <span className="text-[11px] font-bold text-gio-text-primary line-clamp-1 group-hover:text-[#93B4FF]">
                    {p.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Tab 2: Upload File from Device */}
        {activeTab === 'upload' && (
          <div className="space-y-3 pt-1">
            <input
              ref={fileInputRef}
              id="prize-config-file-upload"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              aria-label="Selecionar arquivo de imagem do prêmio"
              onChange={handleFileUpload}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full p-6 border-2 border-dashed border-gio-border-strong hover:border-[#7CA0FF] rounded-2xl bg-gio-bg-deep hover:bg-[#0131CD]/15 cursor-pointer flex flex-col items-center justify-center gap-2 transition group text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#0131CD]/20 border border-[#0131CD]/35 text-[#7CA0FF] flex items-center justify-center group-hover:scale-105 transition">
                <Upload className="w-6 h-6" />
              </div>
              <div className="text-sm font-bold text-gio-text-primary">Clique para escolher uma imagem do seu aparelho</div>
              <p className="text-xs text-gio-text-secondary">Suporta JPG, PNG, WebP ou GIF. Redimensionado automaticamente.</p>
            </button>

            {uploadError && (
              <p className="text-xs text-rose-400 font-semibold">{uploadError}</p>
            )}
          </div>
        )}

        {/* Tab 3: Direct Web Image URL */}
        {activeTab === 'url' && (
          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                id="prize-config-url-input"
                type="url"
                aria-label="Link da imagem do prêmio (URL)"
                placeholder="Cole aqui o link da imagem (ex: https://...)"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                className="flex-1 min-w-[180px] min-h-[44px] bg-gio-bg-deep border border-gio-border-strong rounded-xl px-3.5 py-2.5 text-xs text-gio-text-primary placeholder:text-gio-text-muted focus:outline-none focus:border-[#7CA0FF]"
              />
              <button
                type="button"
                onClick={handleApplyUrl}
                className="min-h-[44px] px-4 py-2.5 bg-gio-primary hover:bg-gio-primary-hover text-white font-bold text-xs rounded-xl transition shrink-0 cursor-pointer"
              >
                Aplicar Foto
              </button>
            </div>
            {urlError && (
              <p role="alert" className="text-xs text-rose-400 font-semibold">
                {urlError}
              </p>
            )}
            <p className="text-[11px] text-gio-text-muted">
              Dica: Por segurança, aceitamos links diretos de imagens que comecem com https://.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};

